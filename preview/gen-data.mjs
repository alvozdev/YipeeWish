// Builds preview/data.json: trimmed English content + sticker list for the preview bundle.
import fs from 'node:fs';
const dir = 'content/en/occasions';
const occ = {};
for (const f of fs.readdirSync(dir)) {
  const j = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
  occ[j.slug] = { name: j.name, headlines: j.headlines, sublines: j.sublines, intro: j.intro?.[0] ?? '', messages: j.messages.slice(0, 30) };
}
const stickers = fs.readdirSync('public/stickers').filter((f) => f.endsWith('.svg') && f !== 'white-flower.svg').map((f) => f.slice(0, -4)).sort();
fs.writeFileSync('preview/data.json', JSON.stringify({ occ, stickers }));
console.log(Object.keys(occ).length, 'occasions,', stickers.length, 'stickers');
