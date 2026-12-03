import { readFile, mkdir, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');
const toData = async (path, type) =>
  'data:' + type + ';base64,' + (await readFile(new URL(path, root))).toString('base64');

let html = await read('index.html');
const script = await read('menu.js');
let css = await read('style.css');
for (const match of css.matchAll(/url\('(assets\/[^']+\.woff2)'\)/g)) {
  css = css.replace(match[1], await toData(match[1], 'font/woff2'));
}
html = html.replace(/<link rel="stylesheet" href="style\.css[^"]*">/, () => '<style>' + css + '</style>');
html = html.replace(/<script src="menu\.js[^"]*" defer><\/script>/, '');
html = html.replace('</body>', () => '<script>' + script + '</script></body>');
for (const match of html.matchAll(/(src|srcset|href|data-frames)="(assets\/[^"]+\.(png|webp))"/g)) {
  html = html.replace(match[0], match[1] + '="' + await toData(match[2], 'image/' + match[3]) + '"');
}
const license = await read('assets/DM-Sans-LICENSE.txt');
html = html.replace('</html>', () => '<!-- Bundled font license\n' + license + '\n-->\n</html>');
await mkdir(new URL('review-output/', root), { recursive: true });
await writeFile(new URL('review-output/Crunchyfryx-Review.html', root), html);

