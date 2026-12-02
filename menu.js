const screen = document.querySelector('.screen');
const mount = document.getElementById('twitch-player');
const cover = document.querySelector('.stream-cover');
const offlineSticker = cover.querySelector('.offline-sticker');
const action = cover.querySelector('.cover-action');
const state = document.getElementById('stream-state');
let sdk;
let player;
let revision = 0;

function drawScreen(mode) {
  const showPlayer = mode === 'online' || mode === 'ready';
  const offline = mode === 'offline';
  mount.inert = !showPlayer;
  cover.hidden = showPlayer;
  offlineSticker.hidden = !offline;
  action.textContent = offline ? 'Watch the clips' : 'Watch on Twitch';
  cover.href = offline ? '#clips' : 'https://www.twitch.tv/crunchyfryx';
  state.textContent = offline ? 'Crunchy is offline' : mode === 'online' ? 'Crunchy is live' : 'crunchyfryx';
}

function loadTwitch() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://player.twitch.tv/js/embed/v1.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

async function resizePlayer() {
  const request = ++revision;
  if (screen.clientWidth < 400 || screen.clientHeight < 300) {
    mount.replaceChildren();
    player = null;
    drawScreen('fallback');
    return;
  }
  if (player) return;
  try {
    sdk ??= loadTwitch();
    await sdk;
    if (revision !== request) return;
    const current = new Twitch.Player(mount.id, {
      channel: 'crunchyfryx', parent: [location.hostname],
      width: '100%', height: '100%', autoplay: false, muted: true
    });
    player = current;
    let reported = false;
    current.addEventListener(Twitch.Player.READY, () => {
      if (current === player && !reported) drawScreen('ready');
    });
    for (const [event, mode] of [[Twitch.Player.ONLINE, 'online'], [Twitch.Player.OFFLINE, 'offline']]) {
      current.addEventListener(event, () => {
        if (current !== player) return;
        reported = true;
        drawScreen(mode);
      });
    }
    const frame = mount.querySelector('iframe');
    if (frame) frame.title = 'Crunchyfryx Twitch stream';
  } catch {
    if (revision === request) drawScreen('fallback');
  }
}

if (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname)) {
  new ResizeObserver(resizePlayer).observe(screen);
}

document.querySelectorAll('.still img').forEach(image => {
  const hideBrokenImage = () => { image.hidden = true; };
  image.addEventListener('error', hideBrokenImage);
  if (image.complete && !image.naturalWidth) hideBrokenImage();
});

