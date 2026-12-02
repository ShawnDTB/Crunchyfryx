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

async function animateTabIcon() {
  const icon = document.querySelector('link[rel="icon"]');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!icon || !motion.matches) return;
  if (location.protocol === 'file:' && !icon.dataset.frames.startsWith('data:')) return;

  const still = icon.href;
  const strip = new Image();
  strip.src = icon.dataset.frames;
  try {
    await strip.decode();
  } catch {
    return;
  }

  const size = strip.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return;
  const frames = [];
  for (let x = 0; x < strip.naturalWidth; x += size) {
    context.clearRect(0, 0, size, size);
    context.drawImage(strip, x, 0, size, size, 0, 0, size, size);
    frames.push(canvas.toDataURL());
  }

  // Match the menu emote's two spins at 80 ms per frame.
  const started = performance.now();
  function draw() {
    const step = Math.floor((performance.now() - started) / 80);
    if (document.hidden || !motion.matches || step >= frames.length * 2) {
      icon.href = still;
      return;
    }
    icon.href = frames[step % frames.length];
    setTimeout(draw, 80 - ((performance.now() - started) % 80));
  }
  draw();
}

animateTabIcon();

