# 実装計画: マップデータから出現敵を選んで攻撃側・防御側に反映する

- 対象 Issue: https://github.com/yagamuu/arc2_damage_calculator/issues/123 （`[機能追加] マップデータから出現敵を選んで攻撃側・防御側に反映する`、ラベル `ready-for-agent`）
- 関連する別 Issue（本計画の範囲外）: #124 wiki（https://wikiwiki.jp/arc2data/ ）との照合（ユニット一覧に無い約 45 体の追加、味方と同名の敵の確認、Lv 補完表。#123 が終わるまで着手しない）。武器マスターは Issue 未作成
- スコープ: 初版を 1 PR で実装する
- 本書だけで実装に着手できるように書いている。行番号は master `5145890` 時点のもの
- 要件は利用者との合意（grilling セッション）による。判断はすべて §0 に従う

---

## 0. 要件

画面の「マップデータからユニットを選択(未実装)」ボタン（`src/components/NormalAttack/InputData.vue:8-11` と `src/components/AbilityAttack/InputData.vue` の同じ位置。今は `disabled`）を有効にする。押すとダイアログが開き、**国 → マップ → エリア → 出現敵** の順に選んで、選んだ出現敵を **攻撃側** または **防御側** に反映する。

用語（`GLOSSARY.md` に追記済み）: **国**・**マップ**・**エリア**・**出現敵**。画面・テスト名・コメントではこの語を使う。「出現モンスター」「エンカウント」は使わない。

### 0.1 データ（元資料: https://www.h-eba.jp/arc2/arc2/arc2.html の「地域別モンスターと得られるアイテム」配下）

1. **取得と変換を分ける。** 元ページ（Shift_JIS の HTML）の取得は手順（§3.1 のコマンド）として残し、リポジトリのスクリプトは **保存済みの HTML を読んで静的 JSON を生成するだけ**。生成した JSON はコミットする。実行時に元サイトへアクセスしない
2. 対象は地域ページ 19 ページ。賞金首モンスターのページ（`wanted.html`・`guild/guild4.html`）と `mon01〜mon14.html` は対象外
3. 国名はリンクのテキスト。「ロマリアその１」「ロマリアその２」は **1 つの国「ロマリア」**
4. マップとエリア:
   - 国自身の区分（ページ先頭の【国名】の表）では、出現場所の欄が **マップ**（エリアを含むことがある）
   - それ以外の区分（【グラウノルン】【海底油田】など）では、区分の見出しが **マップ**、出現場所の欄が **エリア**
   - 出現場所の分解規則と、規則で分けきれないものの上書き表は §2.3
5. 出現場所の注記行（`(最初の戦闘)`・`＃１４`・`(赤外線に触れる)`・`※…` など）は無視し、同じエリアの出現敵としてまとめる。時期の括弧 `(過去)`・`(ロマリア、キメ研破壊前)`・`(ロマリア、キメ研破壊後)` も外し、同じマップとして扱う
6. 出現場所の先頭の `Ｓ`・`Ｇ`（シナリオ戦闘・ギルド戦闘の識別子）は外す
7. モンスター名:
   - 先頭の識別子「半角英大文字の連続＋半角スペース（無くてもよい）」を外す（`B ミリル`→`ミリル`、`BWジーン`→`ジーン`、`WGデスドルイド`→`デスドルイド`）。`TYPE-Aクローン` は英字の直後が `-` なので外さない
   - 体数の注記 `(５体)` 等を外す
   - 表記ゆれは手書きの別名表で `unitData.json` の名前に対応づける
8. 1 つのモンスターに複数の Lv・武器があるものは **別の出現敵**。国・マップ・エリア・ユニット・Lv・武器がすべて同じものは 1 つにまとめる
9. Lv が `**`・`***` のものは **Lv 不明**（`null`）として残す
10. 初版で候補に出すのは **既存のユニットに対応づけられる出現敵だけ**。ユニット一覧に無い名前と、**味方と同名の敵**（`B トッシュ`・`B ちょこ` 等。`initUnitLv.json` に載っている名前）は出さず、変換スクリプトが一覧を出力する（別 Issue で wiki と照合する）

### 0.2 画面

1. 「通常攻撃」「特殊能力」の両タブで同じダイアログを使い、開いたタブの入力に反映する
2. 国・マップ・エリア・出現敵の 4 つのセレクトは連動する。上を変えたら下の選択を空にする。エリアの無いマップではエリアのセレクトを出さない
3. 出現敵の候補の表示は `Lv63 シーフ（ダガー）`。Lv 不明は `Lv不明 ニンジャ（ソード）`。武器が無いものは括弧を付けない
4. 赤いボタン「攻撃側に反映」、青（indigo。既存の防御側の色）のボタン「防御側に反映」。反映したらダイアログを閉じる
5. 反映する項目は **ユニットと Lv だけ**。登場Lvは今の作りどおり（出現敵はすべて図鑑Lvを持つユニットなので、登場Lvの手入力は外れ、Lv と同じ値になる）。Lv 不明のときはユニットだけを設定する（Lv は図鑑Lv）。武器名は候補の表示に出すだけで、武器攻撃力などには反映しない
6. 並び順はすべて元資料に現れた順

### 受け入れ条件

- [ ] 両タブで「マップデータからユニットを選択」ボタンが押せ、ダイアログが開く（ボタンの文言から「(未実装)」を外す）
- [ ] ミルマーナ → グラウノルン → ５Ｆ左端の部屋 を選ぶと、出現敵の候補が `Lv63 シーフ（ダガー）`・`Lv63 モンク（ロザリー）` の 2 つになる
- [ ] 出現敵を選んで「攻撃側に反映」「防御側に反映」を押すと、その側のユニットと Lv（と登場Lv・連動するパラメーター）が変わり、ダイアログが閉じる
- [ ] 国の候補に「ロマリア」が 1 つだけあり、「ロマリアその１」「ロマリアその２」は無い
- [ ] 味方と同名の敵とユニット一覧に無い敵は候補に出ない
- [ ] `src/assets/appearingEnemyData.json` が、保存済み HTML からスクリプトで再生成でき、再生成しても差分が出ない
- [ ] 変換規則と、出現敵の一覧・反映の処理に、ユニットテストがある。反映の操作に E2E がある
- [ ] 既存のユニットテストと E2E がすべて緑。lint・型チェック・ビルドが通る

---

## 1. 現状（調査結果）

### 1.1 画面

| ファイル | 内容 |
|---|---|
| `src/components/NormalAttack/InputData.vue:8-11` | `<v-btn color="info" variant="elevated" disabled>` に `mdi-magnify` アイコンと「マップデータからユニットを選択(未実装)」 |
| `src/components/AbilityAttack/InputData.vue:8-11` | 同上 |
| `src/components/AppBar.vue:21-53` | 既存のダイアログの書き方の手本（`v-dialog v-model="isDialogOpen" max-width="640"` の中に `v-card`）。クレジットに「各種データ元」としてデータ元サイトを載せている |
| `src/components/Common/SideForm/SideFormCard.vue:30-34` | 攻撃側の色は `red`、防御側は `indigo` |

### 1.2 ユニットの選択と Lv の連動（ドメイン層）

- `src/domain/normalAttack.ts:317` `selectNormalAttackUnit(side, unitName): NormalAttackSide`。`applyInitialLv`（`src/domain/linkedInput.ts:21`）で、図鑑Lvを持つユニットは Lv・登場Lvを図鑑Lvにし、登場Lvの手入力チェック（`checkbox.appearanceLv`）を外す。その後に基本攻撃力・基本防御力・カウンターLvを再計算する
- `src/domain/normalAttack.ts:331` `updateNormalAttackLv(side, lv): NormalAttackStateUnitData`。`applyLv` で、登場Lvの手入力チェックが外れていれば登場Lvも Lv に追従させてから再計算する
- `src/domain/abilityAttack.ts:119` / `:133` に特殊能力版の `selectAbilityAttackUnit` / `updateAbilityAttackLv`（基本魔力も再計算する）
- `src/composables/useNormalAttack.ts` / `useAbilityAttack.ts` の `selectUnit(side, unitName)` / `updateLv(side, lv)` が上を呼んで `state` を書き換える。特殊能力の `selectUnit` は攻撃側のとき、特殊能力名を選べるものの先頭に変える（`useAbilityAttack.ts:79-87`）

したがって「図鑑Lvを持つユニットを選んでから Lv を入れる」と、Lv・登場Lvとも入れた Lv になる。出現敵の反映はこの 2 つの組み合わせで実現できる（§2.4）。

### 1.3 マスターデータの事実

- `src/assets/unitData.json` は 240 体。`src/domain/masterData.ts` が JSON を直接 import して検索する
- 味方（`initUnitLv.json` の 21 体）以外で、出現敵に対応づくユニットはすべて図鑑Lv（`bookLv`）を持つ（試作した変換で確認。図鑑Lvが無かったのは `B トッシュ` → トッシュ だけで、味方として除外される）
- 期待値の算出に使う値（クラスデータから手計算。§4 で使う）:

  | ユニット | クラス | 図鑑Lv | クラスの値 |
  |---|---|---|---|
  | シーフ | ニンジャ系 | 63 | — |
  | ブラックスカル | ソードマン系 | 30 | 基本攻撃 25（登場Lv補正あり）・成長 2、基本防御 30（補正なし）・成長 2、基本魔力 20（補正あり）・成長 1 |

  ブラックスカル Lv112・登場Lv112: 攻撃 = 25 + ⌊111/4⌋ + 111×2 = **274**、防御 = 30 + 111×2 = **252**、魔力 = 20 + ⌊111/4⌋ + 111×1 = **158**（`calcParameter` の式。`src/domain/parameter.ts`）

### 1.4 元資料の構造（2026-12-20 に取得して確認）

- 地域ページは `https://www.h-eba.jp/arc2/arc2/monster/<name>.html`。文字コードは Shift_JIS。Node 24 の `new TextDecoder("shift_jis")` で読める（確認済み）
- 各ページは `【<b>見出し</b>】`（空中城だけ `【<b>見出し<br>】`）の後に `<table>` が続く区分の繰り返し。表の各行は 3 列: `<td><b>モンスター名</b><br>Lv 武器</td>`・`<td>アイテム</td>`・`<td>出現場所（<br> 区切りで複数行）</td>`。見出し行（`<tr align="center" …>`）と空中城の地図（`<td colspan=3><pre>`）は 3 列でないので読み飛ばせる
- 全 19 ページで 986 行。試作の変換で、ユニットに対応づく行は 932 件、対応づかない名前は 52 種（約 45 体は新規ユニットが必要）
- 試作で生成した JSON は区切り無しで約 135 kB

ページと国の対応（リンクの並び順。国名はリンクのテキスト）:

| ファイル | 国 | 国自身の区分の見出し | その他の区分（＝マップ） |
|---|---|---|---|
| `e_aldia` | 東アルディア | 東アルディア | — |
| `yagos` | ヤゴス島 | ヤゴス島 | 海底神殿 |
| `w_aldia` | 西アルディア | 西アルディア | 白い家 |
| `clenia` | クレニア | クレニア島 | — |
| `forles` | フォーレス | フォーレス | キメラ研究所(フォーレス)、ギーア寺院 |
| `smeria` | スメリア | スメリア | ロマリア戦艦、パレンシアタワー紋次編 |
| `romaria1` | ロマリア | ロマリアその１ | — |
| `grey` | グレイシーヌ | グレイシーヌ | — |
| `brakia` | ブラキア | ブラキア | — |
| `millmana` | ミルマーナ | ミルマーナ | グラウノルン、海底油田 |
| `balballard` | バルバラード | バルバラード | ピラミッド |
| `amieg` | アミーグ | アミーグ | 神の塔 |
| `alalatos` | アララトス | アララトス | — |
| `dungeon` | アララトス（利用者の判断。トップページでは独立したリンク） | （無し） | アララトス・遺跡ダンジョン内（→ マップ「遺跡ダンジョン」） |
| `allibasha` | アリバーシャ | アリバーシャ | — |
| `needel` | ニーデル | ニーデル | — |
| `pole` | 北極・南極 | （無し） | 北の塔、南の塔 |
| `romaria2` | ロマリア | ロマリアその２ | — |
| `castle` | 空中城 | （無し） | 空中城・セクション Ｉ／II／III |

国名はトップページのリンクのテキストを Shift_JIS の文字数から読み取ったもの。実装時にトップページ（`arc2.html`）も取得して突き合わせる（§3.1 のコマンドに含めた）。

### 1.5 ビルドの制約

`vite.config.ts` の `manualChunks` は `src/assets/*.json` をすべて `master-data` チャンクにまとめ、`failOnOversizedChunks` が 700 kB を超えるチャンクでビルドを止める。今の `master-data` は約 614 kB なので、約 135 kB の出現敵データを同じチャンクに入れると **上限を超える**。

---

## 2. 設計方針

1. **変換は `scripts/appearingEnemy/` に置く Node のスクリプト**。Node 24 は TypeScript の型を外して直接実行できるので、ビルド手順や依存を増やさない（`node scripts/appearingEnemy/buildAppearingEnemyData.ts`）。HTML は正規表現で読む（元資料の構造が単純で、HTML パーサーの依存を足すほどではないため）。変換規則は純粋関数に分け、Vitest でテストする
2. **規則で決められないものは手書きの表に寄せる**（別名表・出現場所の上書き表・区分のマップ名表）。表のうち 1 度も使われなかった項目はスクリプトが警告として出す（元資料や規則が変わって不要になった項目に気付けるように）
3. **保存した元 HTML はコミットしない**（`.gitignore` に追加。他サイトのページそのものを再配布しないため）。再取得の手順はスクリプト冒頭のコメントと本計画に残す（利用者と合意済み）
4. 生成する JSON は **出現敵の平らな配列**（国・マップ・エリアを各要素に持つ）。入れ子にしないのは、変換と一覧の処理を単純にし、差分を読みやすくするため。容量は別チャンクにすることで受け入れる（§1.5）
5. 出現敵の反映は **既存の「ユニットを選ぶ」「Lv を入れる」の組み合わせ**で作る。新しい連動の規則を作らないので、手で選んだときと結果が必ず一致する

### 2.1 生成する JSON の形

`src/assets/appearingEnemyData.json`:

```json
[
  { "country": "ミルマーナ", "map": "グラウノルン", "area": "５Ｆ左端の部屋", "unitName": "シーフ", "lv": 63, "weapon": "ダガー" },
  { "country": "ミルマーナ", "map": "ラゼンの沼", "area": null, "unitName": "スライムボンバー", "lv": 63, "weapon": "フィスト" }
]
```

- `area`: エリアの無いマップは `null`
- `lv`: Lv 不明は `null`
- `weapon`: 武器が無い（`−`・`-`）ものは `null`
- 並びは元資料に現れた順（ページはリンク順、ページ内は上から）。重複（6 項目すべて同じ）は最初のものだけ残す
- 整形は `JSON.stringify(list, null, 2)` + 末尾改行（既存の JSON と同じく差分を読みやすくする）

型は `src/types/AppearingEnemy.d.ts` に置き、`src/types/index.d.ts` から再エクスポートする（既存の `UnitData` と同じ扱い）:

```ts
// null を許すのは実データに null があるフィールドだけにする（UnitData と同じ方針）
export interface AppearingEnemy {
  country: string;
  map: string;
  area: string | null;
  unitName: string;
  lv: number | null;
  weapon: string | null;
}
```

### 2.2 モンスターの欄の変換

`<td>` の中身を `<br>` で行に分ける（`<b>` は外し、全角スペースと前後の空白を削る）。

1. **1 行目 = 名前**
   1. 識別子を外す: 英大文字の連続の直後が「半角スペース」か「ASCII 以外の文字」の場合だけ外す `/^[A-Z]+(?: |(?=[^\x00-\x7F]))/`（単純な `/^[A-Z]+ ?/` だと `TYPE-Aクローン` の `TYPE` まで外れてしまう）
   2. 体数の注記を外す: `/[(（][0-9０-９]+体[)）]$/`
   3. `−`（U+2212）を `－`（U+FF0D）に置き換える（`ＳＡ−１００` → `ＳＡ－１００`）
   4. 別名表（§2.5 `unitNameAliases`）で置き換える
   5. 判定: `initUnitLv.json` に載っている名前 → **味方と同名として除外**。`unitData.json` に無い名前 → **未対応として除外**。`unitData.json` にあるが `bookLv` を持たない名前 → **未対応として除外**（§1.2 の前提を守るため。現状は該当なし）
2. **2 行目以降 = Lv と武器**。`(` で始まる行（`(ネクロマンサー・タイプ)` など）は読み飛ばす。各行を `、` で区切り、それぞれを `/^(\d+|\*+)\s*(.*)$/` で Lv と武器に分ける
   - `\*+` は Lv 不明（`null`）
   - 武器が空の部分は、同じ欄の **後ろ（同じ行の後の部分）→ 前の行** の順で武器を補う。例: `**、46 アイアンナックル` → (`null`, アイアンナックル)・(46, アイアンナックル)。`38 クロー` / `44` → (38, クロー)・(44, クロー)
   - 武器が `−` または `-` なら `null`
   - 例: `63 フィスト` → (63, フィスト)、`112ライトフレイル` → (112, ライトフレイル)、`***シューズ` → (`null`, シューズ)、`11 ファング` / `16 ファング` → 2 件

### 2.3 出現場所の欄の変換

1. `<br>` で行に分け、**注記行**（`(`・`（`・`＃`・`※` で始まる行）を除いた **最後の行** を出現場所とする
2. 先頭の `Ｓ` または `Ｇ` を 1 文字だけ外し、前後の空白を削る（`ＳＢ 1Ｆ` → `Ｂ 1Ｆ`）
3. 時期の括弧 `(過去)`・`(ロマリア、キメ研破壊前)`・`(ロマリア、キメ研破壊後)` を外す（全角括弧も同様）
4. **上書き表**（§2.5 `locationOverrides`。キーは「ページのファイル名＋区分の見出し＋ 3. までを終えた出現場所」）にあれば、その値（マップとエリア）を使い、以降の規則は使わない
5. **国自身の区分**のとき、出現場所をマップとエリアに分ける。上から順に最初に当てはまるもの:
   1. 末尾の括弧 `/^(.+?)[(（](.+)[)）]$/` → マップ＝前、エリア＝括弧の中（`領主の館(右の部屋)`、`闘技場（幻魔陣）`、`ラマダ寺(修行)`、`サルバ砂漠(入り口)`）
   2. 階 `/^(.+?)\s*([BＢ]?\s*[0-9０-９]+[FＦ].*)$/` → マップ＝前、エリア＝階以降（`封印の遺跡Ｂ 2Ｆ左上` → 封印の遺跡／Ｂ 2Ｆ左上、`バンザ山 3Ｆ` → バンザ山／3Ｆ、`パレンシアタワーB2F` → パレンシアタワー／B2F）
   3. `・` → 最初の `・` の前後で分ける（`廃墟の町・廃屋`、`クズ鉄の大穴・Ａ`、`ガルアーノの屋敷・大講堂`）
   4. どれにも当てはまらない → マップ＝全体、エリア＝`null`
6. **それ以外の区分**のとき、マップ＝区分のマップ名（§2.5 `sectionMapNames` にあればその値、無ければ見出しそのもの）、エリア＝出現場所

上書き表の初期内容は、実装時にスクリプトが出力する一覧（国ごとのマップとエリアの木）を見て決める。現時点で分かっている候補: `インディゴス・(下水道)`（→ インディゴス／下水道）、`西アルディア` の `フィールドＡ`〜`Ｇ`（→ マップ「フィールド」／エリア「Ａ」…、または分けない）、`Mr.デックスの館` / `空き家` 系（括弧と「・」が混在）、ロマリアその１の `真ん中の部屋` / `右端の部屋(制御装置)` → `キメ研(イーガ)`（注記でない 1 行目が捨てられる）。**判断に迷うものは利用者に確認する。**

同じマップに「エリアが `null` の出現敵」と「エリアがある出現敵」が混ざることがある（例: `廃墟の町` と `廃墟の町・廃屋`）。画面ではエリアの候補に `null` を「（エリアの指定なし）」として出す（§3.6）。

### 2.4 反映の処理

`src/domain/normalAttack.ts` に追加:

```ts
// 出現敵はすべて図鑑Lvを持つユニットなので、ユニットを選ぶと登場Lvの手入力が外れ、
// 続けて Lv を入れると登場Lvも同じ値になる。手でユニットと Lv を選んだときと同じ結果にするため、
// 既存の 2 つの操作を組み合わせる
export const selectNormalAttackAppearingEnemy = (
  side: NormalAttackSide,
  appearingEnemy: AppearingEnemy
): NormalAttackSide => {
  const selected = selectNormalAttackUnit(side, appearingEnemy.unitName);
  return appearingEnemy.lv === null
    ? selected
    : { ...selected, input: updateNormalAttackLv(selected, appearingEnemy.lv) };
};
```

`src/domain/abilityAttack.ts` に同じ形の `selectAbilityAttackAppearingEnemy` を追加する（`selectAbilityAttackUnit` / `updateAbilityAttackLv` を使う）。

### 2.5 手書きの表（`scripts/appearingEnemy/overrides.ts`）

```ts
// 元資料の表記を unitData.json の名前に対応づける
export const unitNameAliases: Record<string, string> = {
  ウイッチクラフト: "ウィッチクラフト",
  バジリスク: "バシリスク"
};

// 区分の見出しをマップ名にする。空中城は見出しに国名が付いているので外す
export const sectionMapNames: Record<string, string> = {
  "空中城・セクション Ｉ": "セクション Ｉ",
  "空中城・セクション II": "セクション II",
  "空中城・セクション III": "セクション III"
};

// 規則でマップとエリアに分けきれない出現場所。キーは `${ページ}|${区分の見出し}|${出現場所}`
export const locationOverrides: Record<string, { map: string; area: string | null }> = {
  // §2.3 の一覧を見て埋める
};
```

`闇黒の支配者`（`闇黒の支配者１`／`２` のどちらか元資料から決められない）と `ガルアーノ(足)`／`(本体)` は別名表に入れず、未対応として別 Issue に回す。

### 2.6 出現敵の一覧（ドメイン層）

`src/domain/appearingEnemy.ts`（JSON を直接 import する。`masterData.ts` と同じ）:

| 関数 | 内容 |
|---|---|
| `listCountries(): string[]` | 国を現れた順に、重複なしで |
| `listMaps(country: string): string[]` | その国のマップ |
| `listAreas(country: string, map: string): (string \| null)[]` | そのマップのエリア。エリアの無いマップは `[null]` |
| `listAppearingEnemies(country: string, map: string, area: string \| null): AppearingEnemy[]` | 条件に合う出現敵 |
| `formatAppearingEnemyLabel(appearingEnemy: AppearingEnemy): string` | `Lv63 シーフ（ダガー）`／`Lv不明 ニンジャ（ソード）`／`Lv63 シーフ` |

---

## 3. 変更対象ファイルと変更内容

| # | ファイル | 種別 | 内容 |
|---|---|---|---|
| 1 | `.gitignore` | 変更 | `/scripts/appearingEnemy/source/` を追加 |
| 2 | `tsconfig.json` | 変更 | `include` に `"scripts/**/*.ts"`、`compilerOptions` に `"allowImportingTsExtensions": true`（Node で直接実行するため、スクリプト間の import は `.ts` 拡張子付きで書く。`noEmit` なので許される） |
| 3 | `package.json` | 変更 | `"build:appearing-enemy-data": "node scripts/appearingEnemy/buildAppearingEnemyData.ts"` |
| 4 | `scripts/appearingEnemy/pages.ts` | 新規 | §1.4 の表（ファイル名・国・国自身の区分の見出し）をリンク順に |
| 5 | `scripts/appearingEnemy/parseMonsterPage.ts` | 新規 | HTML 文字列 → 区分ごとの行（見出し・モンスターの欄の行・出現場所の欄の行） |
| 6 | `scripts/appearingEnemy/convertRows.ts` | 新規 | §2.2・§2.3 の規則（純粋関数）。行 → `AppearingEnemy[]` と、除外した名前 |
| 7 | `scripts/appearingEnemy/overrides.ts` | 新規 | §2.5 |
| 8 | `scripts/appearingEnemy/buildAppearingEnemyData.ts` | 新規 | 入口。`source/*.html` を Shift_JIS で読み、`unitData.json`・`initUnitLv.json` を `fs` で読み（`@/` は Node で解決できないため import しない）、変換・重複除去して JSON を書く。標準出力に「除外した名前（味方と同名／未対応）と件数」「使われなかった表の項目」「国ごとのマップ・エリアの木」を出す。冒頭のコメントに §3.1 の取得手順 |
| 9 | `src/assets/appearingEnemyData.json` | 新規（生成物） | §2.1 |
| 10 | `src/types/AppearingEnemy.d.ts`・`src/types/index.d.ts` | 新規・変更 | §2.1 の型 |
| 11 | `src/domain/appearingEnemy.ts` | 新規 | §2.6 |
| 12 | `src/domain/normalAttack.ts`・`src/domain/abilityAttack.ts` | 変更 | §2.4 |
| 13 | `src/composables/useNormalAttack.ts`・`useAbilityAttack.ts` | 変更 | `selectAppearingEnemy(side, appearingEnemy)` を追加して返す（§3.5） |
| 14 | `src/components/Common/AppearingEnemyDialog.vue` | 新規 | ボタンとダイアログ（§3.6） |
| 15 | `src/components/NormalAttack/InputData.vue`・`AbilityAttack/InputData.vue` | 変更 | 無効のボタンを 14 に置き換える |
| 16 | `src/components/AppBar.vue` | 変更 | クレジットの「各種データ元」に出現敵データの元サイトを追加する。表記は「アーク・ザ・ラッド　マニアックデータ」、リンク先は `https://www.h-eba.jp/arc2/index.html`（利用者指定）。既存の行と同じく `target="_blank" rel="noopener"` の `<a>` にする |
| 17 | `vite.config.ts` | 変更 | `manualChunks` で出現敵データを別チャンクにする（§3.7） |
| 18 | テスト | 新規・変更 | §4 |

### 3.1 元 HTML の取得手順（スクリプト冒頭のコメントにも書く）

実行環境のエージェントは `curl` を使えないので、利用者に `!` 付きで実行してもらう。サイトに負荷をかけないよう 1 秒ずつ空ける。

```bash
mkdir -p scripts/appearingEnemy/source && cd scripts/appearingEnemy/source && \
curl -s -o arc2.html https://www.h-eba.jp/arc2/arc2/arc2.html && \
for p in e_aldia yagos w_aldia clenia forles smeria romaria1 grey brakia millmana balballard amieg alalatos dungeon allibasha needel pole romaria2 castle; do \
  sleep 1; curl -s -o $p.html https://www.h-eba.jp/arc2/arc2/monster/$p.html; done
```

本計画の調査で取得したものが `/tmp/claude-1000/s/102664914721/scratchpad/heba/` にある（再起動で消える可能性がある）。残っていればコピーしてよい。`arc2.html` は未取得。

### 3.2 `parseMonsterPage.ts`

```ts
export interface MonsterPageSection {
  heading: string;
  rows: { monsterLines: string[]; locationLines: string[] }[];
}
export const parseMonsterPage = (html: string): MonsterPageSection[] => …
```

見出しは `/【<b>(.*?)(?:<\/b>|<br>)】/` で区切る（空中城の `<br>】` に対応）。行は `<tr>…</tr>` のうち `<td>` がちょうど 3 つのもの。

### 3.3 `convertRows.ts`

公開する関数（それぞれテストする）:

- `normalizeMonsterName(rawName: string): string`（§2.2 の 1-i〜iv）
- `splitLvAndWeapon(lines: string[]): { lv: number | null; weapon: string | null }[]`（§2.2 の 2）
- `resolveLocation(page: PageDefinition, sectionHeading: string, locationLines: string[]): { map: string; area: string | null }`（§2.3）
- `convertMonsterPage(page, sections, units): { appearingEnemies: AppearingEnemy[]; excludedNames: … }`（ユニットの判定と組み立て。`units` は名前・図鑑Lvの一覧と味方の名前の集合を引数で受け、ファイルを読まない）

### 3.4 ドメイン層

§2.4・§2.6 のとおり。`src/domain/appearingEnemy.ts` は Vue に依存しない（ESLint の `app/domain-layer` が検査する）。

### 3.5 コンポーザブル

`useNormalAttack.ts`:

```ts
const selectAppearingEnemy = (side: Side, appearingEnemy: AppearingEnemy): void => {
  const updated = selectNormalAttackAppearingEnemy(linkedSideOf(side), appearingEnemy);
  state.unitData[side] = updated.input;
  state.checkbox[side] = updated.checkbox;
};
```

`useAbilityAttack.ts` も同じ形にし、攻撃側のときは `selectUnit` と同じく特殊能力名を選べるものの先頭に変える。`selectUnit` と重複する「state に書き戻す＋特殊能力名を直す」部分はローカル関数に括り出してよい。

### 3.6 `AppearingEnemyDialog.vue`

- 中身: 起動ボタン（`color="info" variant="elevated"`、`mdi-magnify`、文言「マップデータからユニットを選択」）＋ `v-dialog`（`AppBar.vue` と同じく `v-model` の ref で開閉。`max-width="640"`）
- ダイアログの中: `v-select` を 4 つ（ラベル「国」「マップ」「エリア」「出現敵」）。`items` はドメイン層の関数から `computed` で作る。上の値を変えたら下の値を `null` に戻す（`watch` ではなく、各セレクトの `@update:model-value` で下を空にする。どの操作で何が消えるかがテンプレートから読めるように）
- エリア: `listAreas` が `[null]` のときはセレクトを出さず、`null` を選んだものとして扱う。`null` を含む複数の候補があるときは `null` を「（エリアの指定なし）」と表示する（`items` を `{ title, value }` にする）
- 出現敵: `items` は `{ title: formatAppearingEnemyLabel(e), value: e }`（`value` にオブジェクトを渡す。Vuetify の `v-select` は `item-value` 未指定なら `value` を使う）
- ボタン「攻撃側に反映」（`color="red"`）・「防御側に反映」（`color="indigo"`）。出現敵が未選択のときは `disabled`。押すと `emit("select", side, appearingEnemy)` してダイアログを閉じる。選んだ国〜出現敵は閉じても残す（続けて反対側にも入れやすいように）
- props は無し。emits: `select: [side: Side, appearingEnemy: AppearingEnemy]`
- 呼び出し側（各タブの `InputData.vue`）: `<appearing-enemy-dialog @select="selectAppearingEnemy" />`

### 3.7 `vite.config.ts`

`manualChunks` の `src/assets/` の判定より **前に**:

```ts
// 出現敵データは約 135 kB あり、マスターデータのチャンクに入れると上限（700 kB）を超えるため分ける
if (moduleId.endsWith("/src/assets/appearingEnemyData.json")) {
  return "appearing-enemy-data";
}
```

ビルド後に `.ci-build/assets/` に `appearing-enemy-data-*.js` ができ、`master-data-*.js` の大きさが変わらないことを確認する。

---

## 4. テスト方針

期待値は元資料と §1.3 の手計算から作る。テスト対象を実行して期待値を作らない。

### 4.1 ユニットテスト: `tests/unit/scripts/appearingEnemy/convertRows.spec.ts`・`parseMonsterPage.spec.ts`（新規）

`vitest.config.ts` の `include` は `tests/unit/**/*.spec.ts` なので設定の変更は不要。入力は元資料の行を写した短い UTF-8 の文字列をテストに直接書く（保存した HTML はコミットしないため読まない）。

- `parseMonsterPage`: 【見出し】ごとに区分ができる／空中城形式の `<br>】` の見出し／見出し行と `colspan=3` の行を読み飛ばす
- `normalizeMonsterName`: `B ミリル`→`ミリル`、`BWジーン`→`ジーン`、`WGデスドルイド`→`デスドルイド`、`W あやし火`→`あやし火`、`TYPE-Aクローン` は変わらない、`バジリスク(５体)`→`バシリスク`、`ＳＡ−１００`→`ＳＡ－１００`、`ウイッチクラフト`→`ウィッチクラフト`
- `splitLvAndWeapon`: §2.2 の例をすべて
- `resolveLocation`: 注記行を無視（`(最初の戦闘)` / `ニエンの森` → ニエンの森／null）、`Ｓ`・`Ｇ` を外す、時期の括弧を外す（`Ｓアゼンダ高地(過去)` → アゼンダ高地／null）、§2.3-5 の 4 規則、上書き表が規則より優先、国自身でない区分（グラウノルン／`Ｓ５Ｆ左端の部屋` → グラウノルン／５Ｆ左端の部屋）、空中城のマップ名
- `convertMonsterPage`: 味方と同名（`B トッシュ`）と未対応の名前が除外され `excludedNames` に入る／1 つの欄の複数 Lv が別の出現敵になる

### 4.2 ユニットテスト: `tests/unit/domain/appearingEnemy.spec.ts`（新規。実データを使う）

- ミルマーナ → グラウノルン → ５Ｆ左端の部屋 の出現敵のラベルが `["Lv63 シーフ（ダガー）", "Lv63 モンク（ロザリー）"]`（受け入れ条件）
- `listCountries()` に `ロマリア` が 1 つだけ含まれ、`ロマリアその１` を含まない。先頭が `東アルディア`（リンク順）
- エリアの無いマップ: `listAreas("ミルマーナ", "ラゼンの沼")` が `[null]`
- 味方の名前（`initUnitLv.json` の 21 体）がどの出現敵の `unitName` にも無い
- `formatAppearingEnemyLabel`: Lv 不明・武器なしの組み立て（テスト内で作ったオブジェクトで）

### 4.3 ユニットテスト: `normalAttack.spec.ts`・`abilityAttack.spec.ts`（既存に追記）

- 防御側を初期値（アーク Lv47）にして、空中城／セクション Ｉ／#1 の `{ unitName: "ブラックスカル", lv: 112, … }` を反映 → `unitName` ブラックスカル、`lv` 112、`appearanceLv` 112、`checkbox.appearanceLv` false、`baseAttack` 274、`baseDefense` 252（特殊能力は `baseMagic` 158 も）
- `lv: null` の出現敵を反映 → Lv・登場Lvが図鑑Lv（ブラックスカルなら 30。攻撃 90・防御 88・魔力 56）

### 4.4 E2E: `tests/e2e/normal-attack.spec.ts`・`ability-attack.spec.ts`（既存に追記）

`tests/e2e/helpers.ts` に、ダイアログを開いて 4 つのセレクトを順に選ぶヘルパーを追加する（`v-select` は `getByLabel(label)` をクリック → `getByRole("option", { name, exact: true })` をクリック。エリアを省くマップに対応するため、エリアは省略可能な引数にする）。

- 通常攻撃: ミルマーナ／グラウノルン／５Ｆ左端の部屋／`Lv63 シーフ（ダガー）` を「攻撃側に反映」→ ダイアログが閉じ、攻撃側のユニットがシーフ、Lv 63、登場Lv 63。続けて空中城／セクション Ｉ／#1／`Lv112 ブラックスカル（ライトフレイル）` を「防御側に反映」→ 防御側 Lv 112、登場Lv 112、基本防御力内部値 252
- 特殊能力: 空中城／セクション Ｉ／#1 のブラックスカルを「攻撃側に反映」→ Lv 112、基本魔力内部値 158、特殊能力の欄がブラックスカルの先頭の特殊能力に変わる

---

## 5. 利用するライブラリ API

インストール済みバージョン: vue 3.5.46 / vuetify 4.3.4 / vitest 5.1.1 / @playwright/test 1.65.1 / typescript 5.9.3。Node は `.nvmrc` の 24（調査時 v24.22.1）。実装時に `node_modules/<pkg>/package.json` で再確認する。

| API | 本計画での使い方 | 一次情報 |
|---|---|---|
| Node の TypeScript 直接実行（型の除去） | `node scripts/…/x.ts`。`enum`・`namespace` など型の除去だけで消えない構文は使わない。相対 import は `.ts` 付き | https://nodejs.org/api/typescript.html |
| `TextDecoder("shift_jis")` | 元 HTML の読み込み（Node の full ICU で使える。確認済み） | https://nodejs.org/api/util.html#class-utiltextdecoder |
| TypeScript `allowImportingTsExtensions` | `.ts` 付きの import を型チェックで許す（`noEmit` が必要） | https://www.typescriptlang.org/tsconfig/#allowImportingTsExtensions |
| Vuetify `v-dialog`（`v-model`） | `AppBar.vue` と同じ | https://vuetifyjs.com/en/components/dialogs/ |
| Vuetify `v-select`（`items` に `{ title, value }`、`@update:model-value`） | 4 つの連動セレクト | https://vuetifyjs.com/en/components/selects/ |
| Vite `build.rollupOptions.output.manualChunks` | 出現敵データを別チャンクに | https://vite.dev/config/build-options#build-rollupoptions |
| Playwright `getByLabel` / `getByRole("option")` | セレクトの操作 | https://playwright.dev/docs/locators |

---

## 6. ブラウザでの動作確認

サーバーの準備は `issue118-…-implementation-plan.md` の §6.1 と同じ（他の作業ディレクトリのサーバーを使わない・止めない。空きポートで自分で `npx vite --host 127.0.0.1 --port <空き> --strictPort` を起動し、確認後に自分が起動したものだけ止める）。

| # | 操作 | 期待する結果 |
|---|---|---|
| 1 | 通常攻撃タブで「マップデータからユニットを選択」を押す | ダイアログが開き、国のセレクトだけが選べる |
| 2 | 国「ミルマーナ」→ マップ「グラウノルン」→ エリア「５Ｆ左端の部屋」 | 出現敵の候補が `Lv63 シーフ（ダガー）`・`Lv63 モンク（ロザリー）` |
| 3 | マップを「ラゼンの沼」に変える | エリアのセレクトが消え、出現敵の選択が空になり、候補にスライムボンバーとパラライズフライが出る |
| 4 | 国を「ロマリア」にする | マップの候補にロマリアその１・その２ 由来のマップがまとめて出る |
| 5 | グラウノルン／５Ｆ左端の部屋／シーフ を選び「攻撃側に反映」 | ダイアログが閉じ、攻撃側がシーフ Lv63・登場Lv63 |
| 6 | 再度開き、空中城／セクション Ｉ／#1／ブラックスカル を「防御側に反映」 | 防御側が Lv112・登場Lv112・基本防御力内部値 252 |
| 7 | 特殊能力タブで同じブラックスカルを「攻撃側に反映」 | Lv112、基本魔力内部値 158、特殊能力の欄が切り替わる |
| 8 | Lv 不明の出現敵（クレニア／闘技場／連魔陣 のニンジャなど）を反映 | 候補の表示が `Lv不明 …`、反映後の Lv は図鑑Lv |
| 9 | ダークモードに切り替えてダイアログを開く | 文字とボタンが読める |
| 10 | 幅 400px 程度の画面 | ダイアログがはみ出さない |

---

## 7. 品質管理の手順

`issue118-…-implementation-plan.md` §7 と同じ（CI の `quality` ジョブと同じ順: lint → type-check → test:unit → build:temp → docs 不変の確認 → `.nojekyll` の確認 → `.ci-build` に対する E2E）。加えて:

- `npm run build:appearing-enemy-data` を再実行し、`git status --porcelain -- src/assets/appearingEnemyData.json` が空（再生成で差分が出ない）
- `npm run lint` は `--max-warnings 0`（#121 以降）。整形の自動修正は変更したファイルだけに限定する
- ビルドで `appearing-enemy-data` チャンクができ、どのチャンクも 700 kB 以下

## 8. 実装の順序

1. §3.1 で元 HTML を用意する（利用者に依頼）
2. `tsconfig.json`・`package.json`・`.gitignore` を変える
3. §4.1 のテストを書いて失敗を確認 → `parseMonsterPage.ts`・`convertRows.ts`・`overrides.ts`・`pages.ts` を実装して緑にする
4. `buildAppearingEnemyData.ts` を実装して実行。出力されたマップ・エリアの木と除外一覧を確認し、上書き表を埋める。**判断に迷う出現場所は一覧にして利用者に確認する**。上書き表の項目ごとに §4.1 にテストを足す必要はない（表は利用者の判断の記録で、規則ではないため）
5. 型・`appearingEnemy.ts` を §4.2 のテスト先行で実装
6. §2.4 を §4.3 のテスト先行で実装 → コンポーザブル（§3.5）
7. ダイアログ（§3.6）・`InputData.vue`・`AppBar.vue`・`vite.config.ts`
8. §4.4 の E2E
9. §7 → §6

## 9. コミット・PR

- ブランチ: master から `feat/123-select-appearing-enemy`
- 生成スクリプトと手書きの表、生成した JSON は同じコミットに入れる（表を変えたら JSON も変わることがレビューで見えるように）。`GLOSSARY.md` の用語の追記（済み）も含める
- コミット本文に「なぜ」: 取得と変換を分けた理由、元 HTML をコミットしない理由、別チャンクにした理由、反映を既存の操作の組み合わせにした理由
- PR 本文に、意図的にやらなかったこと（未対応の約 45 体・味方と同名の敵・Lv 補完・武器の反映は別 Issue、戦闘ごとの選択は作らない）と、スクリプトが出した除外一覧を書く
- `git commit` / `git push` が許可されていない場合は、利用者に依頼する

## 10. 利用者に確認すること

1. ~~保存した元 HTML をコミットしない（§2 の 3）でよいか~~ → コミットしない（合意済み）
2. ~~クレジットに載せる元サイトの表記~~ → 「アーク・ザ・ラッド　マニアックデータ」 `https://www.h-eba.jp/arc2/index.html`（合意済み）。wiki は別 Issue で使うときに載せる
3. §2.3 の上書き表の中身（実装の手順 4 で一覧にして確認する）

---

## 11. 実装時に計画から変えたこと

- スクリプトの拡張子を `.ts` から `.mts` にした。`package.json` に `"type"` が無いため、`.ts` では Node が `MODULE_TYPELESS_PACKAGE_JSON` の警告を出す。`"type": "module"` を足すと既存の設定ファイルの扱いが変わりうるので、スクリプトだけ ES モジュールと明示した（`tsconfig.json` の `include` は `scripts/**/*.mts`）
- 識別子の正規表現は `\x00` を使うと ESLint の `no-control-regex` に当たるため、`/^[A-Z]+(?: |(?=\P{ASCII}))/u` にした
- 反映のユニットテストは、ユニットの選択のテストがある `tests/unit/domain/linkedInput.spec.ts` に追加した（計画では `normalAttack.spec.ts`・`abilityAttack.spec.ts`）
- 生成した JSON は整形込みで約 165 kB、ビルド後の `appearing-enemy-data` チャンクは約 128 kB。`master-data` は 613.87 kB のまま
- E2E のヘルパー `applyAppearingEnemy` で、Vuetify 4 の `v-select` の都合に合わせた: 入力欄の上に選択値の表示が重なるので `force` でクリックする／`force` は静止を待たないので、先に「閉じる」ボタンを `trial` クリックしてダイアログが静止するのを待つ／一覧は仮想スクロールなので、候補が描画されるまでホイールで送る
- ダイアログの見出しが 400px 幅で切れたので `text-wrap` を付けた
- 闘技場（連魔陣）などに元資料どおり `Lv1 とうめい` が出る（`とうめい` は unitData にある図鑑Lv 51 のユニット）
- 上書き表は利用者と確認して埋めた: インディゴスの中の場所（`インディゴス・(下水道)`・`インディゴス・(路上)`・`インディゴス宝石店`・`インディゴス酒場`）→ マップ「インディゴス」、`サナグ平原` → `ザナグ平原`（誤字）、`ロマリア地下道Ａ`〜`Ｆ` → マップ「ロマリア地下道」、`キメラ研究所実験室` → キメラ研究所／実験室、`パレンシアタワー脱出部屋` → パレンシアタワー／脱出部屋
- 遺跡ダンジョンは国「アララトス」のマップ「遺跡ダンジョン」にした（利用者の判断）
- 表を 2 つ足した: マップ名を国ごとに付け替える `mapRenames`（`ロマリア|キメ研` → `キメラ研究所`。部屋ごとの出現場所をすべて上書き表に書かずに済むように）と、ユニット一覧にあっても出さない `excludedUnitNames`（`とうめい`。闘技場の数合わせの透明なユニット）
- 注記の行に書かれた部屋名（ガルアーノの屋敷の `(中央ホール)` など）は合意どおり無視したまま。部屋ごとに分けるには上書き表のキーに注記を含める必要があり、要望が出てから対応する
- 出現敵は 888 件

