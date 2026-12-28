/* Scherm aan houden zolang er een spel openstaat. */
import { currentSession } from './current-round.js';
import { ui } from './state.js';

let lock = null, requesting = false;

function wanted() {
  const s = ui.view.name === 'play' && currentSession();
  return s && !s.done && !document.hidden;
}

export async function keepAwake() {
  if (!wanted()) {
    lock?.release().catch(() => {});
    lock = null;
    return;
  }
  if (lock || requesting || !navigator.wakeLock) return;
  requesting = true;
  try {
    const acquired = await navigator.wakeLock.request('screen');
    lock = acquired;
    acquired.onrelease = () => {
      if (lock === acquired) lock = null;
    };
  } catch {}
  requesting = false;
  /* ondertussen kan het scherm veranderd zijn */
  if (lock && !wanted()) keepAwake();
}
