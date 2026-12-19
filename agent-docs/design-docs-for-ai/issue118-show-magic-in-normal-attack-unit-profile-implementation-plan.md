# Issue #118 実装計画: 通常攻撃のデータ詳細にも魔力を表示する

- 対象 Issue: https://github.com/yagamuu/arc2_damage_calculator/issues/118 （`[仕様変更] 通常攻撃のデータ詳細にも魔力を表示する`、ラベル `ready-for-agent`、コメントなし）
- スコープ: Issue 全体を 1 PR で実装する
- 本書だけで実装に着手できるように書いている。行番号は master `803d94f` 時点のもの

---

## 0. 要件（Issue 本文の要約。判断はすべてここに従う）

ユニット情報の表示（画面上の見出しは「データ詳細」）の **魔力** は、今は **特殊能力** タブでしか出ていない。これを **通常攻撃** タブでも出し、計算の種類による出し分けをなくす。

決まっていること:

1. 通常攻撃には基本魔力の入力欄が無く、計算にも魔力を使わない。そのため **Lv・登場Lv・クラスから自動計算した値** を出す
2. 通常攻撃に基本魔力の手入力欄は **追加しない**
3. 表示位置は特殊能力と同じく **「防御力」の直後**
4. 特殊能力の魔力は今までどおり、**入力した基本魔力（手入力を含む）** から出す。そのため手入力したときは、同じユニット・同じ Lv でもタブによって表示が違うことがある（仕様どおり）

受け入れ条件:

- [ ] 通常攻撃の攻撃側・防御側のデータ詳細に、「防御力」の直後に魔力が出る
- [ ] 通常攻撃で出る魔力が、特殊能力で基本魔力を自動計算にしたときの値と一致する
- [ ] 特殊能力の魔力の表示は変わらない
- [ ] 表示する値の算出が、Vue に依存しないドメイン層（`src/domain/`）にあり、ユニットテストがある
- [ ] 既存のユニットテストと E2E がすべて緑
- [ ] lint と型チェックが通る

用語（`GLOSSARY.md`）: 画面・テスト名・コメントでは「通常攻撃」「特殊能力」「攻撃側」「防御側」を使う。`NormalAttack` / `AbilityAttack` / `attack` / `defense` はコード上の名前としてだけ使う。本変更で用語集の更新は不要。

---

## 1. 現状（調査結果）

### 1.1 表示の構造

| ファイル | 役割 |
|---|---|
| `src/components/Common/UnitProfileCard.vue` | 両タブ共通のデータ詳細カード。props は `side: Side` と `profile: UnitProfile \| undefined`。「防御力」の行の直後に名前付きスロット `<slot name="after-defense"></slot>` があり、`defineSlots<{ "after-defense"(): unknown }>()` で型を宣言している |
| `src/components/AbilityAttack/Description/DescriptionUnitData.vue` | 特殊能力のデータ詳細。`#after-defense` スロットに「魔力」の `v-list-item` を差し込み、値は `calculateDisplayedMagic(unitName, baseMagic)` |
| `src/components/NormalAttack/Description/DescriptionUnitData.vue` | 通常攻撃のデータ詳細。スロットを使っておらず、魔力の行が無い |

`after-defense` スロットを使っているのは特殊能力の `DescriptionUnitData.vue` だけ（`grep -rn "after-defense" src tests` で確認済み）。

データ詳細は各タブの `v-expansion-panels` の 2 枚目のパネル（見出し「データ詳細」）の中にあり、**初期状態では閉じている**（`src/components/NormalAttack.vue` / `src/components/AbilityAttack.vue` の `openPanels = ref([0])`）。

### 1.2 ドメイン層の関係する関数

- `src/domain/unitProfile.ts`
  - `toDisplayedParameter(baseValue, modifier)` = `fixValue(baseValue * modifier, 1, 2499) / 5`（非公開）
  - `calculateDisplayedMagic(unitName: string, baseMagic: number): number | undefined` — ユニットが見つからなければ `undefined`、見つかれば `toDisplayedParameter(baseMagic, unit.basicMagicModifier)`
  - `calculateUnitProfile(input: UnitProfileInput)` — `UnitProfileInput = Pick<StateUnitData, "unitName" | "lv" | "appearanceLv" | "baseAttack" | "baseDefense">`
- `src/domain/linkedInput.ts`
  - `findClassOfUnit(unitName): ClassData | undefined`
  - `calculateAutoBaseParameter(classBase, hasAppearanceLvBonus, growth, input: Pick<LinkedSideInput, "lv" | "appearanceLv">): number` — `fixValue(calcParameter(...), 1, 2499)`
  - `recalculateBaseAttackAndDefense(...)` — 基本攻撃力・基本防御力の自動計算
- `src/domain/abilityAttack.ts` の非公開関数 `recalculateLinkedParameters`（104〜122 行目）が、特殊能力の **基本魔力の自動計算** をその場で書いている:

  ```ts
  baseMagic: side.checkbox.baseMagic
    ? side.input.baseMagic
    : calculateAutoBaseParameter(
        classData.baseMagic,
        classData.hasAppearanceLvMagicBonus,
        classData.growMagic,
        side.input
      )
  ```

  この関数はユニット選択・Lv 変更・登場Lv 変更のたびに呼ばれる（`selectAbilityAttackUnit` / `updateAbilityAttackLv` / `updateAbilityAttackAppearanceLv`）。

つまり「特殊能力で基本魔力を自動計算にしたときの魔力」は
`calculateDisplayedMagic(unitName, calculateAutoBaseParameter(classData.baseMagic, classData.hasAppearanceLvMagicBonus, classData.growMagic, { lv, appearanceLv }))` と等しい。

補足（既存挙動。本 Issue では変えない）: 特殊能力で「基本魔力内部値」の手入力チェックを外しても、その場では値は再計算されず、次にユニット・Lv・登場Lvを変えたときに自動計算値に戻る。

### 1.3 マスターデータの事実

- `src/assets/unitData.json` の全ユニットに、`src/assets/classData.json` の対応クラスがある（クラスが見つからないユニットは 0 件。node で突き合わせて確認済み）。したがって「ユニットはあるがクラスが無い」分岐は現行データでは起きない
- 期待値の算出に使う値（マスターデータと上記の式から手計算したもの。§4 のテストとブラウザ確認で使う）:

| ユニット | Lv | 登場Lv | クラスの登場Lvボーナス(魔力) | 基本魔力内部値（自動） | 魔力修正値 | 表示する魔力 |
|---|---|---|---|---|---|---|
| アーク | 47 | 47 | 無 | 107 | 1 | 21.4 |
| アーク | 60 | 47 | 無 | 133 | 1 | 26.6 |
| トッシュ | 46 | 46 | 有 | 69 | 1 | 13.8 |
| トッシュ | 60 | 46 | 有 | 83 | 1 | 16.6 |
| トッシュ | 60 | 1 | 有 | 72 | 1 | 14.4 |
| エレメンタル | 3 | 3 | 有 | 27 | 0.75 | 4 |
| エレメンタル | 10 | 10 | 有 | 36 | 0.75 | 5.4 |

（基本魔力内部値 133・69・27・36 は、既存の `tests/unit/domain/linkedInput.spec.ts` が特殊能力の自動計算結果として検証している値と同じ。107 は特殊能力の初期値（`src/composables/useAbilityAttack.ts` の `createInitialSideInput` の `baseMagic: 107`、基本魔力は自動計算の状態）で、画面の初期表示 21.4 に対応する）

### 1.4 現在の画面（`npx vite` で起動して確認済み）

データ詳細を開いたとき、初期状態（両側アーク Lv47）で:

- 通常攻撃: `防御力 22.4 → 敏捷力 12.6`（魔力の行が無い）
- 特殊能力: `防御力 22.4 → 魔力 21.4 → 敏捷力 12.6`

---

## 2. 設計方針

1. **基本魔力の自動計算を 1 か所にまとめる。** `linkedInput.ts` に `calculateAutoBaseMagic(classData, input)` を新設し、特殊能力の `recalculateLinkedParameters` と、通常攻撃用の新関数の両方から呼ぶ。式が 1 か所にしか無いので、受け入れ条件「通常攻撃で出る魔力が、特殊能力で基本魔力を自動計算にしたときの値と一致する」が構造的に保証される。
2. **通常攻撃用の表示値は `unitProfile.ts` に新設する関数で求める。** 名前は `calculateDisplayedMagicFromLv`（「Lv・登場Lv から求めた基本魔力をもとに、表示する魔力を計算する」）。既存の `calculateDisplayedMagic(unitName, baseMagic)`（入力した基本魔力から計算する）と並べたときに、違いが「何から求めるか」だと名前で読めるようにした。中身は `findClassOfUnit` → `calculateAutoBaseMagic` → `calculateDisplayedMagic`。
3. **魔力の行を共通カード `UnitProfileCard.vue` に移し、`after-defense` スロットを廃止する。** カードに `magic: number | undefined` の prop を足し、「防御力」の直後に必ず魔力の行を描く。各タブの `DescriptionUnitData.vue` は「どの値を魔力として渡すか」だけを決める（通常攻撃は `calculateDisplayedMagicFromLv`、特殊能力は従来どおり `calculateDisplayedMagic`）。Issue の「計算の種類による出し分けをなくす」を、表示の構造としてそのまま表す。スロットを残して通常攻撃側にも同じ `v-list-item` を書き写す案は、同じ見た目のマークアップが 2 か所に分かれ、片方だけ直すずれが起きうるので採らない。
4. **状態（`useNormalAttack` の `state`）・型（`NormalAttackStateUnitData`）・保存データは変えない。** 通常攻撃に `baseMagic` を持たせると保存データの形が変わり、要件 2（手入力欄を足さない）にも反する。表示のたびに Lv・登場Lv から計算する。

採らない案:

- `UnitProfile` 型に `magic` を足して `calculateUnitProfile` で求める案: 特殊能力は「入力した基本魔力」、通常攻撃は「Lv から自動計算」と算出元がタブで異なるため、`UnitProfileInput` にタブ別の分岐が入る。表示値の算出は呼び出し側（タブごとの `DescriptionUnitData.vue`）で選ぶほうが単純なので採らない。

---

## 3. 変更対象ファイルと変更内容

変更するファイルは次の 10 個（表の #9 は 2 ファイル）。新規ファイルは無い（本計画書を除く）。

| # | ファイル | 種別 | 内容 |
|---|---|---|---|
| 1 | `src/domain/linkedInput.ts` | 変更 | `calculateAutoBaseMagic` を追加 |
| 2 | `src/domain/abilityAttack.ts` | 変更 | 基本魔力の自動計算を `calculateAutoBaseMagic` 呼び出しに置き換え、不要になった import を外す |
| 3 | `src/domain/unitProfile.ts` | 変更 | `calculateDisplayedMagicFromLv` を追加 |
| 4 | `src/components/Common/UnitProfileCard.vue` | 変更 | `magic` prop を追加して魔力の行を描く。`after-defense` スロットと `defineSlots` を削除 |
| 5 | `src/components/NormalAttack/Description/DescriptionUnitData.vue` | 変更 | `calculateDisplayedMagicFromLv` で求めた値を `:magic` で渡す |
| 6 | `src/components/AbilityAttack/Description/DescriptionUnitData.vue` | 変更 | スロットの差し込みをやめ、従来の値を `:magic` で渡す |
| 7 | `tests/unit/domain/unitProfile.spec.ts` | 変更 | `calculateDisplayedMagicFromLv` のユニットテストを追加 |
| 8 | `tests/e2e/helpers.ts` | 変更 | データ詳細を開く関数・データ詳細のカードを探す関数を追加 |
| 9 | `tests/e2e/normal-attack.spec.ts` / `tests/e2e/ability-attack.spec.ts` | 変更 | データ詳細の魔力の E2E を 1 件ずつ追加 |

変更しないもの（触らないこと）: `src/composables/*`、`src/types/*`、`src/domain/normalAttack.ts`、`src/domain/parameter.ts`、`docs/`（ビルド出力。公開時にだけ更新する）、`GLOSSARY.md`。

### 3.1 `src/domain/linkedInput.ts`

`calculateAutoBaseParameter` の直後（`recalculateBaseAttackAndDefense` の前）に追加する。import の追加は不要（`ClassData` は既に import 済み）。

```ts
export const calculateAutoBaseMagic = (
  classData: ClassData,
  input: Pick<LinkedSideInput, "lv" | "appearanceLv">
): number =>
  calculateAutoBaseParameter(
    classData.baseMagic,
    classData.hasAppearanceLvMagicBonus,
    classData.growMagic,
    input
  );
```

### 3.2 `src/domain/abilityAttack.ts`

1. `recalculateLinkedParameters`（104〜122 行目）の関数全体を次の内容に置き換える（変わるのは `baseMagic` の三項演算子の else 側だけ）。

   ```ts
   const recalculateLinkedParameters = (
     side: AbilityAttackSide
   ): AbilityAttackStateUnitData => {
     const classData = findClassOfUnit(side.input.unitName);
     if (!classData) {
       return side.input;
     }
     return {
       ...recalculateBaseAttackAndDefense(side.input, side.checkbox, classData),
       baseMagic: side.checkbox.baseMagic
         ? side.input.baseMagic
         : calculateAutoBaseMagic(classData, side.input)
     };
   };
   ```

2. 冒頭の `./linkedInput` からの import（23〜30 行目）から `calculateAutoBaseParameter` を外し、`calculateAutoBaseMagic` を足す。`calculateAutoBaseParameter` はこのファイルの他の場所で使っていない（外さないと ESLint の未使用 import で失敗する）。

   ```ts
   import {
     applyInitialLv,
     applyLv,
     calculateAutoBaseMagic,
     findClassOfUnit,
     recalculateBaseAttackAndDefense,
     type LinkedSide
   } from "./linkedInput";
   ```

この変更は純粋な置き換えで、特殊能力の挙動は変わらない。既存の `tests/unit/domain/linkedInput.spec.ts` の「特殊能力でユニットを選ぶ」「特殊能力で Lv・登場Lvを変える」（基本魔力内部値 69・27・133・36・300 を検証）が回帰を検出する。

### 3.3 `src/domain/unitProfile.ts`

1. import を追加する（`./linkedInput` は `./masterData` と `./parameter` にしか依存しないので循環 import にならない）。

   ```ts
   import type { ClassData, StateUnitData, UnitData } from "@/types";
   import { calculateAutoBaseMagic, findClassOfUnit } from "./linkedInput";
   import { findClass, findUnit } from "./masterData";
   import { calcParameter, fixValue } from "./parameter";
   ```

2. ファイル末尾の `calculateDisplayedMagic` の **後ろ** に追加する（`calculateDisplayedMagic` を呼ぶので、`const` の定義順のためにも後ろに置く）。

   ```ts
   // 通常攻撃には基本魔力の入力が無いため、入力値ではなく Lv・登場Lv から自動計算した基本魔力を使う。
   // 特殊能力で基本魔力を自動計算にしたときと同じ値になる（#118）
   export const calculateDisplayedMagicFromLv = (
     input: Pick<UnitProfileInput, "unitName" | "lv" | "appearanceLv">
   ): number | undefined => {
     const classData = findClassOfUnit(input.unitName);
     return (
       classData &&
       calculateDisplayedMagic(
         input.unitName,
         calculateAutoBaseMagic(classData, input)
       )
     );
   };
   ```

   - ユニットが無い、またはクラスが無いときは `undefined` を返す（`findClassOfUnit` がどちらでも `undefined` を返す）。ユニットが無いときはカード自体が `v-if="profile"` で描かれないので表示に影響しない。クラスが無いユニットは現行データに存在しない（§1.3）
   - 既存の `calculateDisplayedMagic` は変更しない（特殊能力の表示が変わらないことの担保）

### 3.4 `src/components/Common/UnitProfileCard.vue`

1. テンプレートの `<slot name="after-defense"></slot>` の 1 行（「防御力」の `v-list-item` の直後、73 行目）を、「魔力」の `v-list-item` 1 つに置き換える。下のコードは位置が分かるよう前後の行（既存の「防御力」の行と「敏捷力」の行の書き出し）も含めて示している。前後の行は変更しない。

   ```vue
         <v-list-item>
           <div class="d-flex">
             <div class="w-50">防御力</div>
             <div class="w-50">{{ profile.defense }}</div>
           </div>
         </v-list-item>
         <v-list-item>
           <div class="d-flex">
             <div class="w-50">魔力</div>
             <div class="w-50">{{ magic }}</div>
           </div>
         </v-list-item>
         <v-list-item>
           <div class="d-flex">
             <div class="w-50">敏捷力</div>
   ```

2. `<script setup>` の `defineProps` に `magic` を足し、`defineSlots<{ "after-defense"(): unknown }>();` の行（178 行目）を削除する。

   ```ts
   const { side } = defineProps<{
     side: Side;
     profile: UnitProfile | undefined;
     magic: number | undefined;
   }>();

   const heading = computed(() => headings[side]);
   ```

   - `magic` は分割代入しない（`profile` と同じく、テンプレートから prop 名で直接参照する）
   - `magic` を省略可能（`magic?:`）にしない。渡し忘れを型チェック（`vue-tsc`）で検出するため
   - 実行時: `@vue/compiler-sfc` 3.5.46 でこの書き方をコンパイルすると `magic: { type: null, required: true }` になる（`profile` と同じ）。`type: null` なので型検査は行われず、親が `:magic="undefined"` を明示的に渡しても prop は「渡されている」扱いで警告は出ない（手元で compileScript して確認済み）

### 3.5 `src/components/NormalAttack/Description/DescriptionUnitData.vue`

ファイル全体を次の内容にする。

```vue
<template>
  <unit-profile-card :side="target" :profile="profile" :magic="magic" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "@/types";
import { useNormalAttack } from "@/composables/useNormalAttack";
import {
  calculateUnitProfile,
  calculateDisplayedMagicFromLv
} from "@/domain/unitProfile";
import UnitProfileCard from "@/components/Common/UnitProfileCard.vue";

const { target } = defineProps<{ target: Side }>();

const { state } = useNormalAttack();

const sideInput = computed(() => state.unitData[target]);

const profile = computed(() => calculateUnitProfile(sideInput.value));
const magic = computed(() => calculateDisplayedMagicFromLv(sideInput.value));
</script>
```

（`state.unitData[target]` は入れ替え・リセット・保存データの読込で丸ごと差し替わる。`computed` の中で毎回 `state.unitData[target]` を読むので、差し替え後の値に追従する。特殊能力側の既存実装と同じ形）

### 3.6 `src/components/AbilityAttack/Description/DescriptionUnitData.vue`

テンプレートを次に置き換える（`<script setup>` は変更しない。`magic` の computed もそのまま使う）。

```vue
<template>
  <unit-profile-card :side="target" :profile="profile" :magic="magic" />
</template>
```

---

## 4. テスト方針

### 4.1 ユニットテスト: `tests/unit/domain/unitProfile.spec.ts`（既存ファイルに追記）

- 対象: `calculateDisplayedMagicFromLv`
- 観点:
  1. 画面を開いた直後のアーク（Lv47・登場Lv47）で、特殊能力の初期表示と同じ 21.4
  2. Lv が上がると魔力も上がる（アーク Lv60・登場Lv47 → 26.6）
  3. 登場Lvボーナスのあるクラス（トッシュ）では登場Lvで値が変わる（Lv60 で登場Lv46 → 16.6、登場Lv1 → 14.4）。登場Lvの扱いを誤る実装（例: 常に `lv` を登場Lvとして使う、ボーナスを無視する）を検出する
  4. 魔力修正値が 1 でないユニット（エレメンタル 0.75）でも修正値が掛かる（Lv10・登場Lv10 → 5.4）
  5. 存在しないユニット名では `undefined`
- 期待値は §1.3 の表（マスターデータから手計算した値）。テスト対象を実行して期待値を作らない
- 受け入れ条件「特殊能力で自動計算にしたときと一致」は、期待値に使う基本魔力内部値のうち 133・36 が `tests/unit/domain/linkedInput.spec.ts` で特殊能力の自動計算結果として検証済みの値であること、107 が特殊能力の初期値（自動計算の状態）であること、式が `calculateAutoBaseMagic` の 1 か所にあること（§2-1）で担保する。テストにはその旨をコメントで残す

追記する内容（ファイル冒頭の import を差し替え、末尾に `describe` を足す）:

```ts
import { describe, it, expect } from "vitest";
import {
  calculateUnitProfile,
  calculateDisplayedMagic,
  calculateDisplayedMagicFromLv
} from "@/domain/unitProfile";
```

```ts
// 期待値は、特殊能力で同じユニット・Lv・登場Lvにし、基本魔力内部値を自動計算にしたときに出る魔力
describe("calculateDisplayedMagicFromLv", () => {
  it("初期入力のアーク（Lv47・登場Lv47）のとき、魔力は21.4になる", () => {
    expect(
      calculateDisplayedMagicFromLv({
        unitName: "アーク",
        lv: 47,
        appearanceLv: 47
      })
    ).toBe(21.4);
  });

  it("アークのLvだけを60に上げた（Lv60・登場Lv47）とき、魔力は26.6になる", () => {
    expect(
      calculateDisplayedMagicFromLv({
        unitName: "アーク",
        lv: 60,
        appearanceLv: 47
      })
    ).toBe(26.6);
  });

  it("登場Lvボーナスのあるトッシュは、同じLv60でも登場Lv46なら16.6、登場Lv1なら14.4になる", () => {
    expect(
      calculateDisplayedMagicFromLv({
        unitName: "トッシュ",
        lv: 60,
        appearanceLv: 46
      })
    ).toBe(16.6);
    expect(
      calculateDisplayedMagicFromLv({
        unitName: "トッシュ",
        lv: 60,
        appearanceLv: 1
      })
    ).toBe(14.4);
  });

  it("魔力の修正値が0.75のエレメンタル（Lv10・登場Lv10）のとき、修正値を掛けた5.4になる", () => {
    expect(
      calculateDisplayedMagicFromLv({
        unitName: "エレメンタル",
        lv: 10,
        appearanceLv: 10
      })
    ).toBe(5.4);
  });

  it("存在しないユニット名のとき、表示するものが無い", () => {
    expect(
      calculateDisplayedMagicFromLv({
        unitName: "存在しないユニット",
        lv: 1,
        appearanceLv: 1
      })
    ).toBeUndefined();
  });
});
```

既存の `describe("calculateDisplayedMagic", ...)` は変更しない（特殊能力の表示が変わらないことの回帰テスト）。`calculateAutoBaseMagic` 単体のテストは追加しない（`calculateDisplayedMagicFromLv` と既存の特殊能力のテストを通して観測できるため。内部の補助関数を直接固定しない）。

### 4.2 E2E: `tests/e2e/*.spec.ts`（既存ファイルに追記）

データ詳細の表示を検証する E2E は現在 1 件も無い。今回の変更はコンポーネント間の受け渡し（prop の追加・スロットの廃止）を含み、ユニットテストでは観測できないので、両タブに 1 件ずつ追加する。

テキストの検証方法: データ詳細カードの `textContent` は、各行のラベルと値が区切りなしで連結される（例: `…攻撃力24.6防御力22.4魔力21.4敏捷力12.6基本移動力4…`。現行の特殊能力タブで実測）。そのため `toContainText("防御力22.4魔力21.4敏捷力")` で **値と「防御力の直後・敏捷力の直前」という位置を同時に** 検証できる。`toContainText` は文字列を渡すと空白・改行を正規化した上で部分一致で判定する。

#### `tests/e2e/helpers.ts` に追加

`import { Page, Locator } from "@playwright/test";` と `import { expect } from "./fixtures";` は既にある。ファイル末尾に追加する。

```ts
// 入力欄のまとまり（sideCard）と同じく、内部のクラス名ではなく見出しの文言と項目名でカードを探す。
// 攻撃側・防御側の両方のカードを含む外側の div も見出しを含むため、最も内側（最後）のものに絞る
export const unitProfileCard = (
  page: Page,
  title: "攻撃側データ詳細" | "防御側データ詳細"
): Locator =>
  page
    .locator("div")
    .filter({ has: page.getByText(title, { exact: true }) })
    .filter({ has: page.getByText("ユニット名", { exact: true }) })
    .filter({ visible: true })
    .last();

// データ詳細のパネルは初期状態で閉じている。タブを切り替えた直後は切り替え前のタブの見出しも
// 表示されたまま残るため、見出しが 1 つになってからクリックする
export const expandUnitProfiles = async (page: Page): Promise<void> => {
  const header = page
    .getByRole("button", { name: "データ詳細", exact: true })
    .filter({ visible: true });
  await expect(header).toHaveCount(1);
  await header.click();
};
```

#### `tests/e2e/normal-attack.spec.ts` に追加

3 行目の import を次に変え（Prettier の整形結果と同じ形）、`test.describe("通常攻撃", ...)` の中の末尾（3 つ目の `test` の後）に追加する。

```ts
import {
  sideCard,
  field,
  chooseOption,
  turnOnSwitch,
  unitProfileCard,
  expandUnitProfiles
} from "./helpers";
```

```ts
  test("データ詳細には、防御力の直後に、Lv・登場Lvから自動計算した魔力が出る", async ({
    page
  }) => {
    const { attackSide } = await openNormalAttack(page);
    await expandUnitProfiles(page);
    const attackProfile = unitProfileCard(page, "攻撃側データ詳細");
    const defenseProfile = unitProfileCard(page, "防御側データ詳細");

    await expect(attackProfile).toContainText("防御力22.4魔力21.4敏捷力");
    await expect(defenseProfile).toContainText("防御力22.4魔力21.4敏捷力");

    await chooseOption(page, attackSide, "ユニット", "トッシュ");

    await expect(attackProfile).toContainText("魔力13.8敏捷力");

    await field(attackSide, "Lv").fill("60");

    await expect(attackProfile).toContainText("魔力16.6敏捷力");
  });
```

#### `tests/e2e/ability-attack.spec.ts` に追加

3 行目の import を次に変え、`test.describe("特殊能力", ...)` の中の末尾（既存の `test` の後）に追加する。

```ts
import {
  sideCard,
  field,
  chooseOption,
  unitProfileCard,
  expandUnitProfiles
} from "./helpers";
```

```ts
  test("データ詳細には、防御力の直後に、基本魔力内部値から求めた魔力が出る", async ({
    page
  }) => {
    const { attackSide } = await openAbilityAttack(page);
    // 特殊能力にしかない欄が見えるまで待ってから開く。タブの切り替えが始まる前は通常攻撃の
    // 「データ詳細」だけが見えており、expandUnitProfiles がそれを開いてしまうため
    await expect(field(attackSide, "基本魔力内部値")).toBeVisible();
    await expandUnitProfiles(page);
    const attackProfile = unitProfileCard(page, "攻撃側データ詳細");

    await expect(attackProfile).toContainText("防御力22.4魔力21.4敏捷力");

    await chooseOption(page, attackSide, "ユニット", "トッシュ");

    await expect(attackProfile).toContainText("防御力21魔力13.8敏捷力");
  });
```

（`sideCard` は表示中のものの最後を選ぶので、切り替え中に両タブが見えていても `attackSide` は特殊能力側を指す。「基本魔力内部値」が見えた時点で切り替えは始まっており、その後 `expandUnitProfiles` が見出しが 1 つになる＝通常攻撃側が隠れるまで待つ）

手入力した基本魔力が特殊能力の魔力に反映される挙動（要件 4）は、既存の `calculateDisplayedMagic` のユニットテストと §6 のブラウザ確認で確かめる。E2E には入れない（手入力チェックの操作ヘルパー `manualInputCheckbox` は `save-and-restore.spec.ts` のローカル関数で、共有化は本 Issue の範囲外のため）。

---

## 5. 利用するライブラリ API（インストール済みバージョンでの書き方と一次情報）

インストール済みバージョン（`node_modules/<pkg>/package.json` で確認）: vue 3.5.46 / vuetify 4.3.4 / vitest 5.1.1 / @playwright/test 1.65.1 / vue-tsc 3.3.14 / typescript 5.9.3 / eslint 10.15.0。Node は `.nvmrc` の 24。

| API | 本計画での書き方 | 一次情報 |
|---|---|---|
| Vue `defineProps`（型ベースの宣言） | `defineProps<{ side: Side; profile: UnitProfile \| undefined; magic: number \| undefined }>()` | https://vuejs.org/guide/components/props.html#props-declaration |
| Vue 3.5 の props 分割代入 | `const { side } = defineProps<...>()`。分割代入した変数はリアクティブ（3.5 以降）。関数に渡すときはゲッターで包む必要があるが、本計画では `computed(() => headings[side])` のように computed の中で読むだけ | https://vuejs.org/guide/components/props.html#reactive-props-destructure |
| テンプレートからの prop 参照 | 分割代入していない prop（`profile` / `magic`）は、テンプレートで `{{ magic }}` と名前で直接参照できる | https://vuejs.org/guide/components/props.html#prop-name-casing |
| Vue `defineSlots` | IDE 向けの型ヒントを与えるマクロ。スロットを廃止するので宣言ごと削除する | https://vuejs.org/api/sfc-script-setup.html#defineslots |
| Vuetify `v-list-item` | 既存の行と同じ `<v-list-item><div class="d-flex">…</div></v-list-item>`。新しい Vuetify API は使わない | https://vuetifyjs.com/en/components/lists/ |
| Vitest `expect(...).toBe` / `toBeUndefined` | `expect(calculateDisplayedMagicFromLv(...)).toBe(21.4)` / `.toBeUndefined()`（`toBe` は `Object.is` 比較。値は `/ 5` で作る小数だが、既存テストも `toBe(21.4)` で比較しており、同じ計算経路なので一致する） | https://vitest.dev/api/expect#tobe / https://vitest.dev/api/expect#tobeundefined |
| Playwright `expect(locator).toContainText(string)` | 文字列は空白・改行を正規化した上で、要素のテキストに含まれるかで判定 | https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-contain-text |
| Playwright `expect(locator).toHaveCount(n)` | 一致する要素数が n になるまで待つ | https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-have-count |
| Playwright `locator.filter({ has, visible })` | `has` は子孫に一致する要素を持つものに絞る。`visible` は v1.51 で追加（既存 `helpers.ts` の `sideCard` でも使用中） | https://playwright.dev/docs/api/class-locator#locator-filter |
| Playwright `page.getByRole("button", { name, exact: true })` | アクセシブルネームの完全一致。展開パネルの見出し（`v-expansion-panel-title` は `<button>`）を「データ詳細」で探す | https://playwright.dev/docs/api/class-page#page-get-by-role |

---

## 6. ブラウザでの動作確認手順

### 6.1 サーバーの準備（必ず今の作業ディレクトリのコードを見る）

1. 既に動いているサーバーが別の作業ディレクトリ（git worktree）のものである可能性がある。使用中のポートと、そのプロセスの作業ディレクトリを確認する。

   ```bash
   ss -ltnp | grep -E ':(5173|5174|5180|5181|4173)\b'
   # 例: pid=12345 なら
   readlink /proc/12345/cwd
   ```

   `readlink` の結果が今の作業ディレクトリ（`git rev-parse --show-toplevel` の出力）と一致しないサーバーは使わない（止めもしない。自分が起動したものではないため）。
2. 空いているポートで自分で起動する（例は 5181。使用中なら別の番号にする）。バックグラウンドで実行する。

   ```bash
   npx vite --host 127.0.0.1 --port 5181 --strictPort
   ```

   `Local: http://127.0.0.1:5181/` が出れば起動完了。
3. ブラウザ操作の手段は任意（Playwright の `chromium` をスクリプトから使う等。プロジェクトに `@playwright/test` 1.65.1 が入っている）。`index.html` は Google Fonts と CDN のアイコンを読みに行くが、外部通信を遮断しても表示・操作できる（E2E と同じ）。

### 6.2 操作と期待結果

「データ詳細」はタブごとの 2 枚目の折りたたみパネル。見出し「データ詳細」をクリックして開くと、「攻撃側データ詳細」（赤）と「防御側データ詳細」（青）のカードが並ぶ。以下の「並び」は、カード内の行を上から読んだときの「防御力」付近の行。

**通常攻撃タブ**（ページを開いた直後に表示されている）

| # | 操作 | 期待する結果 |
|---|---|---|
| 1 | ページを開き、「データ詳細」を開く | 攻撃側・防御側とも `防御力 22.4` → `魔力 21.4` → `敏捷力 12.6` の並び（変更前は魔力の行が無かった） |
| 2 | データ入力の攻撃側「ユニット」でトッシュを選ぶ | 攻撃側の Lv が 46、データ詳細の攻撃側が `防御力 21` → `魔力 13.8` |
| 3 | 攻撃側の「Lv」を 60 にする | 登場Lvは 46 のまま、攻撃側の魔力が `16.6` |
| 4 | 攻撃側の「登場Lv」を 1 にする | 攻撃側の魔力が `14.4` |
| 5 | 防御側の「ユニット」でエレメンタルを選ぶ | 防御側の Lv・登場Lvが 3、防御側の魔力が `4` |
| 6 | 防御側の「Lv」を 10 にする | 防御側の登場Lvも 10 に追従し、魔力が `5.4` |
| 7 | 「攻撃側データ」カードの見出し（赤い帯）の右端にある上下矢印アイコンのボタン（ツールチップ「攻撃側と防御側のデータを入れ替えます」）を押す | 攻撃側カードがエレメンタルで魔力 `5.4`、防御側カードがトッシュで魔力 `14.4` |
| 8 | 「入力項目のリセット」を押す | 両側ともアーク、魔力 `21.4` に戻る |
| 9 | 基本魔力の入力欄が通常攻撃に増えていないこと | データ入力に「基本魔力内部値」の欄が無い |

**特殊能力タブ**（タブ「特殊能力」をクリック）

| # | 操作 | 期待する結果 |
|---|---|---|
| 10 | 「データ詳細」を開く | 攻撃側・防御側とも `防御力 22.4` → `魔力 21.4` → `敏捷力 12.6`（変更前と同じ） |
| 11 | 攻撃側の「ユニット」でトッシュを選び、「Lv」を 60 にする | 攻撃側の「基本魔力内部値」が 83、データ詳細の魔力が `16.6`（通常攻撃の手順 3 と同じ値 = 受け入れ条件「自動計算にしたときの値と一致」） |
| 12 | 攻撃側の「基本魔力内部値」の横のチェック欄をオンにし、値を 90 にする | データ詳細の攻撃側の魔力が `18`（入力した基本魔力から出る。変更前と同じ挙動） |
| 13 | タブ「通常攻撃」に戻る | 通常攻撃のデータ詳細の値は特殊能力の手入力に影響されていない（手順 8 のリセット後のままなら `21.4`）。タブによって表示が違うのは仕様どおり（要件 4） |

確認後、6.1 で自分が起動した開発サーバーだけを止める（起動したタスクの ID / プロセス ID を指定する）。

---

## 7. 品質管理の手順

ルートの `CLAUDE.md` には現時点で「品質管理の実行手順」の節が **無い**（`CLAUDE.md` は言語・Issue tracker・ラベル・ドメイン文書の案内のみ）。そのため CI（`.github/workflows/ci.yml` の `quality` ジョブ）と同じ手順を、同じ順でリポジトリのルートで実行する。すべて成功させてからコミットする。

```bash
npm ci                        # 依存が package-lock.json と一致していない場合のみ。普段は省略可
npm run lint                  # ESLint（Prettier 連携を含む）
npm run type-check            # vue-tsc --noEmit
npm run test:unit             # Vitest
npm run build:temp            # .ci-build/ にビルド（docs/ は書き換えない）
test -z "$(git status --porcelain -- docs)" && echo "docs unchanged"
test -f .ci-build/.nojekyll && echo "nojekyll ok"
npx playwright install chromium   # 初回のみ
E2E_SERVED_DIR=.ci-build npm run test:e2e
```

注意点:

- **E2E は必ず `.ci-build` に対して実行する。** `npm run test:e2e` を環境変数なしで実行すると、コミット済みの `docs/`（変更前のビルド）が配信され、今回追加した E2E は失敗する。`npm run test:e2e:build`（ビルド + `.ci-build` での E2E）でもよい
- Playwright の `webServer` は `127.0.0.1:4173` を使い、CI 以外では既存サーバーを再利用する（`reuseExistingServer: !process.env.CI`）。別の作業ディレクトリの `vite preview` が 4173 で動いていると、そちらのコードに対してテストしてしまう。実行前に `ss -ltnp | grep ':4173\b'` で空いていることを確認し、使われていれば `readlink /proc/<pid>/cwd` で自分の作業ディレクトリのものか確かめる（違えば、そのサーバーの持ち主に確認するか、`CI=1` を付けて実行し再利用を止める。`CI=1` 時は 4173 が使用中だと起動に失敗するので、その場合はユーザーに相談する）
- `npm run lint` の現状（master `803d94f`）は **0 errors, 6 warnings**。内訳は `src/domain/formOptions.ts` の `no-useless-assignment` 3 件と `tests/e2e/save-and-restore.spec.ts` の `prettier/prettier` 3 件で、本 Issue とは無関係。**これらのファイルは触らない（`--fix` もかけない）。** 変更後も同じ 6 warnings のままであること（自分が変更したファイルに警告・エラーが増えていないこと）を確認する
- 整形の自動修正は、変更したファイルだけに限定する（リポジトリ全体に `--fix` をかけると無関係な差分が出る）:

  ```bash
  npx eslint --fix src/domain/linkedInput.ts src/domain/abilityAttack.ts src/domain/unitProfile.ts \
    src/components/Common/UnitProfileCard.vue \
    src/components/NormalAttack/Description/DescriptionUnitData.vue \
    src/components/AbilityAttack/Description/DescriptionUnitData.vue \
    tests/unit/domain/unitProfile.spec.ts tests/e2e/helpers.ts \
    tests/e2e/normal-attack.spec.ts tests/e2e/ability-attack.spec.ts
  ```

- 変更前の基準値: `npm run test:unit` は 6 ファイル・179 テストが成功、E2E は 8 テストが成功。変更後はユニット 184 テスト（+5）、E2E 10 テスト（+2）になる

---

## 8. 実装の順序

1. §3.1 → §3.2 を実装し、`npm run test:unit` が 179 件成功のままであることを確認する（特殊能力の挙動が変わっていないことの確認）
2. §4.1 のテストを追加して失敗することを確認（`calculateDisplayedMagicFromLv` が無いため）→ §3.3 を実装して成功させる
3. §3.4 → §3.5 → §3.6 を実装し、`npm run type-check` を通す（`magic` を渡し忘れたコンポーネントがあればここで検出される）
4. §4.2 の E2E を追加する
5. §7 の品質管理をすべて実行する
6. §6 のブラウザ確認を行う

## 9. コミット・PR

- ブランチ: master から `feat/118-show-magic-in-normal-attack` を切る（既存の命名 `fix/117-…` / `refactor/103-…` に合わせる）
- コミットは 1 つでよい。表題は既存に合わせた日本語 1 行（例: `通常攻撃のデータ詳細にも魔力を出す`）。本文には「なぜ」を書く: 通常攻撃には基本魔力の入力が無いため Lv・登場Lv から自動計算した値を出すこと、基本魔力の自動計算を `calculateAutoBaseMagic` にまとめて特殊能力の自動計算値と一致させたこと、スロットをやめて共通カードに魔力の行を移した理由（出し分けをなくす）、手入力時はタブで表示が違いうること（Issue の決定事項）。`Closes #118` を含める
- PR 本文には、意図的にやらなかったこと（通常攻撃に基本魔力の入力欄・状態を足していない、保存データの形は変えていない、手入力チェックの E2E ヘルパー共有化はしていない）を書く
- 実行環境で `git commit` / `git push` が許可されていない場合は、変更内容と §7 の結果をまとめ、ユーザーにコミットと PR 作成を依頼する
