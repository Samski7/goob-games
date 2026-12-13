-- Plak dit in de SQL Editor van je Supabase-project en klik op Run. Opnieuw uitvoeren mag.
-- De groepsnaam is meteen de toegang: wie hem kent, kan de scores zien en aanpassen.
create table if not exists public.ds_groups(
  id bigint generated always as identity primary key,
  name text unique not null);
create sequence if not exists public.ds_seq;
create table if not exists public.ds_docs(
  gid bigint not null references public.ds_groups on delete cascade,
  k text not null, body jsonb, seq bigint not null, primary key(gid,k));

-- Resten van de eerste versie, die nog met een aparte code werkte.
drop function if exists public.ds_auth(text,text);
drop function if exists public.ds_create(text,text);
drop function if exists public.ds_login(text,text);
drop function if exists public.ds_pull(text,text,bigint);
drop function if exists public.ds_push(text,text,text,jsonb);
alter table public.ds_groups drop column if exists hash, drop column if exists fails, drop column if exists locked_until;

-- Een spel dat ooit afgerond is, kan niemand nog verwijderen of inkorten.
alter table public.ds_docs add column if not exists locked boolean not null default false;
update public.ds_docs set locked=true where not locked and k like 'sessions/%' and (body->>'done'='true' or body->>'fin'='true');

-- De code om in de app te komen. Zet ze hier niet in, want dit bestand is openbaar. Instellen of wijzigen
-- (iedereen moet daarna de nieuwe code ingeven): update public.ds_app set code='....', key=gen_random_uuid();
create table if not exists public.ds_app(
  id int primary key default 1 check(id=1), code text, key uuid not null default gen_random_uuid());
insert into public.ds_app default values on conflict do nothing;
-- Foute pogingen per internetverbinding, na een kwartier weer gewist.
create table if not exists public.ds_tries(ip text primary key, n int not null, since timestamptz not null default now());
alter table public.ds_app enable row level security;
alter table public.ds_tries enable row level security;
revoke all on public.ds_app, public.ds_tries from public, anon, authenticated;

-- Geen policies: de tabellen zijn enkel bereikbaar via de functies hieronder.
alter table public.ds_groups enable row level security;
alter table public.ds_docs enable row level security;
revoke all on public.ds_groups, public.ds_docs from public, anon, authenticated;

create or replace function public.ds_name(p_group text) returns text
language sql immutable set search_path='' as $$ select lower(regexp_replace(trim(p_group),'\s+',' ','g')) $$;

create or replace function public.ds_ok(p_key text) returns boolean
language sql stable security definer set search_path='' as $$ select exists(select 1 from public.ds_app where key::text=p_key) $$;

create or replace function public.ds_open(p_code text) returns json
language plpgsql security definer set search_path='' as $$
declare h json:=nullif(current_setting('request.headers',true),'')::json; a text; c int; k uuid;
begin
  a:=coalesce(h->>'cf-connecting-ip',trim(split_part(h->>'x-forwarded-for',',',1)),'?');
  if a like '%:%' then a:=array_to_string((string_to_array(a,':'))[1:4],':'); end if;
  delete from public.ds_tries where since<now()-interval '15 minutes';
  insert into public.ds_tries as t(ip,n) values(a,1) on conflict(ip) do update set n=t.n+1 returning n into c;
  if c>10 then return json_build_object('ok',false,'error','wait'); end if;
  select key into k from public.ds_app where code=p_code;
  if k is null then return json_build_object('ok',false,'error','code'); end if;
  delete from public.ds_tries where ip=a;
  return json_build_object('ok',true,'key',k);
end $$;

drop function if exists public.ds_create(text);
drop function if exists public.ds_login(text);
drop function if exists public.ds_pull(text,bigint);
drop function if exists public.ds_patch(text,text,jsonb);

create or replace function public.ds_create(p_key text, p_group text) returns json
language plpgsql security definer set search_path='' as $$
declare n text:=public.ds_name(p_group);
begin
  if not public.ds_ok(p_key) then return json_build_object('ok',false,'error','key'); end if;
  if n is null or length(n) not between 6 and 40 then return json_build_object('ok',false,'error','short'); end if;
  if (select count(*) from public.ds_groups)>=200 then return json_build_object('ok',false,'error','full'); end if;
  insert into public.ds_groups(name) values(n) on conflict do nothing;
  if not found then return json_build_object('ok',false,'error','exists'); end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.ds_login(p_key text, p_group text) returns json
language plpgsql security definer set search_path='' as $$
begin
  if not public.ds_ok(p_key) then return json_build_object('ok',false,'error','key'); end if;
  if exists(select 1 from public.ds_groups where name=public.ds_name(p_group)) then return json_build_object('ok',true); end if;
  return json_build_object('ok',false,'error','login');
end $$;

create or replace function public.ds_pull(p_key text, p_group text, p_since bigint) returns json
language plpgsql security definer set search_path='' as $$
declare g bigint;
begin
  if not public.ds_ok(p_key) then return json_build_object('ok',false,'error','key'); end if;
  select id into g from public.ds_groups where name=public.ds_name(p_group);
  if g is null then return json_build_object('ok',false,'error','login'); end if;
  return json_build_object('ok',true,'docs',coalesce((select json_agg(json_build_object('k',d.k,'body',d.body,'seq',d.seq) order by d.seq)
    from public.ds_docs d where d.gid=g and d.seq>p_since),'[]'::json));
end $$;

-- Past enkel de meegestuurde velden aan, zodat twee gsm's elkaars invoer niet overschrijven.
-- p_ops: [{p:[pad],v:waarde} | {p:[pad],v:waarde,i:1} (enkel als het nog niet bestaat) | {p:[pad],d:1} (wissen)]; null = document verwijderen.
create or replace function public.ds_patch(p_key text, p_group text, p_k text, p_ops jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare g bigint; b jsonb; s bigint; op jsonb; path text[]; j int; had boolean; old jsonb; lck boolean; len int:=0;
begin
  if not public.ds_ok(p_key) then return json_build_object('ok',false,'error','key'); end if;
  -- één schrijver per groep tegelijk, zodat volgnummers in volgorde zichtbaar worden
  select id into g from public.ds_groups where name=public.ds_name(p_group) for update;
  if g is null then return json_build_object('ok',false,'error','login'); end if;
  if p_k !~ '^(players|games|sessions)/[a-z0-9]{1,40}$' or length(p_ops::text)>200000 then
    return json_build_object('ok',false,'error','full'); end if;
  select d.body,d.seq,d.locked into b,s,lck from public.ds_docs d where d.gid=g and d.k=p_k;
  had:=found; old:=b; lck:=coalesce(lck,false);
  -- wat verwijderd is, blijft verwijderd
  if had and b is null then return json_build_object('ok',true,'body',null,'seq',s); end if;
  if not had and (select count(*) from public.ds_docs d where d.gid=g)>=5000 then return json_build_object('ok',false,'error','full'); end if;
  if p_ops is null or jsonb_typeof(p_ops)='null' then
    if had and (lck or p_k like 'players/%') then return json_build_object('ok',true,'body',old,'seq',s); end if;
    b:=null;
  else
    b:=coalesce(b,'{}'::jsonb);
    for op in select value from jsonb_array_elements(p_ops) loop
      select array_agg(x order by o) into path from jsonb_array_elements_text(op->'p') with ordinality t(x,o);
      if path is null then continue; end if;
      if op ? 'd' then b:=b #- path; continue; end if;
      for j in 1..cardinality(path)-1 loop
        if b #> path[1:j] is null then b:=jsonb_set(b,path[1:j],'{}'::jsonb,true); end if;
      end loop;
      if op ? 'i' and b #> path is not null then continue; end if;
      b:=jsonb_set(b,path,coalesce(op->'v','null'::jsonb),true);
    end loop;
    if lck then
      if jsonb_typeof(b->'rounds')='array' then len:=jsonb_array_length(b->'rounds'); end if;
      if len<jsonb_array_length(old->'rounds') or b->'players' is distinct from old->'players' or b->'game' is distinct from old->'game' then
        return json_build_object('ok',true,'body',old,'seq',s); end if;
    end if;
    if p_k like 'sessions/%' and jsonb_typeof(b->'rounds')='array' and (b->>'done'='true' or b->>'fin'='true') then lck:=true; end if;
    if length(b::text)>250000 then return json_build_object('ok',false,'error','full'); end if;
  end if;
  insert into public.ds_docs as d(gid,k,body,seq,locked) values(g,p_k,b,nextval('public.ds_seq'),lck)
    on conflict(gid,k) do update set body=excluded.body,seq=excluded.seq,locked=excluded.locked returning d.seq into s;
  return json_build_object('ok',true,'body',b,'seq',s);
end $$;

revoke all on function public.ds_name(text), public.ds_ok(text), public.ds_open(text), public.ds_create(text,text), public.ds_login(text,text), public.ds_pull(text,text,bigint), public.ds_patch(text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.ds_open(text), public.ds_create(text,text), public.ds_login(text,text), public.ds_pull(text,text,bigint), public.ds_patch(text,text,text,jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
