# anytimer

友人と競える筋トレ記録アプリ（PWA）。

- **ホーム**: その月にトレーニングした日のカレンダーと日数、総挙上量、今日のメニュー
- **記録**: 種目を選ぶと前回の重量・回数が入った状態で開く。同じ内容のセットはワンタップで追加
- **種目のバリエーション**: 種目を選ぶシートでは、スクワット（ハイバー・ローバー・フロント…）やカール（ダンベル・ハンマー・プリーチャー…）のように、同じ系統の種目をたたんで出す。タップで開き、前回やったバリエーションも表示する
- **種目の詳細**: 種目ごとの写真、やり方の解説、最重量・推定 1RM・ボリュームの推移と分析、これまでの履歴
- **成長**: 鍛えた部位を色で示す回せる人体模型、推定 1RM の推移、週ごとの総挙上量、トレーニングした日のカレンダー
- **マニアモード**: 設定で入れると、筋肉を上腕筋・腕橈骨筋・上腕二頭筋（長頭）のような 46 の細かい筋肉に分けて数え、紐付けも細かく直せる
- **ランキング**: グループ内で、推定 1RM の伸び率・継続・回数・総挙上量を比べる
- **オフライン対応**: 記録は端末に先に保存し、電波が戻ったときにサーバーへ送る
- **言語の切り替え**: 日本語・英語・簡体字中国語。設定（ログイン画面にもある）で選べる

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
| 部位ごとのセット数 | 種目ごとに、いちばん多く使う筋肉を 1 セット、ほかの筋肉をその割合ぶんのセットと数える。割合は、研究のある種目は論文にもとづく筋肉ごとの割合（下の「種目と筋肉の紐付け」）、無い種目は主 = 1・補助 = 0.5。細かい筋肉の割合があるときは、部位の値を、部位の中でいちばん多く使う筋肉の値にする（例: スクワットは大臀筋 1 → 臀筋 1 セット）。自分で追加した種目は名前か部位からおおまかに割り当てる。色と棒は週あたり 20 セットで最大（アプリ側で決めた目安） |

計算は [src/lib/metrics.ts](src/lib/metrics.ts) にある。
### 種目と筋肉の紐付け

- 種目名から、辞書（[src/lib/muscleDictionary.ts](src/lib/muscleDictionary.ts)、約 130 種目と別名）で使う筋肉の候補を出す。表記のゆれ（全角半角、ひらがな、空白）はならして照合し、完全一致がなければ、名前に含まれるいちばん長い別名で選ぶ。
- **研究にもとづく割合**: 辞書のうち 101 種目（プリセット 101 種目のうち、スミスマシンインクラインプレスとインクラインチェストプレスを除く 99 種目）は、論文（PubMed で確かめた 85 件）にもとづく、細かい筋肉ごとの割合（%）を持つ。例: ハンマーカールは上腕筋 27、腕橈骨筋 25、上腕二頭筋（長頭）20、（短頭）18、前腕屈筋群・伸筋群 各 5 で、1 セットを上腕筋 1、腕橈骨筋 0.93、長頭 0.74…セットと数える。割合と根拠の強さ（A / B / C）と文献は [src/lib/muscleShares.ts](src/lib/muscleShares.ts) と [src/lib/muscleReferences.ts](src/lib/muscleReferences.ts)、調査の方法と結論は [docs/research/README.md](docs/research/README.md)（元の調査は [muscle-contribution.md](docs/research/muscle-contribution.md)）。種目の詳細画面に、割合・根拠の強さ・文献を出す。
- 研究の割合が違うバリエーション（ローバースクワット、トラップバーデッドリフト、片足レッグプレス、ライイングレッグカール、シーテッドカーフレイズなど 20 種目）は、辞書で別の種目に分けた（`base` にもとの種目）。写真と手順はもとの種目のものを使い、違いだけを解説に書く。割合が同じもの（ハイバースクワット、45度レッグプレスなど）は別名のまま。
- 研究の割合が無い種目は、従来どおり部位の主 = 1・補助 = 0.5。名前に辞書に無い「インクライン」「デクライン」が付く胸の種目（例: インクライン ケーブルフライ）は、研究の割合を使わず、部位の重みを直して使う（研究の割合はその種目そのものについてのもののため）。
- 辞書に無い名前は、含まれる語（カール、プレス、レイズなど）から推定し、それも無ければ部位から割り当てる。
- 利用者は、種目を追加するときと、設定または成長タブの「種目との紐付け」から、候補を直せる。直した内容だけを保存し（端末内 DB の `muscleOverrides`、サーバーの `exercise_muscles`）、直していない種目は常に辞書の候補を使う。辞書を直せば、直していない種目にそのまま反映される。

### マニアモード（細かい筋肉）

設定の「マニアモード」を入れると、筋肉を部位（21）より細かい 46 の筋肉に分けて扱う。分け方と根拠は [docs/research/muscle-contribution.md](docs/research/muscle-contribution.md)（PubMed で確かめた論文をもとにした、種目ごとの筋肉の割合の調査）。分類は [src/lib/muscleTaxonomy.ts](src/lib/muscleTaxonomy.ts) にある。

- **成長タブ**: 部位の見出しの下に、細かい筋肉ごとのセット数の棒を並べる。人体模型のメッシュは細かい筋肉ごとに分かれていて、細かい筋肉ごとの数で塗る（例: ハンマーカールでは上腕筋と腕橈骨筋が、上腕二頭筋の 2 頭より濃くなる）。部位をタップすると、中の筋肉のメッシュがすべて光り、細かい筋肉のセット数を出す。メッシュと筋肉の対応は [src/lib/bodyMeshes.ts](src/lib/bodyMeshes.ts) で決める。マニアモードを切っているときは、各メッシュを属する部位の数で塗るので、見た目は部位ごとの模型と同じ。
- **種目の詳細**: 使う筋肉を、細かい筋肉ごとの割合（%）と、1 セットを何セットと数えるかで出す。マニアモードを切っているときも、研究のある種目は部位ごとに出す（% は細かい筋肉の割合を部位ごとに足したもの、セットは集計と同じ `toCoarse` の値）。
- **紐付けの編集**: 部位の見出しをタップして開き、細かい筋肉ごとに 1 / 0.75 / 0.5 / 0.25 / なし から選ぶ。
- 切ると、いままでどおり部位ごとにまとめて表示する。細かく直した紐付けは残り、部位にまとめて数える。
- 設定は端末内 DB（`meta` の `maniacMode`）にだけ保存し、サーバーには送らない（表示の好みなので端末ごと。端末内 DB は利用者ごとに分かれている）。

**重みの意味**: 種目 1 セットあたりの、筋肉ごとの相対的な刺激。いちばん多く使う筋肉を 1 とし、ほかの筋肉はその割合（0〜1）で、そのぶんのセット数として数える。従来の「主 = 1、補助 = 0.5」もこの意味でそのまま使える。割合（%）で見せるときは、値 ÷ 値の合計。

- 紐付け（`Weights`）の鍵には、部位の id と細かい筋肉の id のどちらも使える。辞書の候補は、研究の割合がある種目は細かい筋肉だけ、無い種目は部位だけ。
- 細かい筋肉として数えるとき（`toDetailed`）は、部位の値を、部位でいちばん割合の大きい筋肉にそのまま、ほかの筋肉には下の表の割合の比（割合 ÷ いちばん大きい割合）を掛けて配る。例: 上腕二頭筋 1 → 長頭 1、短頭 1、上腕筋 0.94。
- 部位として数えるとき（`toCoarse`）は、部位の値を、属する細かい筋肉のうちいちばん大きい値にする（「いちばん多く使う筋肉を 1 セット」を部位の粒度でもそのまま当てはめる）。足し合わせると、ハンマーカール 1 セット（上腕筋 1、長頭 0.74、短頭 0.67…）が上腕二頭筋 2.4 セットになり、比でそろえ直しても、筋肉の多い部位（広筋が 3 つの大腿四頭筋など）ほど大きく、筋肉が 1 つの部位（臀筋の大臀筋など）ほど小さく数えられてしまうため。いちばん大きい値なら、マニアモードの数とも食い違わない（ハンマーカール: 上腕筋 1・腕橈骨筋 0.93 → 上腕二頭筋 1・前腕 0.93）。部位 → 細かい筋肉 → 部位は元に戻る。部位だけの紐付けはそのまま使うので、研究の割合が無い種目と、部位だけで直した紐付けの集計は、前の版と変わらない（テストで確かめている）。研究の割合がある種目は、マニアモードを切っていても数え方が変わった（例: ベンチプレスは大胸筋（中部・下部）1、三角筋（前部）0.45、大胸筋（上部）0.39、上腕三頭筋 0.33。前は 1 / 0.5 / 0.5 / 0.5）。研究の割合では内転筋群・前鋸筋・腸腰筋・回旋筋腱板（※）にも数えることがある。

| 部位（親） | 細かい筋肉（id） | 部位の重みを配る割合 |
| 大胸筋（上部）（`chestUpper`） | 大胸筋（鎖骨部）（`pecClavicular`） | 1 |
| 大胸筋（中部・下部）（`chestLower`） | 大胸筋（胸肋部）（`pecSternal`）、大胸筋（腹部）（`pecAbdominal`） | 0.8 : 0.2 |
| 前鋸筋（`serratus`） ※ | 前鋸筋（`serratusAnterior`） | 1 |
| 三角筋（前部）（`deltFront`） | 三角筋（前部）（`deltAnterior`） | 1 |
| 三角筋（中部）（`deltSide`） | 三角筋（中部）（`deltLateral`） | 1 |
| 三角筋（後部）（`deltRear`） | 三角筋（後部）（`deltPosterior`） | 1 |
| 回旋筋腱板（`rotatorCuff`） ※ | 棘上筋（`supraspinatus`）、棘下筋・小円筋（`infraspinatusTeresMinor`） | 0.4 : 0.6 |
| 僧帽筋（`traps`） | 僧帽筋（上部）（`trapsUpper`）、僧帽筋（中部）（`trapsMiddle`）、僧帽筋（下部）（`trapsLower`）、菱形筋（`rhomboids`） | 0.35 : 0.25 : 0.15 : 0.25 |
| 広背筋（`lats`） | 広背筋（`latissimus`）、大円筋（`teresMajor`） | 0.78 : 0.22 |
| 脊柱起立筋（`erectors`） | 脊柱起立筋（`erectorSpinae`） | 1 |
| 上腕二頭筋（`biceps`） | 上腕二頭筋（長頭）（`bicepsLong`）、上腕二頭筋（短頭）（`bicepsShort`）、上腕筋（`brachialis`） | 0.34 : 0.34 : 0.32 |
| 上腕三頭筋（`triceps`） | 上腕三頭筋（長頭）（`tricepsLong`）、上腕三頭筋（外側頭）（`tricepsLateral`）、上腕三頭筋（内側頭）（`tricepsMedial`） | 0.38 : 0.31 : 0.31 |
| 前腕（`forearms`） | 腕橈骨筋（`brachioradialis`）、前腕屈筋群（`forearmFlexors`）、前腕伸筋群（`forearmExtensors`） | 0.4 : 0.4 : 0.2 |
| 腹直筋（`abs`） | 腹直筋（`rectusAbdominis`） | 1 |
| 腹斜筋（`obliques`） | 外腹斜筋（`obliquesExternal`）、内腹斜筋（`obliquesInternal`） | 0.55 : 0.45 |
| 臀筋（`glutes`） | 大臀筋（`gluteusMaximus`）、中臀筋・小臀筋（`gluteusMedMin`）、大腿筋膜張筋（`tensorFasciaeLatae`） | 0.75 : 0.2 : 0.05 |
| 腸腰筋（`hipFlexors`） ※ | 腸腰筋（`iliopsoas`） | 1 |
| 内転筋群（`adductors`） ※ | 大内転筋（`adductorMagnus`）、長内転筋・短内転筋など（`adductorsOther`） | 0.7 : 0.3 |
| 大腿四頭筋（`quads`） | 大腿直筋（`rectusFemoris`）、外側広筋（`vastusLateralis`）、内側広筋（`vastusMedialis`）、中間広筋（`vastusIntermedius`） | 0.16 : 0.28 : 0.28 : 0.28 |
| ハムストリングス（`hams`） | 大腿二頭筋（長頭）（`bicepsFemorisLong`）、大腿二頭筋（短頭）（`bicepsFemorisShort`）、半腱様筋（`semitendinosus`）、半膜様筋（`semimembranosus`） | 0.26 : 0.16 : 0.3 : 0.28 |
| ふくらはぎ（`calves`） | 腓腹筋（内側頭）（`gastrocMedial`）、腓腹筋（外側頭）（`gastrocLateral`）、ヒラメ筋（`soleus`）、前脛骨筋（`tibialisAnterior`） | 0.4 : 0.4 : 0.2 : 0 |

- ※ はマニアモードのために足した部位。辞書の部位の候補（主・補助）では使わないが、研究の割合からは数える。マニアモードを切っているときは、セット数があるときだけ一覧に出る。
- 中臀筋と小臀筋は 1 つにまとめ（MRI でもまとめて測られる）、肩甲挙筋は僧帽筋（上部）に含めた。上腕三頭筋の 3 頭と大腿四頭筋の 4 頭は分けたまま。
- 菱形筋は僧帽筋の、大円筋は広背筋の、大腿筋膜張筋は臀筋の、前脛骨筋はふくらはぎ（下腿）の下に置いた。腕橈骨筋は前腕にある筋肉なので前腕の下。
- 配る割合は、研究メモの表のうち、その部位をふつうに鍛える種目の比から決めた。頭ごとの差は根拠が薄い（信頼度 C）。研究の割合がある種目では使わない（種目ごとの割合をそのまま使う）。

**同期**: 細かい筋肉を含む紐付けは、`exercise_muscles.weights` に、部位にまとめた値を表に置き、元の内容を `_detail` に入れて送る（SQL の変更は不要）。

```json
{"biceps": 1, "forearms": 0.93, "_detail": {"brachialis": 1, "brachioradialis": 0.93, "bicepsLong": 0.74, "bicepsShort": 0.67}}
```

- 細かい筋肉を知らない前の版のアプリも、表の部位の値で正しく数えられる（前の版は知らない鍵を数えない）。
- 前の版で紐付けを直すと、表の値と `_detail` が合わなくなる。そのときは表の値を正とする（細かい内容は捨て、部位の紐付けになる）。
- 部位だけの紐付けは、従来どおり `{"lats": 1, "biceps": 0.5}` の形で送る。変換は [src/sync/sync.ts](src/sync/sync.ts) の `encodeWeights` / `decodeWeights`。

### 種目のバリエーション

- 種目のまとまり（ファミリー）とバリエーションの並びは [src/lib/exerciseFamilies.ts](src/lib/exerciseFamilies.ts) にある。バリエーションはすべて全員共通のプリセット種目で、ランキングで比べられるように id を固定している（[src/db/presets.ts](src/db/presets.ts) と `0001_init.sql`・`0003_exercise_variations.sql` の insert を揃える。テストで確かめている）。
- もとからある 20 種目はそのままの id・名前で、各ファミリーの標準のバリエーションになる（例: 「スクワット」はスクワットのファミリーの先頭）。
- 前の版から使っている端末では、端末内 DB を開いたときに、まだ無いプリセットの行だけを足す（Dexie のバージョン 3）。

## 人体模型のデータ

成長タブの人体模型（`public/model/`）は、[BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) の形状を簡略化したもの。

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

- 作り直すときは、配布ページの `isa_BP3D_4.0_obj_99.zip` を展開し、`node scripts/build-body-model.mjs <展開したフォルダ>` を実行する。`public/model/body.bin`（約 2.2 MB）と `body.json`（メッシュの一覧）を書き出す。
- 筋肉のメッシュは、マニアモードの細かい筋肉の id ごとに 1 つ（左右をまとめる）。BodyParts3D の名前との対応は、スクリプトの `GROUPS` にある。メッシュのある筋肉が変わったら、[src/lib/bodyMeshes.ts](src/lib/bodyMeshes.ts) の `UNMODELED_MUSCLES` と [scripts/body-model.test.ts](scripts/body-model.test.ts) を直す（テストで確かめている）。
- 実物（BodyParts3D）の形状: 細かい筋肉のうち、広背筋・腹直筋・内腹斜筋を除くすべて。肩甲挙筋は僧帽筋（上部）に、小円筋は棘下筋に、腸骨筋は大腰筋と合わせて腸腰筋に、大内転筋の上部（小内転筋）は大内転筋に、恥骨筋と薄筋は長内転筋・短内転筋などに入れている。小臀筋は中臀筋の下に隠れるので入れず、中臀筋のメッシュで代表する。棘上筋・中間広筋・腸腰筋は、ほとんど外から見えない（選ぶと光るが、多くは隠れている）。
- 補った形状: 元データに広背筋と腹直筋が無いので、腹直筋は外腹斜筋のメッシュの正面（腱膜）を区画に分けて、広背筋は皮膚のメッシュの背中〜脇腹を内側に沈めて補っている。この 2 つは実物の形状ではない。
- 内腹斜筋は元データに無く、外腹斜筋の下に隠れるので、メッシュを作らない。内腹斜筋を選ぶと、腹斜筋のメッシュ（外腹斜筋）が光る。
- 胸鎖乳突筋・縫工筋・腸脛靭帯・腓骨筋・肋間筋など、集計の対象にしない筋肉は `other`（灰色、体の形を見せるため）、皮膚は `skin`（半透明）にまとめている。ランキングは、サーバーの関数 `group_daily_stats` が返す日別の集計を、同じ関数で計算する。推定 1RM の式だけは SQL 側にもあるので、変えるときは両方を直す。

## 種目の写真と解説

種目のアイコンと詳細画面の写真（`public/exercises/`）は、[free-exercise-db](https://github.com/yuhonas/free-exercise-db)（Unlicense、パブリックドメインとして配布）の写真を縮小したもの。

- 写真の対応とやり方の解説は [src/lib/exerciseGuides.ts](src/lib/exerciseGuides.ts) にあり、筋肉の辞書と同じ種目名で引く。自分で追加した種目も、名前が辞書の種目（別名を含む）に当たれば、その写真と解説が出る。当たらない種目は、部位の頭文字のアイコンになる。辞書で分けたバリエーション（`base` のある種目）は、もとの種目の写真と手順を使い、違いだけを `VARIANT_DIFFERENCES` に書く（テストで、どのバリエーションにも違いが書いてあるか確かめている）。
- 写真を足す・作り直すときは、`exerciseGuides.ts` に free-exercise-db の id を書いて `node scripts/fetch-exercise-photos.mjs` を実行する（`cwebp` が必要。`--force` ですべて作り直す）。
- 詳細画面（`/exercise/<種目の id>`）は、記録・ホームの種目名、種目を選ぶシートの ⓘ、成長タブのリンクから開く。

## 言語

画面は日本語・英語（English）・簡体字中国語（简体中文）で出せる。設定タブの「言語」かログイン画面で選ぶと、読み込み直さずにすぐ切り替わる。

- 選んだ言語はその端末の `localStorage`（`anytimer:lang`）に保存し、同期しない（ログイン前の画面でも使うので、端末内 DB には置かない）。選んでいなければ、ブラウザの言語（`navigator.languages`）で最初に当たる日本語・英語・中国語にする。中国語はどの地域でも簡体字にし、どれにも当たらなければ英語。
- 画面の文言は [src/i18n/messages/](src/i18n/messages/) にあり、`ja.ts` が正本。`en.ts` と `zh.ts` に同じ鍵が欠けていると型エラーになり、テストでも鍵と `{差し込み}` が揃っているかを確かめている。部品からは `const t = useT()` で `t('settings.language')` のように引く。画面の部品（`pages`・`components`・`app`）に日本語を直に書くと、テスト（[src/i18n/hardcoded.test.ts](src/i18n/hardcoded.test.ts)）が失敗する。
- 種目名・部位名・筋肉名・やり方の解説は、同期する共有データなので DB では日本語のまま持ち、画面に出すときに [src/i18n/names.ts](src/i18n/names.ts) で訳す。訳は [src/i18n/data/](src/i18n/data/) の `names.<言語>.ts`（日本語の名前か筋肉の id が鍵）と `guides.<言語>.ts`（解説の鍵）にあり、訳の無いものと自分で追加した種目は入力したとおりに出す。種目の検索は、日本語の名前と訳の両方に当たる。
- 日付は `Intl.DateTimeFormat` で言語ごとに書式を作る（保存する形は `YYYY-MM-DD` のまま）。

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
  i18n/        画面の言語（文言、名前と解説の訳、言語の選択）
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
