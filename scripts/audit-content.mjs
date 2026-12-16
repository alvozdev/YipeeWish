// Quality gate for content/<lang>/occasions/*.json (see docs/CONTENT_SCHEMA.md).
// Exits 1 on any error. Warnings do not fail the build.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'content';
const TONES = new Set(['heartfelt', 'funny', 'short', 'formal', 'religious', 'poetic']);
const RECIPIENTS = new Set(['mom', 'dad', 'wife', 'husband', 'girlfriend', 'boyfriend', 'friend', 'best-friend', 'sister', 'brother', 'grandma', 'grandpa', 'son', 'daughter', 'kid', 'coworker', 'boss', 'team', 'teacher']);
const EMOJI = /\p{Extended_Pictographic}/u;
const LINK = /(https?:\/\/|www\.|\S+@\S+\.\S+)/i;
const words = (s) => s.trim().split(/\s+/).length;

let errors = 0, warnings = 0, files = 0;
const err = (f, m) => { errors++; console.log(`ERROR ${f}: ${m}`); };
const warn = (f, m) => { warnings++; console.log(`warn  ${f}: ${m}`); };

for (const lang of fs.readdirSync(ROOT)) {
  const dir = path.join(ROOT, lang, 'occasions');
  if (!fs.existsSync(dir)) continue;
  const en = lang === 'en';
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    const f = `${lang}/${name}`;
    files++;
    let j;
    try { j = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')); } catch (e) { err(f, `invalid JSON: ${e.message}`); continue; }
    if (j.slug !== name.slice(0, -5)) err(f, 'slug does not match file name');
    for (const k of ['name', 'cardsTitle', 'metaTitle', 'metaDescription', 'writeTitle', 'writeMetaDescription']) if (!j[k]) err(f, `missing ${k}`);
    if ((j.metaTitle ?? '').length > 60) err(f, 'metaTitle over 60 characters');
    for (const k of ['metaDescription', 'writeMetaDescription', 'videoMetaDescription']) {
      const v = j[k];
      if (v == null) continue;
      if (en && (v.length < 140 || v.length > 160)) warn(f, `${k} is ${v.length} characters (140–160)`);
    }
    const hl = j.headlines ?? [], sl = j.sublines ?? [];
    if (hl.length < 6) err(f, 'fewer than 6 headlines');
    hl.forEach((h) => h.length > 28 && warn(f, `headline over 28: "${h}"`));
    sl.forEach((h) => h.length > 60 && warn(f, `subline over 60: "${h}"`));
    if ((j.intro ?? []).length < 2) err(f, 'intro needs 2 paragraphs');
    if ((j.faq ?? []).length < 4) err(f, 'fewer than 4 FAQ items');
    const msgs = j.messages ?? [];
    if (msgs.length < 12) err(f, 'fewer than 12 messages');
    let total = msgs.length;
    const all = [...msgs];
    for (const [rk, r] of Object.entries(j.recipients ?? {})) {
      if (!RECIPIENTS.has(rk)) err(f, `unknown recipient ${rk}`);
      if (!r.title || !r.intro) err(f, `recipient ${rk} missing title or intro`);
      if ((r.messages ?? []).length < 8) err(f, `recipient ${rk} has fewer than 8 messages`);
      total += (r.messages ?? []).length;
      all.push(...(r.messages ?? []));
    }
    if (total < 24) err(f, 'fewer than 24 messages in total');
    for (const m of all) {
      if (!TONES.has(m.tone)) err(f, `bad tone ${m.tone}`);
      if (EMOJI.test(m.t)) err(f, `emoji in message: ${m.t.slice(0, 40)}`);
    }
    const text = JSON.stringify(j);
    if (LINK.test(text)) err(f, 'link or email address in content');
    if (EMOJI.test(text)) err(f, 'emoji in content');
  }
}
console.log(`${files} files, ${errors} errors, ${warnings} warnings`);
process.exit(errors ? 1 : 0);
