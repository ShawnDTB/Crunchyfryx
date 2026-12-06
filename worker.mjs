const site = 'https://www.crunchyfryx.com';
const twitch = 'https://www.twitch.tv/crunchyfryx';
const shortcuts = new Map([
  ['/live', twitch],
  ['/twitch', twitch],
  ['/discord', 'https://discord.gg/5PJmgNfRHA'],
  ['/tiktok', 'https://www.tiktok.com/@crunchyfryx'],
  ['/instagram', 'https://www.instagram.com/crunchyfryxttv/'],
  ['/ig', 'https://www.instagram.com/crunchyfryxttv/'],
  ['/youtube', 'https://www.youtube.com/@crunchyfryx'],
  ['/yt', 'https://www.youtube.com/@crunchyfryx'],
  ['/clips', twitch + '/clips'],
  ['/vods', twitch + '/videos'],
  ['/throne', 'https://throne.com/crunchyfryx'],
  ['/wishlist', 'https://throne.com/crunchyfryx'],
  ['/socials', site + '/#links'],
  ['/game', site + '/play/'],
  ['/fries', site + '/play/']
]);

function development(status,headers) {
  const notice=status==='restricted' ? 'This Twitch account doesn’t have preview access yet.' :
    status==='cancelled' ? 'Sign-in cancelled. You can try again anytime.' :
    'The game is in private testing. Sign in to check your access.';
  return new Response(`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fry Factory · Crunchyfryx</title><link rel="icon" href="/assets/spinspud-icon.png"><link rel="stylesheet" href="/style.css">
<style>
.preview{max-width:60rem;margin:clamp(2rem,9vh,7rem) auto;background:#fae0eb;border:1.5px solid var(--ink);border-radius:1.2rem;overflow:hidden;box-shadow:5px 6px #ffbfd6}
.preview article{display:grid;grid-template-columns:1.45fr 1fr;align-items:center;padding:clamp(1.4rem,5vw,4rem);gap:2rem}
.preview h1{font-size:clamp(3rem,6vw,5rem);margin:.8rem 0}.preview p{max-width:26rem;margin:0 0 1.5rem}.preview img{width:100%;height:auto}.preview .actions{gap:1.2rem}.preview .textlink{color:var(--ink)}
@media(max-width:690px){.preview article{grid-template-columns:1fr;text-align:center;gap:.5rem}.preview img{grid-row:1;width:min(45vw,11rem);justify-self:center}.preview p{margin-inline:auto}.preview .actions,.preview .kicker{justify-content:center}.preview .actions{flex-direction:column}}
</style></head><body>
<header class="mast wrap">
<a class="wordmark" href="/#main" aria-label="Crunchyfryx home"><picture class="brand-picture"><source media="(prefers-reduced-motion: no-preference)" srcset="/assets/spinspud-menu.webp"><img class="brand-emote" src="/assets/spinspud-rest.webp" width="40" height="40" alt=""></picture>crunchyfryx<span class="wordstar" aria-hidden="true">✦</span></a>
<nav aria-label="Main"><a href="/#links">Socials</a><a href="/#clips">Clips</a><a href="/play/" aria-current="page">Play</a><a class="discord-mini" href="https://discord.gg/5PJmgNfRHA">Discord</a></nav>
</header>
<main class="wrap preview"><div class="checker"></div><article><div>
<div class="kicker"><span aria-hidden="true">&#10022;</span> Still in development</div>
<h1>Fry <em>Factory</em></h1><p>${notice}</p>
<div class="actions"><a class="button primary" href="/api/v1/auth/twitch"><svg class="twitch-icon" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.57 0 1.29 4.29v15.42h5.14V24l4.29-4.29h3.43L21.86 12V0H5.57Zm14.58 11.14-3.43 3.43h-3.43l-3 3v-3H6.86V1.71h13.29v9.43Zm-3.43-6.43H15v5.15h1.72V4.71Zm-4.72 0h-1.71v5.15H12V4.71Z"/></svg> Sign in with Twitch</a><a class="textlink" href="/">Back home</a></div>
</div><img src="/assets/fry-factory.webp" alt="" width="300" height="300"></article></main></body></html>`,{status:200,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.toLowerCase().replace(/\/+$/, '');
    const destination = shortcuts.get(path);
    if (destination) return Response.redirect(destination, 302);
    if (url.origin !== site) {
      return Response.redirect(site + url.pathname + url.search, 308);
    }
    // Only known public paths can reach the static host without a session check.
    if (['/', '/index.html', '/style.css', '/menu.js'].includes(url.pathname) ||
        /^\/assets\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(url.pathname)) {
      return env.ASSETS.fetch(request);
    }
    const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Vary':'Cookie'};
    if (!/^\/play(?:\/|$)/.test(url.pathname)) return new Response('Not found',{status:404,headers});
    const auth=await env.GAME.fetch(site+'/api/v1/private-access',{headers:{Cookie:request.headers.get('Cookie')||''}});
    if (auth.status!==204) {
      if (path!=='/play') return new Response('Not found',{status:404,headers});
      return development(url.searchParams.get('signin'),headers);
    }
    const asset=await env.ASSETS.fetch(request);
    const response=new Response(asset.body,asset);
    for (const [name,value] of Object.entries(headers)) response.headers.set(name,value);
    return response;
  }
};
