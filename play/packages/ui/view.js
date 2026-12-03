import { upgrades, achievements } from '../game-config/catalog.js';
import { heroArt,upgradeArt } from './art.js';
const icons = { serve:'✦', passive:'◷', lifetime:'✧' };
export function mount(root,panel) {
  root.innerHTML = `
  <header class="game-title"><div><h1>Fry <em>Factory</em></h1><p>Grab a fry, Stay and Vibe</p></div>
    <button type="button" class="account" id="account">Guest kitchen</button></header>
  <p class="message" id="message" role="status"></p>
  <nav class="panel-tabs" aria-label="Game sections"><button data-tab="kitchen" aria-pressed="true">Kitchen</button><button data-tab="shop">Shop</button><button data-tab="community">Basket</button></nav>
  <div class="stations">
  <section class="counter" data-section="kitchen" aria-labelledby="counter-heading">
    <div class="awning"></div><div class="counter-head"><h2 id="counter-heading">Your fry counter</h2><div class="balance" id="balance">0</div><span>fries ready to spend</span></div>
    <button class="serve" id="serve" type="button" aria-label="Serve fries">`+heroArt()+`<span class="serve-label">Serve fries <b id="tap">+1</b></span></button>
    <div class="ticket"><div><span>`+icons.passive+` Per second</span><strong id="passive">0</strong></div><div><span>`+icons.lifetime+` Lifetime fries</span><strong id="lifetime">0</strong></div></div>
  </section>
  <section class="shop" data-section="shop"><div class="section-top"><h2>Upgrade shop</h2><span class="section-icon" aria-hidden="true">✧</span></div>
    <div class="shop-list">`+upgrades.map(u=>`<article class="item">`+upgradeArt(u.id)+`<div class="item-copy"><h3>`+u.name+`</h3><p>`+
      (u.tap?'+'+u.tap+' per serve':'+'+u.passive+' per second')+` <span class="level" id="level-`+u.id+`"></span></p></div>
      <button type="button" class="buy" data-buy="`+u.id+`" aria-label="Buy `+u.name+`"></button></article>`).join('')+`</div>
    <details class="help"><summary>How to play</summary><p>Serve fries and spend them on equipment. Peelers and fryers keep cooking for up to four hours away. The basket unlocks seasoning, and a peeler unlocks the fryer.</p><p>Guests practice on this device. Linking opens your separate competitive kitchen. Server-earned fries count toward community goals. Fries have no cash value and are separate from Channel Points.</p></details>
  </section></div>
  <section class="community" data-section="community"><div class="section-top"><h2>Community fry basket</h2><span id="event"></span></div>
    <p id="goal-text">Connecting to the community kitchen…</p><progress id="goal" max="100" value="0" aria-label="Community milestone"></progress>
    <div class="community-details"><div><h3>Top kitchens</h3><ol id="leaders"></ol></div><div><h3>Your milestones</h3><ul id="milestones">`+
    achievements.map(a=>'<li data-at="'+a.at+'">'+a.name+' <small>'+Number(a.at).toLocaleString('en-US')+' fries</small></li>').join('')+`</ul></div></div>
  </section><section class="account-box" id="account-box" hidden><h2>Your kitchen</h2><p id="account-info"></p><div id="account-actions"></div>
  <details><summary>Privacy and saves</summary><p>Local practice uses this browser’s storage. A linked kitchen stores your Twitch ID, a generated kitchen name, game progress and a short action history. The leaderboard shows the kitchen name and total fries. Deleting your account removes the kitchen and its sessions. Aggregate basket totals are anonymous and stay in the community.</p></details></section>
  <footer class="game-foot"><span>Crunchy Fries community kitchen</span><span>Working title · v0.1.0</span></footer>`;
  if (panel) {
    root.classList.add('compact');
    function select(section) {
      for (const tab of root.querySelectorAll('[data-tab]')) tab.setAttribute('aria-pressed',String(tab.dataset.tab===section));
      for (const block of root.querySelectorAll('[data-section]')) block.hidden=block.dataset.section!==section;
    }
    for (const tab of root.querySelectorAll('[data-tab]')) tab.onclick=()=>select(tab.dataset.tab);
    select('kitchen');
  }
}
