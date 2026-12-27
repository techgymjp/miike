// Web のファイルを www/ にまとめる。アプリ用（Android）は --app を付ける。
// Web 版（GitHub Pages）は main の直下をそのまま公開するので、このビルドは使わない
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'), out = path.join(root, 'www');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = process.argv.includes('--app'), mode = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';

// 本番の広告は、AdMob の ID がそろうまで作れないようにする（テスト用の ID のまま公開しないため）
if (mode === 'production') {
  const id = read('android/app/src/main/res/values/strings.xml').match(/admob_app_id">([^<]*)/)?.[1] || '';
  if (!id || id.includes('3940256099942544')) { console.error('AdMob のアプリ ID がテスト用のままです。android/app/src/main/res/values/strings.xml と js/ads.js に本番の ID を入れてください'); process.exit(1); }
  const units = read('js/ads.js').match(/production: \{([\s\S]*?)\}/)?.[1] || '', none = ['interstitial', 'rewarded', 'banner'].filter(k => !new RegExp(`${k}: 'ca-app-pub-\\d+/\\d+'`).test(units));
  if (none.length) { console.error(`js/ads.js の production に、まだ入っていない広告ユニットがあります: ${none.join(', ')}`); process.exit(1); }
}
fs.rmSync(out, { recursive: true, force: true });
for (const item of ['index.html', 'style.css', 'icon.svg', 'js', 'vendor']) fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
fs.writeFileSync(path.join(out, 'js/ads-config.js'), `// ビルド時に生成\nwindow.AD_MODE = '${mode}';\n`);
const version = process.env.VERSION_CODE ? `v${process.env.VERSION_NAME || JSON.parse(read('package.json')).version} (build ${process.env.VERSION_CODE})` : 'dev';
fs.writeFileSync(path.join(out, 'js/build-info.js'), `// ビルド時に生成\nwindow.APP_VERSION = '${version}';\n`);

// アプリには、隠している資料室や点検用の入口を最初から入れない
if (app) {
  for (const [f, re] of [['index.html', /<!-- web-only -->[\s\S]*?<!-- \/web-only -->\n?/g], ['js/main.js', /\/\/ web-only:start[\s\S]*?\/\/ web-only:end\n|^\/\* @web-only \*\/.*\n/gm]]) {
    const file = path.join(out, f), before = fs.readFileSync(file, 'utf8'), after = before.replace(re, '');
    if (after === before || /web-only|__game|archive\.js|'lib/.test(after)) { console.error(`${f} から Web 版だけの部分を取り除けません`); process.exit(1); }
    fs.writeFileSync(file, after);
  }
}
console.log(`www/ を作りました（${app ? 'アプリ' : 'Web'}、広告: ${mode}、版: ${version}）`);
