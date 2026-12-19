# Issue #117 実装計画: 画面で隠れている入力を計算に効かせない

- 対象 Issue: https://github.com/yagamuu/arc2_damage_calculator/issues/117 （`gh issue view 117 --json title,body,comments` で読める。コメントは無い）
- スコープ: Issue 全体（1 PR）
- 起点: `master`（`f36aa84` 時点のコードで調査・検証済み）

この計画は、計画者がリポジトリの使い捨てコピーに下記の変更をそのまま入れ、ユニットテスト・型チェック・lint・E2E・ブラウザ確認がすべて通ることを確かめてから書いている。§2 と §4 のコードはそのまま使ってよい。

---

## 0. 何を直すか（要約）

**通常攻撃**と**特殊能力**の計算で、防御側フォームで**隠れている入力**が計算に効いてしまう不具合が 3 つある。

| # | 入力 | 隠れる条件（現行の画面） | 今の計算 | 直したあとの計算 |
|---|---|---|---|---|
| 1 | ガード装備（`equipmentGuard`）と防具非装備（`isNoArmor`） | 防御側が**防具を装備できないユニット**（`UnitData.isEquipableArmor === false`。例: エレメンタル） | `isNoArmor` が false ならガードが効く | 防具を装備できないユニットではガードを効かせない（防御力の計算と同じ判定にする） |
| 2 | 属性弱点（`isWeakElement`） | `ElementToggles.canToggleWeakElement === false`（通常攻撃: 攻撃属性が「無」か飛行敵ダメ増が効いている／特殊能力: 能力に属性が無い） | 入力値がそのまま効く | スイッチが出ているときだけ入力値を効かせる |
| 3 | 属性耐性（`isResistElement`） | `ElementToggles.canToggleResistElement === false` | 攻撃属性が「無」以外なら入力値が効く（属性の無い特殊能力でも効く） | スイッチが出ているときだけ入力値を効かせる |

Issue で決まっていること（変えてはいけない）:

- 入力の値（state・保存データ）は書き換えない。計算のときだけ無視する。スイッチが再び出たら前の値がまた効く
- ユニットや装備から自動で決まる効果は、スイッチが隠れていても残す
  - 攻撃属性と防御側ユニットの属性が同じなら、耐性は自動で効く（ただし攻撃属性が「無」のときは今までどおり効かない）
  - 飛行敵ダメ増（武器非装備でないとき）で飛行ユニットを攻撃するなら、弱点は自動で効く
- ユニットを変えたときに入力をリセットする処理は**入れない**
- スイッチを出す条件と計算で使う条件は**同じ判定**から決める
- 「現行の判定を保つため」という既存のコードコメント（Issue #91 の計画 B12 由来）は新しい規則に合わせて書き換える（本計画では削除し、新しい理由のコメントを判定関数に置く）

### 設計の方針

- **属性**: 計算の中で、フォームが使っているのと同じ関数 `resolveNormalAttackElementToggles` / `resolveAbilityAttackElementToggles` を呼び、その結果（`ElementToggles`）で入力値を絞る。スイッチの表示と計算が同じ関数の出力を見るので食い違わない
- **防具**: 新しいドメイン関数 `isArmorWorn(defenseSide, defenseUnit)`（新規ファイル `src/domain/armor.ts`）を作り、①防御力計算の「防具なし」、②ガードの判定、③フォームの「防具1DEF・防具2DEF・ガード装備」欄の表示条件、の 3 か所で使う
- 計算の入口（`calculateNormalAttack` / `calculateAbilityAttack`）の引数・戻り値は変えない。composable と画面の他の部分は触らない

---

## 1. 変更対象ファイル一覧

| ファイル | 種別 | 変更内容 |
|---|---|---|
| `src/domain/armor.ts` | **新規作成** | `isArmorWorn` を置く |
| `src/domain/slayerAndGuard.ts` | 変更 | `isGuardApplied` に引数 `defenseUnit` を足し、`isArmorWorn` で判定する。古いコメントを削除 |
| `src/domain/element.ts` | 変更 | `isWeakElementSwitchedOn` を新設。`isResistElementApplied` に引数 `elementToggles` を足す。古いコメントを削除 |
| `src/domain/normalAttack.ts` | 変更 | `resolveNormalAttackElementToggles` をファイル末尾から計算より前へ移す。`calculateDamageTable` で `ElementToggles` と `isArmorWorn` を使う。古いコメントを削除 |
| `src/domain/abilityAttack.ts` | 変更 | `resolveAbilityAttackElementToggles` をファイル末尾から計算より前へ移す。`calculateAbilityDamages` で `ElementToggles` と `isArmorWorn` を使う。古いコメントを削除 |
| `src/components/NormalAttack/InputData/InputDataForm.vue` | 変更 | 防具・ガード欄の `v-if` を `isArmorWorn` 由来の computed `wearsArmor` に置き換える（DOM は変わらない） |
| `src/components/AbilityAttack/InputData/InputDataForm.vue` | 変更 | 同上 |
| `tests/unit/domain/normalAttack.spec.ts` | 変更 | 旧挙動を固定していたテスト 2 件を新挙動に直し、テストを追加 |
| `tests/unit/domain/abilityAttack.spec.ts` | 変更 | 旧挙動を固定していたテスト 2 件を新挙動に直し、テストを追加 |

触らないもの: `src/domain/parameter.ts`（`calcDefense` の第 3 引数 `isNoArmor: boolean` はそのまま使う）、`src/composables/*`、型定義 `src/types/*`、E2E（`tests/e2e/*`。保存データの見本 `tests/e2e/saved-data/*.json` は隠れた値を含まないため結果は変わらない。検証済み）、`GLOSSARY.md`（「防具非装備」「防具を装備できないユニット」の定義は直したあとの挙動と一致している）、`docs/`（公開物。§5 参照）。

---

## 2. 各ファイルの変更内容

以下のコードは、命名を `code-naming` スキル、コメントを `code-comments` スキル（コメントには Why not だけを書く）に沿わせてある。整形は最後に `npx eslint --fix <変更したファイル>` で Prettier に合わせる（§5）。

### 2.1 `src/domain/armor.ts`（新規作成）

```ts
import type { StateUnitData, UnitData } from "@/types";

// 防具を装備できないユニットで isNoArmor を書き換えず判定だけで外すのは、ユニットを戻したときに
// 前の入力を効かせ、保存データの読込や攻守の入れ替えでも同じ結果にするため（Issue #117）
export const isArmorWorn = (
  defenseSide: Pick<StateUnitData, "isNoArmor">,
  defenseUnit: Pick<UnitData, "isEquipableArmor">
): boolean => defenseUnit.isEquipableArmor && !defenseSide.isNoArmor;
```

- `src/domain/**` は ESLint の `app/domain-layer` 規則で Vue・画面側への import が禁止されている。この関数は `@/types` だけに依存するので問題ない
- 名前は「防御側が防具を身に着けているか」。`if (isArmorWorn(...))` と読んで英文になる

### 2.2 `src/domain/slayerAndGuard.ts`

変更前（ファイル全体 20 行。該当部分）:

```ts
import type { StateUnitData, UnitData } from "@/types";
import { findSlayerAndGuardName } from "./masterData";
...
// 防御力計算の「防具なし」と違い isEquipableArmor を見ないのは、現行の判定を保つため。
// 防具を装備できないユニットでも、防具なしのチェックが外れていればガードは効く
export const isGuardApplied = (
  defenseSide: Pick<StateUnitData, "isNoArmor" | "equipmentGuard">,
  attackUnit: UnitData
): boolean =>
  !defenseSide.isNoArmor &&
  findSlayerAndGuardName(defenseSide.equipmentGuard) === attackUnit.slayer;
```

変更後:

```ts
import type { StateUnitData, UnitData } from "@/types";
import { isArmorWorn } from "./armor";
import { findSlayerAndGuardName } from "./masterData";
...
export const isGuardApplied = (
  defenseSide: Pick<StateUnitData, "isNoArmor" | "equipmentGuard">,
  defenseUnit: UnitData,
  attackUnit: UnitData
): boolean =>
  isArmorWorn(defenseSide, defenseUnit) &&
  findSlayerAndGuardName(defenseSide.equipmentGuard) === attackUnit.slayer;
```

- 2 行の古いコメントは削除する（理由は `isArmorWorn` のコメントに移った）
- `isSlayerApplied` とファイル先頭のコメント「スレイヤー・ガードの判定は通常攻撃と特殊能力で同じなので、1か所に置く」はそのまま
- 呼び出し元は `src/domain/normalAttack.ts` と `src/domain/abilityAttack.ts` の 2 か所だけ（`grep -rn isGuardApplied src tests` で確認済み）

### 2.3 `src/domain/element.ts`

`ElementToggles` interface（1〜12 行目）は変えない。その下の `isResistElementApplied` を次のように置き換える。

変更前:

```ts
// 攻撃属性が null（属性の無い特殊能力）でも null !== "無" で耐性が効きうるのは、現行の判定を保つため
export const isResistElementApplied = (
  attackElement: string | null,
  defenseSide: Pick<StateUnitData, "isResistElement">,
  defenseUnit: UnitData
): boolean =>
  attackElement !== "無" &&
  (attackElement === defenseUnit.element || defenseSide.isResistElement);
```

変更後:

```ts
// スイッチが隠れたときに入力の値を書き換えず計算で無視するのは、スイッチが再び出たときに
// 前の値を効かせ、保存データの読込や攻守の入れ替えでも同じ結果にするため（Issue #117）
export const isWeakElementSwitchedOn = (
  elementToggles: Pick<ElementToggles, "canToggleWeakElement">,
  defenseSide: Pick<StateUnitData, "isWeakElement">
): boolean => elementToggles.canToggleWeakElement && defenseSide.isWeakElement;

export const isResistElementApplied = (
  attackElement: string | null,
  elementToggles: Pick<ElementToggles, "canToggleResistElement">,
  defenseSide: Pick<StateUnitData, "isResistElement">,
  defenseUnit: UnitData
): boolean =>
  (attackElement !== "無" && attackElement === defenseUnit.element) ||
  (elementToggles.canToggleResistElement && defenseSide.isResistElement);
```

判定の要点（実装者向けの説明。コードコメントには書かない）:

- 第 1 項は「同属性による自動の耐性」。`attackElement` は**ダメージ計算に使う攻撃属性**（通常攻撃では飛行敵ダメ増が効くと `"飛行敵"` になる。ユニットの属性に `"飛行敵"` は無いので自動の耐性は付かない。これは現行と同じ）。攻撃属性「無」で防御側も「無」（例: アーク対アーク）のときに自動の耐性を付けない点も現行と同じ
- `UnitData.element` は `string`（null にならない。マスターデータ 240 件すべて文字列）。属性の無い特殊能力では `attackElement` が `null` なので第 1 項は常に false になり、旧コメントにあった「null !== "無" で耐性が効きうる」問題は第 2 項の `canToggleResistElement`（null なら false）で消える
- `canToggleResistElement` が true なら攻撃属性は「無」でも `null` でも飛行敵でもないので、第 2 項に `attackElement !== "無"` を重ねる必要はない

### 2.4 `src/domain/normalAttack.ts`

#### (a) import（1〜6 行目付近）

変更前:

```ts
import { isResistElementApplied, type ElementToggles } from "./element";
```

変更後:

```ts
import { isArmorWorn } from "./armor";
import {
  isResistElementApplied,
  isWeakElementSwitchedOn,
  type ElementToggles
} from "./element";
```

#### (b) `resolveNormalAttackElementToggles` を移動する

今はファイル末尾（`calculateNormalAttack` の後、584〜601 行目）にある `export const resolveNormalAttackElementToggles = ...` を**中身を変えずに切り取り**、`resolveAttackElementForDamage`（378〜384 行目）の直後、`isWeakElementApplied` の直前に貼る。

移す理由: `calculateDamageTable` から呼ぶため。`const` のアロー関数は実行時には末尾にあっても動くが、使う側より前に定義を置いて読み順を上から下にそろえる。export 名・シグネチャは変えないので、フォーム（`src/components/NormalAttack/InputData/InputDataForm.vue`）とテストの import はそのまま動く。

#### (c) `isWeakElementApplied`（386〜394 行目）

変更前:

```ts
// 入力の弱点をトグルの表示条件（resolveNormalAttackElementToggles）で絞らないのは、
// トグルが隠れていても保存済みの値を効かせる現行の判定を保つため（Issue #91 の計画 B12）
const isWeakElementApplied = (
  attackSide: NormalAttackStateUnitData,
  defenseSide: NormalAttackStateUnitData,
  defenseUnit: UnitData
): boolean =>
  (isBonusToFlyableApplied(attackSide) && defenseUnit.isFlyable) ||
  defenseSide.isWeakElement;
```

変更後（2 行のコメントは削除）:

```ts
const isWeakElementApplied = (
  attackSide: NormalAttackStateUnitData,
  defenseSide: NormalAttackStateUnitData,
  defenseUnit: UnitData,
  elementToggles: ElementToggles
): boolean =>
  (isBonusToFlyableApplied(attackSide) && defenseUnit.isFlyable) ||
  isWeakElementSwitchedOn(elementToggles, defenseSide);
```

#### (d) `calculateDamageTable`（412〜463 行目）

変更前（該当部分）:

```ts
  const isNoArmor = defenseSide.isNoArmor || !defenseUnit.isEquipableArmor;
  const defense = calcDefense(
    calcBasicDefense(defenseSide, defenseUnit, defenseClass),
    defenseSide,
    isNoArmor
  );

  // calcBasicAttack の戻り値ではなく、バフや状態異常を掛ける前の入力値を渡すのは、現行の計算式どおりにするため
  const basicDamage = calcBasicDamage(attack, attackSide.baseAttack);
  const addDamage = calcAddDamage(
    basicDamage,
    attack,
    attackSide.baseAttack,
    defense,
    defenseSide.isDying,
    isWeakElementApplied(attackSide, defenseSide, defenseUnit)
  );
  return calcConditionDamage(
    addDamage,
    isResistElementApplied(
      resolveAttackElementForDamage(attackSide, attackUnit),
      defenseSide,
      defenseUnit
    ),
    resolveDirectionScale(attackSide.direction, defenseUnit),
    attackSide.charge,
    isSlayerApplied(attackSide, defenseUnit),
    isGuardApplied(defenseSide, attackUnit),
    attackSide.isCounter
  );
```

変更後（`// calcBasicAttack の戻り値ではなく…` の既存コメント（現行 440 行目）は変えずに残す）:

```ts
  const defense = calcDefense(
    calcBasicDefense(defenseSide, defenseUnit, defenseClass),
    defenseSide,
    !isArmorWorn(defenseSide, defenseUnit)
  );
  const elementToggles = resolveNormalAttackElementToggles(
    attackSide,
    defenseSide
  );

  // calcBasicAttack の戻り値ではなく、バフや状態異常を掛ける前の入力値を渡すのは、現行の計算式どおりにするため
  const basicDamage = calcBasicDamage(attack, attackSide.baseAttack);
  const addDamage = calcAddDamage(
    basicDamage,
    attack,
    attackSide.baseAttack,
    defense,
    defenseSide.isDying,
    isWeakElementApplied(attackSide, defenseSide, defenseUnit, elementToggles)
  );
  return calcConditionDamage(
    addDamage,
    isResistElementApplied(
      resolveAttackElementForDamage(attackSide, attackUnit),
      elementToggles,
      defenseSide,
      defenseUnit
    ),
    resolveDirectionScale(attackSide.direction, defenseUnit),
    attackSide.charge,
    isSlayerApplied(attackSide, defenseUnit),
    isGuardApplied(defenseSide, defenseUnit, attackUnit),
    attackSide.isCounter
  );
```

- `resolveNormalAttackElementToggles` は内部で `findUnit` を 2 回呼ぶ（`calculateDamageTable` 冒頭でも同じユニットを引いている）。`findUnit` は配列の線形探索（`src/domain/masterData.ts`）で 240 件程度なので重複は問題にならない。計算とフォームが**同じ関数**を通ることを優先する
- 攻撃側・防御側のユニットが見つからないときは、この前の早期 return（`initDamageResult()`）で抜けるので `elementToggles` は使われない

### 2.5 `src/domain/abilityAttack.ts`

#### (a) import（6 行目）

変更前:

```ts
import { isResistElementApplied, type ElementToggles } from "./element";
```

変更後:

```ts
import { isArmorWorn } from "./armor";
import {
  isResistElementApplied,
  isWeakElementSwitchedOn,
  type ElementToggles
} from "./element";
```

#### (b) `resolveAbilityAttackElementToggles` を移動する

今はファイル末尾（291〜303 行目）にある `export const resolveAbilityAttackElementToggles = ...` を**中身を変えずに切り取り**、`resolveAbilityMp`（157〜168 行目）の直後、`calculateAbilityDamages` の直前に貼る。理由は §2.4 (b) と同じ。

#### (c) `calculateAbilityDamages`（170〜234 行目）

「攻撃力」タイプの分岐の中（200〜205 行目）:

```ts
    const isNoArmor = defenseSide.isNoArmor || !defenseUnit.isEquipableArmor;
    const defense = calcDefense(
      calcBasicDefense(defenseSide, defenseUnit, defenseClass),
      defenseSide,
      isNoArmor
    );
```

を次にする:

```ts
    const defense = calcDefense(
      calcBasicDefense(defenseSide, defenseUnit, defenseClass),
      defenseSide,
      !isArmorWorn(defenseSide, defenseUnit)
    );
```

末尾（217〜233 行目）:

```ts
  const magicDefense =
    defenseUnit.basicMagicDefense +
    fixValue(defenseSide.equipmentMagicDefense, 0, 5);

  return calcAbilityDamage(
    power,
    ability.power,
    resolveAbilityMp(ability, attackSide.abilityLv),
    difference,
    magicDefense,
    isSlayerApplied(attackSide, defenseUnit),
    isGuardApplied(defenseSide, attackUnit),
    // 弱点をスイッチの表示条件（resolveAbilityAttackElementToggles）で絞らないのは、
    // スイッチが隠れていても保存済みの値を効かせる現行の判定を保つため
    defenseSide.isWeakElement,
    isResistElementApplied(ability.element, defenseSide, defenseUnit)
  );
```

を次にする（2 行のコメントは削除）:

```ts
  const magicDefense =
    defenseUnit.basicMagicDefense +
    fixValue(defenseSide.equipmentMagicDefense, 0, 5);
  const elementToggles = resolveAbilityAttackElementToggles(
    attackSide,
    defenseSide
  );

  return calcAbilityDamage(
    power,
    ability.power,
    resolveAbilityMp(ability, attackSide.abilityLv),
    difference,
    magicDefense,
    isSlayerApplied(attackSide, defenseUnit),
    isGuardApplied(defenseSide, defenseUnit, attackUnit),
    isWeakElementSwitchedOn(elementToggles, defenseSide),
    isResistElementApplied(
      ability.element,
      elementToggles,
      defenseSide,
      defenseUnit
    )
  );
```

- 特殊能力に属性「無」は無い（`src/assets/abilityData.json` の `element` は 地・水・火・風・光・闇・null のいずれか）。`ability.element` と `elementToggles.attackElement` は同じ値になる（どちらも `findAbility(attackSide.abilityName)` 由来）

### 2.6 `src/components/NormalAttack/InputData/InputDataForm.vue`

テンプレートの `v-if="!sideInput.isNoArmor && isEquipableArmor"` が **3 か所**（防具1DEF・防具2DEF・ガード装備の `<v-col>`。現行 158・169・186 行目）ある。3 か所とも `v-if="wearsArmor"` にする。

`<script setup>` の import に 1 行足す（`import * as formOptions from "@/domain/formOptions";` の直後）:

```ts
import { isArmorWorn } from "@/domain/armor";
```

`const isEquipableArmor = computed(() => !!unit.value?.isEquipableArmor);`（285 行目）の直後に足す:

```ts
const wearsArmor = computed(
  () => unit.value !== undefined && isArmorWorn(sideInput.value, unit.value)
);
```

- `isEquipableArmor` は「防具非装備」スイッチの表示（60・72 行目の `v-if`）でまだ使うので残す
- ユニットが見つからないとき、変更前は `isEquipableArmor` が false で欄が隠れていた。`wearsArmor` も false になるので同じ
- `v-if` の値が同じなので DOM は変わらない。`<v-col>` の属性が 1 行に収まるようになり、`eslint --fix`（Prettier）で 1 行に整形される

### 2.7 `src/components/AbilityAttack/InputData/InputDataForm.vue`

テンプレートの次の 3 か所を置き換える（現行 175・186・203 行目付近）:

| 変更前 | 変更後 |
|---|---|
| `v-if="!sideInput.isNoArmor && isEquipableArmor && isStrengthAbility"`（防具1DEF） | `v-if="wearsArmor && isStrengthAbility"` |
| `v-if="!sideInput.isNoArmor && isEquipableArmor && isStrengthAbility"`（防具2DEF） | `v-if="wearsArmor && isStrengthAbility"` |
| `v-if="!sideInput.isNoArmor && isEquipableArmor"`（ガード装備） | `v-if="wearsArmor"` |

`<script setup>` の import に 1 行足す（`import { clampMagicDefense } from "@/domain/parameter";` の直後、`import { findAbility, findUnit } from "@/domain/masterData";` の前）:

```ts
import { isArmorWorn } from "@/domain/armor";
```

`const isEquipableArmor = computed(() => !!unit.value?.isEquipableArmor);`（318 行目）の直後に、§2.6 と同じ `wearsArmor` を足す。

---

## 3. 利用するライブラリ API（インストール済みバージョンでの書き方）

インストール済み: vue 3.5.46、vuetify 4.3.4、vitest 5.1.1、@playwright/test 1.65.1、typescript 5.9.3、vue-tsc 3.3.14、eslint 10.15.0（`node_modules/<pkg>/package.json` で確認）。今回新しく使う API は無く、既存コードと同じ書き方だけを使う。

| API | 書き方 | 一次情報 |
|---|---|---|
| Vue `computed()`（読み取り専用） | `const wearsArmor = computed(() => ...)`。型は `function computed<T>(getter: (oldValue: T \| undefined) => T): Readonly<Ref<Readonly<T>>>`。テンプレートでは `.value` を付けずに `wearsArmor` と書く | https://vuejs.org/api/reactivity-core.html#computed |
| Vue `<script setup>` | import した関数や、トップレベルで宣言した computed はそのままテンプレートで使える（"Imports are exposed in the same fashion"） | https://vuejs.org/api/sfc-script-setup.html |
| Vitest `it.each`（オブジェクトの配列） | `it.each(cases)("$condition のとき、…", ({ attackSide, … }) => { … })`。タイトルの `$名前` はオブジェクトのプロパティに置き換わる。**`$condition` の直後に日本語を続けると、その文字まで変数名と解釈されて `undefined` と表示される**（実測）。必ず半角スペースなどで区切る | https://vitest.dev/api/#test-each （閲覧時の表示は v5.1.2。インストール済みの 5.1.1 と同じメジャー・マイナー） |
| Vitest `expect().toEqual` / `toBe` | `toEqual` は再帰的な等価、`toBe` はプリミティブの比較に使う | https://vitest.dev/api/expect.html |

Vuetify のコンポーネント（`v-col` の `v-if`）は属性値を変えるだけで、Vuetify の API には触れない。

---

## 4. テスト方針

### 4.1 対象と配置

- 対象はドメイン層の計算の入口 `calculateNormalAttack` / `calculateAbilityAttack` と、表示の判定 `resolveNormalAttackElementToggles` / `resolveAbilityAttackElementToggles`。利用者が観測できる結果（ダメージの表・計算結果の欄の値・スイッチの表示）だけを検証する。`isArmorWorn`・`isWeakElementSwitchedOn` などの内部関数は直接テストしない（呼び出し方を変えても落ちないようにするため）
- 配置: 既存の `tests/unit/domain/normalAttack.spec.ts` と `tests/unit/domain/abilityAttack.spec.ts` に追記する（Vitest の対象は `vitest.config.ts` の `tests/unit/**/*.spec.ts`）
- 期待値は要件から決める: 「隠れた入力は効かない」＝「その入力が無いときと同じ値」。具体的な数値は、変更前の画面に出た値（既存テストの値か、計画者が画面で確かめた値）を使う。コードを実行した結果を写さない
- E2E は追加しない（Issue の受け入れ条件はユニットテスト。既存 E2E が緑であることだけを確かめる）

### 4.2 `tests/unit/domain/normalAttack.spec.ts`

**(a) 既存テストの書き換え — 属性弱点（現行 380〜387 行目）**

変更前のテスト名「攻撃属性が無属性で弱点のスイッチが画面に出ないときも、入力済みの属性弱点は効く」と期待値 `1: [88, …]` を、次に置き換える。期待値は同じファイルの「攻撃側が武器ATT30で防御側が初期入力のとき、パターン1は76〜89になる」（273 行目）と同じ値。

```ts
    it("攻撃属性が無属性で弱点のスイッチが画面に出ないときは、入力に残った属性弱点が効かない", () => {
      const calculation = calculate(armedAttackSide, { isWeakElement: true });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [76, 79, 81, 84, 87, 89],
        2: [81, 84, 87, 90, 93, 96]
      });
    });

    it("飛行敵ダメ増で弱点のスイッチが画面に出ないときは、飛行ユニットでない防御側に入力に残った属性弱点が効かない", () => {
      const bonusAttackSide = {
        ...armedAttackSide,
        weaponElement: FIRE,
        isBonusToFlyable: true
      };
      const calculation = calculate(bonusAttackSide, { isWeakElement: true });

      expect(patternsOf(calculation, 1, 2)).toEqual(
        patternsOf(calculate(bonusAttackSide), 1, 2)
      );
    });
```

既存の「飛行敵ダメ増の武器で飛行ユニットを攻撃すると、属性弱点と同じく追加ダメージが1.25倍になる」（389 行目）は変えずに残す（自動の弱点が残ることの確認）。

**(b) 追加 — 属性耐性**

既存の「攻撃属性が防御側(トッシュ)の属性(火)と同じときは、入力しなくても属性耐性が効く」（454 行目）の**直前**に追加する。期待値は初期入力のときの値（217 行目のテストと同じ）。

```ts
    it("飛行敵ダメ増で耐性のスイッチが画面に出ないときは、入力に残った属性耐性が効かない", () => {
      const bonusAttackSide = { weaponElement: FIRE, isBonusToFlyable: true };
      const calculation = calculate(bonusAttackSide, { isResistElement: true });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [16, 17, 18, 19, 21, 22],
        2: [21, 23, 24, 25, 27, 28]
      });
    });
```

既存の「攻撃属性が無属性のときは、入力済みの属性耐性が効かない」（446 行目）と「…トッシュの属性(火)と同じときは、入力しなくても属性耐性が効く」（454 行目）は変えずに残す。

**(c) 既存テストの書き換え — ガード（現行 540〜550 行目）**

```ts
    it("防具を装備できない防御側(エレメンタル)では、防具非装備でなくてもガードが効かない", () => {
      const elemental = { unitName: "エレメンタル" };
      const withGuard = calculate(
        {},
        { ...elemental, equipmentGuard: ARC_SLAYER_OR_GUARD }
      );
      const withoutGuard = calculate({}, elemental);

      expect(resultPanelOf(withGuard).hitDamage).toEqual([24, 37]);
      expect(resultPanelOf(withoutGuard).hitDamage).toEqual([24, 37]);
    });
```

（変更点はテスト名と、`withGuard` の期待値 `[13, 19]` → `[24, 37]` の 2 つ）

**(d) 追加 — 表示と計算の一致（ファイル末尾に新しい `describe` を足す）**

受け入れ条件「スイッチを出す条件と計算で使う条件が同じ判定から決まり、食い違わない」を、組み合わせごとに「スイッチの表示」と「入力が結果を変えるか」の両方を、要件から決めた同じ期待値で検証する。

```ts
describe("属性のスイッチの表示と計算の一致", () => {
  const changesDamagesWhenOn = (
    attackSide: Partial<NormalAttackStateUnitData>,
    defenseSide: Partial<NormalAttackStateUnitData>,
    input: "isWeakElement" | "isResistElement"
  ): boolean => {
    const damagesOf = (calculation: NormalAttackCalculation) =>
      JSON.stringify(calculation.comboPatterns.map(pattern => pattern.damages));
    return (
      damagesOf(calculate(attackSide, { ...defenseSide, [input]: true })) !==
      damagesOf(calculate(attackSide, { ...defenseSide, [input]: false }))
    );
  };

  // 他装備ATT は武器非装備でも効くため、どの組でも追加ダメージが出て属性弱点の差が結果に出る
  const cases: {
    condition: string;
    attackSide: Partial<NormalAttackStateUnitData>;
    defenseSide: Partial<NormalAttackStateUnitData>;
    isWeakSwitchShown: boolean;
    isResistSwitchShown: boolean;
  }[] = [
    {
      condition: "無属性の攻撃で防御側がアーク",
      attackSide: { equipmentAttack: 30 },
      defenseSide: {},
      isWeakSwitchShown: false,
      isResistSwitchShown: false
    },
    {
      condition: "火属性の武器で防御側がアーク(無)",
      attackSide: { equipmentAttack: 30, weaponElement: FIRE },
      defenseSide: {},
      isWeakSwitchShown: true,
      isResistSwitchShown: true
    },
    {
      condition: "火属性の武器で防御側がトッシュ(火)",
      attackSide: { equipmentAttack: 30, weaponElement: FIRE },
      defenseSide: toshDefenseSide,
      isWeakSwitchShown: true,
      isResistSwitchShown: false
    },
    {
      condition: "飛行敵ダメ増の武器で防御側がアーク",
      attackSide: {
        equipmentAttack: 30,
        weaponElement: FIRE,
        isBonusToFlyable: true
      },
      defenseSide: {},
      isWeakSwitchShown: false,
      isResistSwitchShown: false
    },
    {
      condition: "飛行敵ダメ増の武器で防御側がストーンフライ(飛行)",
      attackSide: {
        equipmentAttack: 30,
        weaponElement: FIRE,
        isBonusToFlyable: true
      },
      defenseSide: { unitName: "ストーンフライ" },
      isWeakSwitchShown: false,
      isResistSwitchShown: false
    },
    {
      condition:
        "飛行敵ダメ増を入れたまま武器非装備にしたトッシュ(火)で防御側がアーク",
      attackSide: {
        equipmentAttack: 30,
        unitName: "トッシュ",
        isNoWeapon: true,
        isBonusToFlyable: true
      },
      defenseSide: {},
      isWeakSwitchShown: true,
      isResistSwitchShown: true
    }
  ];

  it.each(cases)(
    "$condition のとき、属性弱点の入力はスイッチが出ているときだけ結果を変える",
    ({ attackSide, defenseSide, isWeakSwitchShown }) => {
      expect(
        resolveNormalAttackElementToggles(...sidesOf(attackSide, defenseSide))
          .canToggleWeakElement
      ).toBe(isWeakSwitchShown);
      expect(
        changesDamagesWhenOn(attackSide, defenseSide, "isWeakElement")
      ).toBe(isWeakSwitchShown);
    }
  );

  it.each(cases)(
    "$condition のとき、属性耐性の入力はスイッチが出ているときだけ結果を変える",
    ({ attackSide, defenseSide, isResistSwitchShown }) => {
      expect(
        resolveNormalAttackElementToggles(...sidesOf(attackSide, defenseSide))
          .canToggleResistElement
      ).toBe(isResistSwitchShown);
      expect(
        changesDamagesWhenOn(attackSide, defenseSide, "isResistElement")
      ).toBe(isResistSwitchShown);
    }
  );
});
```

- `sidesOf`・`calculate`・`toshDefenseSide`・`FIRE`・`NormalAttackCalculation`・`resolveNormalAttackElementToggles` はファイル内で定義・import 済み。追加の import は要らない
- ストーンフライの組では、飛行敵ダメ増による自動の弱点はオン・オフどちらでも効いている。そのため入力を変えても結果は変わらない（＝スイッチが出ないことと一致する）

### 4.3 `tests/unit/domain/abilityAttack.spec.ts`

**(a) 定数を追加**（`igaDefenseSide` の定義（コメントを含め 92〜99 行目）の直後、`// スレイヤー・ガードの選択肢の番号` の前）:

```ts
// 画面で防御側にトッシュ（属性は火）を選んだときに自動入力される値
const toshDefenseSide: Partial<AbilityAttackStateUnitData> = {
  unitName: "トッシュ",
  lv: 46,
  appearanceLv: 46,
  baseDefense: 105,
  baseMagic: 69
};
```

**(b) 追加 — `describe("魔力に依存する特殊能力(アークのバーングラウンド)")` の末尾**（「防具非装備のときは、ガードが効かない」（401〜406 行目）の直後）:

```ts
    it("防具を装備できない防御側(エレメンタル)では、防具非装備でなくてもガードが効かない", () => {
      const elemental = { unitName: "エレメンタル" };

      expect(
        calculate({}, { ...elemental, equipmentGuard: ARC_SLAYER_OR_GUARD })
          .damages
      ).toEqual(calculate({}, elemental).damages);
    });

    it("特殊能力の属性が防御側(トッシュ)の属性(火)と同じときは、属性耐性のスイッチが出なくても耐性が効く", () => {
      const calculation = calculate({}, toshDefenseSide);

      expect(resultPanelOf(calculation)).toEqual({
        damage: [24, 29],
        expectedDamage: 26
      });
    });
```

2 つ目の期待値 24〜29・期待値 26 は、変更前の画面で特殊能力タブの防御側にトッシュを選んだときの表示（今回の変更で変わらない値）。

**(c) 既存テストの書き換え — `describe("属性の無い特殊能力(トッシュの桜花雷爆斬)")`（現行 501〜531 行目）全体を次に置き換える**。期待値 32〜39・35 は「攻撃側がトッシュの桜花雷爆斬…ダメージは32〜39になる」（125 行目）と同じ値。旧挙動を説明していた describe 直下の 2 行のコメント（「防御側の属性のスイッチは出ないが、保存データに残った値は計算に効く。…」）は削除する（新しい挙動はテスト名が語る）。

```ts
  describe("属性の無い特殊能力(トッシュの桜花雷爆斬)", () => {
    const toshOukaRaibakuzan = {
      ...toshAttackSide,
      abilityName: "桜花雷爆斬"
    };

    it("属性弱点の値が残っていても、ダメージは32〜39のまま変わらない", () => {
      const calculation = calculate(toshOukaRaibakuzan, {
        isWeakElement: true
      });

      expect(resultPanelOf(calculation)).toEqual({
        damage: [32, 39],
        expectedDamage: 35
      });
    });

    it("属性耐性の値が残っていても、ダメージは32〜39のまま変わらない", () => {
      const calculation = calculate(toshOukaRaibakuzan, {
        isResistElement: true
      });

      expect(resultPanelOf(calculation)).toEqual({
        damage: [32, 39],
        expectedDamage: 35
      });
    });
  });
```

（旧テストにあった `probabilityOfDamageAtLeast(calculation, 30)` の検証は消す。`probabilityOfDamageAtLeast` 自体はファイル内の他のテストでまだ使うので、定義は残す）

**(d) 追加 — 表示と計算の一致（ファイル末尾に新しい `describe` を足す）**

```ts
describe("属性のスイッチの表示と計算の一致", () => {
  const changesDamagesWhenOn = (
    attackSide: Partial<AbilityAttackStateUnitData>,
    defenseSide: Partial<AbilityAttackStateUnitData>,
    input: "isWeakElement" | "isResistElement"
  ): boolean =>
    calculate(attackSide, { ...defenseSide, [input]: true }).damages.join() !==
    calculate(attackSide, { ...defenseSide, [input]: false }).damages.join();

  const cases: {
    condition: string;
    attackSide: Partial<AbilityAttackStateUnitData>;
    defenseSide: Partial<AbilityAttackStateUnitData>;
    isWeakSwitchShown: boolean;
    isResistSwitchShown: boolean;
  }[] = [
    {
      condition: "火のバーングラウンドで防御側がアーク(無)",
      attackSide: {},
      defenseSide: {},
      isWeakSwitchShown: true,
      isResistSwitchShown: true
    },
    {
      condition: "火のバーングラウンドで防御側がトッシュ(火)",
      attackSide: {},
      defenseSide: toshDefenseSide,
      isWeakSwitchShown: true,
      isResistSwitchShown: false
    },
    {
      condition: "属性の無い桜花雷爆斬で防御側がアーク",
      attackSide: { ...toshAttackSide, abilityName: "桜花雷爆斬" },
      defenseSide: {},
      isWeakSwitchShown: false,
      isResistSwitchShown: false
    }
  ];

  it.each(cases)(
    "$condition のとき、属性弱点の入力はスイッチが出ているときだけ結果を変える",
    ({ attackSide, defenseSide, isWeakSwitchShown }) => {
      expect(
        resolveAbilityAttackElementToggles(...sidesOf(attackSide, defenseSide))
          .canToggleWeakElement
      ).toBe(isWeakSwitchShown);
      expect(
        changesDamagesWhenOn(attackSide, defenseSide, "isWeakElement")
      ).toBe(isWeakSwitchShown);
    }
  );

  it.each(cases)(
    "$condition のとき、属性耐性の入力はスイッチが出ているときだけ結果を変える",
    ({ attackSide, defenseSide, isResistSwitchShown }) => {
      expect(
        resolveAbilityAttackElementToggles(...sidesOf(attackSide, defenseSide))
          .canToggleResistElement
      ).toBe(isResistSwitchShown);
      expect(
        changesDamagesWhenOn(attackSide, defenseSide, "isResistElement")
      ).toBe(isResistSwitchShown);
    }
  );
});
```

### 4.4 期待される結果（実測済み）

- 変更前の `master` は 157 件のテストが通る。§4 のテストを入れると **179 件**になる
- **§2 を入れずに §4 のテストだけを入れると 13 件が落ちる**（受け入れ条件どおりの不具合を検出できている証拠）。落ちるのは次の 13 件（実測）:
  - 通常攻撃 §4.2: (a) の 2 件、(b) の 1 件、(c) の 1 件
  - 通常攻撃 §4.2 (d): 属性弱点は「無属性の攻撃で防御側がアーク」「飛行敵ダメ増の武器で防御側がアーク」の 2 件。属性耐性は「飛行敵ダメ増の武器で防御側がアーク」「飛行敵ダメ増の武器で防御側がストーンフライ(飛行)」の 2 件（無属性の攻撃の耐性は変更前から効かないので通る）
  - 特殊能力 §4.3: (b) のうちガードの 1 件（同属性の耐性のテストは変更前も通る）、(c) の 2 件
  - 特殊能力 §4.3 (d): 「属性の無い桜花雷爆斬で防御側がアーク」の弱点 1 件と耐性 1 件
- §2 まで入れると 179 件すべて通る

TDD で進める場合は、§4 のテストを先に入れて上の 13 件が落ちることを確かめてから §2 に進むとよい。

---

## 5. 品質管理の手順

ルートの `CLAUDE.md` には現時点で「品質管理の実行手順」の節が**無い**。そのため、CI（`.github/workflows/ci.yml`）が PR で実行する手順をローカルで同じ順に実行する。すべてリポジトリのルートで実行する。

1. 変更したファイルだけを整形する（`npm run lint -- --fix` やディレクトリ単位の `--fix` は使わない。`master` には変更対象外のファイルに Prettier の警告が残っており、まとめて直すと差分が膨らむ）
   ```sh
   npx eslint --fix src/domain/armor.ts src/domain/slayerAndGuard.ts src/domain/element.ts src/domain/normalAttack.ts src/domain/abilityAttack.ts src/components/NormalAttack/InputData/InputDataForm.vue src/components/AbilityAttack/InputData/InputDataForm.vue tests/unit/domain/normalAttack.spec.ts tests/unit/domain/abilityAttack.spec.ts
   ```
2. `npm run lint` — **errors が 0** であること。`src/domain/formOptions.ts` の `no-useless-assignment` 警告 3 件と、`tests/e2e/save-and-restore.spec.ts` の Prettier 警告 3 件は `master` から残っている既存の警告で、今回は直さない。それ以外の警告が出たら直す
3. `npm run type-check`（`vue-tsc --noEmit`）— エラーが出ないこと
4. `npm run test:unit` — 179 件すべて通ること
5. `npm run build:temp` — `.ci-build/` にビルドできること。**`npm run build` は実行しない**（GitHub Pages で公開している `docs/` を書き換えてしまう）
6. `git status --porcelain -- docs` の出力が空であること（`docs/` を変更していない）
7. `npm run test:e2e:build` — 既存の E2E 8 件がすべて通ること
   - Playwright は `vite preview` をポート 4173 で起動する。CI でないときは `reuseExistingServer` が有効なので、**別の作業ディレクトリが 4173 でサーバーを動かしていると、そちらのコードがテストされてしまう**。事前に `ss -ltnp | grep 4173` で何も待ち受けていないことを確かめる。待ち受けていたら、そのプロセスの作業ディレクトリを `ls -l /proc/<pid>/cwd` で確かめ、自分が起動したものでなければ止めずにユーザーに伝える
   - Chromium が未インストールなら `npx playwright install chromium`

---

## 6. ブラウザでの動作確認

### 6.1 サーバーの準備

1. 開発サーバーがこの作業ディレクトリのコードを配信しているか確かめる: `ss -ltnp | grep 5173` で PID を見て、`ls -l /proc/<PID>/cwd` が今の作業ディレクトリを指していればそのまま `http://127.0.0.1:5173/` を使う
2. 動いていないか別のディレクトリのものなら、空いているポートで自分で起動する: `npx vite --port 5181 --strictPort --host 127.0.0.1`（バックグラウンドで実行し、確認が終わったら自分が起動したプロセスだけを止める）
3. `index.html` は Google Fonts と Material Design Icons を外部 CDN から読む。自動操作（Playwright など）でページの読み込みが終わらない場合は、配信元以外への通信を遮断する（`tests/e2e/fixtures.ts` と同じく `page.route(url => !url.href.startsWith(origin), route => route.abort())`）。見た目の確認ではないので問題ない

各手順は**ページを再読み込みして初期状態（攻撃側・防御側ともにアーク Lv47）から**始める。「結果」は画面上部の「計算結果」欄の「ダメージ(ヒット)：」（通常攻撃）または「ダメージ：」（特殊能力）の表示。

### 6.2 通常攻撃タブ（開いた直後のタブ）

**A. 防具を装備できないユニットではガードが効かない**

1. 防御側データの「ガード装備」で「アーク」を選ぶ → 結果「ダメージ(ヒット)：9～15」
2. 防御側データの「ユニット」で「エレメンタル」を選ぶ → 「防具非装備」スイッチと「ガード装備」欄が消える
3. 期待: 結果が **「ダメージ(ヒット)：43～56」「ダメージ(ヒット)期待値：46」**（ガードを選ばずにエレメンタルを選んだときと同じ）。変更前は 22～29・期待値 24 だった
4. 防御側の「ユニット」を「アーク」に戻す → 「ガード装備」欄が「アーク」のまま再び出て、結果が **9～15** に戻る（入力の値が消えていないこと）

**B. 攻撃属性が「無」のとき、隠れた属性弱点が効かない**

1. 攻撃側データの「武器ATT」に `30`、「武器属性」で「火」を選ぶ → 結果「76～96」
2. 防御側データの「火属性弱点」スイッチをオン → 結果「88～109」
3. 攻撃側の「武器属性」を「無」に戻す → 防御側の属性弱点スイッチが消える
4. 期待: 結果が **「ダメージ(ヒット)：76～96」「期待値：83」**。変更前は 88～109 のままだった

**C. 飛行敵ダメ増のとき、隠れた属性耐性が効かない**

1. 攻撃側の「武器属性」で「火」を選ぶ → 結果「16～28」
2. 防御側の「火属性耐性」スイッチをオン → 結果「13～22」
3. 攻撃側の「飛行敵ダメ増」スイッチをオン → 防御側の属性弱点・属性耐性スイッチが両方消える
4. 期待: 結果が **「ダメージ(ヒット)：16～28」「期待値：19」**。変更前は 13～22 のままだった

**D. 自動で効く効果は残る（変更前と同じ値であること）**

1. 攻撃側の「武器ATT」に `30`、「飛行敵ダメ増」をオン、防御側の「ユニット」で「ストーンフライ」を選ぶ → 結果 **「86～109」「期待値：93」**。続けて「飛行敵ダメ増」をオフにすると **「75～96」** に下がる（飛行敵ダメ増による自動の弱点）
2. 再読み込みし、攻撃側の「武器属性」で「火」、防御側の「ユニット」で「トッシュ」を選ぶ → 防御側に「火属性弱点」は出るが「火属性耐性」は出ない。結果 **「7～12」「期待値：8」**。攻撃側の「武器属性」を「地」にすると **「9～15」** に上がる（同属性による自動の耐性）

### 6.3 特殊能力タブ（画面上部の「特殊能力」タブをクリック）

**E. 属性の無い特殊能力では、隠れた属性耐性・属性弱点が効かない**

1. 攻撃側の「ユニット」で「トッシュ」を選ぶ → 特殊能力が「桜花雷爆斬」になり、結果「ダメージ：32～39」
2. 攻撃側の「特殊能力」で「ファイヤーストーム」を選び、防御側の「火属性耐性」をオン → 結果「11～13」
3. 攻撃側の「特殊能力」を「桜花雷爆斬」に戻す → 防御側の属性スイッチと「その他」の見出しが消える
4. 期待: 結果が **「ダメージ：32～39」「ダメージ期待値：35」**。変更前は 25～31・期待値 28 だった
5. 「ファイヤーストーム」に戻す → 「火属性耐性」がオンのまま再び出て、結果が **11～13** に戻る
6. 「火属性耐性」をオフ、「火属性弱点」をオンにしてから「桜花雷爆斬」に戻す → 結果が **32～39** のまま（変更前は 39～48 だった）

**F. 防具を装備できないユニットではガードが効かない**

1. 再読み込みして特殊能力タブを開く → 結果「ダメージ：25～31」
2. 防御側の「ガード装備」で「アーク」を選ぶ → 結果「13～16」
3. 防御側の「ユニット」で「エレメンタル」を選ぶ → 「ガード装備」欄が消える
4. 期待: 結果が **「ダメージ：28～35」「ダメージ期待値：31」**（ガードを選ばずにエレメンタルを選んだときと同じ）。変更前は 15～18 だった

**G. 同属性の自動の耐性は残る**

1. 再読み込みして特殊能力タブを開き、防御側の「ユニット」で「トッシュ」を選ぶ → 「火属性耐性」スイッチは出ない。結果 **「ダメージ：24～29」「ダメージ期待値：26」**（変更前と同じ）

### 6.4 画面の見た目

防具を装備できるユニット（アーク・トッシュ・イーガなど）で「防具非装備」をオン・オフしたとき、「防具1DEF」「防具2DEF」「ガード装備」欄の出入りが変更前と同じであること（特殊能力タブでは、魔力タイプの能力（例: バーングラウンド）のとき防具DEF欄は出ず、ガード装備欄だけが出る）。

---

## 7. コミット・PR

- ブランチを切ってから作業する（例: `fix/117-ignore-hidden-inputs`）。`master` に直接コミットしない
- この環境では `git commit`・`git push` が許可されていないことがある。許可されていなければ、§5 の結果をまとめてユーザーにコミット・PR 作成を依頼する
- コミットメッセージ・PR 本文には **Why** を書く（`code-comments` スキル）。最低限次を含める:
  - 画面で隠れた入力（防具を装備できないユニットのガード、出ていない属性弱点・属性耐性）が計算に効き、利用者が見えない値で結果が変わっていたこと
  - 入力の値を書き換えず計算側で判定する案を採り、ユニット変更時にリセットする案を採らなかった理由（保存データの読込や攻守の入れ替えでも正しくなる）
  - Issue #91 の計画 B12 で意図して残していた挙動を改めたこと
  - スイッチの表示と計算が同じ関数（`resolve*ElementToggles`・`isArmorWorn`）を通るようにしたこと
  - `Closes #117`
- PR 本文には、意図的にやらなかったこと（ユニット変更時の入力のリセット、保存データの中身の書き換え、E2E の追加）も書く
