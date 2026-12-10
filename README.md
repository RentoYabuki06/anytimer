# anytimer

友人と競える筋トレ記録アプリ（PWA）。

- **ホーム**: その月にトレーニングした日のカレンダーと日数、総挙上量、今日のメニュー
- **記録**: 種目を選ぶと前回の重量・回数が入った状態で開く。同じ内容のセットはワンタップで追加
- **種目のバリエーション**: 種目を選ぶシートでは、スクワット（ハイバー・ローバー・フロント…）やカール（ダンベル・ハンマー・プリーチャー…）のように、同じ系統の種目をたたんで出す。タップで開き、前回やったバリエーションも表示する
- **種目の詳細**: 種目ごとの写真、やり方の解説、最重量・推定 1RM・ボリュームの推移と分析、これまでの履歴
- **成長**: 鍛えた部位を色で示す回せる人体模型、推定 1RM の推移、週ごとの総挙上量、トレーニングした日のカレンダー
- **ランキング**: グループ内で、推定 1RM の伸び率・継続・回数・総挙上量を比べる
- **オフライン対応**: 記録は端末に先に保存し、電波が戻ったときにサーバーへ送る

## 画面

<p align="center">
  <img src="docs/images/demo.gif" alt="ホーム、記録、成長、ランキングの順に操作するデモ" width="300">
</p>

ホームで月の記録を見て、記録タブでワンタップでセットを足し、成長タブで人体模型を回して推定 1RM の推移を見て、ランキングで友人と比べる流れ。

| ホーム | 記録 | 成長（鍛えた部位） | 成長（推移） | ランキング |
|---|---|---|---|---|
| <img src="docs/images/home.png" alt="ホーム: カレンダーと総挙上量、今日のメニュー"> | <img src="docs/images/log.png" alt="記録: 前回の内容とワンタップ追加のボタン"> | <img src="docs/images/growth-body.png" alt="成長: 鍛えた部位が赤く染まった人体模型"> | <img src="docs/images/growth-chart.png" alt="成長: 推定 1RM の推移と週ごとの総挙上量"> | <img src="docs/images/ranking.png" alt="ランキング: グループ内の順位"> |

画像はローカルモードにモックデータを入れて撮ったもの（ランキングの友人は架空）。

## 構成

<p align="center">
  <img src="docs/images/architecture.svg" alt="構成図: Cloudflare Workers がアプリを配信し、アプリは記録を端末内 DB に保存して Supabase と同期する。ランキングは Supabase から友人の集計を取得し、ログインは Supabase Auth 経由の Google ログイン" width="100%">
</p>

- 自分の記録は端末内 DB が正本で、ホーム・記録・成長の画面は端末内 DB だけを読む。だから圏外でも動く。
- サーバーと話すのは、同期（自分の行の送受信）、ランキング（グループの操作と友人の集計の取得）、ログインと表示名の設定。
- Supabase の接続先が未設定なら、図の破線の部分（Supabase と Google ログイン）を使わないローカルモードで動く。

| 層 | 採用 |
|---|---|
| フロント | React + Vite + TypeScript、Tailwind CSS、Recharts |
| PWA | vite-plugin-pwa |
| 端末内保存 | Dexie（IndexedDB） |
| 認証・DB | Supabase（Google ログイン、Postgres、RLS） |
| ホスティング | Cloudflare（Workers の静的配信） |

## 手元で動かす

```bash
npm install
npm run dev
```

`.env.local` がなければ**ローカルモード**で起動する。ログインなしで記録と成長の画面を試せる（記録はそのブラウザの中だけに保存され、ランキングは使えない）。

ローカルモードのランキングには、自分の端末の記録と架空の友人 4 人が並ぶ（モック表示）。

ローカルモードでは、設定のタブの「モックデータを入れる」で、今日までの 20 週間ぶんの記録を入れられる。自分で入力した記録は残り、「モックを消す」でモックの記録だけを消せる。

```bash
npm test        # 指標・同期・SQL（権限と集計）のテスト
npm run build   # 型チェックと本番ビルド
npm run lint
```

## 本番のセットアップ

### 1. Supabase

1. <https://supabase.com> でプロジェクトを作る（リージョンは Tokyo が近い）。
2. SQL Editor に [supabase/migrations/](supabase/migrations/) の SQL を、番号の順に 1 つずつ貼り付けて実行する（`0001_init.sql` → `0002_exercise_muscles.sql` → `0003_exercise_variations.sql`）。既に動いている環境では、新しい版のアプリを公開する前に `0003_exercise_variations.sql` を実行する（バリエーションの種目がサーバーに無いと、その種目のセットを送れない）。
3. Project Settings → API の **Project URL** と **anon public key** を控える。
4. `.env.example` を `.env.local` にコピーし、控えた 2 つの値を入れる。

### 2. Google ログイン

1. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトを作り、OAuth 同意画面を「外部」で設定する。
2. 認証情報 → OAuth クライアント ID を「ウェブ アプリケーション」で作る。
   - 承認済みのリダイレクト URI: `https://<プロジェクトの ref>.supabase.co/auth/v1/callback`
3. Supabase の Authentication → Providers → Google を有効にし、クライアント ID とシークレットを入れる。
4. Supabase の Authentication → URL Configuration を設定する。
   - Site URL: 本番の URL（`https://anytimer.rento-nky-1203.workers.dev`）
   - Redirect URLs: `http://localhost:5173` を追加（手元での開発用）

OAuth 同意画面が「テスト」状態のあいだは、テストユーザーに登録した Google アカウントしかログインできない。友人のアドレスを登録するか、アプリを「公開」に切り替える。

### 3. Cloudflare（Workers の静的配信）

公開先は <https://anytimer.rento-nky-1203.workers.dev>。設定は [wrangler.jsonc](wrangler.jsonc) にある。

```bash
npx wrangler login   # 初回だけ。ブラウザで認可する
npm run deploy       # ビルドして dist を公開する
```

- `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` はビルド時に埋め込まれる。`.env.local` に入れてから `npm run deploy` する（入れずに公開するとローカルモードになる）。
- 公開先の URL を、手順 2-4 の Site URL に入れる。
- 存在しないパスには `index.html` が返るので、`/ranking` などを直接開いても動く（`not_found_handling` の設定）。

### 4. 友人を招待する

ランキングのタブでグループを作り、「招待リンクを送る」で共有する。受け取った人がリンクを開いてログインすると、招待コードが入った状態で参加画面が出る。

## 無料枠で気をつけること（2026 年 12 月時点）

- **Supabase**: 無料プロジェクトは 1 週間使われないと一時停止する（ダッシュボードから再開できる）。アプリからのリクエストも利用に数えられるので、誰かが週 1 回開いていれば止まらない。誰も開かない週のために、GitHub Actions（[.github/workflows/supabase-keepalive.yml](.github/workflows/supabase-keepalive.yml)）が週 2 回データベースに問い合わせる。リポジトリの Secrets に `SUPABASE_URL` と `SUPABASE_ANON_KEY`（`.env.local` と同じ値）を登録しておく。失敗すると GitHub からメールが届く。データベースは 1 プロジェクト 500 MB まで、無料プロジェクトは 2 つまで。
- **Cloudflare Pages**: 静的ファイルの配信は無制限。ビルドは月 500 回まで。

条件は変わることがあるので、[Supabase の料金ページ](https://supabase.com/pricing) と [Cloudflare Pages の制限](https://developers.cloudflare.com/pages/platform/limits/) で確認すること。

## 指標の定義

| 指標 | 定義 |
|---|---|
| 推定 1RM | Epley 式 `重量 × (1 + 回数 / 30)`。1 回なら重量そのもの。13 回以上と自重（0 kg）は対象外 |
| 伸び率 | 直近 30 日の最高推定 1RM ÷ その前の 30 日の最高値 − 1 |
| 継続 | 週の目標回数（設定で変更。既定 3 回）を連続で達成した週数。週は月曜始まり。今週は未達成でも途切れた扱いにしない |
| 回数 | 期間内でセットを 1 つ以上記録した日の数 |
| 総挙上量 | 期間内の `重量 × 回数` の合計 |
| 部位ごとのセット数 | 種目ごとに、主に使う筋肉を 1 セット、補助で使う筋肉を 0.5 セットと数える。自分で追加した種目は部位からおおまかに割り当てる。色と棒は週あたり 20 セットで最大（アプリ側で決めた目安） |

計算は [src/lib/metrics.ts](src/lib/metrics.ts) にある。
### 種目と筋肉の紐付け

- 種目名から、辞書（[src/lib/muscleDictionary.ts](src/lib/muscleDictionary.ts)、約 150 種目と別名）で使う筋肉の候補を出す。表記のゆれ（全角半角、ひらがな、空白）はならして照合し、完全一致がなければ、名前に含まれるいちばん長い別名で選ぶ。
- 辞書に無い名前は、含まれる語（カール、プレス、レイズなど）から推定し、それも無ければ部位から割り当てる。
- 利用者は、種目を追加するときと、設定または成長タブの「種目との紐付け」から、候補を直せる。直した内容だけを保存し（端末内 DB の `muscleOverrides`、サーバーの `exercise_muscles`）、直していない種目は常に辞書の候補を使う。辞書を直せば、直していない種目にそのまま反映される。

### 種目のバリエーション

- 種目のまとまり（ファミリー）とバリエーションの並びは [src/lib/exerciseFamilies.ts](src/lib/exerciseFamilies.ts) にある。バリエーションはすべて全員共通のプリセット種目で、ランキングで比べられるように id を固定している（[src/db/presets.ts](src/db/presets.ts) と `0001_init.sql`・`0003_exercise_variations.sql` の insert を揃える。テストで確かめている）。
- もとからある 20 種目はそのままの id・名前で、各ファミリーの標準のバリエーションになる（例: 「スクワット」はスクワットのファミリーの先頭）。
- 前の版から使っている端末では、端末内 DB を開いたときに、まだ無いプリセットの行だけを足す（Dexie のバージョン 3）。

## 人体模型のデータ

成長タブの人体模型（`public/model/`）は、[BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) の形状を簡略化したもの。

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

- 作り直すときは、配布ページの `isa_BP3D_4.0_obj_99.zip` を展開し、`node scripts/build-body-model.mjs <展開したフォルダ>` を実行する。
- 元データに広背筋と腹直筋が無いので、腹直筋は外腹斜筋のメッシュの正面（腱膜）を区画に分けて、広背筋は皮膚のメッシュの背中〜脇腹を内側に沈めて補っている。この 2 つは実物の形状ではない。ランキングは、サーバーの関数 `group_daily_stats` が返す日別の集計を、同じ関数で計算する。推定 1RM の式だけは SQL 側にもあるので、変えるときは両方を直す。

## 種目の写真と解説

種目のアイコンと詳細画面の写真（`public/exercises/`）は、[free-exercise-db](https://github.com/yuhonas/free-exercise-db)（Unlicense、パブリックドメインとして配布）の写真を縮小したもの。

- 写真の対応とやり方の解説は [src/lib/exerciseGuides.ts](src/lib/exerciseGuides.ts) にあり、筋肉の辞書と同じ種目名で引く。自分で追加した種目も、名前が辞書の種目（別名を含む）に当たれば、その写真と解説が出る。当たらない種目は、部位の頭文字のアイコンになる。
- 写真を足す・作り直すときは、`exerciseGuides.ts` に free-exercise-db の id を書いて `node scripts/fetch-exercise-photos.mjs` を実行する（`cwebp` が必要。`--force` ですべて作り直す）。
- 詳細画面（`/exercise/<種目の id>`）は、記録・ホームの種目名、種目を選ぶシートの ⓘ、成長タブのリンクから開く。

## データの流れ

- 自分の記録は端末内の DB が正本。書き込みは即座に終わり、未送信の印（`dirty`）が付く。
- 同期は、未送信の行をサーバーへ送ったあと、前回より新しい自分の行を取り込む。起動時、オンライン復帰時、画面に戻ったとき、記録の 1.5 秒後に走る。
- 削除は `deleted_at` を入れるだけで、行は残す（別の端末に削除を伝えるため）。
- 友人の記録は端末に溜めず、ランキングを開いたときに取得する。
- 誰が何を読み書きできるかは、Postgres の行レベル権限（RLS）で決めている。読めるのは本人と同じグループの人、書けるのは本人だけ。[supabase/schema.test.ts](supabase/schema.test.ts) で確かめている。

## ディレクトリ

```
src/
  app/         ログイン状態・端末内 DB・同期の用意
  components/  共通の部品（ボタン、シート、数値入力、種目の選択）
  db/          端末内 DB の定義と書き込み、プリセット種目
  lib/         日付と指標の計算、Supabase の接続
  pages/       ホーム / 記録 / 種目の詳細 / 成長 / ランキング / 設定 / ログイン
  sync/        サーバーとの同期
supabase/
  migrations/  テーブル、権限、関数、プリセット種目
scripts/
  gen-icons.mjs         PWA のアイコンを作り直す
  fetch-exercise-photos.mjs  種目の写真を取り込む
  build-body-model.mjs  人体模型のデータを作り直す
```
