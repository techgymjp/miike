// ストア用の画像（日英）を、実際のゲームを動かして撮る。
// 使い方：python3 -m http.server 8123 を動かしてから  node scripts/store/shots.cjs（Playwright が必要）
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../docs/store/play'), URL = 'http://localhost:8123/?test=1&lang=';
const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'icon-512.png')).toString('base64');
const TEXT = { ja: ['ja-JP', '炭鉱の巻揚機', '見えないカゴを、針だけで止める'], en: ['en-US', 'Coal Mine Elevator', 'Stop the cage you cannot see'] };
(async () => {
  const b = await chromium.launch();
  await Promise.all(Object.entries(TEXT).map(async ([lang, [code, title, line]]) => {
    const dir = path.join(OUT, code, 'screenshots'); fs.mkdirSync(dir, { recursive: true });
    const open = async (o, days) => {
      const p = await (await b.newContext({ ...o, locale: code })).newPage();
      await p.addInitScript(d => { localStorage.setItem('makiage.taught', '3'); localStorage.setItem('makiage.intro', '1'); localStorage.setItem('makiage.lite', '0'); if (d) localStorage.setItem('makiage.days', d); }, days);
      await p.goto(URL + lang); await p.waitForSelector('#start:not(:disabled)'); return p;
    };
    const p = await open({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const mode = m => p.waitForFunction(m => __game.mode === m, m, { timeout: 40000 });
    const shot = n => p.screenshot({ path: path.join(dir, n + '.jpg'), type: 'jpeg', quality: 90 });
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
    // フィーチャーグラフィック：機械室の画面に題名を重ねる
    const f = await open({ viewport: { width: 1024, height: 500 } }, 3);
    await f.waitForTimeout(500);
    const bg = 'data:image/png;base64,' + (await f.locator('#view').evaluate(c => new Promise(ok => requestAnimationFrame(() => { __game.renderer.domElement.toBlob(x => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(x); }); }))));
    await f.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:1024px;height:500px;background:#1c1310 url(${bg}) center/cover;font-family:"Noto Serif JP","Hiragino Mincho ProN",Georgia,serif;color:#f3e6c8}div{height:500px;padding:0 90px;display:flex;align-items:center;gap:46px;background:linear-gradient(90deg,#1c1310ee,#1c1310b0)}img{width:230px;border-radius:46px;box-shadow:0 8px 30px #000}h1{font-size:${lang === 'ja' ? 76 : 62}px;line-height:1.15}p{font-size:31px;margin-top:16px;font-weight:700;color:#ffd98a}</style><div><img src="${icon}"><section><h1>${title}</h1><p>${line}</p></section></div>`);
    await f.waitForTimeout(300); await f.screenshot({ path: path.join(OUT, code, 'feature-graphic.png') });
  }));
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
