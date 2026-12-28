import { CLOUD } from '../config.js';

/** Roept een functie van server/supabase.sql op. Gooit { code, error }: code is de foutsoort, error het antwoord van de databank. */
export async function rpc(name, params) {
  let response;
  try {
    response = await fetch(`${CLOUD.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: CLOUD.key },
      body: JSON.stringify(params),
    });
  } catch {
    throw { code: 'unavailable' };
  }
  if (!response.ok) throw { code: 'unavailable' };
  const result = await response.json();
  if (!result.ok) throw { code: result.error === 'full' ? 'quota_exceeded' : 'revoked', error: result.error };
  return result;
}

const POLL_VISIBLE = 4000, POLL_HIDDEN = 30000;

/**
 * Zelfde vorm als de databank van Claude, maar stuurt enkel wijzigingen door (patch).
 * credentials() geeft de sleutel en de groep, onError(e) meldt een mislukte ophaling, onRejected() een geweigerde sleutel.
 */
export function createCloudDb({ credentials, onError, onRejected }) {
  const docs = {}, seqs = {}, subscribers = [];
  let since = 0, timer, stopped = false, running = null, ready = false;

  function stop() {
    stopped = true;
    clearTimeout(timer);
  }

  async function call(name, params) {
    try {
      return await rpc(name, { ...credentials(), ...params });
    } catch (e) {
      if (e.error === 'key') {
        stop();
        onRejected();
      }
      throw e;
    }
  }

  function take(key, body, seq) {
    if (seq < (seqs[key] || 0)) return;
    seqs[key] = seq;
    if (body) docs[key] = body;
    else delete docs[key];
  }

  /* pas doorgeven als alles minstens één keer is opgehaald, anders lijkt de rest verwijderd */
  function emit() {
    if (!ready || stopped) return;
    for (const { prefix, listener } of subscribers) {
      const found = Object.keys(docs).filter(k => k.startsWith(prefix));
      listener({
        metadata: { fromCache: false },
        docs: found.map(k => ({ id: k.slice(prefix.length), data: () => docs[k] })),
      });
    }
  }

  async function pullOnce() {
    clearTimeout(timer);
    try {
      const result = await call('ds_pull', { p_since: since });
      if (stopped) return;
      for (const d of result.docs) {
        take(d.k, d.body, d.seq);
        since = Math.max(since, d.seq);
      }
      ready = true;
      emit();
    } catch (e) {
      if (!stopped) onError(e);
    } finally {
      running = null;
      if (!stopped) timer = setTimeout(pull, document.hidden ? POLL_HIDDEN : POLL_VISIBLE);
    }
  }
  const pull = () => (running ??= pullOnce());

  return {
    collection: name => ({
      onSnapshot(listener) {
        subscribers.push({ prefix: name + '/', listener });
        pull();
      },
    }),
    async patch(key, ops) {
      const result = await call('ds_patch', { p_k: key, p_ops: ops });
      take(key, result.body, result.seq);
      return result.body;
    },
    pull,
    emit,
    stop,
  };
}
