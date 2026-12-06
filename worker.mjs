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
    return env.ASSETS.fetch(request);
  }
};
