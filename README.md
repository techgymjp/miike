# 炭鉱の巻揚機（仮）

見えないカゴを、深度計の針だけを頼りに地下264mでぴたりと止める、縦画面の3Dゲーム。段階5（Androidアプリ化）。（今日の一往復、軽い表示、6回の1日、顔なじみの6人、共有の画像、人数の重さ、2台のつり合い、上下同時の扉、位置直し）。

遊ぶ：https://techgymjp.github.io/miike/ （mainブランチの直下をGitHub Pagesで公開。ビルド不要）

## 手ざわりの調整

`js/tuning.js` の1か所にまとめてある。加速、惰性、ブレーキの強さと遅れ（`brakeLag`）、扉が開くまでの間（`silence`・`doorWait`・`doorOpen`）など。人数の重さは `personMass`、つり合いの効きは `balance`、鈍さは `drumMass`。

## 初めての人に伝わる作り

- 最初に絵と3つの手順を出す。初日は一礼を飛ばす
- 深度計のオレンジの帯が、ブレーキをかけ始める目安。人数と深さから計算する（`js/sim.js` の `brakeBand`）。入ったのを見てから倒せば、どの人数でも行きすぎない
- はじめの3回は倒す瞬間も教える。1回で扉が開くのを3度できるまで、やることを出し続ける
- 結果に、早すぎたか遅すぎたかと、次の直し方を出す

## ファイル

| ファイル | 内容 |
|---|---|
| `js/tuning.js` | 調整する数値 |
| `js/sim.js` | カゴの動きの計算 |
| `js/room.js` | 機械室、巻胴、深度計 |
| `js/landing.js` | 扉、段差、歩いて出る人 |
| `js/people.js` | 働く人。顔なじみの6人の見た目と癖 |
| `js/body.js` | 人の体を作る部品（顔の形と絵、服のしわ、手）。写真は使わず、すべて計算で作る架空の顔 |
| `js/tea.js` | 交代の時間のお茶の場面 |
| `js/card.js` | 共有する画像 |
| `js/day.js` | 一礼とお茶、6人の言葉（20言語） |
| `js/daily.js` | 今日の一往復（日付から人数と深さを決める）と文言 |
| `js/time.js` | 運転にかかった秒数の文言 |
| `js/coach.js` | 初めての時の絵の説明、手ほどき、結果のひとこと（20言語） |
| `js/app-text.js` | 一時停止とアプリ版の文言（20言語） |
| `js/ads.js` | AdMobの広告（アプリ版だけ動く） |
| `scripts/build-web.js` | アプリに入れるファイルを `www/` に作る |
| `js/audio.js` | 音 |
| `js/i18n.js` | 20言語の文言と、シェアするURL |
| `test/check.mjs` | 動きと文言の点検（`node test/check.mjs`） |

## Android アプリ

構成は techgymjp/jet-fighter の `docs/ANDROID_PORTING.md` と同じ（Capacitor 8）。パッケージ名は `jp.techgym.miike`。

- 動作確認用のAPK（テスト広告）：https://github.com/techgymjp/miike/releases/tag/android-latest
- 直接：https://github.com/techgymjp/miike/releases/latest/download/miike.apk
- QRコード：`docs/apk-qr.png`

mainへpushすると、GitHub Actions がビルドして上のリリースを差し替える。Google Play へは techgymjp/play-publisher から出す。

**公開の前に、AdMobのIDを入れる。** アプリIDは `android/app/src/main/res/values/strings.xml` の `admob_app_id`、広告ユニット3つは `js/ads.js` の `production`。どれかがまだ入っていないと、本番のビルドは止まる（2026-12-28時点で、アプリIDとバナーは入力済み。残りはインタースティシャルとリワード）。確認用のAPKは、広告ユニットだけテスト用を使う。

| 広告 | 出す場面 |
|---|---|
| バナー | タイトル、遊び方、一時停止、結果 |
| 全画面 | 1日（6回の運転）の区切りだけ。お茶の画面から「もう1日」かタイトルへ進む時に、毎回出す。企画書の決まりで、移植の手順書より少なくしている（`js/main.js` の `AD_AT`） |
| リワード | 位置直しをした時か段差が10cmを超えた時に、その運転を同じ人数でやり直す。1日5回まで。「今日の一往復」では使えない |

運転中、止まってから扉が開くまで、運転と運転の間には、広告を出さない。

アプリには、隠している資料室と点検用の入口を入れない（`web-only` の印の部分を取り除く）。アイコンの元画像は `assets/` と `docs/store/play/icon-512.png`。

## 素材の出どころ

| 素材 | 出どころ |
|---|---|
| ベル、モーター、ブレーキの空気音、止め金、扉、足音、坑底の環境音 | すべて `js/audio.js` の計算で自作。外部の音素材は不使用 |
| BGM | このゲームのために作った曲。`js/music.js` の計算で音にしている。既存の曲（炭坑節を含む）は不使用 |
| 立体、模様、絵 | すべてコードで自作。写真や会社の印は不使用 |
| three.js r180（`vendor/`） | MITライセンス（`vendor/three.LICENSE`） |

## 決まり

- 運転中にカゴの位置や段差を画面に出さない。針と実際の深さは必ず一致させ、止まる位置を自動で直さない
- 落下、けが、火、爆発、崩落、トロッコの暴走を出さない。炭坑節を使わない
- 炭鉱は架空。実在の施設名を画面に出さない。ベルの回数はこのゲームの決まり

## 資料室の出典

**資料室は、地元の資料館などの確認が済むまで隠している。** 文章（`js/archive.js`、20言語）は公開サイトから外した。

戻し方：`git checkout e183c6f -- js/archive.js` で文章を戻し、確認の結果に合わせて20言語を直す。1つ目の断り書きも直す。最後に `index.html` の `id="lib"` のボタンから `hidden` を外す。

| 内容 | 出典 | 確認の状態 |
|---|---|---|
| 第二竪坑の完成年と用途、山の神の石祠 | [文化遺産オンライン](https://online.bunka.go.jp/heritages/detail/202499) | 検索結果の要約で一致 |
| 深さ約274mとする資料 | 観光案内などの検索結果 | 検索結果の要約で確認。264mはガイドブックの数値 |
| 深さ264m、定員、自重、巻胴、つるべ式、ブレーキ、合図、カネヒキさん | 万田坑施設ガイドブック（荒尾市教育委員会） | 企画書から転記。原本は未照合 |
| 1963年の事故の人数 | [The Japan Times](https://japantimes.co.jp/news/2013/11/09/national/memorial-marks-1963-mine-disaster) | 検索結果の要約で一致 |
| 三池争議の期間と1,278人 | [法政大学の資料](https://hosei.ecats-library.jp/da/repository/00008263/631hirai.pdf)、[古谷論文](https://osu.repo.nii.ac.jp/record/2000082/files/067_075_%E5%8F%A4%E8%B0%B7%E5%85%88%E7%94%9F.pdf) | 検索結果の要約で一致。組合の分裂は未照合 |
| 戦時中の動員と捕虜 | [Palmer, Asia-Pacific Journal](https://apjjf.org/2021/13/Palmer)、国土交通省の多言語解説 | 検索結果の要約で一致 |
| 2015年の世界遺産登録 | 文化庁、福岡県 | 検索結果の要約で一致 |
| 囚人労働、閉山の日付 | 企画書（ウィキペディア） | 未照合 |

## ライセンス

著作権はテックジム株式会社に帰属する。無断での複製・改変・再配布・公開・販売は禁止。受講生の学習目的の利用は認める（ストアでの公開や商用利用は不可）。詳しくは `LICENSE`。three.js は MIT ライセンス。
