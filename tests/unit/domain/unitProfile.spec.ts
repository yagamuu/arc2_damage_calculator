import { describe, it, expect } from "vitest";
import {
  calculateUnitProfile,
  calculateDisplayedMagic
} from "@/domain/unitProfile";

// 期待値は、変更前のアプリの「データ詳細」に出ていた値
describe("calculateUnitProfile", () => {
  it("初期入力のアーク（Lv47・登場Lv47・基本攻撃力123・基本防御力112）のとき、画面を開いた直後の値になる", () => {
    expect(
      calculateUnitProfile({
        unitName: "アーク",
        lv: 47,
        appearanceLv: 47,
        baseAttack: 123,
        baseDefense: 112
      })
    ).toMatchObject({
      unitName: "アーク",
      className: "アーク",
      element: "無",
      weaponTypeLabels: [
        "剣(初期熟練Lv:4)",
        "棒(初期熟練Lv:2)",
        "短剣(初期熟練Lv:3)"
      ],
      defaultEquipmentLabels: ["なし", "なし", "なし"],
      hitPoint: 119,
      magicPoint: 63,
      attack: 24.6,
      defense: 22.4,
      agility: 12.6
    });
  });

  it("アークのLvだけを60に上げた（Lv60・登場Lv47・基本攻撃力149・基本防御力138）とき、HP・MPなどがLvに応じて上がる", () => {
    expect(
      calculateUnitProfile({
        unitName: "アーク",
        lv: 60,
        appearanceLv: 47,
        baseAttack: 149,
        baseDefense: 138
      })
    ).toMatchObject({
      hitPoint: 145,
      magicPoint: 76,
      attack: 29.8,
      defense: 27.6,
      agility: 15.2
    });
  });

  it("トッシュ（Lv46・登場Lv46・基本攻撃力170・基本防御力105）のとき、ユニット選択直後の値になる", () => {
    expect(
      calculateUnitProfile({
        unitName: "トッシュ",
        lv: 46,
        appearanceLv: 46,
        baseAttack: 170,
        baseDefense: 105
      })
    ).toMatchObject({
      weaponTypeLabels: ["剣(初期熟練Lv:6)", "なし", "なし"],
      defaultEquipmentLabels: ["なし", "なし", "なし"],
      hitPoint: 117,
      magicPoint: 62,
      attack: 34,
      defense: 21,
      agility: 13.2,
      frontDamageScale: 0.5,
      sideDamageScale: 1,
      backDamageScale: 1.5
    });
  });

  it("初期装備・盗めるアイテム・落とすアイテムを持つ敵のエレメンタル（Lv3・登場Lv3・基本攻撃力24・基本防御力29）のとき、それらを含むすべての項目が出る", () => {
    expect(
      calculateUnitProfile({
        unitName: "エレメンタル",
        lv: 3,
        appearanceLv: 3,
        baseAttack: 24,
        baseDefense: 29
      })
    ).toEqual({
      unitName: "エレメンタル",
      className: "グリーンスライム系",
      element: "火",
      weaponTypeLabels: ["パンチ(初期熟練Lv:1)", "なし", "なし"],
      defaultEquipmentLabels: [
        "アイアンナックル(初期ATT:3)",
        "フィスト(初期ATT:16)",
        "なし"
      ],
      hitPoint: 18,
      magicPoint: 7,
      attack: 3.2,
      defense: 4.2,
      agility: 1.8,
      basicMove: 3,
      basicMagicDefense: 8,
      basicDodge: 1,
      basicGuard: 0,
      conditionType: "05",
      ravishRate: "1/2(×2)",
      stealableItem: "薬草",
      droppableItem: "ぬるぬる",
      frontDamageScale: 1,
      sideDamageScale: 1,
      backDamageScale: 1.5,
      equipmentEffectType: "Ａ"
    });
  });

  it("存在しないユニット名のとき、表示するものが無い", () => {
    expect(
      calculateUnitProfile({
        unitName: "存在しないユニット",
        lv: 1,
        appearanceLv: 1,
        baseAttack: 1,
        baseDefense: 1
      })
    ).toBeUndefined();
  });
});

describe("calculateDisplayedMagic", () => {
  it("アークの基本魔力内部値が107のとき、魔力は21.4になる", () => {
    expect(calculateDisplayedMagic("アーク", 107)).toBe(21.4);
  });

  it("トッシュの基本魔力内部値が69のとき、魔力は13.8になる", () => {
    expect(calculateDisplayedMagic("トッシュ", 69)).toBe(13.8);
  });

  it("エレメンタルの基本魔力内部値が27のとき、魔力は4になる", () => {
    expect(calculateDisplayedMagic("エレメンタル", 27)).toBe(4);
  });

  it("存在しないユニット名のとき、表示するものが無い", () => {
    expect(calculateDisplayedMagic("存在しないユニット", 100)).toBeUndefined();
  });
});
