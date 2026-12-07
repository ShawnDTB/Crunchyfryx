import { achievements, upgrades, rules } from '../game-config/catalog.js?v=guide11';
import { fresh, settle, valid, apply, rates, quote, kitchenBonus } from '../game-engine/engine.js?v=guide11';
import { apiClient } from '../api-client/client.js?v=guide11';
import { mount } from './view.js?v=guide11';

export function kitchen({panel,origin='',link,canLink,offline=false}) {
  const root=document.getElementById('game');
  mount(root,panel);
  const el=id=>document.getElementById(id);
  const identity=root.querySelector('.identity');
  const mast=document.querySelector('.mast');
  if (!panel && mast) {
    mast.append(identity);
    identity.append(el('account-box'));
    const close=()=>{
      el('account-box').hidden=true;
      el('account').setAttribute('aria-expanded','false');
      el('account-box').querySelector('details').open=false;
    };
    document.addEventListener('click',e=>{if(!identity.contains(e.target))close();});
    document.addEventListener('focusin',e=>{if(!identity.contains(e.target))close();});
    identity.addEventListener('keydown',e=>{
      if(e.key==='Escape'){close();el('account').focus();}
    });
  }
  const privateWeb=!panel && location.hostname==='www.crunchyfryx.com';
  const loading=document.createElement('p');
  if (privateWeb) {
    root.hidden=identity.hidden=true;
    loading.className='outer';
    loading.setAttribute('role','status');
    loading.textContent='Loading your Twitch save…';
    root.before(loading);
  }
  const localKey='crunchy-fries.practice.v1.'+(panel?'panel':'web');
  const fmt=n=>BigInt(n).toLocaleString('en-US');
  const say=text=>{el('message').textContent=text;};
  let lastSave='', saveFailed=false;
  const clock=ms=>new Date(ms).toLocaleTimeString([], {hour:'numeric',minute:'2-digit',second:'2-digit'});
  let guest=fresh(Date.now()), storage=true;
  try {
    const saved=!privateWeb && localStorage.getItem(localKey);
    if (saved) {
      const candidate=JSON.parse(saved);
      if (!valid(candidate)) throw Error('invalid_save');
      guest=candidate;lastSave=clock(guest.settled);
    }
  } catch {say('Practice storage is unavailable or the old save could not be read.');}
  function saveGuest() {
    if (privateWeb) return;
    try {localStorage.setItem(localKey,JSON.stringify(guest));storage=true;lastSave=clock(Date.now());}
    catch {storage=false;say('Playing in memory. This browser could not save your practice kitchen.');}
  }
  let cloud=null, token=null, epoch=0, pending=null, buffered=0, inFlight=false, polling=false, enabled=false, sandbox=false;
  let lastSnapshotAt=performance.now(), lastClaim=Date.now(), communityBusy=false;
  let pendingSince=0, quantity=1, purchaseTimer, purchaseDue=0;
  const serves=steps=>steps.reduce((total,a)=>total+(a.kind==='serve'?a.count:0),0);
  function queue(step) {
    const steps=buffered?.steps || [];
    const last=steps.at(-1);
    if (step.kind==='serve' && serves(steps)>=rules.maxBatch) return false;
    if (last && last.kind===step.kind && last.item===step.item) last.count+=step.count;
    else if (steps.length<rules.maxSteps) steps.push(step);
    else return false;
    buffered={kind:'batch',steps};
    remember();
    if (steps.length===rules.maxSteps || serves(steps)===rules.maxBatch) void flush();
    else if (step.kind==='buy') {
      clearTimeout(purchaseTimer);
      purchaseDue=Date.now()+450;
      purchaseTimer=setTimeout(()=>{if (cloud && buffered && !pending) void flush();},450);
    }
    return true;
  }
  for(const option of root.querySelectorAll('[data-qty]')) option.onclick=()=>{
    quantity=Number(option.dataset.qty);
    for(const other of root.querySelectorAll('[data-qty]')) other.setAttribute('aria-pressed',String(option===other));
    draw();
  };
  const api=apiClient(origin,panel,()=>token);
  function adopt(s) { cloud=s;lastSave=clock(s.savedAt ?? s.serverTime); lastSnapshotAt=performance.now(); }
  function showState() {
    if (!cloud) return settle(guest,Date.now());
    const at=cloud.serverTime+Math.max(0,Math.floor(performance.now()-lastSnapshotAt));
    let s=settle(cloud.state,at);
    for (const action of [pending?.action,buffered]) {
      if (!action) continue;
      try { s=apply(s,action,at); }
      catch { break; } // The server reconciles stale purchases from another session.
    }
    return s;
  }
  const rows=new Map(upgrades.map(u=>[u.id,root.querySelector('[data-buy="'+u.id+'"]').closest('.item')]));
  function saveStatus() {
    const state=el('save-state');
    let label=cloud?'Autosave: serves every 5s, idle ~1m':'Browser autosave';
    if (lastSave) label+=' · Last save '+lastSave;
    if (!cloud && !storage) label='Storage unavailable';
    if (cloud && buffered) label=buffered.steps.some(a=>a.kind==='buy')?'Upgrades queued':'Unsaved serves · Autosave every 5s';
    if (cloud && pending) label=saveFailed?'Save pending · Retrying':'Save queued';
    if (inFlight) label='Saving…';
    if (state.textContent!==label) state.textContent=label;
    el('save-now').disabled=inFlight;
  }
  el('save-now').onclick=async()=>{
    if (inFlight) return;
    if (!cloud) {
      guest=settle(guest,Date.now());
      saveGuest();
      if (storage) say('Saved in this browser.');
    } else if (pending || buffered) {
      if (await flush() && (!buffered || await flush()) && !buffered && !pending && cloud) say('Saved to your account.');
    } else if (rates(cloud.state).passive && showState().settled-cloud.savedAt>=15000) {
      if (await flush({kind:'claim'})) say('Passive fries saved to your account.');
    } else say('Up to date. Passive fries accrue from the last save.');
    draw();
  };
  // The rolling display never feeds the economy or the save payload.
  const recent=[], reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let expiry, baseRate=0, pulse, side=1;
  function updateRate() {
    clearTimeout(expiry);
    const now=performance.now();
    while(recent.length && recent[0].until<=now) recent.shift();
    const active=recent.reduce((sum,serve)=>sum+serve.amount,0);
    el('manual').textContent=fmt(active);
    el('live-rate').textContent=fmt(baseRate+active);
    if (recent.length) expiry=setTimeout(updateRate,Math.max(1,Math.ceil(recent[0].until-now)));
  }
  function resetRate() {
    recent.length=0;
    clearTimeout(expiry);
    pulse?.cancel();
    for(const pop of root.querySelectorAll('.fry-pop')) pop.remove();
  }
  function celebrate(amount) {
    recent.push({amount,until:performance.now()+1000});
    if (reduceMotion.matches) return;
    const button=el('serve'), art=button.querySelector('.ff-mascot');
    pulse?.cancel();
    pulse=art.animate([
      {transform:'scale(1.055,.91)'},
      {transform:'translateY(-5px) scale(.97,1.055)',offset:.46},
      {transform:'none'}
    ],{duration:210,easing:'ease-out'});
    const pop=document.createElement('span');
    pop.className='fry-pop';
    pop.setAttribute('aria-hidden','true');
    pop.textContent='+'+fmt(amount);
    side=-side;
    pop.style[side<0?'left':'right']='0';
    if (button.querySelectorAll('.fry-pop').length>=6) button.querySelector('.fry-pop').remove();
    button.append(pop);
    const lift=pop.animate([
      {transform:'scale(.8)',opacity:.7},
      {transform:'translateY(-12px) scale(1.08)',opacity:1,offset:.23},
      {transform:'translate('+side*15+'px,-62px)',opacity:0}
    ],{duration:610,easing:'ease-out'});
    lift.onfinish=lift.oncancel=()=>pop.remove();
  }
  // Balance changes each tap. Only rewrite item descriptions when a level or quantity changes.
  const rendered=new Map();
  function draw() {
    saveStatus();
    const s=showState(), production=rates(s);
    el('balance').textContent=fmt(s.balance); el('tap').textContent='+'+production.tap;
    baseRate=production.passive;updateRate();
    el('passive').textContent=fmt(production.passive); el('lifetime').textContent=fmt(s.lifetime);
    const label=cloud?(sandbox?'Local test kitchen':cloud.displayName || 'My account'):panel && canLink?.()?'Link Twitch':'Guest kitchen';
    if(el('account').textContent!==label) el('account').textContent=label;
    el('bonus').textContent='Kitchen bonus +'+kitchenBonus(s)+'%';
    let finished=0;
    const levelsKey=upgrades.map(u=>s.levels[u.id]||0).join(',');
    for (const u of upgrades) {
      const level=s.levels[u.id]||0, {count,cost}=quote(u,level,BigInt(s.balance),quantity), locked=u.prerequisite && !s.levels[u.prerequisite];
      const b=root.querySelector('[data-buy="'+u.id+'"]');
      const disabled=!!locked || level>=u.max || BigInt(s.balance)<cost;
      if (b.disabled!==disabled) b.disabled=disabled;
      if (level>=u.max) finished++;
      const key=levelsKey+'|'+quantity+'|'+count;
      if (rendered.get(u.id)===key) continue;
      rendered.set(u.id,key);
      b.textContent=locked?'Get '+upgrades.find(v=>v.id===u.prerequisite).name:level>=u.max?'Max level':(quantity!==1?'×'+count+' · ':'')+fmt(cost)+' fries';
      b.title=u.description; b.setAttribute('aria-label','Buy '+u.name+' · '+b.textContent);
      const row=rows.get(u.id);
      const maxed=level>=u.max;
      const destination=maxed?el('shelf'):root.querySelector('.shop-list');
      if (row.parentElement!==destination) {
        const following=upgrades.slice(upgrades.indexOf(u)+1).map(v=>rows.get(v.id)).find(r=>r.parentElement===destination);
        destination.insertBefore(row,following||null);
      }
      el('level-'+u.id).textContent=' · Lv '+level+'/'+u.max;
      const hint=row.querySelector('.next-bonus');
      const nextLevel=Math.min(level+5-level%5,u.max);
      hint.textContent=maxed?'Mastered':locked?'':'Lv '+nextLevel+' gives +'+(nextLevel===u.max?20:5)+'% kitchen bonus';
      if (maxed) row.querySelector('.item-copy p').firstChild.textContent='Maxed';
      if (!maxed) {
        const next=rates({...s,levels:{...s.levels,[u.id]:level+count}});
        const effect=[];
        if(next.tap>production.tap) effect.push('+'+(next.tap-production.tap)+' per serve');
        if(next.passive>production.passive) effect.push('+'+(next.passive-production.passive)+'/sec');
        row.querySelector('.item-copy p').firstChild.textContent=effect.join(' · ');
      }
    }
    if (!finished && el('collection').open) el('collection').close();
    el('completed').hidden=!finished;
    const title='Maxed out ('+finished+'/'+upgrades.length+')';
    if (el('completed-title').textContent!==title) el('completed-title').textContent=title;
    if (!panel) {
      const next=achievements.find(a=>BigInt(s.lifetime)<BigInt(a.at));
      el('target').textContent=next ? next.name+' / '+fmt(BigInt(next.at)-BigInt(s.lifetime))+' to go' : 'All milestones earned!';
      el('track').value=next ? Number(BigInt(s.lifetime)*10000n/BigInt(next.at))/100 : 100;
    }
    for (const node of root.querySelectorAll('[data-at]')) {
      const earned=BigInt(s.lifetime)>=BigInt(node.dataset.at);
      if (node.dataset.earned===String(earned)) continue;
      node.dataset.earned=String(earned);
      node.classList.toggle('earned',earned);
      node.querySelector('small').textContent=earned?'· Earned':'· '+fmt(node.dataset.at)+(node.dataset.at==='1'?' fry':' fries');
    }
  }
  function practice(message) {
    resetRate();
    if (!panel && location.hostname==='www.crunchyfryx.com') {
      root.replaceChildren();
      location.replace('/play/');
      return;
    }
    clearTimeout(purchaseTimer);purchaseDue=0;
    lastSave=storage && guest.lifetime!=='0'?clock(guest.settled):'';epoch++; cloud=null; token=null; pending=null; buffered=0; inFlight=false; polling=false;
    say(message); draw(); accountDetails();
  }
  function remember() {
    if (!cloud) return;
    try {
      const key='fries.pending.'+cloud.player;
      if (pending || buffered) sessionStorage.setItem(key,JSON.stringify({pending,buffered,pendingSince}));
      else sessionStorage.removeItem(key);
    } catch { /* Current-tab retries still work with storage disabled. */ }
  }
  async function loadPlayer() {
    const generation=epoch;
    if (polling || pending || buffered || inFlight) return;
    polling=true;
    try {
      const s=await api('/player');
      if (generation!==epoch || pending || buffered || inFlight || cloud && cloud.revision>s.revision) return;
      const first=!cloud;
      if (first) resetRate();
      adopt(s);
      if (first) {
        try {
          const saved=JSON.parse(sessionStorage.getItem('fries.pending.'+s.player)||'null');
          pendingSince=saved?.pendingSince||0;
          pending=saved?.pending?.action && Date.now()-pendingSince<3600000 ? saved.pending : null;
          const old=saved?.buffered;
          buffered=Number.isInteger(old) && old>0 && old<=rules.maxBatch ? {kind:'batch',steps:[{kind:'serve',count:old}]} :
            old?.kind==='batch' && Array.isArray(old.steps) && old.steps.length<=rules.maxSteps && old.steps.every(a=>a && ['serve','buy'].includes(a.kind) && Number.isInteger(a.count) && a.count>0 && a.count<=100) ? old : null;
        } catch {pending=null;buffered=0;}
        say(sandbox?'Local test account':'');
        if (pending || buffered) void flush();
        else if (s.claimDue) {
          lastClaim=Date.now();
          await flush({kind:'claim'});
        }
      }
      draw(); if (first) {accountDetails();if (connected) void basket();}
    } catch(e) {
      if (generation!==epoch) return;
      if (panel && [401,403].includes(e.status)) return practice(e.status===403?'Private test only. Playing locally.':'Token expired. Playing locally until Twitch reconnects.');
      if ((cloud || !panel && location.hostname==='www.crunchyfryx.com') && [401,403].includes(e.status)) practice('Session ended. Local practice is open. Reconnect to return to your cloud kitchen.');
      else if (cloud || panel && token) say('Cloud connection interrupted. Retrying.');
    } finally {if (generation===epoch) polling=false;}
  }
  function command(action) {return {id:crypto.randomUUID(),revision:cloud.revision,action};}
  async function flush(action) {
    if (!cloud || inFlight) return false;
    if (!pending) {
      if (!action && !buffered) return true;
      pending=command(action || buffered);
      pendingSince=Date.now();
      if (!action) {buffered=null;clearTimeout(purchaseTimer);purchaseDue=0;}
      remember();
    }
    inFlight=true;saveFailed=false;saveStatus();
    const generation=epoch, sent=pending;
    try {
      const reply=await api('/game/actions',sent);
      if (generation!==epoch) return false;
      adopt(reply); pending=null; remember(); const item=sent.action.kind==='buy' && upgrades.find(u=>u.id===sent.action.item);
      say(item ? item.name+' · Level '+reply.state.levels[item.id]+(reply.state.levels[item.id]===item.max?' · Maxed out!':'') : ''); return true;
    } catch(e) {
      if (generation!==epoch) return false;
      if (e.status===401 || e.status===403) {remember();practice('Session ended. Reconnect to resume your cloud kitchen.');return false;}
      if ([400,409,422,429].includes(e.status)) {
        const reply=await api('/player').catch(()=>null);
        if (generation!==epoch) return false;
        if (reply) adopt(reply);
        pending=null;
        // Atomic rejection leaves every serve uncredited. Keep those taps, but
        // never substitute a more expensive level for one the player selected.
        if (e.status===422 && sent.action.kind==='batch') {
          const count=serves(sent.action.steps);
          if (count) {
            pending=command({kind:'serve',count});
            pendingSince=Date.now();
          }
        }
        remember();
        if ([409,429].includes(e.status) && ['serve','batch'].includes(sent.action.kind) && Date.now()-pendingSince<3600000) {
          // Keep the original id. A prior success is still recognized by the receipt ledger.
          pending={...sent,revision:reply?.revision ?? sent.revision};saveFailed=true;remember();
        }
        say(e.status===409?'Your other session updated this kitchen. Balance refreshed.':
          e.status===429?(pending?'Saving this batch again in a few seconds.':'Please wait a moment before trying again.'):'Purchase or action declined. Check your balance and unlocks.');
      } else {saveFailed=true;say('Connection interrupted. Your queued batch will retry with the same receipt.');}
      return false;
    } finally {
      if (generation===epoch) {
        inFlight=false;draw();
        if (cloud && !pending && buffered && (document.hidden || purchaseDue && Date.now()>=purchaseDue)) void flush();
      }
    }
  }
  el('serve').onclick=()=>{
    const amount=rates(showState()).tap;
    if (cloud) {
      if (!queue({kind:'serve',count:1})) {say('This batch is full. Waiting for the kitchen to save.');return;}
    } else {guest=apply(guest,{kind:'serve',count:1},Date.now());saveGuest();}
    celebrate(amount);
    draw();
  };
  for (const b of root.querySelectorAll('[data-buy]')) b.onclick=()=>{
    const item=b.dataset.buy, u=upgrades.find(v=>v.id===item);
    const state=showState(), level=state.levels[item]||0;
    const {count,cost}=quote(u,level,BigInt(state.balance),quantity);
    if (!count || BigInt(state.balance)<cost) return;
    const step={kind:'buy',item,level,count};
    if (cloud) {
      if (!queue(step)) {say('Let this batch finish saving.');return;}
    } else {
      guest=apply(guest,{kind:'batch',steps:[step]},Date.now());
      saveGuest();
    }
    draw();
    const row=rows.get(item);
    const maxed=level+count===u.max;
    const target=maxed?el('completed-title'):row;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      target.animate([{backgroundColor:'#ffe2a1'},{backgroundColor:'transparent'}],{duration:420});
    }
    if (maxed) say(u.name+' maxed out! Your kitchen bonus went up.');
  };
  function button(text,fn,target='account-actions') {const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;el(target).append(b);}
  function accountDetails() {
    el('signin').hidden=el('save-note').hidden=!!cloud || panel || !enabled;
    const box=el('account-box');el('account-actions').replaceChildren();el('delete-actions').replaceChildren();
    el('account-info').textContent=cloud?'Signed in with Twitch. Your progress saves automatically across devices.':
      'Practice saves on this device. Linking opens a separate cloud kitchen and keeps your practice here.';
    if (panel && cloud && location.hostname==='127.0.0.1' && location.search==='?demo=1') el('account-info').textContent='Simulated Twitch login. Progress saves to your local test database.';
    if (sandbox && cloud) el('account-info').textContent='This save uses the development database. Twitch is disconnected.';
    if (sandbox && !cloud) el('account-info').textContent='Practice saves in this browser. The local test kitchen uses the shared development database. Twitch is disconnected.';
    if (cloud && !panel) button('Sign out',async()=>{try{if ((pending || buffered) && (!await flush() || buffered || pending)) return;await api('/auth/logout',{});practice('Signed out · local practice resumed.');}catch{say('Sign-out failed. Try again.');}});
    if (!cloud && panel && canLink?.()) button('Share Twitch identity',link);

    if (!cloud && !panel && sandbox) button('Open local test kitchen',async()=>{
      try {const res=await fetch('/__dev/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if (!res.ok) throw Error();await loadPlayer();}
      catch {say('Local test kitchen unavailable.');}
    });
    if (!cloud && !panel && !enabled && !sandbox) el('account-info').textContent+=' Twitch sign-in is currently unavailable.';
    if (cloud && !panel) button(sandbox?'Delete local test kitchen':'Delete game data',async()=>{
      if (!window.confirm('Permanently delete your Fry Factory save and ranking on all devices? This cannot be undone. Your Twitch account will stay intact.')) return;
      try {await api('/account/delete',{confirm:'delete my factory'});practice('Game data deleted.');}
      catch {say('Deletion failed. Please retry.');}
    },'delete-actions');
    if (box.hidden) return;
    el('account').setAttribute('aria-expanded','true');
  }
  el('account').setAttribute('aria-expanded','false');
  el('account').onclick=()=>{
    const box=el('account-box');box.hidden=!box.hidden;
    el('account').setAttribute('aria-expanded',String(!box.hidden));
    accountDetails();if (!box.hidden) {box.scrollIntoView({block:'nearest'});box.tabIndex=-1;box.focus({preventScroll:true});}
  };
  async function basket() {
    if (communityBusy || document.hidden || panel && !cloud) return;
    const generation=epoch;
    communityBusy=true;
    try {
      const data=await api('/community');
      if(generation!==epoch) return;
      el('goal-text').textContent=fmt(data.total)+' of '+fmt(data.goal)+' community fries';
      el('goal').value=Number(BigInt(data.total)*100n/BigInt(data.goal));
      el('event').textContent=[data.stream==='online'?'Crunchy is live':'',data.event?data.event.name+' · until '+new Date(data.event.finish).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):''].filter(Boolean).join(' · ');
      const entries=data.leaders.map(row=>{const li=document.createElement('li');li.textContent=(cloud?.player===row.player && cloud.displayName || row.player)+' · '+fmt(row.score);return li;});
      if (!entries.length) {const li=document.createElement('li');li.textContent='First batch is up for grabs.';entries.push(li);}
      el('leaders').replaceChildren(...entries);
    } catch {el('goal-text').textContent='Community basket unavailable. Your kitchen is still open.';}
    finally {communityBusy=false;}
  }
  function settlePractice() {
    if (cloud || !rates(guest).passive) return;
    const before=guest.lifetime;
    guest=settle(guest,Date.now());
    if (guest.lifetime!==before) {
      saveGuest();
      if (storage && !el('message').textContent) say('Welcome back! Your kitchen made '+fmt(BigInt(guest.lifetime)-BigInt(before))+' fries while you were away.');
    }
  }
  settlePractice();
  setInterval(()=>{if (!document.hidden) draw();},500);
  setInterval(()=>{if (cloud && (pending || buffered && Date.now()>=purchaseDue)) void flush();},5000);
  setInterval(()=>{
    if (document.hidden || !cloud && !(panel && token)) return;
    if (cloud && !pending && !buffered && rates(cloud.state).passive && showState().settled-cloud.savedAt>=60000 && Date.now()-lastClaim>=15000) {
      lastClaim=Date.now();void flush({kind:'claim'});
    } else void loadPlayer();
  },15000);
  let connected=panel && !offline;
  if (!offline) setInterval(()=>{if(connected) void basket();},30000);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) {if(cloud) void flush();else {guest=settle(guest,Date.now());saveGuest();}} else {if (connected) void basket();if(cloud) void loadPlayer();else settlePractice();draw();}});
  draw();accountDetails();
  if (!panel) {
    el("basket-title").hidden=el("goal-text").hidden=el("goal").hidden=el("leaders").parentElement.hidden=true;
  } else if (offline) {
    el('goal-text').textContent='Offline practice · community scores are available in connected play.';
    el('goal').hidden=true;
    el('leaders').parentElement.hidden=true;
  } else void basket();
  return { practice, async connect() {
    if (privateWeb) {
      connected=true;
      await loadPlayer();
      if (!cloud) {
        loading.textContent='Could not load your save. ';
        const retry=document.createElement('a');
        retry.href='/play/';
        retry.textContent='Try again';
        loading.append(retry);
        return;
      }
      el('basket-title').hidden=el('goal-text').hidden=el('goal').hidden=el('leaders').parentElement.hidden=false;
      loading.remove();
      root.hidden=identity.hidden=false;
      return;
    }
    try {const caps=await api('/capabilities');enabled=caps.oauth;sandbox=caps.sandbox;
      connected=!!(enabled || sandbox);
      if (connected) {
        el('basket-title').hidden=el('goal-text').hidden=el('goal').hidden=el('leaders').parentElement.hidden=false;
        await loadPlayer();
        if (!cloud) void basket();
      }
      accountDetails();
      if (new URLSearchParams(location.search).get('signin')==='cancelled') say('Sign-in cancelled. Your guest kitchen is still here.');}
    catch (e) { if ([401,403].includes(e.status)) return practice('Sign in required.'); say('Local practice · cloud services unavailable.'); }
  }, async authorized(newToken) {
    if (!newToken) {remember();el('goal-text').textContent='Share your identity for community progress.';el('leaders').replaceChildren();el('goal').value=0;el('event').textContent='';practice('Local practice · share identity for cloud play.');return;}
    // A refreshed Helper token can belong to a different viewer. Resolve it before using a saved outbox.
    if (cloud && newToken===token) return;
    say('Connecting to your Twitch save.');
    remember();
    clearTimeout(purchaseTimer);purchaseDue=0;
    resetRate();lastSave='';epoch++;pending=null;buffered=0;inFlight=false;polling=false;cloud=null;token=newToken;
    draw();accountDetails();
    await loadPlayer();
    draw();
  }};
}
