import { $ } from '../lib/dom.js';

export const dialogOpen = () => $('#dlg').open;
export function closeDialog() {
  if (dialogOpen()) $('#dlg').close();
}

/** Stelt een vraag en geeft true terug als de knop met deze tekst is aangetikt. */
export const ask = (question, yes) =>
  new Promise(resolve => {
    const dialog = $('#dlg');
    $('#dlgT').textContent = question;
    $('#dlgYes').textContent = yes;
    const finish = answer => {
      dialog.onclose = null;
      closeDialog();
      resolve(answer);
    };
    $('#dlgYes').onclick = () => finish(true);
    $('#dlgNo').onclick = () => finish(false);
    /* een laat sluitsein van de vorige vraag mag de volgende niet sluiten */
    dialog.onclose = () => {
      if (!dialog.open) finish(false);
    };
    dialog.showModal();
  });
