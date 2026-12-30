/* Toegang tot de app. Op de eigen site controleert de databank de code en geeft ze een sleutel terug, zonder welke
   geen enkele functie iets doet. De code zelf staat dus nergens in deze bestanden. */
import { PIN, STORAGE, USE_CLOUD } from '../config.js';
import { readLocal, writeLocal } from '../lib/storage.js';
import { rpc } from './cloud.js';

export let accessKey = readLocal(STORAGE.accessKey);

export function setAccessKey(key) {
  accessKey = key;
  writeLocal(STORAGE.accessKey, key);
}

export const locked = () => (USE_CLOUD ? !accessKey : !!PIN && accessKey !== 'ok');

/** Gooit { error: 'code' | 'wait' } bij een foute code of te veel pogingen, iets anders zonder internet. */
export async function openWithCode(code) {
  if (USE_CLOUD) setAccessKey((await rpc('ds_open', { p_code: code })).key);
  else if (code === PIN) setAccessKey('ok');
  else throw { error: 'code' };
}
