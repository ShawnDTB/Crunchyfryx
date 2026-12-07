import { upgrades, achievements } from '../game-config/catalog.js?v=live10';
import { heroArt,upgradeArt } from './art.js?v=live10';
const icons = { serve:'✦', passive:'◷', lifetime:'✧' };
export function mount(root,panel) {
  root.innerHTML = `
  <header class="game-title"><div><h1>Fry <em>Factory</em></h1><p>Serve fries, upgrade your kitchen and keep cooking while you’re away.</p></div>
    <div class="identity"><button type="button" class="account" id="account" aria-controls="account-box">Guest kitchen</button>
    <a hidden id="signin" href="/api/v1/auth/twitch"><svg class="twitch-icon" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.57 0 1.29 4.29v15.42h5.14V24l4.29-4.29h3.43L21.86 12V0H5.57Zm14.58 11.14-3.43 3.43h-3.43l-3 3v-3H6.86V1.71h13.29v9.43Zm-3.43-6.43H15v5.15h1.72V4.71Zm-4.72 0h-1.71v5.15H12V4.71Z"/></svg> Sign in with Twitch</a>
    <small hidden id="save-note">Twitch opens a separate save. Guest fries stay here.</small></div></header>
  <div class="save-strip"><span id="save-state" role="status"></span><button id="save-now" type="button">Save now</button></div>
  <p class="message" id="message" role="status"></p>
  <nav class="panel-tabs" aria-label="Game sections"><button data-tab="kitchen" aria-pressed="true">Kitchen</button><button data-tab="shop">Shop</button><button data-tab="community">Basket</button></nav>
  <div class="stations">
  <section class="counter" data-section="kitchen" aria-labelledby="counter-heading">
    <div class="awning"></div>${panel?"":'<img class="welcome" src="./hi.png" alt="">'}<div class="counter-head"><h2 id="counter-heading">Your fry counter</h2><div class="balance" id="balance">0</div><span>fries ready to spend</span></div>
    <button class="serve" id="serve" type="button" aria-label="Serve fries">`+heroArt()+`<span class="serve-label">Serve fries <b id="tap">+1</b></span></button>
    ${panel?"":'<div class="next"><div id="target"></div><progress id="track" aria-label="Next milestone" max="100" value="0"></progress></div>'}<div class="ticket"><div><span>`+icons.passive+` Per second</span><strong id="live-rate" aria-describedby="rate-detail">0</strong></div><div><span>`+icons.lifetime+` Lifetime fries</span><strong id="lifetime">0</strong></div>
      <small id="rate-detail"><span><b id="passive">0</b> passive</span><span class="click-rate">+<b id="manual">0</b> from clicks</span></small></div>
  </section>
  <section class="shop" data-section="shop"><div class="section-top"><h2>Upgrade shop</h2>${panel?"":'<img src="../assets/potato-heart.webp" alt="" width="44" height="44">'}</div>
    <div class="quantities" role="group" aria-label="Levels per purchase"><span>Buy</span><button type="button" data-qty="1" aria-pressed="true">1</button><button type="button" data-qty="5" aria-pressed="false">5</button><button type="button" data-qty="Infinity" aria-pressed="false">Max</button></div>
    <div class="boost"><strong id="bonus"></strong><span>Every fifth level adds 5% to both base rates. Max an item for another 15%. Rates round down.</span></div>
    <div class="shop-list">`+upgrades.map(u=>`<article class="item">`+upgradeArt(u.id)+`<div class="item-copy"><h3>`+u.name+`</h3><p>`+
      (u.tap?'+'+u.tap+' per serve':'+'+u.passive+' per second')+` <span class="level" id="level-`+u.id+`"></span></p><small class="next-bonus"></small></div>
      <button type="button" class="buy" data-buy="`+u.id+`" aria-label="Buy `+u.name+`"></button></article>`).join('')+`</div>
    <div id="completed" hidden><button id="completed-title" type="button" aria-controls="collection" aria-haspopup="dialog" aria-expanded="false"></button>
      <dialog id="collection" aria-labelledby="collection-name">
        <header><h3 id="collection-name">Maxed out</h3><button type="button" id="close-collection" aria-label="Close maxed upgrades" autofocus>×</button></header>
        <p>These upgrades keep working and still boost your kitchen.</p>
        <div id="shelf"></div>
      </dialog></div>
    <details class="help"><summary>How to play</summary><p>Serve fries and spend them on equipment. Peelers and fryers keep cooking for up to four hours away. Buy the upgrade named on a locked button to unlock the next tier. Finished equipment keeps working in Maxed out.</p><p>Practice saves in your browser after each action. Signed-in serves sync every 5 seconds and rapid upgrades save together after a short pause. Idle production is calculated from your last save and banked about once a minute. Use Save now before leaving to send queued serves.</p><p>Fries you earn while signed in count toward community goals. Fries have no cash value and are separate from Channel Points.</p></details>
  </section></div>
  <section class="community" data-section="community"><div class="section-top" id="basket-title"><h2>Community fry basket</h2><span id="event"></span></div>
    <p id="goal-text">Connecting to the community kitchen…</p><progress id="goal" max="100" value="0" aria-label="Community milestone"></progress>
    <div class="community-details"><div><h3>Top kitchens</h3><ol id="leaders"></ol></div><div class="badges"><h3>Your milestones</h3><ul id="milestones">`+
    achievements.map(a=>'<li data-at="'+a.at+'">'+a.name+' <small>'+Number(a.at).toLocaleString('en-US')+' fries</small></li>').join('')+`</ul></div></div>
  </section><section class="account-box" id="account-box" hidden><h2>Your account</h2><p id="account-info"></p><div id="account-actions"></div>
  <details><summary>Privacy and saves</summary><p>Your Twitch ID and display name connect you to your saved progress. Signing out keeps your save. Deleting game data removes your save, ranking and sessions on all devices. Your Twitch account is unaffected. Fries already contributed stay in the community basket.</p><div id="delete-actions"></div></details></section>
  <footer class="game-foot"><span>Crunchy Fries community kitchen</span>${panel?"":'<a href="../live">Watch Crunchy on Twitch ↗</a>'}</footer>`;
  const collection=root.querySelector('#collection'), trigger=root.querySelector('#completed-title');
  const wide=matchMedia('(min-width: 118rem)');
  function toggleShelf(open) {
    if (open) {
      if (wide.matches && !panel) collection.show();
      else collection.showModal();
    } else collection.close();
    trigger.setAttribute('aria-expanded',String(collection.open));
  }
  trigger.onclick=()=>toggleShelf(!collection.open);
  root.querySelector('#close-collection').onclick=()=>toggleShelf(false);
  collection.onclose=()=>trigger.setAttribute('aria-expanded',String(collection.open));
  collection.onclick=e=>{
    if(e.target!==collection) return;
    const r=collection.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) toggleShelf(false);
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && collection.open) {e.preventDefault();toggleShelf(false);}
  });
  wide.addEventListener('change',()=>{if(collection.open) toggleShelf(false);});
  if (!panel) {
    // Keep expanding instructions outside the shared counter/shop grid row.
    const guide=root.querySelector('.help');
    root.querySelector('.stations').after(root.querySelector('.save-strip'),root.querySelector('#message'),guide);
    guide.innerHTML=`<summary>How to play</summary>
      <div class="guide-steps">
        <div><h3>Serve your first batch</h3><p>Tap the fries or press Space with the button focused. Per second combines passive production with fries served in the last second. Spend your first 8 fries on a Fry Basket to double each serve. Buy 5 buys up to five remaining levels. Max buys as many as you can afford.</p></div>
        <div><h3>Keep cooking</h3><p>A Potato Peeler costs 20 fries and earns one fry per second. Peelers and fryers keep working for up to four hours while you’re away.</p></div>
        <div><h3>Fill the community basket</h3><p>Signed-in production counts toward the shared goal. Buying upgrades won’t lower your lifetime total or your contribution.</p></div>
      </div>`;
  }
  if (panel) {
    root.classList.add('compact');
    root.querySelector('.stations').after(root.querySelector('.save-strip'),root.querySelector('#message'));
    function select(section) {
      for (const tab of root.querySelectorAll('[data-tab]')) tab.setAttribute('aria-pressed',String(tab.dataset.tab===section));
      for (const block of root.querySelectorAll('[data-section]')) block.hidden=block.dataset.section!==section;
    }
    for (const tab of root.querySelectorAll('[data-tab]')) tab.onclick=()=>select(tab.dataset.tab);
    select('kitchen');
  }
}
