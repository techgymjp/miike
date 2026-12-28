// ストア用の画像（20言語）を、実際のゲームを動かして撮る。
// 使い方：python3 -m http.server 8123 を動かしてから  node scripts/store/shots.cjs [言語...]（Playwright が必要）
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../docs/store/play'), URL = 'http://localhost:8123/?test=1&lang=';
const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'icon-512.png')).toString('base64');
const LINE = { ja: '見えないカゴを、針だけで止める', en: 'Stop the cage you cannot see' }; // ほかの言語は、ゲーム内の「何をするゲームか」の文を使う
const CODE = { ja: 'ja-JP', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', it: 'it-IT', ko: 'ko-KR', 'zh-Hant': 'zh-TW', id: 'id', ru: 'ru-RU', vi: 'vi', tr: 'tr-TR', th: 'th', ar: 'ar', hi: 'hi-IN', bn: 'bn-BD', ur: 'ur', sw: 'sw', ta: 'ta-IN' };
const want = process.argv.slice(2), list = Object.entries(CODE).filter(([l]) => !want.length || want.includes(l));
(async () => {
  const b = await chromium.launch();
  await Promise.all(list.map(async ([lang, code]) => {
    const dir = path.join(OUT, code, 'screenshots'); fs.mkdirSync(dir, { recursive: true });
    const open = async (o, days) => {
      const p = await (await b.newContext({ ...o, locale: code })).newPage();
      await p.addInitScript(d => { localStorage.setItem('makiage.taught', '3'); localStorage.setItem('makiage.intro2', '1'); localStorage.setItem('makiage.lite', '0'); if (d) localStorage.setItem('makiage.days', d); }, days);
      await p.goto(URL + lang); await p.waitForSelector('#start:not(:disabled)'); return p;
    };
    const p = await open({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const mode = m => p.waitForFunction(m => __game.mode === m, m, { timeout: 90000 });
    // 撮る時だけ、画面の細かさいっぱいで描く
    const shot = async n => {
      await p.evaluate(() => { __game.ratio = 3; return new Promise(ok => { let k = 0; const f = () => ++k > 3 ? ok() : requestAnimationFrame(f); f(); }); });
      await p.screenshot({ path: path.join(dir, n + '.jpg'), type: 'jpeg', quality: 90 }); await p.evaluate(() => { __game.ratio = .4; });
    };
    const ride = async (s, v) => { await mode('run'); await p.evaluate(([s, v]) => { const m = __game.sim; m.s = s; m.v = v; m.moved = true; }, [s, v]); };
    // 止まる位置を決めて結果まで進める。撮影中に安全装置や位置直しへ移っていたら、運転に戻るのを待つ
    const finish = async gap => { await mode('run'); await p.evaluate(g => { __game.elapsed = 15.2 + g * 40; const m = __game.sim; m.safety = m.fixing = false; m.dir = 1; m.moved = true; m.still = 0; m.air = m.p1 = 1; m.s = m.goal - g; m.v = .02; }, gap); await mode('result'); };
    await p.waitForTimeout(400); await shot('6-title');
    await p.click('#start'); await mode('bow'); await p.click('#bow'); await ride(150, 24);
    await p.waitForTimeout(700); await shot('1-dial');
    await finish(.012); await p.waitForTimeout(900); await shot('2-result');
    await p.click('#next'); await ride(196, 27);
    const r = await p.locator('#slot').boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2, r.y + r.height - 6);
    await p.waitForTimeout(250); await shot('3-brake'); await p.mouse.up();
    await finish(.062); await p.waitForTimeout(500); await p.evaluate(() => { __game.runs = 5; }); await p.click('#next'); await mode('tea'); await p.waitForTimeout(700); await shot('4-tea');
    await p.click('#home'); await p.click('#daily'); await mode('run'); await finish(.021); await p.waitForTimeout(900); await shot('5-daily');
    await p.click('#soloHome'); await p.evaluate(() => { localStorage.removeItem('makiage.intro2'); }); await p.click('#start'); await p.waitForSelector('#introGo:visible'); await p.waitForTimeout(4900);
    await p.screenshot({ path: path.join(dir, '7-howto.jpg'), type: 'jpeg', quality: 90 });
    // フィーチャーグラフィック：機械室の画面に題名を重ねる
    const f = await open({ viewport: { width: 1024, height: 500 } }, 3);
    await f.waitForTimeout(500);
    await f.evaluate(() => { __game.ratio = 2; }); await f.waitForTimeout(300);
    const bg = 'data:image/png;base64,' + (await f.locator('#view').evaluate(c => new Promise(ok => requestAnimationFrame(() => { __game.renderer.domElement.toBlob(x => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(x); }); }))));
    const t = await f.evaluate(async l => { const d = (await import('./js/i18n.js')).dict(l); return [d.title, d.intro, document.documentElement.dir]; }, lang), title = t[0], line = LINE[lang] || t[1];
    await f.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:1024px;height:500px;background:#1c1310 url(${bg}) center/cover;font-family:"Noto Serif JP","Hiragino Mincho ProN",Georgia,serif;color:#f3e6c8}div{height:500px;padding:0 90px;display:flex;align-items:center;gap:46px;background:linear-gradient(90deg,#1c1310ee,#1c1310b0)}img{width:230px;border-radius:46px;box-shadow:0 8px 30px #000}section{flex:1;min-width:0;word-break:${lang === "ko" ? "keep-all" : "normal"}}h1{font-size:76px;line-height:1.2;text-wrap:balance}p{font-size:30px;line-height:1.4;text-wrap:balance;margin-top:16px;font-weight:700;color:#ffd98a}</style><div dir="${t[2] || 'ltr'}"><img src="${icon}"><section><h1>${title}</h1><p>${line}</p></section></div>`);
    await f.evaluate(() => { const h = document.querySelector('h1'); let s = 76; while (s > 40 && h.offsetHeight > s * 1.3) h.style.fontSize = --s + 'px'; }); // 題名は1行に収める
    await f.waitForTimeout(300); await f.screenshot({ path: path.join(OUT, code, 'feature-graphic.png') });
  }));
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
