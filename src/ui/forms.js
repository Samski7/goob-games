/* Wat er gebeurt bij het versturen van een formulier met data-f. */
import { COLORS } from '../config.js';
import { openWithCode } from '../data/access.js';
import { canon, cleanName, findByName, nameOf, people, playedIn, updatePlayer } from '../data/players.js';
import { connect, data } from '../data/store.js';
import { DECK } from '../games/bid.js';
import { typeOf } from '../games/index.js';
import { $ } from '../lib/dom.js';
import { clone, uid } from '../lib/objects.js';
import { errorBox } from './components.js';
import { ask } from './dialog.js';
import { go } from './navigation.js';
import { draw, drawFromTop } from './render.js';
import { space } from './space.js';
import { ui } from './state.js';

let checkingCode = false;

async function unlock() {
  const input = $('#pin'), code = input?.value.trim();
  if (!input || checkingCode) return;
  const reject = (text, title) => {
    const box = $('#pinerr');
    if (box) box.innerHTML = errorBox(text, title);
    input.value = '';
    input.focus();
  };
  if (!/^\d{4}$/.test(code)) return reject('Geef 4 cijfers in.', 'Onvolledig.');
  checkingCode = true;
  try {
    await openWithCode(code);
    input.blur();
    drawFromTop();
    connect();
  } catch (e) {
    if (e.error === 'wait') reject('Wacht 15 minuten.', 'Te veel pogingen.');
    else if (e.error === 'code') reject('Probeer opnieuw.', 'Foute code.');
    else reject('De eerste keer is internet nodig.', 'Geen internet.');
  } finally {
    checkingCode = false;
  }
}

function addplayer() {
  const name = cleanName($('#pname').value), starting = ui.view.name === 'start';
  if (!name) return;
  const { data: own, put: save } = space();
  let id = findByName(name, own.players), message = '';
  if (!id) {
    id = uid();
    save('players', id, { name, color: COLORS[Object.keys(own.players).length % COLORS.length] });
  } else if (ui.view.temp || people().some(x => x.id === id)) {
    message = starting ? `${nameOf(id)} is aangetikt.` : `${nameOf(id)} bestaat al.`;
  } else {
    updatePlayer(id, p => { p.off = false; });
    message = `${nameOf(id)} is terug.`;
  }
  if (starting && !ui.picked.includes(id)) ui.picked.push(id);
  draw();
  $('#perr').textContent = message;
  $('#pname').focus();
}

/** Een naam die al bestaat, voegt de twee spelers samen. */
async function rename() {
  const name = cleanName($('#rname').value), id = canon(ui.view.id), old = nameOf(id);
  if (!name || name === old) return;
  const other = findByName(name);
  if (!other || other === id) {
    updatePlayer(id, p => { p.name = name; });
    return draw();
  }
  if (Object.values(data.sessions).some(s => playedIn(s, id) && playedIn(s, other))) {
    $('#rerr').innerHTML = errorBox(`${old} en ${nameOf(other)} speelden samen. Kies een andere naam.`);
    return;
  }
  if (!await ask(`${old} en ${nameOf(other)} samenvoegen? Dit kan niet terug.`, 'Samenvoegen')) return;
  const merged = nameOf(other);
  updatePlayer(id, p => {
    p.name = merged;
    p.off = false;
  });
  go('player', { id: canon(id) }, { replace: true });
}

function savegame() {
  const g = ui.draft, reject = text => { $('#gerr').textContent = text; };
  g.name = (g.name || '').trim();
  if (!g.name) return reject('Geef een naam.');
  g.unit = (g.unit || '').trim() || 'punten';
  if (typeOf(g).alwaysPoints) {
    g.high = true;
    g.unit = 'punten';
  }
  if (g.type === 'bid' && !(g.deck >= DECK.min)) return reject(`Minstens ${DECK.min} kaarten nodig.`);
  if (g.type === 'tap' && !g.each) g.each = 1;
  const id = ui.view.id || uid(), game = clone(g);
  delete game.id;
  space().put('games', id, game);
  go('start', { id }, { replace: true });
}

export const forms = { unlock, addplayer, rename, savegame };
