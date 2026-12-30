import { logo } from '../art.js';

export const gate = () => `<div class="gate">${logo}<h1>Goob Games</h1>
  <form class="card" data-f="unlock">
    <label>Code<input id="pin" type="tel" inputmode="numeric" maxlength="4" autocomplete="off" aria-describedby="pinerr"></label>
    <div id="pinerr"></div><button class="b sun wide">Binnen</button></form></div>`;
