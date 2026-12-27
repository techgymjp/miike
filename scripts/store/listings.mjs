// 掲載文 docs/store/listings/<言語>.txt（1行目 題名、2行目 短い説明、空行、詳しい説明）を確かめ、listings.json にまとめる
import fs from 'node:fs';
const dir = new URL('../../docs/store/listings/', import.meta.url), only = process.argv.slice(2), out = {}, len = s => s.length;
let bad = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
  const code = f.slice(0, -4); if (only.length && !only.includes(code)) continue;
  const [title, short, gap, ...rest] = fs.readFileSync(new URL(f, dir), 'utf8').trimEnd().split('\n'), full = rest.join('\n'), n = [title, short, full].map(len);
  const ng = [n[0] > 30 && '題名が30字超', n[1] > 80 && '短い説明が80字超', n[2] > 4000 && '詳しい説明が4000字超', n[2] < 3000 && '詳しい説明が3000字未満', gap !== '' && '3行目が空行でない', /\p{Extended_Pictographic}/u.test(title + short + full) && '絵文字', /["“”]?\b(free|No\.? ?1|best game)\b/i.test(title + short) && '宣伝の言葉', !/264/.test(full) && '264がない'].filter(Boolean);
  console.log(code.padEnd(6), n.join(' / '), ng.length ? 'NG ' + ng.join('、') : 'OK'); if (ng.length) bad++;
  out[code] = { title, short, full };
}
if (!only.length && !bad) { fs.writeFileSync(new URL('listings.json', dir), JSON.stringify(out, null, 2) + '\n'); console.log(`listings.json を作りました（${Object.keys(out).length}言語）`); }
process.exit(bad ? 1 : 0);
