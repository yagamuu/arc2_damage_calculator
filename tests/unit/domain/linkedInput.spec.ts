import { describe, it, expect } from "vitest";
import type { StateCheckboxInterface } from "@/types";
import type { NormalAttackStateUnitData } from "@/types/NormalAttack/State";
import type {
  AbilityAttackStateUnitData,
  AbilityAttackStateCheckboxInterface
} from "@/types/AbilityAttack/State";
import type { AppearingEnemy } from "@/types";
import {
  selectNormalAttackUnit,
  selectNormalAttackAppearingEnemy,
  updateNormalAttackLv,
  updateNormalAttackAppearanceLv
} from "@/domain/normalAttack";
import {
  selectAbilityAttackUnit,
  selectAbilityAttackAppearingEnemy,
  updateAbilityAttackLv,
  updateAbilityAttackAppearanceLv
} from "@/domain/abilityAttack";

// 期待値は、変更前のアプリで同じ操作をして画面に出た値（Lv・登場Lv・基本パラメーター・反撃Lv・チェック）

// 画面を開いた直後の片側（アーク Lv47、登場Lvを手入力、基本パラメーターは自動算出）
const normalAttackSide = (
  checkbox: Partial<StateCheckboxInterface> = {}
): {
  input: NormalAttackStateUnitData;
  checkbox: StateCheckboxInterface;
} => ({
  input: {
    unitName: "アーク",
    lv: 47,
    appearanceLv: 47,
    baseAttack: 123,
    baseDefense: 112,
    debuff: 0,
    attackBuff: 0,
    defenseBuff: 0,
    isWeakEnemy: false,
    isPoison: false,
    isNoWeapon: false,
    isNoArmor: false,
    isCritical: false,
    isBonusToFlyable: false,
    weaponAttack: 0,
    weaponElement: 0,
    equipmentAttack: 0,
    equipmentSlayer: 0,
    armorDefense1: 0,
    armorDefense2: 0,
    equipmentDefense: 0,
    equipmentGuard: 0,
    weaponSkillLv: 1,
    counterLv: 2,
    charge: 0,
    direction: 0,
    isDying: false,
    isWeakElement: false,
    isResistElement: false,
    isCounter: false
  },
  checkbox: {
    appearanceLv: true,
    baseAttack: false,
    baseDefense: false,
    ...checkbox
  }
});

const abilityAttackSide = (
  checkbox: Partial<AbilityAttackStateCheckboxInterface> = {}
): {
  input: AbilityAttackStateUnitData;
  checkbox: AbilityAttackStateCheckboxInterface;
} => ({
  input: {
    unitName: "アーク",
    lv: 47,
    appearanceLv: 47,
    baseAttack: 123,
    baseDefense: 112,
    debuff: 0,
    attackBuff: 0,
    defenseBuff: 0,
    isWeakEnemy: false,
    isPoison: false,
    isNoWeapon: false,
    isNoArmor: false,
    weaponAttack: 0,
    equipmentAttack: 0,
    equipmentSlayer: 0,
    armorDefense1: 0,
    armorDefense2: 0,
    equipmentDefense: 0,
    equipmentGuard: 0,
    isWeakElement: false,
    isResistElement: false,
    abilityName: "バーングラウンド",
    abilityLv: 1,
    baseMagic: 107,
    magicBuff: 0,
    equipmentMagic: 0,
    equipmentMagicDefense: 0
  },
  checkbox: {
    appearanceLv: true,
    baseAttack: false,
    baseDefense: false,
    baseMagic: false,
    ...checkbox
  }
});

describe("通常攻撃でユニットを選ぶ", () => {
  it("図鑑Lvを持たないトッシュを選ぶと、加入時の Lv46 になり、登場Lvは手入力になる", () => {
    const { input, checkbox } = selectNormalAttackUnit(
      normalAttackSide({ appearanceLv: false }),
      "トッシュ"
    );

    expect(input).toMatchObject({
      unitName: "トッシュ",
      lv: 46,
      appearanceLv: 46,
      baseAttack: 170
    });
    expect(checkbox.appearanceLv).toBe(true);
  });

  it("イーガを選ぶと、加入時の Lv44 になり、基本防御力内部値は 58 になる", () => {
    const { input } = selectNormalAttackUnit(normalAttackSide(), "イーガ");

    expect(input).toMatchObject({ lv: 44, appearanceLv: 44, baseDefense: 58 });
  });

  it("図鑑Lv3 を持つエレメンタルを選ぶと、Lv3 になり、登場Lvは手入力でなくなる", () => {
    const { input, checkbox } = selectNormalAttackUnit(
      normalAttackSide(),
      "エレメンタル"
    );

    expect(input).toMatchObject({
      lv: 3,
      appearanceLv: 3,
      baseAttack: 24,
      baseDefense: 29
    });
    expect(checkbox.appearanceLv).toBe(false);
  });

  it("基本攻撃力内部値を手入力にしているときは、ユニットを変えても基本攻撃力内部値と手入力のチェックは変わらない", () => {
    const side = normalAttackSide({ baseAttack: true });
    side.input.baseAttack = 200;

    const { input, checkbox } = selectNormalAttackUnit(side, "トッシュ");

    expect(input).toMatchObject({ lv: 46, baseAttack: 200 });
    expect(checkbox.baseAttack).toBe(true);
  });

  it("存在しないユニット名を選ぶと、ユニット名だけが変わる", () => {
    const side = normalAttackSide();

    const { input, checkbox } = selectNormalAttackUnit(
      side,
      "存在しないユニット"
    );

    expect(input).toEqual({ ...side.input, unitName: "存在しないユニット" });
    expect(checkbox).toEqual(side.checkbox);
  });

  it("渡した入力とチェックを書き換えない", () => {
    const side = normalAttackSide();
    const before = structuredClone(side);

    selectNormalAttackUnit(side, "エレメンタル");

    expect(side).toEqual(before);
  });
});

describe("通常攻撃で Lv を変える", () => {
  it("登場Lvを手入力にしているときは、Lv を 60 にしても登場Lvは 47 のまま", () => {
    const input = updateNormalAttackLv(normalAttackSide(), 60);

    expect(input).toMatchObject({ lv: 60, appearanceLv: 47, baseAttack: 149 });
  });

  it("登場Lvを手入力にしていないときは、登場Lvが Lv に追従する", () => {
    const side = selectNormalAttackUnit(normalAttackSide(), "エレメンタル");

    const input = updateNormalAttackLv(side, 10);

    expect(input).toMatchObject({ lv: 10, appearanceLv: 10, baseAttack: 40 });
  });

  it("基本攻撃力内部値を手入力にしているときは、Lv を変えても基本攻撃力内部値は変わらない", () => {
    const side = normalAttackSide({ baseAttack: true });
    side.input.baseAttack = 200;

    const input = updateNormalAttackLv(side, 60);

    expect(input).toMatchObject({ lv: 60, baseAttack: 200 });
  });

  it.each([
    { lv: 22, counterLv: 1, baseAttack: 73 },
    { lv: 23, counterLv: 2, baseAttack: 75 },
    { lv: 79, counterLv: 2, baseAttack: 187 },
    { lv: 80, counterLv: 3, baseAttack: 189 }
  ])(
    "アークは Lv$lv で反撃Lv$counterLv になる",
    ({ lv, counterLv, baseAttack }) => {
      const input = updateNormalAttackLv(normalAttackSide(), lv);

      expect(input).toMatchObject({ counterLv, baseAttack });
    }
  );

  it.each([
    { lv: 6, counterLv: 0, baseAttack: 25 },
    { lv: 7, counterLv: 1, baseAttack: 27 }
  ])(
    "ポコは Lv$lv で反撃Lv$counterLv になる",
    ({ lv, counterLv, baseAttack }) => {
      const side = selectNormalAttackUnit(normalAttackSide(), "ポコ");

      const input = updateNormalAttackLv(side, lv);

      expect(input).toMatchObject({ counterLv, baseAttack });
    }
  );

  it("反撃Lv3 の閾値だけを持つヂークベックは、Lv1 で反撃Lv3 になる", () => {
    const { input } = selectNormalAttackUnit(
      normalAttackSide(),
      "ヂークベック"
    );

    expect(input).toMatchObject({ lv: 1, counterLv: 3, baseAttack: 5 });
  });
});

describe("通常攻撃で登場Lvを変える", () => {
  it("Lv60 のアークの登場Lvを 10 にすると、基本攻撃力内部値は 140 になる", () => {
    const side = normalAttackSide();
    side.input = updateNormalAttackLv(side, 60);

    const input = updateNormalAttackAppearanceLv(side, 10);

    expect(input).toMatchObject({ lv: 60, appearanceLv: 10, baseAttack: 140 });
  });
});

describe("特殊能力でユニットを選ぶ", () => {
  it("トッシュを選ぶと、Lv46 になり、基本攻撃力内部値 170・基本魔力内部値 69 になる", () => {
    const { input, checkbox } = selectAbilityAttackUnit(
      abilityAttackSide(),
      "トッシュ"
    );

    expect(input).toMatchObject({
      lv: 46,
      appearanceLv: 46,
      baseAttack: 170,
      baseMagic: 69
    });
    expect(checkbox.appearanceLv).toBe(true);
  });

  it("イーガを選ぶと、Lv44 になり、基本防御力内部値は 58 になる", () => {
    const { input } = selectAbilityAttackUnit(abilityAttackSide(), "イーガ");

    expect(input).toMatchObject({ lv: 44, appearanceLv: 44, baseDefense: 58 });
  });

  it("図鑑Lv3 を持つエレメンタルを選ぶと、Lv3 になり、登場Lvは手入力でなくなる", () => {
    const { input, checkbox } = selectAbilityAttackUnit(
      abilityAttackSide(),
      "エレメンタル"
    );

    expect(input).toMatchObject({ lv: 3, appearanceLv: 3, baseMagic: 27 });
    expect(checkbox.appearanceLv).toBe(false);
  });
});

describe("特殊能力で Lv・登場Lvを変える", () => {
  it("登場Lvを手入力にしているときは、Lv を 60 にしても登場Lvは 47 のまま", () => {
    const input = updateAbilityAttackLv(abilityAttackSide(), 60);

    expect(input).toMatchObject({ lv: 60, appearanceLv: 47, baseMagic: 133 });
  });

  it("登場Lvを手入力にしていないときは、登場Lvが Lv に追従する", () => {
    const side = selectAbilityAttackUnit(abilityAttackSide(), "エレメンタル");

    const input = updateAbilityAttackLv(side, 10);

    expect(input).toMatchObject({ lv: 10, appearanceLv: 10, baseMagic: 36 });
  });

  it("基本魔力内部値を手入力にしているときは、Lv を変えても基本魔力内部値は変わらない", () => {
    const side = abilityAttackSide({ baseMagic: true });
    side.input.baseMagic = 300;

    const input = updateAbilityAttackLv(side, 60);

    expect(input).toMatchObject({ lv: 60, baseMagic: 300 });
  });

  it("Lv60 のアークの登場Lvを 10 にしても、登場Lvボーナスの無い基本魔力内部値は 133 のまま", () => {
    const side = abilityAttackSide();
    side.input = updateAbilityAttackLv(side, 60);

    const input = updateAbilityAttackAppearanceLv(side, 10);

    expect(input).toMatchObject({ appearanceLv: 10, baseMagic: 133 });
  });
});

// 出現敵の期待値は、クラス（ソードマン系）の値から calcParameter の式で手計算したもの。
// Lv112・登場Lv112: 攻撃 25 + ⌊111/4⌋ + 111×2 = 274、防御 30 + 111×2 = 252、魔力 20 + ⌊111/4⌋ + 111 = 158
// 図鑑Lv30: 攻撃 25 + ⌊29/4⌋ + 29×2 = 90、防御 30 + 29×2 = 88、魔力 20 + ⌊29/4⌋ + 29 = 56
const blackSkullInCastle: AppearingEnemy = {
  country: "空中城",
  map: "セクション Ｉ",
  area: "#1",
  enemyName: "ブラックスカル",
  unitName: "ブラックスカル",
  lv: 112,
  weapon: "ライトフレイル"
};

// 味方のユニット（図鑑Lvを持たない）に対応づけた出現敵。加入時の Lv は 46
const fakeToshInChimeraLab: AppearingEnemy = {
  country: "ロマリア",
  map: "キメラ研究所",
  area: "奥の間#2",
  enemyName: "にせトッシュ",
  unitName: "トッシュ",
  lv: 50,
  weapon: "ソード"
};

describe("通常攻撃で出現敵を反映する", () => {
  it("Lv112 のブラックスカルを反映すると、Lv・登場Lvとも 112 になり、登場Lvは手入力でなくなる", () => {
    const { input, checkbox } = selectNormalAttackAppearingEnemy(
      normalAttackSide(),
      blackSkullInCastle
    );

    expect(input).toMatchObject({
      unitName: "ブラックスカル",
      lv: 112,
      appearanceLv: 112,
      baseAttack: 274,
      baseDefense: 252
    });
    expect(checkbox.appearanceLv).toBe(false);
  });

  it("Lv が分からない出現敵を反映すると、ユニットだけが変わり Lv は図鑑Lv になる", () => {
    const { input } = selectNormalAttackAppearingEnemy(normalAttackSide(), {
      ...blackSkullInCastle,
      lv: null
    });

    expect(input).toMatchObject({
      unitName: "ブラックスカル",
      lv: 30,
      appearanceLv: 30,
      baseAttack: 90,
      baseDefense: 88
    });
  });
});

describe("味方のユニットに対応づけた出現敵を反映する", () => {
  it("敵として現れた Lv になり、登場Lvの手入力が外れて登場Lvも同じ値になる", () => {
    const { input, checkbox } = selectNormalAttackAppearingEnemy(
      normalAttackSide(),
      fakeToshInChimeraLab
    );

    expect(input).toMatchObject({
      unitName: "トッシュ",
      lv: 50,
      appearanceLv: 50
    });
    expect(checkbox.appearanceLv).toBe(false);
  });

  it("Lv が分からなければ加入時の Lv になり、登場Lvもそれに合わせる", () => {
    const { input, checkbox } = selectAbilityAttackAppearingEnemy(
      abilityAttackSide(),
      { ...fakeToshInChimeraLab, lv: null }
    );

    expect(input).toMatchObject({ lv: 46, appearanceLv: 46 });
    expect(checkbox.appearanceLv).toBe(false);
  });
});

describe("特殊能力で出現敵を反映する", () => {
  it("Lv112 のブラックスカルを反映すると、基本魔力内部値も Lv112 の値になる", () => {
    const { input, checkbox } = selectAbilityAttackAppearingEnemy(
      abilityAttackSide(),
      blackSkullInCastle
    );

    expect(input).toMatchObject({
      unitName: "ブラックスカル",
      lv: 112,
      appearanceLv: 112,
      baseAttack: 274,
      baseDefense: 252,
      baseMagic: 158
    });
    expect(checkbox.appearanceLv).toBe(false);
  });

  it("Lv が分からない出現敵を反映すると、Lv は図鑑Lv になる", () => {
    const { input } = selectAbilityAttackAppearingEnemy(abilityAttackSide(), {
      ...blackSkullInCastle,
      lv: null
    });

    expect(input).toMatchObject({ lv: 30, appearanceLv: 30, baseMagic: 56 });
  });
});
