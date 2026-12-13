# Issue #91 実装計画: Store・Mixin の廃止、Composition API への移行、計算ロジックのドメイン層への切り出し

この文書は、Issue #91（親）とそのサブ Issue 12 件（#92〜#103）をすべて実装するための計画である。本文書だけで実装に着手できるように書いている。Issue 本文は `gh issue view <番号>` で読めるが、実装に必要な判断はすべてここに書いてある。

---

## 0. 最初に読むこと

### 0.1 何をするか

アークザラッド2のダメージ計算機（Vue 3.5 + Vuetify 4 + Vite 7、GitHub Pages で `docs/` を配信）の内部構造を作り直す。**利用者から見た動作（見た目・計算結果・操作の流れ・文言）は一切変えない。** 例外は **保存データ** の形式だけで、版番号を付け、古い形式のデータは黙って捨てる（#101）。

用語は `GLOSSARY.md` に従う。**通常攻撃**（コード上 `NormalAttack`）、**特殊能力**（`AbilityAttack`）、**攻撃側**（`attack`）、**防御側**（`defense`）、**保存データ**（`storeData` / 本計画で導入する `entries`）。

### 0.2 進め方: サブ Issue ごとに 1 PR、master へ直接

サブ Issue 1 件を 1 ブランチ・1 PR にし、`master` にマージする。依存関係（GitHub の blocked-by に登録済み）と実施順は次のとおり。

| 順 | Issue | 内容 | blocked by |
|---|---|---|---|
| 1 | #92 | ドメイン層を新設し、計算関数・検索・選択肢の定義を移す（機械的な移動） | なし |
| 2 | #93 | 綴りの誤り（Week→Weak、Dameg→Damage）を直す | #92 |
| 3 | #94 | データの型を締める（ユニットデータの型、検索結果、`Side` 型） | #93 |
| 4 | #95 | 枠組みと共通コンポーネントを `<script setup>` に。Result を削除 | なし（#94 の後に行うと衝突が少ない） |
| 5 | #96 | 連動する値の更新をドメイン関数にする | #94 |
| 6 | #97 | 通常攻撃の計算結果をドメイン層の入口で出す | #94 |
| 7 | #98 | 特殊能力の計算結果と選べる特殊能力の一覧をドメイン層で出す | #94（#97 の後に行う。§4.6 参照） |
| 8 | #99 | 通常攻撃を composable と `<script setup>` に移す | #96, #97 |
| 9 | #100 | 特殊能力を composable と `<script setup>` に移す | #96, #98（#99 の後に行う） |
| 10 | #101 | 保存データを共通化し、版番号を持たせる | #99, #100 |
| 11 | #102 | 入力フォームの共通部分を共有部品にする | #99, #100（#101 の後に行うと衝突が少ない） |
| 12 | #103 | ユニット情報の表示を共有部品にする | #99, #100 |

- ブランチ名の例: `refactor/92-domain-layer`、`refactor/93-fix-spelling` …。
- PR 本文の末尾に `Closes #<番号>` を書く。親 #91 は #103 のマージ後、すべての完了条件を確かめてから閉じる（§6）。
- **`docs/` は一切書き換えない。** `docs/` は GitHub Pages の公開物で、`npm run build` は `docs/` を上書きする。ビルドの確認は必ず `npm run build:temp`（出力先 `.ci-build/`、git 管理外）で行う。公開（`docs/` の更新）は本 Issue の範囲外で、利用者に見える版の更新は別途ユーザーが判断する。そのため master へマージしても公開物は変わらない（統合ブランチは不要）。

### 0.3 着手前に確認すること

1. 作業ツリーの状態: 本計画の作成時点（2026-12-14）で、次の 3 ファイルの変更が **master にコミットされていない**（作業ツリーにだけある）。Issue #91 は ADR-0004 を「記録済み」としているため、これらが master に入っている前提で進める。

   - `agent-docs/adr/0004-composables-instead-of-pinia.md`（新規。Store と Mixin を Pinia ではなく composable に置き換える）
   - `agent-docs/adr/0001-options-api-as-interim-for-vue3-migration.md`（`status: superseded by ADR-0004` に変更）
   - `GLOSSARY.md`（「保存データ」の項を追加）

   `git show master:agent-docs/adr/0004-composables-instead-of-pinia.md` が失敗する（master にまだ無い）場合は、自分でコミットせず、ユーザーにコミットするかを確認してから進める。

2. Node は `.nvmrc` の 24 系（作成時点の実機は v24.22.1）。`npm ci` を済ませる。

3. 作成時点のベースライン（master `fd628bd`）: `npm run lint` は 0 errors / 26 warnings、`npm run type-check` は成功、`npm run test:unit` は 42 tests passed。警告 26 件の大半は `@typescript-eslint/no-non-null-asserted-optional-chain`（`calc.ts` と Mixin の `!`）で、#94 でほぼ消える見込み。

### 0.4 全 PR に共通する規則

1. **動作を変えない。** 計算式・判定・表示条件・文言・項目の並び・ツールチップを変えない。現行コードに計算の誤りや不自然な判定（例: §2.4 の「隠れたトグルの値が計算に効く」）を見つけても直さず、PR 本文に書いたうえでユーザーに Issue 化を提案する（Issue の作成はユーザーの了承を得てから）。
2. **浮動小数点の計算順序を変えない。** 期待値・確率は `(合計 / 6) * 発生率 / 100` のような順で計算しており、順序を変えると丸めで表示がずれうる。移すときは式をそのまま写す（§2 のコード例も現行の順序に合わせてある）。
3. **ユニットテストの期待値は、今のアプリの画面に出る値から取る。** コードを実行した結果を写さない。取り方は §5.3。
4. **E2E は既存のものを安全網にする。** #101 で書き換える 2 件を除き、`tests/e2e/` のテストを変更しない（#93 のフィクスチャのキー名変更を除く）。
5. 命名は `~/.claude/skills/code-naming/SKILL.md`、コメントは `~/.claude/skills/code-comments/SKILL.md` に従う（`get` で始まる名前を新しく作らない、`change`/`check`/`data`/`result` を避ける、コメントは Why not と出典だけ）。本計画の命名はこれに従って決めてある。既存の名前（`fixValue`、`calcBasicAttack`、`NormalAttackStateUnitData` など）は、本計画が改名を指示したものだけ改名する。
6. 1 PR ごとに §5 の品質管理手順と §7 のブラウザ確認を行う。
7. コミットログと PR 本文には「なぜ」を書く（code-comments スキル）。本計画にしか書かれていない判断理由（例: 入れ替えでチェックを入れ替えない、版番号を一覧全体に 1 つ持つ）は、その行に必要ならコードコメントへ、変更全体の背景なら PR 本文へ移す。
8. このリポジトリの実行環境では `git commit`・`git push` などが自動では許可されていないことがある。許可されていなければ、変更と品質管理の結果をまとめてユーザーにコミット・PR 作成を依頼する。

---

## 1. 現状のコード（作成時点で実在するもの）

```
src/
  main.ts                       createApp(App).use(vuetify).mount("#app")
  App.vue                       Options API（defineComponent）
  plugins/vuetify.ts            createVuetify（dark テーマ、underlined 既定など）
  styles/vuetify2-layout.css
  shims-vue.d.ts
  assets/
    unitData.json (240件) classData.json (73件) abilityData.json (89件) initUnitLv.json (21件)
    formItems.ts                選択肢: debuff, attackBuff, defenseBuff, magicBuff, skillLevel,
                                abilityLv, counterLevel, charge, direction, weaponElement, slayerAndGuard
    logo.png
  util/
    calc.ts                     計算関数（後述）
    find.ts                     slayerAndGuard(id), unitData(name), classData(name), abilityData(name)（すべて `!` で握りつぶし）
  types/
    index.d.ts                  ClassData, State, UnitData, AbilityData を再エクスポート
    UnitData.d.ts               json-schema-to-typescript の自動生成（The…Schema 型 85 個 + `[k: string]: any`）
    ClassData.d.ts AbilityData.d.ts
    State.d.ts                  StateUnitData, StateCheckboxInterface, StateInterface（インデックスシグネチャあり）
    NormalAttack/State.d.ts     NormalAttackStateUnitData, NormalAttackStateInterface（damageResult: number[][]）
    AbilityAttack/State.d.ts    AbilityAttackStateUnitData, AbilityAttackStateCheckboxInterface, AbilityAttackStateInterface（damageResult: number[]）
  components/
    AppBar.vue Contents.vue NormalAttack.vue AbilityAttack.vue
    Common/InputDataFormTextField.vue
    NormalAttack/
      store.ts                  reactive な state + 約40個の set…Action
      Mixin.ts                  set… を1対1で包む methods、updateParam、updateLvAndCheckboxFromUnitName、
                                updateDamageResult（属性・方向・スレイヤー判定を含む）、deep watch
      InputData.vue             計算結果の表示（min/max/期待値/ヒット率/防御率/回避率/しきい値以上の確率）＋保存 UI
      InputData/InputDataForm.vue  約760行。computed の get/set で Mixin を呼ぶ
      Description.vue           ダメージ表（8パターン×6）と発生率
      Description/DescriptionUnitData.vue  HP/MP など
      Result.vue                どこからも使われていない
    AbilityAttack/  （同じ構成。Result.vue は無い）
tests/
  unit/calc.spec.ts             42 件。通常攻撃・特殊能力の計算関数のテスト
  e2e/ helpers.ts fixtures.ts normal-attack.spec.ts ability-attack.spec.ts save-and-restore.spec.ts
       saved-data/normalAttack.json saved-data/abilityAttack.json（移行前のアプリが保存した文字列そのもの）
vite.config.ts vitest.config.ts playwright.config.ts tsconfig.json eslint.config.mjs
.github/workflows/ci.yml        lint → type-check → test:unit → build:temp → docs 無変更の確認 → E2E（.ci-build）
```

`src/util/calc.ts` の公開関数・定数: `chargePowList`、`skillPattern`、`counterSkillPattern`、`fixValue`、`initDamageResult`、`initAbilityDamageResult`、`calcParameter`、`calcParameterWithWeekEnemy`、`calcBasicAttack(state, unitData, classData)`、`calcAttack(basicAttack, state)`、`calcBasicDefense(state, unitData, classData)`、`calcDefense(basicDefense, state, isNoArmor)`、`calcBasicMagic(stateUnitData, unitData, classData)`、`calcMagic(basicMagic, equipmentMagic)`、`calcBasicDamage`、`calcAddDamage`、`calcConditionDamage`、`skillPatternProbability`、`calcAbilityDamage`。

### 1.1 現行の振る舞いで、移すときに必ず保つもの

コードを読まないと気づきにくいものを挙げる。どれも「直さず、そのまま保つ」。

| # | 振る舞い | 現行の場所 |
|---|---|---|
| B1 | 入力欄の値は、フォームの computed setter で丸めてから Store に入る。Lv・登場Lv は `fixValue(v, 1, 1000)`、基本攻撃力/防御力/魔力内部値は `fixValue(v, 1, 2499)`、武器ATT・他装備ATT・防具1DEF・防具2DEF・他装備DEF・装備MAG は `fixValue(v * 5, 0, 2499) / 5`、装備魔防御は `fixValue(v, 0, 5)`。`v-text-field type="number"` は文字列を emit するが、`fixValue` の `Math.floor` で数値になる | 両 InputDataForm.vue |
| B2 | ユニット名を変えると: (1) 図鑑Lv（`bookLv`）があれば Lv・登場Lv をそれにし、登場Lvのチェックを外す。無ければ `initUnitLv.json` の Lv にし、チェックを付ける。どちらも無ければ何もしない。(2) 続けて B3 の再計算 | Mixin `setUnitName` |
| B3 | Lv・登場Lv の変更後の再計算: ユニットのクラスが見つからなければ何もしない。手入力チェックが外れている基本攻撃力・基本防御力（特殊能力では基本魔力も）を `fixValue(calcParameter(...), 1, 2499)` で入れ直す。通常攻撃だけ、カウンターLv（反撃Lv）を `counterLv3 → 2 → 1` の順に「Lv がクラスの閾値以上か」で決め、どれにも当たらなければ 0 | Mixin `updateParam` |
| B4 | Lv を変えたとき、登場Lvのチェックが外れていれば登場Lvを Lv と同じにしてから B3 | Mixin `setLv` |
| B5 | 手入力チェック（登場Lv・基本攻撃力・基本防御力・基本魔力）の切り替えでは何も再計算しない | Mixin `set…Checkbox` |
| B6 | 入れ替えボタンは `unitData` の attack/defense だけを入れ替え、`checkbox` は入れ替えない | store `swapUnitDataAction` |
| B7 | リセットボタンは `unitData` だけを初期値に戻し、`checkbox` は戻さない | store `initUnitDataAction` |
| B8 | 特殊能力で攻撃側のユニット名を変えたら、選べる特殊能力の先頭を選ぶ（B2・B3 の後） | Mixin `setUnitName` |
| B9 | 「入力値以上のダメージが発生する確率」の入力値は、タブごとのコンポーネントのローカル状態（初期値 0）で、保存データに含まれない | InputData.vue `damage` |
| B10 | 保存データの読込は `unitData` と `checkbox` を丸ごと置き換える（`damageResult` も書き戻すが、直後に deep watch が再計算するので表示には効かない） | InputData.vue `loadData` |
| B11 | 保存一覧の読込は、各タブの InputData が最初に表示されたとき（mounted）。JSON のパースに失敗したら `localStorage.removeItem` | InputData.vue `mounted` |
| B12 | 通常攻撃の判定はコードのとおりに保つ（§2.4）。弱点・耐性のトグルが画面で隠れていても、保存されている値は計算に効く | Mixin `updateDamageResult` |

---

## 2. 最終形（#103 完了時）

### 2.1 ディレクトリ構成

```
src/
  domain/                         ← 新設。Vue を import しない
    masterData.ts                 ユニット・クラス・特殊能力の検索、一覧（#92 で find.ts を移す。#94 で改名・型付け）
    formOptions.ts                選択肢の定義（#92 で assets/formItems.ts を移す）
    parameter.ts                  通常攻撃・特殊能力で共通のパラメーター計算と入力値の丸め
    linkedInput.ts                連動する値の更新の共通部分（#96）
    element.ts                    属性トグルの表示判定の型 ElementToggles（#97）
    normalAttack.ts               通常攻撃の計算表・計算関数・入口・連動更新・属性判定
    abilityAttack.ts              特殊能力の計算関数・入口・連動更新・選べる特殊能力の一覧・属性判定
    unitProfile.ts                ユニット情報の表示値（#103）
  composables/                    ← 新設（#99〜）
    useNormalAttack.ts
    useAbilityAttack.ts
    useSavedData.ts               （#101）
  components/
    App 系（AppBar.vue Contents.vue NormalAttack.vue AbilityAttack.vue）
    Common/
      InputDataFormTextField.vue
      SavedDataCard.vue           （#101）
      UnitProfileCard.vue         （#103）
      SideForm/                   （#102）SideFormCard.vue UnitAndLvFields.vue BaseParameterField.vue
                                  BuffSelect.vue StatusSwitch.vue EquipmentValueField.vue
                                  SlayerGuardSelect.vue ElementSwitch.vue
    NormalAttack/  InputData.vue InputData/InputDataForm.vue Description.vue Description/DescriptionUnitData.vue
    AbilityAttack/ InputData.vue InputData/InputDataForm.vue Description.vue Description/DescriptionUnitData.vue
  types/
    index.d.ts Side.d.ts UnitData.d.ts ClassData.d.ts AbilityData.d.ts State.d.ts
    NormalAttack/State.d.ts AbilityAttack/State.d.ts
tests/unit/domain/
    masterData.spec.ts linkedInput.spec.ts normalAttack.spec.ts abilityAttack.spec.ts unitProfile.spec.ts
```

削除されるもの: `src/util/`（#92）、`src/assets/formItems.ts`（#92）、`src/components/NormalAttack/Result.vue`（#95）、両 `store.ts`・`Mixin.ts`（#99・#100）、`tests/unit/calc.spec.ts`（#97・#98 で中身を移し終えたら）、`clone`・`@types/clone`（#101）。

`*.d.ts` の型ファイルは今の置き場所（`src/types/`）を使い続ける。ドメイン層は `@/types` から型を import してよい（型は Vue に依存しない）。

### 2.2 ファイル名の規約

既存に合わせる。TypeScript モジュールは lowerCamelCase（`formItems.ts`、`calc.ts` に倣う）、Vue コンポーネントは PascalCase、テストは `tests/unit/**/*.spec.ts`（`vitest.config.ts` の `include` がこれを拾う）。

### 2.3 層の責務

| 層 | 持つもの | 持たないもの |
|---|---|---|
| `src/domain/` | 計算・判定・連動の規則・選択肢・検索。入力（攻撃側・防御側の入力とチェック）を受け取り値を返す純粋関数 | Vue、`localStorage`、表示用の文字列の組み立て（`toFixed` や「％」の付加） |
| `src/composables/` | モジュールに 1 つの reactive な state、computed で導出した計算結果、名前の付いた操作（ユニット選択・Lv 更新・入れ替え・リセット・保存データの適用）、保存データの読み書き | 計算式・判定 |
| `src/components/` | 表示、入力欄と state の `v-model`、表示用の整形（`toFixed(2) + "％"` など） | 計算式・判定 |

### 2.4 通常攻撃の判定（現行 Mixin `updateDamageResult` と InputDataForm.vue の computed から、そのまま写す）

- 武器が有効: `!attackSide.isNoWeapon`
- 飛行敵ボーナスが有効: `!isNoWeapon && attackSide.isBonusToFlyable`
- 攻撃属性（計算用）: 武器属性 `weaponElement !== 0 && !isNoWeapon` なら `weaponElement[weaponElement].name`、そうでなければ攻撃側ユニットの `element`。そのうえで飛行敵ボーナスが有効なら `"飛行敵"`。
- 弱点: 「飛行敵ボーナスが有効かつ防御側ユニットが `isFlyable`」または `defenseSide.isWeakElement`（#93 前は `isWeekElement`）。
- 耐性: 攻撃属性（計算用）が `"無"` でなく、かつ「攻撃属性 === 防御側ユニットの `element`」または `defenseSide.isResistElement`。
- 方向倍率: `direction` が 0 なら `frontDamageScale`、1 なら `sideDamageScale`、2 なら `backDamageScale`、それ以外は 1。
- スレイヤー: `!isNoWeapon && slayerAndGuardの名前(attackSide.equipmentSlayer) === 防御側ユニットの slayer`。
- ガード: `!defenseSide.isNoArmor && slayerAndGuardの名前(defenseSide.equipmentGuard) === 攻撃側ユニットの slayer`（防具の装備可否 `isEquipableArmor` は見ない）。
- 防御力計算の「防具なし」: `defenseSide.isNoArmor || !防御側ユニット.isEquipableArmor`。
- フォームの弱点トグルの表示条件: 攻撃属性（表示用＝飛行敵に置き換える前のもの）が `"無"` でなく、かつ飛行敵ボーナスが無効。耐性トグル: それに加えて攻撃属性（表示用）!== 防御側ユニットの `element`。ラベルは `攻撃属性（表示用） + "属性弱点"` / `"属性耐性"`。

特殊能力:

- 攻撃属性: 特殊能力の `element`（`null` があり得る）。
- 弱点: `defenseSide.isWeakElement` だけ。
- 耐性: `攻撃属性 !== "無"` かつ（`攻撃属性 === 防御側ユニットの element` または `defenseSide.isResistElement`）。特殊能力の element が `null` のときも `null !== "無"` が真になる点を含め、そのまま写す。
- フォームの弱点トグルの表示条件: `攻撃属性 !== null`。耐性トグル: `攻撃属性 !== null && 攻撃属性 !== 防御側ユニットの element`。
- スレイヤー・ガードは通常攻撃と同じ式。
- 消費MP: `abilityLv === 1` なら `mp1`、`=== 2` なら `mp2`、それ以外は `mp3`。
- 魔防御: `防御側ユニットの basicMagicDefense + fixValue(defenseSide.equipmentMagicDefense, 0, 5)`。
- 攻撃力に依存する特殊能力（`type === "攻撃力"`）: `power = floor(攻撃側の攻撃力 / 5)`、`difference = 攻撃側の魔力 - 防御側の防御力`。魔力に依存する特殊能力: `power = floor(攻撃側の魔力 / 5)`、`difference = 攻撃側の魔力 - 防御側の魔力`。

---

## 3. 利用するライブラリ API（インストール済みバージョンでの書き方と出典）

作成時点のインストール済みバージョン（`node_modules/*/package.json` で確認）: vue 3.5.46、vuetify 4.3.4、vite 7.3.8、vitest 5.1.1、@playwright/test 1.65.1、typescript 5.9.3、vue-tsc 3.3.14、eslint-plugin-vue 10.12.1、clone 2.1.2、Node 24.22.1。

### 3.1 Vue 3.5: `<script setup>` と型付きの props / emits

```vue
<script setup lang="ts">
import type { Side } from "@/types";

// 型引数で props を宣言する。3.5 以降は分割代入した props もリアクティブで、既定値を書ける
const { target, hasCheckbox = false } = defineProps<{
  target: Side;
  hasCheckbox?: boolean;
}>();

// emits は名前付きタプルで引数の型を書く
const emit = defineEmits<{
  swap: [];
  selectUnit: [unitName: string];
}>();
</script>
```

- 出典: https://vuejs.org/api/sfc-script-setup.html#type-only-props-emit-declarations （`change: [id: number] // named tuple syntax`）、https://vuejs.org/api/sfc-script-setup.html#reactive-props-destructure （"In Vue 3.5 and above, variables destructured from the return value of `defineProps` are reactive."）、https://vuejs.org/guide/typescript/composition-api.html#typing-component-props 、https://vuejs.org/guide/typescript/composition-api.html#typing-component-emits
- 制約: `defineProps` / `defineModel` などのマクロに渡すオプションは `<script setup>` 内のローカル変数を参照できない（"the options cannot reference local variables declared in setup scope." 同ページ #reactive-props-destructure 付近）。import したものは参照できる。
- テンプレートで props を `target` のまま参照できる。分割代入した props を `watch` に渡すときは `() => target` のように getter で包む（同ページの注意）。本計画では `watch` を使わない。
- 分割代入した props を子コンポーネントに渡すとき、テンプレートの `:target="target"` はそのままでよい。

### 3.2 Vue 3.4+: `defineModel()`

```ts
// v-model:value と v-model:checkbox の 2 つを受ける
const value = defineModel<number>("value", { default: 0 });
const checkbox = defineModel<boolean>("checkbox", { default: false });
```

- 出典: https://vuejs.org/guide/components/v-model.html#v-model-arguments （`defineModel('title')`）、https://vuejs.org/guide/components/v-model.html#basic-usage （`defineModel({ default: 0 })`）。3.4 以降で使える（https://vuejs.org/api/sfc-script-setup.html#definemodel "Only available in 3.4+"）。
- `defineModel` は props `value` と emits `update:value` を同時に宣言する。親が `v-model:value` を渡さない場合はローカルの ref として振る舞う。
- 本計画で `defineModel` を使うのは #102 の共有部品（`v-model` を受ける `BuffSelect` など）。
- `InputDataFormTextField` の数値の丸め（B1）は `defineModel` の `set` 変換に書かない。`set` に渡すオプションは props（丸め関数）を参照できない（§3.1 の制約）ため。丸めは明示的な emits で行う（§4.4・§4.8）。

### 3.3 モジュールに 1 つ持つ state（composable）

```ts
import { reactive, computed } from "vue";

// モジュールの評価時に 1 度だけ作るので、どのコンポーネントから useNormalAttack() を呼んでも同じ state を共有する
const state = reactive({ /* ... */ });
const calculation = computed(() => calculateNormalAttack(state.unitData.attack, state.unitData.defense));

export const useNormalAttack = () => ({ state, calculation /* 操作 */ });
```

- 出典: https://vuejs.org/guide/scaling-up/state-management.html#simple-state-management-with-reactivity-api （"you can use `reactive()` to create a reactive object, and then import it into multiple components"。同節に "global state, created in module scope" の例）、https://vuejs.org/guide/reusability/composables.html
- `computed` をコンポーネントの外（モジュール評価時）で作っても動く（作成時点に `node -e` で確認: モジュールで作った `computed` が `reactive` の変更に追従した）。アプリの寿命の間ずっと使うので、停止しなくてよい。

### 3.4 `toRaw()` と `structuredClone()`（#101）

- `structuredClone(reactiveProxy)` は **`DataCloneError` を投げる**。作成時点に vue 3.5.46 + Node 24 で確認した（`structuredClone(reactive({a:{x:1}}).a)` → `DataCloneError: #<Object> could not be cloned.`、`ref([...]).value[0]` も同じ）。MDN は複製できるのを "only plain objects" としている。
- `structuredClone(toRaw(proxy))` は成功する（同じく確認済み）。`reactive` に代入したオブジェクトは内部では素のオブジェクトとして保持されるため、`toRaw(state)` 全体の複製も成功する（確認済み）。
- 出典: https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone （Exceptions: "`DataCloneError` … Thrown if any part of the input value is not serializable."）、https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm （"`Object` objects: but only plain objects"）、https://vuejs.org/api/reactivity-advanced.html#toraw （"Returns the raw, original object of a Vue-created proxy."）

### 3.5 Vuetify 4

- テーマの切り替え（#95 の AppBar）: `const theme = useTheme(); theme.global.name.value` で現在名、`theme.change("dark" | "light")` で切り替え。`ThemeInstance` の型 `change: (themeName: string, transition?: boolean | ThemeTransitionOptions) => Promise<void>` を `node_modules/vuetify/lib/composables/theme.d.ts`（vuetify 4.3.4、55 行目）で確認した。現行の `AppBar.vue` もこの API で動いている。公式ページ https://vuetifyjs.com/en/features/theme/ は作成時点に本文を機械取得できなかったため、型定義を一次情報とする（ソース: https://github.com/vuetifyjs/vuetify/blob/master/packages/vuetify/src/composables/theme.ts ）。戻り値の Promise は待たなくてよい（現行も待っていない）。
- `v-text-field` の `modelValue` の型は `unknown`/`any`（`node_modules/vuetify/lib/components/VTextField/VTextField.d.ts`）。`type="number"` でも入力中の値は文字列で emit される。だから B1 の丸めで `Number()` / `Math.floor` を通す必要がある。
- `v-autocomplete` の候補が 0 件のときは、`role="option"` の要素を出さず「No data available」とだけ表示する（作成時点に開発サーバーで確認）。#101 の E2E で使う。
- 既存の書き方（`v-model:value` 等、`v-tooltip` の `activator` スロット `{ props: activatorProps }`、`inset="material"` など）は変えない。

### 3.6 Vitest 5

`import { describe, it, expect } from "vitest"`。`expect(x).toEqual(y)`、`expect(x).toBe(y)`、`expect(x).toBeCloseTo(y, 2)`、`it.each`。浮動小数点の割合（ヒット率など）は、画面の表示桁（小数 2 桁）で比べるため `toBeCloseTo(期待値, 2)` を使う（例: ヒット率 72.16％ → `expect(calculation.hitRate).toBeCloseTo(72.16, 2)`）。整数（ダメージ・期待値・防御率の表示値・回避率）は `toBe`。

- 出典: https://vitest.dev/api/ （`test` / `it`、`test.each`）、https://vitest.dev/api/describe 、https://vitest.dev/api/expect#toequal 、https://vitest.dev/api/expect#tobecloseto

### 3.7 Playwright 1.65

- `page.addInitScript(fn, arg)`: "The script is evaluated after the document was created but before any of its scripts were run."（https://playwright.dev/docs/api/class-page#page-add-init-script ）。既存の `putIntoLocalStorage` がこれを使う。
- `await expect(locator).toHaveCount(0)`（https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-have-count ）。

---

## 4. PR ごとの計画

### 4.1 #92 ドメイン層を新設し、計算関数・検索・選択肢の定義を移す

**ロジックは一切変えない機械的な移動。** 関数名・引数・中身はそのまま。

| 移動元 | 移動先 | 内容 |
|---|---|---|
| `src/assets/formItems.ts` | `src/domain/formOptions.ts` | 全体をそのまま |
| `src/util/find.ts` | `src/domain/masterData.ts` | 全体をそのまま（`import * as formItems from "@/assets/formItems"` は `import * as formOptions from "./formOptions"` に） |
| `src/util/calc.ts` の `fixValue`、`calcParameter`、`calcParameterWithWeekEnemy`、`calcBasicAttack`、`calcAttack`、`calcBasicDefense`、`calcDefense`、`calcBasicMagic`、`calcMagic` | `src/domain/parameter.ts` | 両方の計算で共通 |
| 同 `chargePowList`、`skillPattern`、`counterSkillPattern`、`initDamageResult`、`calcBasicDamage`、`calcAddDamage`、`calcConditionDamage`、`skillPatternProbability` | `src/domain/normalAttack.ts` | `fixValue` は `./parameter` から import |
| 同 `initAbilityDamageResult`、`calcAbilityDamage` | `src/domain/abilityAttack.ts` | |

- `src/util/`（`calc.ts`・`find.ts`）と `src/assets/formItems.ts` を削除する（`git mv` を使うと履歴を追いやすい。`calc.ts` は 3 つに分かれるので、`git mv src/util/calc.ts src/domain/normalAttack.ts` してから他の 2 ファイルへ切り出すとよい）。
- 呼び出し元の import を書き換える。`grep -rn "@/util/\|@/assets/formItems\|\.\./util\|formItems" src tests` で全件を拾う。対象: 両 Mixin.ts、両 InputData.vue（通常攻撃のみ `find`/`calc`）、両 InputDataForm.vue、両 Description.vue（通常攻撃のみ）、両 DescriptionUnitData.vue、両 store.ts（`initDamageResult` / `initAbilityDamageResult`）、`tests/unit/calc.spec.ts`。
  - 例: `import * as calc from "@/util/calc"` を使っている箇所は、使う関数に応じて `import * as parameter from "@/domain/parameter"` と `import * as normalAttack from "@/domain/normalAttack"` に分け、呼び出しを `parameter.fixValue(...)` のように直す。名前空間 import をやめて名前付き import（`import { fixValue } from "@/domain/parameter"`）にしてもよい。
  - `formItems` という名前のテンプレート用 computed（両 InputDataForm.vue の `formItems() { return formItems; }`）は、import 名を `formOptions` にし、computed も `formOptions` に改名してテンプレートの `formItems.xxx` を `formOptions.xxx` に置換する。
- `tests/unit/calc.spec.ts` は import だけ直す（`import * as calc from "@/util/calc"` を `parameter`・`normalAttack`・`abilityAttack` からの import に、`find` を `masterData` に）。テストの中身は変えない。
- ドメイン層が Vue を import していないことを確かめる: `grep -rn "from \"vue\"" src/domain` が 0 件。

完了条件（Issue の AC）: ドメイン層が Vue を import しない／呼び出し元がすべて新しい置き場所を参照／古い置き場所に移したものが残っていない（`ls src/util src/assets/formItems.ts` が存在しない）／ユニットテスト・E2E が緑／lint・型チェックが通る。

### 4.2 #93 綴りの誤り（Week→Weak、Dameg→Damage）を直す

対象（作成時点の全件。`docs/` と `agent-docs/design/` は対象外）:

| 誤 | 正 | 場所 |
|---|---|---|
| `isWeekEnemy` | `isWeakEnemy` | types/State.d.ts、両 store.ts・Mixin.ts・InputDataForm.vue、domain/parameter.ts、tests/unit/calc.spec.ts、tests/e2e/saved-data/*.json |
| `isWeekElement` | `isWeakElement` | 同上＋domain/normalAttack.ts・abilityAttack.ts |
| `setIsWeekEnemy`、`setIsWeekEnemyAction`、`setIsWeekElement`、`setIsWeekElementAction` | `setIsWeakEnemy` … | 両 store.ts・Mixin.ts・InputDataForm.vue（#99・#100 で消える名前だが、それまでは揃える） |
| `isAbleManipWeekElement` | `isAbleManipWeakElement` | 両 InputDataForm.vue |
| `calcParameterWithWeekEnemy` | `calcParameterWithWeakEnemy` | domain/parameter.ts |
| `weekElementPow` | `weakElementPow` | domain/normalAttack.ts・abilityAttack.ts |
| `frontDamegeScale` / `sideDamegeScale` / `backDamegeScale` | `frontDamageScale` / `sideDamageScale` / `backDamageScale` | **src/assets/unitData.json（各 240 件のキー）**、types/UnitData.d.ts、両 DescriptionUnitData.vue、NormalAttack/Mixin.ts、tests/unit/calc.spec.ts |
| `TheFrontdamegescaleSchema` など 3 型 | `TheFrontdamagescaleSchema` … | types/UnitData.d.ts（この型名は #94 で廃止するが、AC の grep を通すためここで直す） |

手順:

1. 置換は語単位で行う。`unitData.json` は `sed -i 's/"frontDamegeScale"/"frontDamageScale"/g; s/"sideDamegeScale"/"sideDamageScale"/g; s/"backDamegeScale"/"backDamageScale"/g' src/assets/unitData.json` のようにキー（ダブルクォート付き）だけを置換する。ファイルのインデント・改行は保つ（`git diff --stat` で 720 行の変更になる）。
2. E2E の保存データのフィクスチャ（`tests/e2e/saved-data/normalAttack.json`・`abilityAttack.json`、1 行の JSON）も、キー `"isWeekEnemy"` / `"isWeekElement"` を `"isWeakEnemy"` / `"isWeakElement"` に置換する。AC の「テストに Week が残っていない」を満たすためと、互換性の E2E が #101 まで新しいキー名で読み込めるようにするため（古いキー名のままだと `isWeakEnemy` が `undefined` になる）。置換以外は変えない（1 行のまま、キーの順序もそのまま）。
3. `tests/e2e/save-and-restore.spec.ts` の冒頭コメント「保存データの見本は、docs/ を操作して「保存」したときに localStorage に入った文字列をそのまま置いている。… 手で組み立てたり整形したりしない。」は事実でなくなるので、「… をもとに、#93 で綴りを直したキー名（isWeakEnemy・isWeakElement）だけを置き換えている。」と書き直す。
4. 確認: `grep -rnE "Week|Dameg|dameg" src tests` が 0 件（`week` の小文字は `weekElementPow` 由来のみなので、`grep -rniE "week|dameg" src tests` で 0 件を確認）。

**保存データの互換性**: 移行前の利用者の localStorage には `isWeekEnemy` のキーが残るが、#91 の方針で互換性は守らない。#101 で版番号を入れるまでの間、古いデータを読むと `isWeakEnemy` が `undefined`（偽として扱われる）になる。これは許容する（Issue #93 本文に明記）。

### 4.3 #94 データの型を締める

#### 4.3.1 `Side` 型（新規ファイル）

`src/types/Side.d.ts`（新規）:

```ts
export type Side = "attack" | "defense";
```

`src/types/index.d.ts` に `export * from "./Side";` を加える。

使う場所（作成時点の Options API のまま、`PropType` で型付けする）:

- 両 `InputDataForm.vue` と両 `DescriptionUnitData.vue` の props `target`:
  ```ts
  props: {
    target: { type: String as PropType<Side>, required: true }
  }
  ```
  `validator` は型で表せるので削除する（`import { defineComponent, type PropType } from "vue"`）。
- 両 store.ts の `set…Action(value, key: string)` の `key` と、両 Mixin.ts の `set…(value, key: string)`・`updateParam(key)`・`updateLvAndCheckboxFromUnitName(key)` の `key` を `key: Side` にする。
- `src/types/State.d.ts` などのインデックスシグネチャ（`[key: string]: …`）はこの PR では残す（Issue #94 の指示。#99・#100 で外す）。`key: Side` で引くのでシグネチャが無くても型は通るが、外すのは #99・#100 の担当。

#### 4.3.2 データの型を書き直す

`src/types/UnitData.d.ts` を全面的に書き直し、自動生成の `The…Schema` 型と `[k: string]: any` を廃止する。各フィールドの型は作成時点のデータ（240 件）を走査して決めたもの:

```ts
// unitData.json の 1 件。null を取りうるフィールドは、実データに null があるもの
export interface UnitData {
  name: string;
  className: string;
  element: string;
  weaponType1: string | null;
  weaponSkillLv1: number | null;
  weaponType2: string | null;
  weaponSkillLv2: number | null;
  weaponType3: string | null;
  weaponSkillLv3: number | null;
  defaultEquipment1: string | null;
  defaultEquipmentAttack1: number | null;
  defaultEquipment2: string | null;
  defaultEquipmentAttack2: number | null;
  defaultEquipment3: string | null;
  defaultEquipmentAttack3: number | null;
  basicAttackModifier: number;
  basicDefenseModifier: number;
  basicMagicModifier: number;
  basicAgilityModifier: number;
  basicMove: number;
  basicMagicDefense: number;
  basicDodge: number;
  basicGuard: number;
  conditionType: string;
  ravishRate: string;
  stealableItem: string | null;
  droppableItem: string | null;
  classChangeLv: number | null;
  classChangeSp: number | null;
  isHuman: boolean;
  isMale: boolean;
  isFemale: boolean;
  isFlyable: boolean;
  isUndead: boolean;
  slayer: string;
  frontDamageScale: number;
  sideDamageScale: number;
  backDamageScale: number;
  equipmentEffectType: string | null;
  bookNumber: number;
  internalNumber: string;
  bookLv: number | null;
  profile: string;
  maxLv: number;
  isEquipableArmor: boolean;
  abilityName1: string | null;
  defaultAbilityLv1: number | null;
  abilityExp1: number | null;
  abilityGrowthType1: number | null;
  // abilityName2〜8、defaultAbilityLv2〜8、abilityExp2〜8、abilityGrowthType2〜8 も同じ型で 8 まで並べる
  abilityPosition1: number | null;
  // abilityPosition2〜8 も同じ
}
```

（上のコメント行は計画上の省略。実装では 85 フィールドすべてを書く。フィールドの一覧と順序は `src/assets/unitData.json` の先頭の 1 件のキーの順。）

`ClassData.d.ts` は既に読める名前なので、null 許容だけ実データに合わせる: `throwLv0〜3`、`catchLv0〜3`、`counterLv0〜3`、`jumpLv0〜3` は `number | null`（既にそうなっている）。`AbilityData.d.ts` も既に一致している（`element: string | null`、`note: string | null`）。変更不要なら触らない。

JSON の import の型（TypeScript が推論する型）がこれらのインタフェースに代入できることは、`masterData.ts` の検索関数の戻り値で型チェックされる。合わない場合はインタフェースを実データに合わせる（キャストで黙らせない）。フィールドの型は次で確かめられる:

```bash
node -e 'const d=require("./src/assets/unitData.json");const t={};d.forEach(r=>Object.entries(r).forEach(([k,v])=>{(t[k]??=new Set).add(v===null?"null":typeof v)}));console.log(Object.entries(t).map(([k,s])=>k+":"+[...s].join("|")).join("\n"))'
```

#### 4.3.3 検索の戻り値に「見つからない」を含める

`src/domain/masterData.ts` を次の形にする（関数名を `find…` に改名。旧名 `unitData`/`classData`/`abilityData`/`slayerAndGuard` は名詞で、何をするか読めないため。Issue #94 の範囲の変更）:

```ts
import type { UnitData, ClassData, AbilityData } from "@/types";
import * as formOptions from "./formOptions";
import unitDataList from "@/assets/unitData.json";
import classDataList from "@/assets/classData.json";
import abilityDataList from "@/assets/abilityData.json";
import initUnitLvList from "@/assets/initUnitLv.json";

export const findUnit = (name: string): UnitData | undefined =>
  unitDataList.find(unit => unit.name === name);

export const findClass = (className: string): ClassData | undefined =>
  classDataList.find(classData => classData.className === className);

export const findAbility = (name: string): AbilityData | undefined =>
  abilityDataList.find(ability => ability.name === name);

// 該当する装備が無いときに "無" を返すのは、ユニットの slayer に "無" を持つものが無く、
// 「スレイヤー/ガード無し」がどのユニットとも一致しない値として扱われているため
export const findSlayerAndGuardName = (id: number): string =>
  formOptions.slayerAndGuard.find(option => option.id === id)?.name ?? "無";

// 図鑑Lvを持たない味方ユニットの、加入時の Lv
export const findInitialLv = (unitName: string): number | undefined =>
  initUnitLvList.find(initialLv => initialLv.unitName === unitName)?.lv;

export const unitNames: string[] = unitDataList.map(unit => unit.name);
export const abilityNames: string[] = abilityDataList.map(ability => ability.name);
```

- `findSlayerAndGuardName` の現行の式は `data?.name ? data.name : "無"`。`name` は空文字を持たないので `?? "無"` と同じ結果になる。
- `unitNames`・`abilityNames` は、両 Mixin の `unitNameList: [...unitDataList].map(value => value.name)`・`abilityNameList` を置き換えるために足す。
- `findInitialLv` は両 Mixin の `initUnitLvList.find(data => data.unitName === unitName)?.lv` を置き換える。

呼び出し側の「見つからない」の扱い（**今の動作に合わせる**。今のデータでは全ユニットのクラスが存在し、選択肢に無い名前は入力できないため、実際には起きない）:

| 呼び出し側 | 見つからないとき |
|---|---|
| 両 Mixin `updateDamageResult` | ユニット・クラス（特殊能力は能力も）のどれかが無ければ、`setDamageResult(initDamageResult())`（特殊能力は `initAbilityDamageResult()`）して終わる＝計算結果 0 |
| 両 Mixin `updateParam` | 既に `classData === undefined` で return している。ユニットが無い場合も return |
| 両 Mixin `updateLvAndCheckboxFromUnitName` | 既に「初期 Lv が無ければ return」。そのまま |
| 特殊能力 Mixin `abilityList` | ユニットまたはクラスが無ければ `abilityNames` を返す（「該当する能力が無いときは全能力」に合わせる） |
| 通常攻撃 InputData.vue `guard`/`dodge` | 防御側ユニットが無ければ 0 |
| 両 InputDataForm.vue の `baseAttackMessage` など | 既に `?.` と「修正値x？」で扱っている。`find…` の戻り値に合わせて `!` を外す |
| 特殊能力 InputDataForm.vue `abilityLvMessage`・`attackElement` | 能力が無ければ `""`・`null`（`attackElement` が `null` だとトグルは出ない） |
| 両 DescriptionUnitData.vue | ユニットが無ければ一覧を出さない（テンプレートの `<v-list>` に `v-if="unitData"`）。クラスが無ければ HP/MP/敏捷力は 0（現行どおり） |
| `domain/parameter.ts` の `calcBasicAttack` などの `classData?.baseAttack!` | 呼び出し側が見つかったものだけを渡すので、引数の型を `ClassData`（undefined を含まない）のままにして `?.`・`!` を外す |

- 検索結果に対する `!`（non-null アサーション）を全部外す。確認: `grep -rnE "find\.(unitData|classData|abilityData)|\)!|\?\.[a-zA-Z]+!" src` でヒットしないこと、および `npm run lint` で `no-non-null-asserted-optional-chain` の警告が消えていること。
- `classDataList as Array<ClassData>` の型キャスト（両 Mixin）を消す（`findClass` を使うため不要になる）。
- `tests/unit/calc.spec.ts` は `find.unitData(...)` を `findUnit(...)` に直す。戻り値が `undefined` を含むので、テスト内の補助関数ではユニットが無いと分かったら `throw new Error(...)` する小さな関数（例: `findUnitOrThrow`）をテストファイル内に作る。

#### 4.3.4 新しく足すユニットテスト

`tests/unit/domain/masterData.spec.ts`（新規）:

- 「存在しないユニット名で探すと、見つからない（undefined）」
- 「トッシュを探すと、トッシュのユニットデータが見つかる」（`findUnit("トッシュ")?.slayer` が `"トッシュ"`）
- 「スレイヤー・ガードの ID 0 は "無"、3 は "トッシュ"、存在しない ID は "無"」

### 4.4 #95 アプリの枠組みと共通コンポーネントを `<script setup>` にし、Result を削除

対象: `src/App.vue`、`src/components/AppBar.vue`、`src/components/Contents.vue`、`src/components/NormalAttack.vue`、`src/components/AbilityAttack.vue`、`src/components/Common/InputDataFormTextField.vue`。テンプレートは変えない（`InputDataFormTextField` の emit の型を除く）。

- `App.vue`: `<script setup lang="ts">` で `AppBar`・`Contents` を import するだけ（`components` 登録は不要。テンプレートの `<app-bar />` はそのまま使える）。
- `AppBar.vue`:
  ```ts
  import { ref, computed } from "vue";
  import { useTheme } from "vuetify";

  const isDialogOpen = ref(false);
  const theme = useTheme();
  const isDarkTheme = computed({
    get: () => theme.global.name.value === "dark",
    set: (isDark: boolean) => {
      theme.change(isDark ? "dark" : "light");
    }
  });
  ```
  テンプレートの `dialog` を `isDialogOpen` に置き換える（`@click.stop="isDialogOpen = true"`、`v-model="isDialogOpen"`、`@click="isDialogOpen = false"`）。既存のコメント「Vuetify 3 以降はテーマを $vuetify から切り替えられず、composable の useTheme() を使う」は script setup では自明なので削除してよい。
- `Contents.vue`: `const selectedTab = ref("normal-attack")`、テンプレートの `v-model="tab"` を `v-model="selectedTab"` に。
- `NormalAttack.vue` / `AbilityAttack.vue`:
  ```ts
  import { ref } from "vue";
  import InputData from "./NormalAttack/InputData.vue";
  import Description from "./NormalAttack/Description.vue";

  const openPanels = ref([0]);
  // reactive にしない定数なので、コンポーネントを markRaw で包む必要がない
  const panels = [
    { header: "データ入力", component: InputData },
    { header: "データ詳細", component: Description }
  ];
  ```
  テンプレートの `v-model="open"` を `v-model="openPanels"` に。
- `InputDataFormTextField.vue`: props を型で宣言し、2 つの v-model を明示的な emits で書く。

  ```vue
  <script setup lang="ts">
  import { computed } from "vue";

  const {
    hasCheckbox = false,
    checkboxTooltip = "",
    label = "",
    min = 0,
    max = 0,
    messages = "",
    tooltip = "",
    value = 0,
    checkbox = false
  } = defineProps<{
    hasCheckbox?: boolean;
    checkboxTooltip?: string;
    label?: string;
    min?: number;
    max?: number;
    messages?: string;
    tooltip?: string;
    value?: number;
    checkbox?: boolean;
  }>();

  const emit = defineEmits<{
    "update:value": [value: number];
    "update:checkbox": [checkbox: boolean];
  }>();

  const isDisabled = computed(() => hasCheckbox && !checkbox);

  // v-text-field は type="number" でも入力中の文字列を渡してくるため、数値にしてから親へ渡す
  const inputValue = computed({
    get: () => value,
    set: (typedValue: string | number) => emit("update:value", Number(typedValue))
  });
  const isManualInput = computed({
    get: () => checkbox,
    set: (isChecked: boolean) => emit("update:checkbox", isChecked)
  });

  const clampTypedValue = (event: Event) => {
    const input = event.target as HTMLInputElement;
    if (Number(input.value) > max) {
      input.value = String(max);
      event.preventDefault();
    }
    if (Number(input.value) < min) {
      input.value = String(min);
      event.preventDefault();
    }
  };
  </script>
  ```
  - テンプレートは `v-model="inputDataCheckbox"` → `v-model="isManualInput"`、`v-model="inputData"` → `v-model="inputValue"`、`@keydown/@keyup/@blur="validateForm"` → `clampTypedValue` に置き換えるだけ。
  - `Number(typedValue)` を足しても動作は変わらない: 呼び出し元の setter（B1）はすべて `fixValue`（`Math.floor`）を通しており、`Math.floor("50") === Math.floor(Number("50"))`、`Math.floor("") === Math.floor(0)` のため。
  - 現行の `validateForm` は `event.target.value > this.max`（文字列と数値の比較＝数値として比較）。`Number(...)` で明示しても結果は同じ。`any` と `eslint-disable` コメントを消せる。
  - 未使用の `data() { enabled: false }` は削除する。
- `src/components/NormalAttack/Result.vue` を削除する（`grep -rn "Result" src` で参照が無いことを確認済み）。
- `eslint.config.mjs` の `vue/multi-word-component-names` の `ignores` から `"Result"` を外す（`["Contents", "Description"]` にする）。

AC: 対象が `<script setup lang="ts">`／共通入力欄の props・emits が型付き（`v-model:value`・`v-model:checkbox` の使い方は変えない）／Result が削除／E2E 緑／lint・型チェック。

### 4.5 #96 連動する値の更新をドメイン関数にする

B2〜B4 の規則を純粋関数にする。関数は片側（攻撃側か防御側）の入力とチェックを受け取り、更新後の入力（とチェック）を新しいオブジェクトで返す。引数を書き換えない。

#### 4.5.1 共通部分 `src/domain/linkedInput.ts`（新規）

```ts
import type { ClassData, StateUnitData, StateCheckboxInterface } from "@/types";
import { findUnit, findClass, findInitialLv } from "./masterData";
import { calcParameter, fixValue } from "./parameter";

// 連動の規則が読み書きする、両方の計算に共通の入力
export type LinkedSideInput = Pick<
  StateUnitData,
  "unitName" | "lv" | "appearanceLv" | "baseAttack" | "baseDefense"
>;
export type LinkedSideCheckbox = StateCheckboxInterface;

export interface LinkedSide<I, C> {
  input: I;
  checkbox: C;
}

// 図鑑Lvを持つユニット（敵）はその Lv で登場し、登場Lvは決まっているので手入力を外す。
// 持たないユニット（味方）は加入時の Lv を初期値にし、登場Lvを手入力にする
export const applyInitialLv = <I extends LinkedSideInput, C extends LinkedSideCheckbox>(
  side: LinkedSide<I, C>
): LinkedSide<I, C> => {
  const bookLv = findUnit(side.input.unitName)?.bookLv;
  const initialLv = bookLv ? bookLv : findInitialLv(side.input.unitName);
  if (!initialLv) {
    return side;
  }
  return {
    input: { ...side.input, lv: initialLv, appearanceLv: initialLv },
    checkbox: { ...side.checkbox, appearanceLv: !bookLv }
  };
};

export const findClassOfUnit = (unitName: string): ClassData | undefined => {
  const unit = findUnit(unitName);
  return unit && findClass(unit.className);
};

export const calculateAutoBaseParameter = (
  classBase: number,
  hasAppearanceLvBonus: boolean,
  growth: number,
  input: Pick<LinkedSideInput, "lv" | "appearanceLv">
): number =>
  fixValue(calcParameter(classBase, input.appearanceLv, hasAppearanceLvBonus, input.lv, growth), 1, 2499);

// 手入力にしていない基本攻撃力・基本防御力だけを、Lv と登場Lv から入れ直す
export const recalculateBaseAttackAndDefense = <I extends LinkedSideInput, C extends LinkedSideCheckbox>(
  input: I,
  checkbox: C,
  classData: ClassData
): I => ({
  ...input,
  baseAttack: checkbox.baseAttack
    ? input.baseAttack
    : calculateAutoBaseParameter(classData.baseAttack, classData.hasAppearanceLvAttackBonus, classData.growAttack, input),
  baseDefense: checkbox.baseDefense
    ? input.baseDefense
    : calculateAutoBaseParameter(classData.baseDefense, classData.hasAppearanceLvDefenseBonus, classData.growDefense, input)
});

// 登場Lvを手入力にしていなければ、登場Lvは Lv に追従する
export const applyLv = <I extends LinkedSideInput, C extends LinkedSideCheckbox>(
  side: LinkedSide<I, C>,
  lv: number
): I => ({
  ...side.input,
  lv,
  appearanceLv: side.checkbox.appearanceLv ? side.input.appearanceLv : lv
});
```

- 現行の `updateLvAndCheckboxFromUnitName` は `unitData?.bookLv ? bookLv : initUnitLv` と真偽値で分岐しているので、`??` ではなく三項演算子で写す（`bookLv` が 0 の場合の扱いを変えないため）。
- 現行の通常攻撃は「bookLv が無く initLv も無い → return」、特殊能力は「bookLv があれば設定して return。無ければ initLv、それも無ければ return」。どちらも上の `applyInitialLv` と同じ結果になる。
- 現行 `setLv` の比較は `checkbox.appearanceLv == false`。値は常に boolean なので `side.checkbox.appearanceLv ? … : lv` と同じ。

#### 4.5.2 通常攻撃・特殊能力ごとの合成（`normalAttack.ts`・`abilityAttack.ts` に追加）

```ts
// src/domain/normalAttack.ts に追加
import type { NormalAttackStateUnitData } from "@/types/NormalAttack/State";
import type { StateCheckboxInterface, ClassData } from "@/types";
import { applyInitialLv, applyLv, findClassOfUnit, recalculateBaseAttackAndDefense, type LinkedSide } from "./linkedInput";

type NormalAttackSide = LinkedSide<NormalAttackStateUnitData, StateCheckboxInterface>;

// クラスの反撃Lvの閾値は高い方から見て、Lv が届いている最初の段階を採る
export const calculateCounterLv = (classData: ClassData, lv: number): number => {
  if (classData.counterLv3 && lv >= classData.counterLv3) return 3;
  if (classData.counterLv2 && lv >= classData.counterLv2) return 2;
  if (classData.counterLv1 && lv >= classData.counterLv1) return 1;
  return 0;
};

const recalculateLinkedParameters = (side: NormalAttackSide): NormalAttackStateUnitData => {
  const classData = findClassOfUnit(side.input.unitName);
  if (!classData) {
    return side.input;
  }
  return {
    ...recalculateBaseAttackAndDefense(side.input, side.checkbox, classData),
    counterLv: calculateCounterLv(classData, side.input.lv)
  };
};

export const selectNormalAttackUnit = (side: NormalAttackSide, unitName: string): NormalAttackSide => {
  const withInitialLv = applyInitialLv({ ...side, input: { ...side.input, unitName } });
  return { ...withInitialLv, input: recalculateLinkedParameters(withInitialLv) };
};

export const updateNormalAttackLv = (side: NormalAttackSide, lv: number): NormalAttackStateUnitData =>
  recalculateLinkedParameters({ ...side, input: applyLv(side, lv) });

export const updateNormalAttackAppearanceLv = (side: NormalAttackSide, appearanceLv: number): NormalAttackStateUnitData =>
  recalculateLinkedParameters({ ...side, input: { ...side.input, appearanceLv } });
```

特殊能力（`abilityAttack.ts`）も同じ形で `selectAbilityAttackUnit`、`updateAbilityAttackLv`、`updateAbilityAttackAppearanceLv` を作る。違いは `recalculateLinkedParameters` で、反撃Lvの代わりに基本魔力を入れ直すこと:

```ts
baseMagic: side.checkbox.baseMagic
  ? side.input.baseMagic
  : calculateAutoBaseParameter(classData.baseMagic, classData.hasAppearanceLvMagicBonus, classData.growMagic, side.input)
```

（`calculateCounterLv` で `if (...) return 3;` を 1 行で書くと Prettier が整形する。整形後の形でよい。）

#### 4.5.3 Mixin を書き換える

両 Mixin の `setUnitName`・`setLv`・`setAppearanceLv` を、ドメイン関数を呼んで結果を state に反映するだけにする。`updateParam` と `updateLvAndCheckboxFromUnitName` は削除する。

```ts
// NormalAttack/Mixin.ts の methods
setUnitName(unitName: string, key: Side) {
  const updated = selectNormalAttackUnit(
    { input: store.state.unitData[key], checkbox: store.state.checkbox[key] },
    unitName
  );
  Object.assign(store.state.unitData[key], updated.input);
  Object.assign(store.state.checkbox[key], updated.checkbox);
},
setLv(lv: number, key: Side) {
  const updated = updateNormalAttackLv({ input: store.state.unitData[key], checkbox: store.state.checkbox[key] }, lv);
  Object.assign(store.state.unitData[key], updated);
},
```

- `Object.assign` で既存の reactive オブジェクトに書き込むので、deep watch（`sharedState.unitData`）が今までどおり発火する。
- 特殊能力の `setUnitName` は、反映のあとで `if (key === "attack") this.setAbilityName(this.abilityList[0], "attack")` を今までどおり続ける（B8）。

#### 4.5.4 テスト `tests/unit/domain/linkedInput.spec.ts`（新規）

通常攻撃・特殊能力の合成関数（`selectNormalAttackUnit` など）を入口としてテストする。期待値は今のアプリで同じ操作をして画面に出た値（§5.3）。作成時点に確認した値を起点として示す（実装時に画面で再確認すること）。

| 観点 | 操作（画面） | 期待値（作成時点の画面） |
|---|---|---|
| 図鑑Lvを持たないユニット | 通常攻撃・攻撃側でユニットをトッシュにする | Lv 46、登場Lv 46、基本攻撃力内部値 170、登場Lvのチェックが付く |
| 同（防御側） | 防御側をイーガにする | Lv 44、登場Lv 44、基本防御力内部値 58 |
| 図鑑Lvを持つユニット | ユニットをエレメンタル（`bookLv` 3、グリーンスライム系）にする | Lv 3、登場Lv 3、登場Lvのチェックが外れる（基本攻撃力などは画面で確認） |
| 登場Lvが手入力のとき Lv だけ変わる | 初期状態（アーク、登場Lvのチェックが付いている）で Lv を 60 にする | 登場Lv 47 のまま、基本攻撃力内部値 149 |
| 登場Lvが手入力でないとき追従する | エレメンタルを選んだ後で Lv を変える | 登場Lv が Lv と同じになる |
| 手入力の基本攻撃力は保たれる | 基本攻撃力内部値のチェックを付けて 200 にしてから Lv を変える | 200 のまま |
| 反撃Lvの境界（アークのクラス: counterLv1=1, 2=23, 3=80） | 攻撃側アークで Lv を 22 / 23 / 79 / 80 にし、反撃をオンにする | 反撃Lv 1 / 2 / 2 / 3（Lv80 のとき基本攻撃力内部値 189） |
| 反撃Lv 0 | ポコ（クラス閾値 7/26/80）を選んで Lv を 6 にする、またはヂークベック（閾値が null）を選ぶ | 反撃Lv 0 |
| 特殊能力の基本魔力 | 特殊能力タブで攻撃側をトッシュにする | 基本攻撃力内部値 170、基本魔力内部値 69 |

テスト名の例（What を書く）: 「図鑑Lvを持たないトッシュを選ぶと、加入時の Lv46 になり登場Lvは手入力になる」「登場Lvを手入力にしているときは、Lv を変えても登場Lvは変わらない」「アークは Lv23 で反撃Lv2、Lv80 で反撃Lv3 になる」。

AC: ドメイン層の関数になっている／図鑑Lvの有無・手入力の有無・反撃Lvの境界のテスト／両 Mixin に連動の計算が残っていない（`calcParameter` を Mixin から呼んでいない）／テスト緑／lint・型チェック。

### 4.6 #97 通常攻撃の計算結果をドメイン層の入口で出す

#### 4.6.1 パラメーター関数の引数を「片側の入力」にする

`calcBasicAttack(state, …)` などは `state.unitData.attack` を読む形で、入口（攻撃側・防御側を別々に受け取る）から呼べない。`src/domain/parameter.ts` の引数を片側の入力にする（中身の式は変えない）:

| 現行 | 変更後 |
|---|---|
| `calcBasicAttack(state, unitData, classData)` | `calcBasicAttack(attackSide: AttackParameterInput, unitData, classData)`（`state.unitData.attack.X` → `attackSide.X`） |
| `calcAttack(basicAttack, state)` | `calcAttack(basicAttack, attackSide: AttackParameterInput)` |
| `calcBasicDefense(state, unitData, classData)` | `calcBasicDefense(defenseSide: DefenseParameterInput, unitData, classData)` |
| `calcDefense(basicDefense, state, isNoArmor)` | `calcDefense(basicDefense, defenseSide: DefenseParameterInput, isNoArmor)` |

```ts
export type AttackParameterInput = Pick<
  StateUnitData,
  "baseAttack" | "isWeakEnemy" | "lv" | "debuff" | "isPoison" | "attackBuff" | "weaponAttack" | "equipmentAttack" | "isNoWeapon"
>;
export type DefenseParameterInput = Pick<
  StateUnitData,
  "baseDefense" | "isWeakEnemy" | "lv" | "debuff" | "isPoison" | "defenseBuff" | "armorDefense1" | "armorDefense2" | "equipmentDefense"
>;
```

`calcBasicMagic(stateUnitData, …)` は既に片側を受け取るので、引数の型を `Pick<AbilityAttackStateUnitData, "baseMagic" | "isWeakEnemy" | "lv" | "magicBuff">` に狭めるだけ。

特殊能力の Mixin（`updateDamageResult`）の呼び出しも、この PR で `calc.calcBasicAttack(store.state, …)` → `calcBasicAttack(store.state.unitData.attack, …)`、`calcBasicDefense(store.state, …)` → `calcBasicDefense(store.state.unitData.defense, …)` のように直す（#98 で入口に移すまでの暫定。式は変えない）。`tests/unit/calc.spec.ts` に残る特殊能力のテストの補助関数（`calcAbilityAttackDamage`）も同じく引数を直す。

#### 4.6.2 入口 `calculateNormalAttack`

`src/domain/normalAttack.ts` に追加する:

```ts
export interface ComboPattern {
  // 発生率（％）
  probability: number;
  // 画面の表に出すパターンか。発生率が 0 でもクリティカルのパターン8は出す
  isPossible: boolean;
  // 乱数部分 0〜5 のダメージ
  damages: number[];
}

export interface NormalAttackCalculation {
  comboPatterns: ComboPattern[];
  minHitDamage: number;
  maxHitDamage: number;
  minGuardedDamage: number;
  maxGuardedDamage: number;
  expectedHitDamage: number;
  hitRate: number;
  effectiveGuardRate: number;
  guardRate: number;
  dodgeRate: number;
  calculateProbabilityOfDamageAtLeast: (threshold: number) => number;
}

export const calculateNormalAttack = (
  attackSide: NormalAttackStateUnitData,
  defenseSide: NormalAttackStateUnitData
): NormalAttackCalculation => {
  const damageTable = calculateDamageTable(attackSide, defenseSide);
  const comboPatterns = buildComboPatterns(attackSide, damageTable);
  const possibleDamages = comboPatterns.filter(pattern => pattern.isPossible).flatMap(pattern => pattern.damages);
  const minHitDamage = possibleDamages.length === 0 ? 0 : Math.min(...possibleDamages);
  const maxHitDamage = Math.max(0, ...possibleDamages);

  const defenseUnit = findUnit(defenseSide.unitName);
  const guardRate = defenseUnit ? calculateLvAdjustedRate(defenseUnit.basicGuard, defenseSide.lv, attackSide.lv) : 0;
  const isDodgeImpossible = attackSide.charge > 0 && !attackSide.isCounter;
  const dodgeRate = defenseUnit && !isDodgeImpossible ? calculateLvAdjustedRate(defenseUnit.basicDodge, defenseSide.lv, attackSide.lv) : 0;
  const hitRate = 100 * ((100 - dodgeRate) / 100) * ((100 - guardRate) / 100);
  const effectiveGuardRate = 100 * ((100 - dodgeRate) / 100) * (guardRate / 100);

  let expectedHitDamage = 0;
  comboPatterns.forEach(pattern => {
    expectedHitDamage += ((pattern.damages.reduce((sum, damage) => sum + damage) / 6) * pattern.probability) / 100;
  });

  return {
    comboPatterns,
    minHitDamage,
    maxHitDamage,
    minGuardedDamage: Math.ceil(minHitDamage * 0.1),
    maxGuardedDamage: Math.ceil(maxHitDamage * 0.1),
    expectedHitDamage: Math.floor(expectedHitDamage),
    hitRate,
    effectiveGuardRate,
    guardRate,
    dodgeRate,
    calculateProbabilityOfDamageAtLeast: threshold => {
      const hitRatio = hitRate / 100;
      const guardRatio = effectiveGuardRate / 100;
      let probability = 0;
      comboPatterns.forEach(pattern => {
        const patternRatio = pattern.probability / 100;
        pattern.damages.forEach(damage => {
          probability += threshold <= damage ? (patternRatio / 6) * hitRatio : 0;
          probability += threshold <= Math.ceil(damage * 0.1) ? (patternRatio / 6) * guardRatio : 0;
        });
      });
      return probability * 100;
    }
  };
};
```

内部の補助関数（エクスポートしない。名前は例）:

- `calculateDamageTable(attackSide, defenseSide): number[][]` — 現行 Mixin `updateDamageResult` の本体を写す。ユニット・クラスのどれかが見つからなければ `initDamageResult()`。`calcBasicDamage` と `calcAddDamage` に渡す「基本攻撃力内部値」は、現行どおり **入力の `attackSide.baseAttack`**（ヘモジー・バフなどを掛ける前の値）であり、`calcBasicAttack` の戻り値ではない。属性・方向・スレイヤー・ガードは §2.4 のとおり、次の補助関数で決める。
  - `resolveAttackElementForDamage(attackSide, attackUnit)`、`isWeakElementApplied(attackSide, defenseSide, defenseUnit)`、`isResistElementApplied(...)`、`resolveDirectionScale(direction, defenseUnit)`、`isSlayerApplied(attackSide, defenseUnit)`、`isGuardApplied(defenseSide, attackUnit)`。
- `buildComboPatterns(attackSide, damageTable): ComboPattern[]`:
  ```ts
  const skillLv = attackSide.isNoWeapon ? 0 : attackSide.weaponSkillLv;
  const isCritical = attackSide.isCritical && !attackSide.isNoWeapon;
  const patternTable = attackSide.isCounter ? counterSkillPattern[attackSide.counterLv] : skillPattern;
  return damageTable.map((damages, index) => ({
    damages,
    probability: skillPatternProbability(skillLv, index, isCritical, attackSide.isCounter, attackSide.counterLv),
    isPossible: (isCritical && index === 7 && !attackSide.isCounter) || patternTable[skillLv][index] > 0
  }));
  ```
  現行の InputData.vue `possibilityDamage`（`isCritical && skillLv != 0 && !isCounter && index === 7 || pattern !== 0`）と Description.vue `isVisibleDamage`（`isCritical && !isNoWeapon && index === 7 && !isCounter || pattern > 0`）は、`skillLv != 0 ⇔ !isNoWeapon`（熟練Lvは 1〜15）・発生率表に負の値が無いことから同じ判定。1 つにまとめる。
- `calculateLvAdjustedRate(basicRate, defenseLv, attackLv)`:
  ```ts
  if (basicRate === 0) return 0;
  const rate = Math.floor((basicRate * 100) / 16) + Math.trunc((defenseLv - attackLv) / 2);
  if (rate > 100) return 100;
  if (rate < 0) return 0;
  return rate;
  ```

フォーム用の属性の表示判定も入口と同じファイルに置く（画面と計算で判定が食い違わないように、Issue #91 ユーザーストーリー 7）。戻り値の型は特殊能力（#98）でも使うので、計算の種類をまたぐ型として `src/domain/element.ts`（新規）に置く:

```ts
// src/domain/element.ts
export interface ElementToggles {
  attackElement: string | null;
  canToggleWeakElement: boolean;
  canToggleResistElement: boolean;
}
```

```ts
// src/domain/normalAttack.ts
export const resolveNormalAttackElementToggles = (
  attackSide: NormalAttackStateUnitData,
  defenseSide: NormalAttackStateUnitData
): ElementToggles => { /* §2.4 の「フォームの弱点トグルの表示条件」を写す */ };
```

`attackElement` は表示用（飛行敵に置き換える前）。攻撃側ユニットが見つからず武器属性も無いときは `null`（ラベルは出ない。トグルの表示条件は現行どおり `null !== "無"` を真として扱うので、`canToggle…` はユニットが見つからない場合に真になりうるが、実データでは起きない）。

#### 4.6.3 Mixin とコンポーネントを入口につなぐ

この PR ではまだ Store と Mixin を使う。表示は Store の `damageResult` ではなく、入口の戻り値から行う。

- `NormalAttack/Mixin.ts`: `updateDamageResult` の本体を `this.setDamageResult(calculateNormalAttack(store.state.unitData.attack, store.state.unitData.defense).comboPatterns.map(pattern => pattern.damages))` の 1 文にする。Store の `damageResult` は保存データに書き込まれているので、#99 で state から外すまでは中身を今と同じに保つ（watcher も #99 まで残す）。
- 表示する側（`InputData.vue` と `Description.vue`）は、それぞれ `computed: { calculation(): NormalAttackCalculation { return calculateNormalAttack(this.sharedState.unitData.attack, this.sharedState.unitData.defense); } }` を持つ（`InputData.vue` は Mixin 経由、`Description.vue` は `data()` の `sharedState: store.state` 経由で state を読める）。#99 ではこの computed を composable の `calculation` に置き換える。
- `NormalAttack/InputData.vue`: `skillPattern`・`possibilityDamage`・`minDamage`・`maxDamage`・`expected`・`guard`・`guardActual`・`dodge`・`hit`・`damageProbabilityMessage` の computed を削除し、テンプレートを入口の結果に置き換える:
  - `ダメージ(ヒット)：{{ calculation.minHitDamage }}～{{ calculation.maxHitDamage }}`
  - `ダメージ(防御)：{{ calculation.minGuardedDamage }}～{{ calculation.maxGuardedDamage }}`
  - `ダメージ(ヒット)期待値：{{ calculation.expectedHitDamage }}`
  - `ヒット率：{{ calculation.hitRate.toFixed(2) }}％`
  - `防御率：{{ calculation.effectiveGuardRate.toFixed(2) }}％({{ calculation.guardRate }}％)`
  - `回避率：{{ calculation.dodgeRate }}％`
  - しきい値以上の確率: `:messages="calculation.calculateProbabilityOfDamageAtLeast(Number(damageThreshold)).toFixed(2) + '％'"`（ローカル状態 `damage` を `damageThreshold` に改名。`v-model` の値は文字列なので `Number()` を通す。現行の `this.damage <= damage` は文字列と数値の比較で、`Number()` と同じ結果になる。`""` は 0 になり、現行も `"" <= damage` は `0 <= damage` と同じ）
- `NormalAttack/Description.vue`: `skillLv`・`isCritical`・`isCounter`・`counterLv`・`skillPattern`・`isVisibleDamage`・`skillPatternProbability` を削除し、テンプレートを `comboPatterns` から組む:
  ```vue
  <th class="text-center" v-for="(pattern, i) in calculation.comboPatterns" :key="i">
    パターン{{ i + 1 }}<br />
    ({{ pattern.probability.toFixed(2) }}%)
  </th>
  …
  <tr v-for="(item, i) in 6" :key="i">
    <td class="text-center">{{ i }}</td>
    <td class="text-center" v-for="(pattern, j) in calculation.comboPatterns" :key="j">
      <template v-if="pattern.isPossible">{{ pattern.damages[i] }}</template>
    </td>
  </tr>
  ```
- `NormalAttack/InputData/InputDataForm.vue`: `attackElement`・`isAbleManipWeakElement`・`isAbleManipResistElement` を `resolveNormalAttackElementToggles(...)` の結果に置き換える（テンプレートの名前は `elementToggles.canToggleWeakElement` などに）。

#### 4.6.4 テスト `tests/unit/domain/normalAttack.spec.ts`（新規）

- 既存 `tests/unit/calc.spec.ts` の `describe("通常攻撃", …)` の全ケース（攻撃側の攻撃力 5 件、防御側の防御力 6 件、追加ダメージ 3 件、状態による補正 8 件、コンボパターン 3 件）を、入口を通すテストに移す。期待値（パターンごとの 6 つのダメージ）は既存テストの値をそのまま使える（既存の値は画面から取ったもの）。`calculation.comboPatterns[n - 1].damages` を既存の `patternsOf` と同じ形で比べる。
  - 既存テストは方向倍率・スレイヤー・ガードを `{ directionPow, isSlayer, isGuard }` で外から渡していた。入口では入力から決まるので、同じ条件を入力で作る: 方向は防御側をトッシュ（`toshDefenseSide`）にして `direction: 0/1/2`、スレイヤーは攻撃側 `equipmentSlayer: 3`（トッシュ）で防御側トッシュ、ガードは防御側 `equipmentGuard: 1`（アーク）で攻撃側アーク。同じ数値になることを確認する（ならなければ、既存テストが渡していた条件と入力の対応を見直す。数値の方は変えない）。
  - 弱点（`isWeakElement: true`）・耐性（`isResistElement: true`）は防御側の入力で作る。弱点は攻撃属性によらず入力値がそのまま効く（B12）。耐性は攻撃属性が「無」だと効かないので、攻撃側のアーク（属性「無」）に `weaponElement: 3`（火）を持たせる。武器属性は属性の判定にしか使われないので、ダメージの数値は既存テスト（`isResistElement: true` を計算関数に直接渡していたもの）と同じになる。画面でも同じ入力で確かめる（§5.3）。
- 新しく足す観点（期待値は画面から。作成時点の値を併記）:
  - 初期入力（攻撃側・防御側ともアーク）: 最小〜最大 16〜28、防御時 2〜3、期待値 19、ヒット率 72.16、防御率 15.84（表示値 18）、回避率 12。
  - しきい値: 20 以上の確率 30.07、3 以上の確率 78.76（`toBeCloseTo(…, 2)`）。
  - 反撃: 攻撃側 Lv22・反撃オン → 8〜11、期待値 9、ヒット率 53.20、防御率 22.80（30）、回避率 24。Lv23（反撃Lv2）→ 8〜12、期待値 10。Lv80（反撃Lv3、基本攻撃力 189）→ 42〜52、期待値 47、ヒット率 98.00、防御率 2.00（2）、回避率 0。入口のテストでは、反撃Lv・基本攻撃力を入力として与える（連動は #96 のテストの範囲）。
  - クリティカル: E2E の値（Lv60 でクリティカル → 26〜92、期待値 39。さらに防御側瀕死 → 17〜83、期待値 30）。
  - チャージ（`charge > 0` かつ反撃でない）で回避率が 0 になる。
  - 武器なし（`isNoWeapon`）では熟練Lvが 0 扱いになり、クリティカルを付けてもパターン8が出ない（`comboPatterns[7].isPossible` が偽）。
  - 防具を装備できない防御側（例: エレメンタル、`isEquipableArmor: false`）では防具1DEF・防具2DEF が無視される。
  - 飛行敵ボーナス（攻撃側 `isBonusToFlyable`）× 飛行ユニットの防御側で弱点倍率がかかる。飛行ユニットの名前は `node -e 'console.log(require("./src/assets/unitData.json").filter(u=>u.isFlyable).slice(0,5).map(u=>u.name))'` で選ぶ。
  - 存在しないユニット名では、ダメージ・期待値がすべて 0（`toBe(0)`）。
  - `resolveNormalAttackElementToggles`: 攻撃属性が「無」ならどちらのトグルも出ない／武器属性を火にすると「火」でトグルが出る／防御側の属性と同じなら耐性トグルは出ない／飛行敵ボーナスが有効ならどちらも出ない。
- 既存 `calc.spec.ts` の通常攻撃部分は、移し終えたら削除する（特殊能力部分は #98 まで残す）。補助関数の単独テストは書かない（Issue #46 以来の方針）。

AC: 入口がドメイン層にある／属性・方向・スレイヤー/ガード・クリティカル・反撃・瀕死・武器なし/防具なし、ヒット率・防御率・回避率・期待値・しきい値以上の確率をテスト／既存の細かいテストは整理済みで、どちらでも確かめていない振る舞いが残っていない／Mixin とコンポーネントにダメージ・確率の計算が残っていない／E2E 緑／lint・型チェック。

### 4.7 #98 特殊能力の計算結果と選べる特殊能力の一覧をドメイン層で出す

`src/domain/abilityAttack.ts` に追加する:

```ts
export interface AbilityAttackCalculation {
  // 乱数 0〜47 のダメージ
  damages: number[];
  minDamage: number;
  maxDamage: number;
  expectedDamage: number;
  calculateProbabilityOfDamageAtLeast: (threshold: number) => number;
}

export const calculateAbilityAttack = (
  attackSide: AbilityAttackStateUnitData,
  defenseSide: AbilityAttackStateUnitData
): AbilityAttackCalculation => {
  const damages = calculateAbilityDamages(attackSide, defenseSide);
  return {
    damages,
    minDamage: damages.reduce((a, b) => Math.min(a, b)),
    maxDamage: damages.reduce((a, b) => Math.max(a, b)),
    expectedDamage: Math.floor(damages.reduce((a, b) => a + b) / damages.length),
    calculateProbabilityOfDamageAtLeast: threshold => {
      let count = 0;
      damages.forEach(damage => {
        count += threshold <= damage ? 1 : 0;
      });
      return (count / damages.length) * 100;
    }
  };
};

export const listSelectableAbilityNames = (unitName: string): string[] => { /* 現行 Mixin の abilityList を写す */ };

export const resolveAbilityMp = (ability: AbilityData, abilityLv: number): number => { /* §2.4 */ };

export const resolveAbilityAttackElementToggles = (
  attackSide: AbilityAttackStateUnitData,
  defenseSide: AbilityAttackStateUnitData
): ElementToggles => { /* §2.4 特殊能力 */ };
```

- `ElementToggles` 型は #97 で作った `src/domain/element.ts` から import する。
- `calculateAbilityDamages` は現行 Mixin `updateDamageResult` の本体（§2.4 特殊能力）を写す。ユニット・クラス・能力のどれかが見つからなければ `initAbilityDamageResult()`（48 個の 0）。
- `listSelectableAbilityNames` は現行 Mixin の `abilityList` を写す: `unitName === "ヂークベック"` なら `abilityNames`（全能力）。そうでなければユニットの `abilityName1〜8` とクラスの `addAbilityName1〜6` を並べ、`null` と `abilityNames` に無い名前を除く。残りが 0 件、またはユニットかクラスが見つからなければ `abilityNames`。ヂークベックだけを特別扱いする理由はコードからもデータからも読めないので、推測でコメントを書かない。
- `Mixin.ts`（特殊能力）: `abilityList` computed を `listSelectableAbilityNames(this.sharedState.unitData.attack.unitName)` に、`updateDamageResult` を入口の結果に置き換える（#97 と同じく、Mixin に `abilityAttackCalculation` computed を足して表示側が使う形を推奨）。
- `AbilityAttack/InputData.vue`: `minDamage`・`maxDamage`・`expected`・`damageProbabilityMessage` を入口の結果に置き換える（表示は `ダメージ：{{ calculation.minDamage }}～{{ calculation.maxDamage }}`、`ダメージ期待値：{{ calculation.expectedDamage }}`、`calculation.calculateProbabilityOfDamageAtLeast(Number(damageThreshold)).toFixed(2) + '％'`）。
- `AbilityAttack/InputData/InputDataForm.vue`: `abilityLvMessage` は `resolveAbilityMp` を使う（`` `消費MP:${resolveAbilityMp(ability, abilityLv)}` ``。能力が見つからなければ `""`）。`attackElement`・`isAbleManipWeakElement`・`isAbleManipResistElement` は `resolveAbilityAttackElementToggles` に置き換える。`isStrengthAbility`・`isMagicAbility` は表示条件なのでコンポーネントに残してよい（`findAbility(...)?.type === "攻撃力"`）。

テスト `tests/unit/domain/abilityAttack.spec.ts`（新規）:

- 既存 `calc.spec.ts` の `describe("特殊能力", …)` の全ケース（魔力に依存 13 件、攻撃力に依存 4 件）を入口を通すテストに移す。既存の期待値は `{ ダメージ: 発生数 }`（`damageCountsOf`）の形で、入口の `damages` に同じ補助関数を当てればそのまま使える。スレイヤー・ガードは #97 と同じく入力で作る。
- 新しく足す観点: 最小・最大・期待値・しきい値以上の確率（E2E の値: 初期 25〜31。トッシュ→桜花雷爆斬 32〜39。防御側イーガ 42〜51。振り下ろし 44〜53・期待値 48。ファイヤーストーム 14〜17・期待値 15。しきい値の確率は画面で取る）、存在しない特殊能力名では 0。
- `listSelectableAbilityNames`: 通常のユニット（トッシュ: 先頭が「桜花雷爆斬」で、ユニットとクラスの能力だけ）、ヂークベック（全 89 能力）、該当する能力が無いユニット（オドン・ラアピス・アンデル・村人のいずれか: 全 89 能力）。作成時点に「該当する能力が無い」ユニットはこの 5 体（ヂークベック含む）であることを確認した。
- `resolveAbilityAttackElementToggles`: 属性が null の能力ではどちらも出ない／防御側と同じ属性なら耐性は出ない。
- 移し終えたら `tests/unit/calc.spec.ts` を削除する。

AC は #97 と同様（＋一覧の関数のテスト）。

### 4.8 #99 通常攻撃を composable と `<script setup>` に移す

#### 4.8.1 型（`src/types/NormalAttack/State.d.ts`・`src/types/State.d.ts`）

- インデックスシグネチャを外し、`damageResult` を消す:
  ```ts
  export interface NormalAttackStateInterface {
    unitData: Record<Side, NormalAttackStateUnitData>;
    checkbox: Record<Side, StateCheckboxInterface>;
  }
  ```
  `Record<Side, …>` は `attack`・`defense` の 2 キーだけを持つ型で、インデックスシグネチャを持たない。`state.unitData[side]`（`side: Side`）で引ける。
- `src/types/State.d.ts` の `StateInterface` は、#97 でパラメーター関数が片側を受け取るようになって使われなくなる。`grep -rn "StateInterface\b" src tests` で参照が無ければ削除する（`StateUnitData` と `StateCheckboxInterface` は残す）。
- `initDamageResult` は入口の内部で使い続ける（`src/domain/normalAttack.ts`）。

#### 4.8.2 composable `src/composables/useNormalAttack.ts`（新規）

```ts
import { reactive, computed } from "vue";
import type { Side, StateCheckboxInterface } from "@/types";
import type { NormalAttackStateInterface, NormalAttackStateUnitData } from "@/types/NormalAttack/State";
import {
  calculateNormalAttack,
  selectNormalAttackUnit,
  updateNormalAttackLv,
  updateNormalAttackAppearanceLv
} from "@/domain/normalAttack";

const createInitialSideInput = (): NormalAttackStateUnitData => ({
  /* 現行 NormalAttack/store.ts の initUnitData の値をそのまま（unitName: "アーク", lv: 47, … isCounter: false） */
});

const createInitialCheckbox = (): StateCheckboxInterface => ({
  appearanceLv: true,
  baseAttack: false,
  baseDefense: false
});

const state: NormalAttackStateInterface = reactive({
  unitData: { attack: createInitialSideInput(), defense: createInitialSideInput() },
  checkbox: { attack: createInitialCheckbox(), defense: createInitialCheckbox() }
});

const calculation = computed(() => calculateNormalAttack(state.unitData.attack, state.unitData.defense));

const selectUnit = (side: Side, unitName: string): void => {
  const updated = selectNormalAttackUnit({ input: state.unitData[side], checkbox: state.checkbox[side] }, unitName);
  state.unitData[side] = updated.input;
  state.checkbox[side] = updated.checkbox;
};

const updateLv = (side: Side, lv: number): void => {
  state.unitData[side] = updateNormalAttackLv({ input: state.unitData[side], checkbox: state.checkbox[side] }, lv);
};

const updateAppearanceLv = (side: Side, appearanceLv: number): void => {
  state.unitData[side] = updateNormalAttackAppearanceLv(
    { input: state.unitData[side], checkbox: state.checkbox[side] },
    appearanceLv
  );
};

// 手入力のチェックは入れ替えない（入れ替えはユニットの入力だけが対象）
const swapSides = (): void => {
  const attack = state.unitData.attack;
  state.unitData.attack = state.unitData.defense;
  state.unitData.defense = attack;
};

// 手入力のチェックは初期値に戻さない
const resetSides = (): void => {
  state.unitData.attack = createInitialSideInput();
  state.unitData.defense = createInitialSideInput();
};

const applySavedData = (saved: Pick<NormalAttackStateInterface, "unitData" | "checkbox">): void => {
  state.unitData.attack = saved.unitData.attack;
  state.unitData.defense = saved.unitData.defense;
  state.checkbox.attack = saved.checkbox.attack;
  state.checkbox.defense = saved.checkbox.defense;
};

export const useNormalAttack = () => ({
  state,
  calculation,
  selectUnit,
  updateLv,
  updateAppearanceLv,
  swapSides,
  resetSides,
  applySavedData
});
```

- `swapSides`・`resetSides` のコメントは B6・B7 の「あえてやっていないこと」なので残す。これらは E2E で守られていない（E2E は入れ替え後の値だけを見る）ので、コメントで残す価値がある。
- `state` をフォームから直接 `v-model` で書き換えるため、`readonly` にしない。
- `applySavedData` に渡すオブジェクトは呼び出し側で複製したもの（#99 では今の `clone`、#101 で `structuredClone(toRaw(...))`）にする。

#### 4.8.3 コンポーネントを `<script setup>` に

- `NormalAttack/InputData/InputDataForm.vue`:
  ```ts
  const { target } = defineProps<{ target: Side }>();
  const { state, selectUnit, updateLv, updateAppearanceLv, swapSides } = useNormalAttack();
  const sideInput = computed(() => state.unitData[target]);
  const sideCheckbox = computed(() => state.checkbox[target]);
  ```
  - 約40個の computed get/set を全部削除し、テンプレートを `v-model` で state に直接つなぐ。例:
    - `v-model="debuff"` → `v-model="sideInput.debuff"`
    - `v-model="isWeekEnemy"`（#93 後は `isWeakEnemy`） → `v-model="sideInput.isWeakEnemy"`
    - `v-model:checkbox="baseAttackCheckbox"` → `v-model:checkbox="sideCheckbox.baseAttack"`
    - `v-model="isCounter"`（現行 getter は常に `unitData.attack.isCounter` を読むが、表示は攻撃側だけ） → `v-model="sideInput.isCounter"`。他の表示条件 `v-if="isCounter"`・`v-if="!isCounter"` も攻撃側だけの行の中なので `sideInput.isCounter` でよい。
  - 連動する項目は操作を通す:
    - ユニット: `:model-value="sideInput.unitName" @update:model-value="(unitName: string) => selectUnit(target, unitName)"`
    - Lv: `:value="sideInput.lv" :normalize="clampLv" @update:value="(lv: number) => updateLv(target, lv)"`
    - 登場Lv: `:value="sideInput.appearanceLv" :normalize="clampLv" @update:value="(appearanceLv: number) => updateAppearanceLv(target, appearanceLv)"`、`v-model:checkbox="sideCheckbox.appearanceLv"`
  - 数値の丸め（B1）は `InputDataFormTextField` に `normalize` prop を足して行う。`src/domain/parameter.ts` に丸め関数を足す:
    ```ts
    export const clampLv = (lv: number): number => fixValue(lv, 1, 1000);
    export const clampBaseParameter = (value: number): number => fixValue(value, 1, 2499);
    // 装備の値は内部で 5 倍した整数で持つため、0.2 刻みに切り捨てる
    export const clampEquipmentValue = (value: number): number => fixValue(value * 5, 0, 2499) / 5;
    export const clampMagicDefense = (value: number): number => fixValue(value, 0, 5);
    ```
    `InputDataFormTextField.vue` の props に `normalize?: (typedNumber: number) => number` を足し、分割代入の既定値を恒等関数 `normalize = (typedNumber: number) => typedNumber` にする（既定値は分割代入の右辺に書くので、§3.1 のマクロのオプションの制約に当たらない。引数名を props の `value` と同じにすると、コンパイラが props 参照に書き換える対象と紛らわしいので別名にする）。`inputValue` の setter を `emit("update:value", normalize(Number(typedValue)))` にする。
    フォーム側: 数値の入力欄はすべて `:normalize` を渡す。Lv・登場Lv は `clampLv`（上の例）、基本攻撃力・基本防御力内部値は `v-model:value="sideInput.baseAttack" :normalize="clampBaseParameter"`、武器ATT・他装備ATT・防具1DEF・防具2DEF・他装備DEF は `:normalize="clampEquipmentValue"`。丸めは入力欄だけで行い、composable の操作（`updateLv` など）では丸めない。
  - `title`・`titleIcon`・`toolBarColor` は `computed(() => target === "attack" ? … : …)`。
  - `baseAttackMessage`・`baseDefenseMessage`・`isEquipableArmor` は `findUnit(sideInput.value.unitName)` から作る computed として残す（表示用の文字列で、計算ではない）。
  - 属性トグルは `computed(() => resolveNormalAttackElementToggles(state.unitData.attack, state.unitData.defense))`。
  - スワップボタンは `@click="swapSides"`。
- `NormalAttack/InputData.vue`:
  - `const { state, calculation, resetSides, applySavedData } = useNormalAttack();`、`const damageThreshold = ref(0)`（B9）。
  - 保存・読込・削除は**今の UI と文言のまま**、新しい state につなぎ替える（共通化と版番号は #101）。保存するオブジェクトから計算結果を外す: `const saved = { ...JSON.parse(JSON.stringify(state)), dataName }`（`state` に `damageResult` が無いので自然に外れる）。読込は `const entry = clone(storeData[index]); applySavedData(entry);`。`clone` パッケージは #101 まで使う。
  - 保存一覧の読み込みは `onMounted` で行う（B11、現行の `mounted` と同じタイミング）。
- `NormalAttack/Description.vue`: `const { calculation } = useNormalAttack();`。
- `NormalAttack/Description/DescriptionUnitData.vue`: `const { target } = defineProps<{ target: Side }>()`、`const { state } = useNormalAttack()`。算出（HP/MP/攻撃力/防御力/敏捷力）は #103 でドメインに移すので、この PR では今の式を computed のまま script setup に移す（`state.unitData[target]` を読む）。
- 削除: `src/components/NormalAttack/store.ts`、`src/components/NormalAttack/Mixin.ts`。

#### 4.8.4 注意

- 現行の deep watch（`immediate: true`）による初回計算は、computed の初回評価で同じになる。
- 古い保存データ（`damageResult` を含む）を読み込んでも、`applySavedData` は `unitData`・`checkbox` しか使わないので互換性の E2E は通る（版番号は #101）。
- AC の「計算結果が状態にも保存データにも含まれない」は、保存後の `localStorage.getItem("normalAttack")` に `damageResult` が無いことをブラウザの DevTools で確かめる（§7）。

### 4.9 #100 特殊能力を composable と `<script setup>` に移す

#99 と同じ形で `src/composables/useAbilityAttack.ts`（新規）を作り、特殊能力のコンポーネントを書き換え、`AbilityAttack/store.ts`・`Mixin.ts` を削除する。違いだけを書く。

- 型: `src/types/AbilityAttack/State.d.ts` の `AbilityAttackStateInterface` を `Record<Side, …>` にし、`damageResult` を消す。
- 初期値は現行 `AbilityAttack/store.ts` の `initUnitData`（`abilityName: "バーングラウンド"`、`abilityLv: 1`、`baseMagic: 107` …）とチェック（`baseMagic: false` を含む）。
- 選べる特殊能力の一覧は computed: `const selectableAbilityNames = computed(() => listSelectableAbilityNames(state.unitData.attack.unitName))`。
- `selectUnit(side, unitName)` は、`selectAbilityAttackUnit` の結果を反映したあと、`side === "attack"` なら `state.unitData.attack.abilityName = selectableAbilityNames.value[0]`（B8）。
- 計算結果: `const calculation = computed(() => calculateAbilityAttack(state.unitData.attack, state.unitData.defense))`。
- 公開するもの: `state`、`calculation`、`selectableAbilityNames`、`selectUnit`、`updateLv`、`updateAppearanceLv`、`swapSides`、`resetSides`、`applySavedData`。
- フォームの丸め: 基本魔力内部値は `clampBaseParameter`、装備MAG は `clampEquipmentValue`、装備魔防御は `clampMagicDefense`。
- 特殊能力名・特殊能力Lv は連動しないので `v-model="sideInput.abilityName"`・`v-model="sideInput.abilityLv"`。特殊能力の選択肢は `:items="selectableAbilityNames"`。

### 4.10 #101 保存データを共通化し、版番号を持たせる

#### 4.10.1 形式

```json
{ "version": 1, "entries": [ { "dataName": "…", "unitData": { "attack": {…}, "defense": {…} }, "checkbox": { "attack": {…}, "defense": {…} } } ] }
```

- localStorage のキーは今のまま（`normalAttack`・`abilityAttack`）。
- 版番号は一覧全体に 1 つ持つ（1 つのキーの中の保存データは同じ版のアプリが書くため）。現行の形式 `{"storeData":[…]}` には `version` が無いので「版が合わない」として捨てられる。
- 読み込みで次のどれかなら、`localStorage.removeItem(キー)` して空の一覧で始める（黙って捨てる。通知は出さない）: JSON のパースに失敗した／オブジェクトでない／`version !== 1`／`entries` が配列でない。配列の中で `dataName` が文字列でない、または `unitData.attack`・`unitData.defense`・`checkbox.attack`・`checkbox.defense` のどれかがオブジェクトでない要素は、その要素だけ捨てる。

#### 4.10.2 composable `src/composables/useSavedData.ts`（新規）

```ts
import { ref, shallowRef, toRaw } from "vue";

const SAVED_DATA_VERSION = 1;

export interface SavedSides<I, C> {
  unitData: { attack: I; defense: I };
  checkbox: { attack: C; defense: C };
}

export interface SavedEntry<I, C> extends SavedSides<I, C> {
  dataName: string;
}

interface SavedDataStorage<I, C> {
  version: number;
  entries: SavedEntry<I, C>[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// 版番号と骨組みだけを確かめ、各入力の中身までは確かめない。
// 中身の形を変えるときは SAVED_DATA_VERSION を上げ、古いデータを丸ごと捨てる方針のため（#91）
const isSavedEntry = (value: unknown): boolean =>
  isObject(value) &&
  typeof value.dataName === "string" &&
  isObject(value.unitData) && isObject(value.unitData.attack) && isObject(value.unitData.defense) &&
  isObject(value.checkbox) && isObject(value.checkbox.attack) && isObject(value.checkbox.defense);

// 片側の入力とチェックは数値・文字列・真偽値だけを持つ平らなオブジェクトなので、
// 片側ごとに proxy を外せば structuredClone できる（reactive な proxy のままだと DataCloneError）
const cloneSides = <I, C>(sides: SavedSides<I, C>): SavedSides<I, C> => ({
  unitData: {
    attack: structuredClone(toRaw(sides.unitData.attack)),
    defense: structuredClone(toRaw(sides.unitData.defense))
  },
  checkbox: {
    attack: structuredClone(toRaw(sides.checkbox.attack)),
    defense: structuredClone(toRaw(sides.checkbox.defense))
  }
});

const loadEntries = <I, C>(storageKey: string): SavedEntry<I, C>[] => {
  const stored = localStorage.getItem(storageKey);
  if (stored === null) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(stored);
    if (isObject(parsed) && parsed.version === SAVED_DATA_VERSION && Array.isArray(parsed.entries)) {
      return parsed.entries.filter(isSavedEntry) as SavedEntry<I, C>[];
    }
  } catch (e) {
    // 壊れたデータは、版の合わないデータと同じく捨てる
  }
  localStorage.removeItem(storageKey);
  return [];
};

export const useSavedData = <I, C>(
  storageKey: "normalAttack" | "abilityAttack",
  captureSides: () => SavedSides<I, C>,
  applySides: (sides: SavedSides<I, C>) => void
) => {
  // 一覧は丸ごと置き換えて更新する。ref だとジェネリックな要素型が UnwrapRef で包まれ、
  // SavedEntry<I, C> をそのまま代入できなくなるため shallowRef にする
  const entries = shallowRef<SavedEntry<I, C>[]>(loadEntries<I, C>(storageKey));
  const dataName = ref("");
  const selectedDataName = ref<string | null>(null);
  const notification = ref("");
  const isNotificationShown = ref(false);

  const notify = (message: string): void => {
    notification.value = message;
    isNotificationShown.value = true;
  };

  const storeEntries = (): void => {
    const storage: SavedDataStorage<I, C> = { version: SAVED_DATA_VERSION, entries: entries.value };
    localStorage.setItem(storageKey, JSON.stringify(storage));
  };

  const saveEntry = (): void => {
    if (dataName.value === "" && !selectedDataName.value) {
      notify("データ名の入力、またはデータの選択をして下さい。");
      return;
    }
    const name = dataName.value !== "" ? dataName.value : (selectedDataName.value as string);
    const entry: SavedEntry<I, C> = { ...cloneSides(captureSides()), dataName: name };
    const exists = entries.value.some(saved => saved.dataName === name);
    entries.value = exists
      ? entries.value.map(saved => (saved.dataName === name ? entry : saved))
      : [...entries.value, entry];
    storeEntries();
    dataName.value = "";
    notify(`データ名${name}を保存しました。`);
  };

  const loadEntry = (): void => {
    if (!selectedDataName.value) {
      notify("データ名を選択して下さい。");
      return;
    }
    const name = selectedDataName.value;
    const entry = entries.value.find(saved => saved.dataName === name);
    if (!entry) {
      return;
    }
    applySides(cloneSides(entry));
    notify(`データ名${name}を読み込みました。`);
  };

  const deleteEntry = (): void => {
    if (!selectedDataName.value) {
      notify("データ名を選択して下さい。");
      return;
    }
    const name = selectedDataName.value;
    entries.value = entries.value.filter(saved => saved.dataName !== name);
    selectedDataName.value = null;
    storeEntries();
    notify(`データ名${name}を削除しました。`);
  };

  return { entries, dataName, selectedDataName, notification, isNotificationShown, saveEntry, loadEntry, deleteEntry };
};
```

- `captureSides` は composable の state から `{ unitData, checkbox }` を返す関数（例: `() => ({ unitData: state.unitData, checkbox: state.checkbox })`）。中身は reactive の proxy でよい。`cloneSides` が片側ごとに `toRaw` してから複製する（§3.4）。
- 読込で `applySides` に渡すものも `cloneSides(entry)` にする。複製しないと、読み込んだオブジェクトが composable の state に入り、その後に画面で入力を変えたとき保存一覧の中の同じオブジェクトまで書き換わる（現行も `clone` で複製している）。
- `entries` は `shallowRef` なので、要素を書き換えたり `push` したりしても画面は更新されない。必ず新しい配列を代入する（上のコードのとおり）。出典: https://vuejs.org/api/reactivity-advanced.html#shallowref （"Unlike `ref()`, the inner value of a shallow ref is stored and exposed as-is, and will not be made deeply reactive. Only the `.value` access is reactive."）
- 現行の `deleteData` は `findIndex` と `splice` で 1 件を消す。同じ名前の保存データは保存時に上書きされ 2 件にならないので、`filter` で同名を除いても結果は同じ。
- `storeEntries` の `JSON.stringify` は proxy をそのまま文字列にできる（現行も reactive な `normalAttack` オブジェクトを `JSON.stringify` している）。
- 通知の文言（4 種類）は現行と 1 文字も変えない: 「データ名の入力、またはデータの選択をして下さい。」「データ名を選択して下さい。」「データ名${name}を保存しました。」「データ名${name}を読み込みました。」「データ名${name}を削除しました。」
- 読込時に `selectedDataName` に該当する保存データが見つからない場合（UI からは起きない）は何もしない。
- `catch (e)` の `e` は使わない。`eslint.config.mjs` で `caughtErrors: "none"` にしてあるので lint は通る。上のコード例の catch 内のコメントは「黙って捨てる」ことの Why not として残す。

#### 4.10.3 UI 部品 `src/components/Common/SavedDataCard.vue`（新規）

現行の両 InputData.vue の「データ保存」カード（`<v-card border tile>` から `</v-card>` まで）と `<v-snackbar>` を、テンプレートをそのまま移した部品にする。部品の中で `useSavedData` を呼ぶ。通常攻撃と特殊能力で入力の型が違うので、ジェネリックなコンポーネントにする（`<script setup>` の `generic` 属性。出典: https://vuejs.org/api/sfc-script-setup.html#generics 。作成時点の vue 3.5.46 で使える）:

```vue
<script setup lang="ts" generic="I extends object, C extends object">
import { useSavedData, type SavedSides } from "@/composables/useSavedData";

const { storageKey, captureSides, applySides } = defineProps<{
  storageKey: "normalAttack" | "abilityAttack";
  captureSides: () => SavedSides<I, C>;
  applySides: (sides: SavedSides<I, C>) => void;
}>();
const { entries, dataName, selectedDataName, notification, isNotificationShown, saveEntry, loadEntry, deleteEntry } =
  useSavedData<I, C>(storageKey, captureSides, applySides);
</script>
```

- `useSavedData` は setup の中で 1 度だけ呼ばれ、その時点の props を使う。`storageKey` などは親が固定値を渡すので、後から変わることを考えなくてよい。
- `v-autocomplete` は現行のまま `item-title="dataName"`、`:items="entries"`、`v-model="selectedDataName"`（`item-value` は指定しない）。Vuetify 4.3.4 は `item-value` が無いとき項目の値を title にする（`node_modules/vuetify/lib/composables/list-items.js` 36 行目 `const value = getPropertyFromItem(item, props.itemValue, title);`）ので、`selectedDataName` は `dataName` の文字列になる。現行の `data?.dataName === this.selectedData` もこれに依っている。
- snackbar は部品の中に置く（`v-snackbar` はオーバーレイに描画されるので、置き場所を変えても表示位置は変わらない）。
- 両 InputData.vue は `<saved-data-card storage-key="normalAttack" :capture-sides="captureSides" :apply-sides="applySavedData" />` を置き、`mounted`・`saveData`・`loadData`・`deleteData`・保存関係の data を削除する。

#### 4.10.4 依存の削除

`npm uninstall clone @types/clone` は、このリポジトリの設定で自動実行が拒否される場合がある（`npm uninstall`・`npm remove` は禁止コマンド）。その場合は `package.json` の `dependencies` から `"@types/clone"` と `"clone"` の 2 行を手で削除し、`npm install` を実行して `package-lock.json` を更新する。`grep -rn "clone" src` で `structuredClone` 以外が残っていないことを確かめる。

#### 4.10.5 E2E の書き換え（`tests/e2e/save-and-restore.spec.ts`）

`test.describe("保存データの互換性", …)` の 2 件を次に置き換える。`savedDataSamples` と `putIntoLocalStorage` はそのまま使う（フィクスチャは「古い形のデータ」になる）。

```ts
test.describe("古い形の保存データ", () => {
  test("版番号のない通常攻撃の保存データがあっても、初期状態で開き、そのデータは一覧に出ない", async ({ page }) => {
    await putIntoLocalStorage(page, "normalAttack", savedDataSamples.normalAttack);
    await page.goto("/");

    await expect(field(sideCard(page, "攻撃側データ"), "ユニット")).toHaveValue("アーク");
    await expect(page.getByText(/ダメージ\(ヒット\)：/)).toContainText("ダメージ(ヒット)：16～28");
    await field(saveCard(page), "保存したデータ").click();
    await expect(page.getByRole("option", { name: "見本の通常攻撃" })).toHaveCount(0);
  });

  test("版番号のない特殊能力の保存データがあっても、初期状態で開き、そのデータは一覧に出ない", async ({ page }) => {
    await putIntoLocalStorage(page, "abilityAttack", savedDataSamples.abilityAttack);
    await page.goto("/");
    await openAbilityAttackTab(page);

    await expect(field(sideCard(page, "攻撃側データ"), "ユニット")).toHaveValue("アーク");
    await expect(page.getByText(/ダメージ：/)).toContainText("ダメージ：25～31");
    await field(saveCard(page), "保存したデータ").click();
    await expect(page.getByRole("option", { name: "見本の特殊能力" })).toHaveCount(0);
  });
});
```

- `toHaveCount(0)` は、一覧を開けていなくても、候補の探し方を誤っていても通ってしまう。書き換えたテストが「一覧に出ていれば落ちる」ことを確かめるため、**一度だけ、localStorage に入れる値を今の形式の保存データ（例: `JSON.stringify({ version: 1, entries: [{ dataName: "見本の通常攻撃", ...normalAttackSample.storeData[0] }] })`）に差し替えて実行し、落ちることを確かめる**（確かめたら戻す。`normalAttackSample.storeData[0]` は `unitData`・`checkbox`・`dataName` を持つので、そのまま今の形式の 1 件として読める）。
- ファイル冒頭のコメント（#93 で書き直したもの）を、「版番号を持たない古い形の保存データの見本」として使っている旨に直す。
- 「保存して再読み込みすると復元できる」の 2 件は変更しない（緑のまま）。

### 4.11 #102 入力フォームの共通部分を共有部品にする

両方の `InputDataForm.vue` は、同じ項目でも列の幅（`sm="3"` と `sm="4"`）・表示条件（特殊能力は `isStrengthAbility` で出し分ける）・行の分け方が違う。**見た目を変えないため、共有部品は「入力欄そのもの」だけを描き、`<v-row>`・`<v-col>`（幅と `v-if`）は呼び出し側に残す。** 例外は、両方で行ごと同じ「ユニット・Lv・登場Lv」の行と、カードの外枠。

新規ファイル（`src/components/Common/SideForm/`）:

| 部品 | 描くもの（現行テンプレートからそのまま移す） | props / v-model |
|---|---|---|
| `SideFormCard.vue` | `<v-card border tile>`、ツールバー（アイコン・タイトル「攻撃側データ」/「防御側データ」・色 red/indigo）、入れ替えボタンとツールチップ「攻撃側と防御側のデータを入れ替えます」、`<v-sheet tile><v-card-text>` と既定スロット | `side: Side`、emits `swap: []` |
| `UnitAndLvFields.vue` | 1 行目の `<v-row density="compact">`（ユニット `v-autocomplete`、Lv、登場Lv） | `unitName: string`、`lv: number`、`appearanceLv: number`、`v-model:isAppearanceLvManual`（boolean）、emits `selectUnit: [unitName: string]`、`updateLv: [lv: number]`、`updateAppearanceLv: [appearanceLv: number]` |
| `BaseParameterField.vue` | 基本攻撃力/防御力/魔力内部値の `input-data-form-text-field`（チェック付き） | `parameter: "attack" \| "defense" \| "magic"`、`modifier: number \| undefined`、`v-model:value`、`v-model:checkbox` |
| `BuffSelect.vue` | 攻撃力/防御力/魔力の上昇or低下、ヘモジーor石化の `v-select` | `buff: "attack" \| "defense" \| "magic" \| "debuff"`、`v-model` |
| `StatusSwitch.vue` | `v-switch`（`inset="material" density="compact" hide-details class="mt-0"`）: ウィークエネミー・毒・反撃・武器非装備or刀破斬・防具非装備 | `label: string`、`v-model` |
| `EquipmentValueField.vue` | 武器ATT・他装備ATT・防具1DEF・防具2DEF・他装備DEF・装備MAG（min 0、max 499.8、`clampEquipmentValue`） | `equipment: "weaponAttack" \| "equipmentAttack" \| "armorDefense1" \| "armorDefense2" \| "equipmentDefense" \| "equipmentMagic"`、`v-model` |
| `SlayerGuardSelect.vue` | スレイヤー装備/ガード装備の `v-select`（ツールチップ付き） | `kind: "slayer" \| "guard"`、`v-model` |
| `ElementSwitch.vue` | 「◯属性弱点」「◯属性耐性」の `v-switch`（`inset="material" density="compact"`、hide-details なし） | `attackElement: string \| null`、`kind: "weak" \| "resist"`、`v-model` |

- ラベル・ツールチップ・messages の文字列は、現行の 2 ファイルから 1 文字も変えずに部品へ移す。部品の中で `parameter`・`buff`・`equipment`・`kind` から表を引く（例: `parameter === "attack"` → ラベル「基本攻撃力内部値」、checkboxTooltip「任意の基本攻撃力内部値を設定したい場合チェックしてください」、tooltip「ユニットの基本攻撃力内部値を入力してください<br>※初期値はユニット、Lv、登場Lvから自動算出されます」、messages は `modifier ? "修正値x" + modifier : "修正値x？"`）。現行の tooltip は攻撃力と魔力が `<br>`、防御力が `<br />` で、`v-html` の描画は同じ。移すときはそのまま写す。
- 共有部品は計算の種類（通常攻撃か特殊能力か）で分岐しない（AC）。分岐の材料は項目の種類（`parameter` など）と、呼び出し側が渡す値だけ。`side` による分岐も、ツールバーの見た目（`SideFormCard`）以外では行わない。
- 計算の種類に固有の項目（通常攻撃のクリティカル・飛行敵ダメ増・武器属性・熟練Lv・反撃Lv・チャージ・攻撃方向・瀕死、特殊能力の特殊能力・特殊能力Lv・装備魔防御）は、各 `InputDataForm.vue` に残す。
- 「基礎パラメーター」「装備補正」「その他」の `v-list-subheader` も各フォームに残す（特殊能力の「その他」は表示条件付き）。
- 部品の中で `useNormalAttack`・`useAbilityAttack` を呼ばない（state は呼び出し側から `v-model` で渡す）。

E2E のヘルパー（`sideCard` は「攻撃側データ」という文言と「ユニット」ラベルで探す）は、DOM の入れ子が変わっても動く。E2E が緑であることで確認する。

### 4.12 #103 ユニット情報の表示を共有部品にする

#### 4.12.1 ドメイン `src/domain/unitProfile.ts`（新規）

```ts
export interface UnitProfile {
  unitName: string;
  className: string;
  element: string;
  weaponTypeLabels: string[];        // 武器種1〜3。「剣(初期熟練Lv:1)」または「なし」
  defaultEquipmentLabels: string[];  // 初期装備1〜3。「◯◯(初期ATT:10)」または「なし」
  hitPoint: number;
  magicPoint: number;
  attack: number;
  defense: number;
  agility: number;
  basicMove: number;
  basicMagicDefense: number;
  basicDodge: number;
  basicGuard: number;
  conditionType: string;
  ravishRate: string;
  stealableItem: string | null;
  droppableItem: string | null;
  frontDamageScale: number;
  sideDamageScale: number;
  backDamageScale: number;
  equipmentEffectType: string | null;
}

export const calculateUnitProfile = (
  input: Pick<StateUnitData, "unitName" | "lv" | "appearanceLv" | "baseAttack" | "baseDefense">
): UnitProfile | undefined => { /* 現行 DescriptionUnitData.vue の computed と methods を写す */ };

export const calculateDisplayedMagic = (unitName: string, baseMagic: number): number | undefined => {
  const unit = findUnit(unitName);
  return unit && fixValue(baseMagic * unit.basicMagicModifier, 1, 2499) / 5;
};
```

- 現行の式: HP は `calcParameter(classData.baseHitPoint, appearanceLv, hasAppearanceLvHitPointBonus, lv, growHitPoint)`（クラスが無ければ 0）、MP も同様、攻撃力は `fixValue(baseAttack * basicAttackModifier, 1, 2499) / 5`、防御力も同様、敏捷力は `(calcParameter(baseAgility, appearanceLv, false, lv, growAgility) + basicAgilityModifier) / 5`（クラスが無ければ 0。登場Lvボーナスは常に false で計算している。そのまま写す）。
- 武器種のラベル: `type !== null ? \`${type}(初期熟練Lv:${skillLv})\` : "なし"`。初期装備: `equipment !== null ? \`${equipment}(初期ATT:${attack})\` : "なし"`。
- ユニットが見つからなければ `undefined`（表示を出さない）。

#### 4.12.2 部品 `src/components/Common/UnitProfileCard.vue`（新規）

現行の `DescriptionUnitData.vue` のテンプレートをそのまま移す。props は `side: Side`、`profile: UnitProfile | undefined`。特殊能力だけにある「魔力」の行は、防御力の行の直後に名前付きスロット `after-defense` で差し込む。

```vue
<!-- AbilityAttack/Description/DescriptionUnitData.vue -->
<unit-profile-card :side="target" :profile="profile">
  <template #after-defense>
    <v-list-item>
      <div class="d-flex">
        <div class="w-50">魔力</div>
        <div class="w-50">{{ magic }}</div>
      </div>
    </v-list-item>
  </template>
</unit-profile-card>
```

- タイトル「攻撃側データ詳細」/「防御側データ詳細」、アイコン、色（red/indigo）、項目の並び・ラベルは変えない。
- `stealableItem` などが `null` のとき、現行は `{{ null }}` で空文字が出る。部品でもそのまま `{{ profile.stealableItem }}` と書けば同じになる。

テスト `tests/unit/domain/unitProfile.spec.ts`（新規）: 初期入力のアーク（Lv47・登場Lv47・基本攻撃力123・基本防御力112）、トッシュ、エレメンタル（防具を装備できない敵、`bookLv` あり）について、画面の「データ詳細」に出る HP・MP・攻撃力・防御力・敏捷力・武器種・初期装備の表示値を期待値にする（§5.3 で画面から取る）。存在しないユニット名では `undefined`。

---

## 5. 品質管理の手順

ルートの `CLAUDE.md` には「品質管理の実行手順」の節が**作成時点で存在しない**。そのため、CI（`.github/workflows/ci.yml`）と同じ内容を手元で行うことを品質管理の手順とする。各 PR で、コミットの前に次をすべて行う。

### 5.1 コマンド

```bash
npm ci                         # 依存を変えた PR（#101）と、初回
npm run lint                   # 0 errors。警告は増やさない（作成時点 26 件。#94 以降は減る）
npm run type-check             # vue-tsc --noEmit
npm run test:unit              # vitest run
npx playwright install chromium   # 初回のみ
npm run test:e2e:build         # .ci-build/ にビルドし、それに対して E2E を実行する
git status --porcelain -- docs # 空であること（docs/ を書き換えていない）
```

- **`npm run test:e2e`（引数なし）は使わない。** これはコミット済みの `docs/`（リファクタリング前のビルド）を配信してテストするので、今の `src/` の変更を検証しない。必ず `npm run test:e2e:build` を使う。
- `playwright.config.ts` は CI 以外で `reuseExistingServer: true`、ポートは 4173 固定。別の作業ディレクトリ（git worktree など）の `vite preview` が 4173 で動いていると、そちらのビルドをテストしてしまう。実行前に `ss -ltnp | grep ':4173'` で 4173 が空いていることを確かめ、自分が起動したものでなければ止めずにユーザーに伝える。
- `npm run build`（`docs/` に出力）は実行しない。

### 5.2 PR ごとの追加確認

| PR | 追加で確かめること |
|---|---|
| #92 | `grep -rn "from \"vue\"" src/domain` が 0 件。`ls src/util src/assets/formItems.ts` がどちらも存在しない |
| #93 | `grep -rniE "week|dameg" src tests` が 0 件 |
| #94 | `grep -rn "The[A-Za-z0-9]*Schema" src` が 0 件。`npm run lint` に `no-non-null-asserted-optional-chain` の警告が無い |
| #95 | 対象 6 ファイルが `<script setup lang="ts">`。`src/components/NormalAttack/Result.vue` が無い |
| #96〜#98 | `grep -rn "calcParameter\|calcBasicDamage\|calcAbilityDamage\|skillPatternProbability\|Math\.\(floor\|ceil\|min\|max\)" src/components --exclude=DescriptionUnitData.vue` で計算が残っていないこと（表示用の `toFixed` は可）。`DescriptionUnitData.vue` のユニット情報の算出（HP など）は #103 でドメインへ移すので、それまでは残っていてよい。フォームの丸めの `fixValue` も #99・#100 まで残る |
| #99・#100 | 対象の `store.ts`・`Mixin.ts` が無い。`grep -rn "defineComponent\|mixins" src/components` が 0 件（#100 後） |
| #101 | `grep -rn "clone" package.json src` が `structuredClone` だけ |

### 5.3 ユニットテストの期待値の取り方

1. 期待値を取るのは、その PR で**ロジックを触る前**のコード（master の最新）。作業ブランチで変更を始める前に取るか、`git stash` / 別の worktree で master を起動して取る。
2. 開発サーバーを空いているポートで起動する（§7.1）。
3. 画面で入力を作り、表示された値（「計算結果」欄、しきい値の欄の下の％、「データ詳細」の表とユニット情報）を書き留め、テストにリテラルで書く。
4. 画面に出ない値（48 通りのダメージの並びなど）は、既存テストと同じく画面から読み取れる形（`{ ダメージ: 発生数 }`、パターンごとの 6 値）で比べる。
5. テストを書いたら、入口の中の式を 1 か所わざと壊して（例: 弱点倍率 1.25 を 1.5 に）テストが落ちることを確かめ、戻す。

---

## 6. 親 Issue #91 を閉じる条件

#103 のマージ後、master で次を確かめ、結果を #91 にコメントしてから閉じる（閉じるのはユーザーの了承を得てから）。

- [ ] `src/components/NormalAttack/store.ts`・`Mixin.ts`、`src/components/AbilityAttack/store.ts`・`Mixin.ts` が無い
- [ ] `grep -rn "defineComponent" src` が 0 件（すべて `<script setup>`）
- [ ] `src/domain/` が Vue を import していない
- [ ] 計算結果が state にも保存データにも無い（`damageResult` が `src` に無い: `grep -rn damageResult src` が 0 件）
- [ ] 保存データに `version` がある
- [ ] `clone`・`@types/clone` が `package.json` に無い
- [ ] `grep -rniE "week|dameg" src tests` が 0 件
- [ ] CI が緑
- [ ] `docs/` が変わっていない（`git log --oneline -- docs` の最新が #91 着手前と同じ）

---

## 7. ブラウザでの動作確認

### 7.1 開発サーバーの起動（自分の作業ディレクトリのコードであることを確かめる）

1. 空いているポートを探す: `ss -ltnp | grep -E ':51[0-9]{2}\b'`。作成時点では 5173 番を別のプロセスが使っていた（他の worktree の可能性がある）。使われていないポート（例: 5199）を選ぶ。
2. 作業ディレクトリで起動する: `npx vite --host 127.0.0.1 --port 5199 --strictPort`（バックグラウンドで）。
3. 配信元が自分の作業ディレクトリか確かめる: このサーバーは自分のディレクトリで起動したものなので配信元は自分のコード。念のため、変更したファイルの一部（例: `src/domain/normalAttack.ts` の関数名）が `http://127.0.0.1:5199/src/domain/normalAttack.ts` の応答に含まれることを確かめる。
4. ブラウザ（Playwright のスクリプト、agent-browser などセッションで使えるもの）で `http://127.0.0.1:5199/` を開く。Google Fonts とアイコンの CDN への通信は遮断してよい（E2E の `fixtures.ts` と同じ）。
5. 確認が終わったら、自分が起動したサーバーだけを止める。

### 7.2 毎 PR で行う回帰確認（期待値は作成時点の画面）

**通常攻撃タブ（開いた直後）**

| 操作 | 期待する結果 |
|---|---|
| 何もしない | 「計算結果」に「ダメージ(ヒット)：16～28」「ダメージ(防御)：2～3」「ダメージ(ヒット)期待値：19」「ヒット率：72.16％」「防御率：15.84％(18％)」「回避率：12％」 |
| 「入力値以上のダメージが発生する確率」に 20 を入力 | 欄の下に「30.07％」。3 を入力すると「78.76％」 |
| 「データ詳細」パネルを開く | 表の見出しが「パターン1 (87.50%)」「パターン2 (12.50%)」、パターン3〜8 は「(0.00%)」。数値はパターン1・2 の列だけに出る |
| 攻撃側のユニットをトッシュにする | 攻撃側 Lv 46、登場Lv 46、基本攻撃力内部値 170。「ダメージ(ヒット)：35～52」 |
| 続けて防御側をイーガにする | 防御側 Lv 44、登場Lv 44、基本防御力内部値 58。「51～68」、期待値 55 |
| 攻撃側の入れ替えボタン（上下矢印のアイコン） | 攻撃側がイーガ（Lv44、基本攻撃力内部値 162）、防御側がトッシュ（Lv46、基本防御力内部値 105）。「17～26」 |
| 「入力項目のリセット」 | 両側アーク Lv47、基本攻撃力内部値 123、基本防御力内部値 112、「16～28」 |
| （リロード後）攻撃側 Lv を 60 にする | 基本攻撃力内部値 149、「26～42」。登場Lv は 47 のまま |
| 「クリティカル」をオン | 「26～92」、期待値 39。データ詳細でパターン8 の列に数値が出る |
| 防御側「瀕死」をオン | 「17～83」、期待値 30 |
| （リロード後）攻撃側 Lv 22、「反撃」をオン | 「反撃Lv」が 1、「チャージ」欄が消える。「8～11」「期待値 9」「ヒット率：53.20％」「防御率：22.80％(30％)」「回避率：24％」 |
| 攻撃側 Lv を 23、続けて 80 | 反撃Lv 2（「8～12」、期待値 10）→ 反撃Lv 3（基本攻撃力内部値 189、「42～52」、期待値 47、ヒット率 98.00％、防御率 2.00％(2％)、回避率 0％） |
| Lv 欄に 2000 と入力 | 1000 に丸められる。武器ATT に 1000 を入力すると 499.8 |
| 武器属性を「火」にする | 防御側に「火属性弱点」「火属性耐性」のスイッチが出る |
| 「飛行敵ダメ増」をオン | 属性のスイッチが消える |

**特殊能力タブ**

| 操作 | 期待する結果 |
|---|---|
| タブを開く | 「ダメージ：25～31」。攻撃側の特殊能力「バーングラウンド」 |
| 攻撃側をトッシュにする | Lv 46、基本攻撃力内部値 170、基本魔力内部値 69、特殊能力「桜花雷爆斬」、「32～39」 |
| 防御側をイーガにする | 防御側 Lv 44、基本防御力内部値 58、「42～51」 |
| 特殊能力を「振り下ろし」 | 「44～53」「ダメージ期待値：48」 |
| 特殊能力を「ファイヤーストーム」 | 「14～17」「ダメージ期待値：15」。防御側に「火属性弱点」のスイッチが出る |
| 攻撃側をヂークベックにして特殊能力の欄に「アースクエイク」と入力する | 候補に「アースクエイク」が出る（トッシュでは出ない＝全能力が選べる） |
| 通常攻撃タブへ戻り、また特殊能力タブへ | 両タブとも入力が保たれている |

**保存と復元**（#99〜#101 は特に念入りに）

| 操作 | 期待する結果 |
|---|---|
| 通常攻撃で入力を変え、データ名「確認用」で「保存」 | 画面下に「データ名確認用を保存しました。」 |
| 再読み込みし、「保存したデータ」で「確認用」を選び「読込」 | 「データ名確認用を読み込みました。」。保存時の入力と計算結果に戻る。手入力のチェックも戻る |
| データ名も選択も空で「保存」 | 「データ名の入力、またはデータの選択をして下さい。」 |
| 選択なしで「読込」「削除」 | 「データ名を選択して下さい。」 |
| 「確認用」を選んで「削除」 | 「データ名確認用を削除しました。」。一覧から消える |
| DevTools の Application → Local Storage の `normalAttack` を見る（#99 以降） | `damageResult` が無い。#101 以降は `{"version":1,"entries":[…]}` の形 |
| （#101 以降）DevTools のコンソールで `localStorage.setItem("normalAttack", '{"storeData":[{"dataName":"古い"}]}')` を実行して再読み込み | 画面は初期状態（アーク、16～28）で開き、「保存したデータ」の一覧に「古い」が出ない（「No data available」）。`localStorage.getItem("normalAttack")` が `null` |
| （#101 以降）`localStorage.setItem("abilityAttack", "{壊れた")` で再読み込み、特殊能力タブ | 初期状態で開き、エラーにならない |

**表示まわり**

- 右上の「ダークモード」スイッチでライト/ダークが切り替わる。「クレジット」ボタンでダイアログが開き、「閉じる」で閉じる（#95）。
- 「データ入力」「データ詳細」のパネルが開閉する（#95）。
- 「データ詳細」のユニット情報（HP、MP、攻撃力、防御力、敏捷力、ダメージ補正(正面/左右/背後) など）が変更前と同じ値で出る（#93 で「ダメージ補正」の 3 行、#103 で全体）。特殊能力タブでは「防御力」の下に「魔力」の行がある。
- 各フォームの項目の並び・ラベル・ツールチップ（入力欄にカーソルを合わせると出る）・表示条件（特殊能力で攻撃力依存の能力を選んだときだけ出る項目など）が変更前と同じ（#102）。変更前後のスクリーンショットを並べて比べるとよい（テストとしては書かない）。

---

## 8. 落とし穴のまとめ

| 落とし穴 | 対策 |
|---|---|
| `npm run test:e2e` が `docs/`（古いビルド）をテストする | `npm run test:e2e:build` を使う（§5.1） |
| 4173 番で別の worktree の `vite preview` が動いていると、それをテストする | 実行前にポートを確かめる（§5.1） |
| `v-model` で直接つなぐと B1 の丸めが消え、state に文字列が入る | `InputDataFormTextField` の `normalize` で丸める（§4.8.3） |
| 入れ替え・リセットで `checkbox` まで動かしてしまう | B6・B7。`swapSides`・`resetSides` は `unitData` だけ |
| `structuredClone(reactiveなもの)` が `DataCloneError` | 片側ごとに `toRaw` を通してから複製する（`cloneSides`、§4.10.2） |
| 期待値・確率の式の順序を変えて表示がずれる | 式をそのまま写す（§0.4） |
| 通常攻撃の耐性のテストで、アーク同士（攻撃属性「無」）だと耐性が効かない | 武器属性を付けて作り、期待値を画面から取り直す（§4.6.4） |
| #93 でフィクスチャのキーを変え忘れ、互換性の E2E が #101 まで壊れる | §4.2 手順 2 |
| `npm uninstall` が拒否される | `package.json` を手で編集して `npm install`（§4.10.4） |
| ADR-0004 などが master に無い | §0.3。自分でコミットせずユーザーに確認 |
