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
        /^\/assets\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(url.pathname) && path!=='/assets/fry-factory.webp') {
      return env.ASSETS.fetch(request);
    }
    const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Vary':'Cookie'};
    if (!/^\/play(?:\/|$)/.test(url.pathname)) return new Response('Not found',{status:404,headers});
    const auth=await env.GAME.fetch(site+'/api/v1/private-access',{headers:{Cookie:request.headers.get('Cookie')||''}});
    if (auth.status!==204) {
      if (path!=='/play') return new Response('Not found',{status:404,headers});
      return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Private preview · Crunchyfryx</title><link rel="stylesheet" href="/style.css"><main class="wrap" style="text-align:center;padding:15vh 0"><img src="/assets/spinspud-rest.webp" width="70" alt=""><h2>Private preview</h2><p style="margin:1.5rem 0">Only the site owner can open this page.</p><a class="button primary" href="/api/v1/auth/twitch">Sign in with Twitch</a><p style="margin-top:2rem"><a href="/">Back to Crunchyfryx</a></p></main></html>`,{status:403,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
    }
    const asset=await env.ASSETS.fetch(request);
    const response=new Response(asset.body,asset);
    for (const [name,value] of Object.entries(headers)) response.headers.set(name,value);
    return response;
  }
};
