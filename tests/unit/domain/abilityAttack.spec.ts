import { describe, it, expect } from "vitest";
import {
  calculateAbilityAttack,
  listSelectableAbilityNames,
  resolveAbilityAttackElementToggles,
  resolveAbilityMp,
  type AbilityAttackCalculation
} from "@/domain/abilityAttack";
import { findAbility } from "@/domain/masterData";
import type { AbilityAttackStateUnitData } from "@/types/AbilityAttack/State";

// 期待値は、リファクタリング前のアプリの特殊能力タブの画面（計算結果・しきい値の欄・
// 特殊能力Lvの欄の消費MP・特殊能力の候補・防御側のスイッチのラベル）に出た値。
// 画面で作れない入力（見つからない名前）と、別の入力の結果と等しいことを確かめるテストは除く

const initialArcUnitData = (): AbilityAttackStateUnitData => ({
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
});

const sidesOf = (
  attackSide: Partial<AbilityAttackStateUnitData> = {},
  defenseSide: Partial<AbilityAttackStateUnitData> = {}
): [AbilityAttackStateUnitData, AbilityAttackStateUnitData] => [
  { ...initialArcUnitData(), ...attackSide },
  { ...initialArcUnitData(), ...defenseSide }
];

const calculate = (
  attackSide: Partial<AbilityAttackStateUnitData> = {},
  defenseSide: Partial<AbilityAttackStateUnitData> = {}
): AbilityAttackCalculation =>
  calculateAbilityAttack(...sidesOf(attackSide, defenseSide));

// 画面には48通りのダメージの並びは出ず、「入力値以上のダメージが発生する確率」から
// 各ダメージが何通り出るかだけが読み取れる。そのため期待値は { ダメージ: 発生数 } で持つ
const damageCountsOf = (
  calculation: AbilityAttackCalculation
): Record<number, number> =>
  calculation.damages.reduce<Record<number, number>>(
    (counts, damage) => ({ ...counts, [damage]: (counts[damage] ?? 0) + 1 }),
    {}
  );

// 「計算結果」欄の表示
const resultPanelOf = (calculation: AbilityAttackCalculation) => ({
  damage: [calculation.minDamage, calculation.maxDamage],
  expectedDamage: calculation.expectedDamage
});

const probabilityOfDamageAtLeast = (
  calculation: AbilityAttackCalculation,
  threshold: number
): string =>
  calculation.calculateProbabilityOfDamageAtLeast(threshold).toFixed(2);

// 画面で攻撃側にトッシュを選んだときに自動入力される値（基本防御力内部値は画面に出ないため保存データから取った）
const toshAttackSide: Partial<AbilityAttackStateUnitData> = {
  unitName: "トッシュ",
  lv: 46,
  appearanceLv: 46,
  baseAttack: 170,
  baseDefense: 105,
  baseMagic: 69
};

// 画面で防御側にイーガを選んだときに自動入力される値
const igaDefenseSide: Partial<AbilityAttackStateUnitData> = {
  unitName: "イーガ",
  lv: 44,
  appearanceLv: 44,
  baseDefense: 58,
  baseMagic: 99
};

// 画面で防御側にトッシュ（属性は火）を選んだときに自動入力される値
const toshDefenseSide: Partial<AbilityAttackStateUnitData> = {
  unitName: "トッシュ",
  lv: 46,
  appearanceLv: 46,
  baseDefense: 105,
  baseMagic: 69
};

// スレイヤー・ガードの選択肢の番号
const ARC_SLAYER_OR_GUARD = 1;

describe("特殊能力の計算結果", () => {
  describe("計算結果の欄", () => {
    it("攻撃側・防御側ともに初期入力(アークのバーングラウンド)のとき、タブを開いた直後の値になる", () => {
      const calculation = calculate();

      expect(resultPanelOf(calculation)).toEqual({
        damage: [25, 31],
        expectedDamage: 27
      });
    });

    it("入力値以上のダメージが発生する確率は、48通りのダメージのうち入力値以上のものの割合になる", () => {
      const calculation = calculate();

      expect(probabilityOfDamageAtLeast(calculation, 0)).toBe("100.00");
      expect(probabilityOfDamageAtLeast(calculation, 25)).toBe("100.00");
      expect(probabilityOfDamageAtLeast(calculation, 28)).toBe("52.08");
      expect(probabilityOfDamageAtLeast(calculation, 31)).toBe("4.17");
      expect(probabilityOfDamageAtLeast(calculation, 32)).toBe("0.00");
    });

    it("攻撃側がトッシュの桜花雷爆斬(攻撃力に依存)のとき、ダメージは32〜39になる", () => {
      const calculation = calculate({
        ...toshAttackSide,
        abilityName: "桜花雷爆斬"
      });

      expect(resultPanelOf(calculation)).toEqual({
        damage: [32, 39],
        expectedDamage: 35
      });
      expect(probabilityOfDamageAtLeast(calculation, 35)).toBe("64.58");
      expect(probabilityOfDamageAtLeast(calculation, 39)).toBe("10.42");
    });

    it("防御側をイーガにすると、イーガの防御力との能力差でダメージが変わる", () => {
      const calculation = calculate(
        { ...toshAttackSide, abilityName: "桜花雷爆斬" },
        igaDefenseSide
      );

      expect(resultPanelOf(calculation)).toEqual({
        damage: [42, 51],
        expectedDamage: 46
      });
      expect(probabilityOfDamageAtLeast(calculation, 45)).toBe("77.08");
    });

    it("攻撃力に依存する振り下ろしに変えると、振り下ろしの威力でダメージを求める", () => {
      const calculation = calculate(
        { ...toshAttackSide, abilityName: "振り下ろし" },
        igaDefenseSide
      );

      expect(resultPanelOf(calculation)).toEqual({
        damage: [44, 53],
        expectedDamage: 48
      });
      expect(probabilityOfDamageAtLeast(calculation, 48)).toBe("54.17");
      expect(probabilityOfDamageAtLeast(calculation, 53)).toBe("2.08");
      expect(probabilityOfDamageAtLeast(calculation, 54)).toBe("0.00");
    });

    it("魔力に依存するファイヤーストームに変えると、攻撃側と防御側(イーガ)の魔力からダメージを求める", () => {
      const calculation = calculate(
        { ...toshAttackSide, abilityName: "ファイヤーストーム" },
        igaDefenseSide
      );

      expect(resultPanelOf(calculation)).toEqual({
        damage: [14, 17],
        expectedDamage: 15
      });
      expect(probabilityOfDamageAtLeast(calculation, 15)).toBe("68.75");
      expect(probabilityOfDamageAtLeast(calculation, 17)).toBe("4.17");
    });

    it("特殊能力が見つからないときは、ダメージと期待値がすべて0になる", () => {
      // 画面では特殊能力を一覧から選ぶため起きないが、保存データの特殊能力名が一覧から消えたときに通る
      const calculation = calculate({ abilityName: "存在しない特殊能力" });

      expect(resultPanelOf(calculation)).toEqual({
        damage: [0, 0],
        expectedDamage: 0
      });
      expect(calculation.damages).toEqual(new Array(48).fill(0));
    });

    it("ユニットが見つからないときは、ダメージと期待値がすべて0になる", () => {
      const calculation = calculate({}, { unitName: "存在しないユニット" });

      expect(resultPanelOf(calculation)).toEqual({
        damage: [0, 0],
        expectedDamage: 0
      });
    });
  });

  describe("魔力に依存する特殊能力(アークのバーングラウンド)", () => {
    it("攻撃側・防御側ともに初期入力(アーク)のとき、ダメージは25〜31になる", () => {
      expect(damageCountsOf(calculate())).toEqual({
        25: 4,
        26: 9,
        27: 10,
        28: 4,
        29: 10,
        30: 9,
        31: 2
      });
    });

    it("特殊能力Lv3では、Lv3のMP補正がかかる", () => {
      expect(damageCountsOf(calculate({ abilityLv: 3 }))).toEqual({
        31: 8,
        32: 5,
        33: 10,
        34: 4,
        35: 10,
        36: 5,
        37: 6
      });
    });

    it("魔力上昇・装備MAGがあると、攻撃側の魔力が上がる", () => {
      expect(
        damageCountsOf(calculate({ magicBuff: 1, equipmentMagic: 10 }))
      ).toEqual({
        58: 1,
        59: 3,
        60: 5,
        61: 3,
        62: 6,
        63: 3,
        64: 5,
        65: 3,
        67: 5,
        68: 3,
        69: 6,
        70: 3,
        71: 2
      });
    });

    it("魔力低下を受けると、攻撃側の魔力が下がる", () => {
      expect(damageCountsOf(calculate({ magicBuff: 2 }))).toEqual({
        17: 9,
        18: 13,
        19: 6,
        20: 19,
        21: 1
      });
    });

    it("ウィークエネミーを受けると、基本魔力内部値ではなくLvから求めた魔力になる", () => {
      expect(damageCountsOf(calculate({ isWeakEnemy: true }))).toEqual({
        7: 42,
        8: 6
      });
    });

    it("防御側の魔力が攻撃側を上回ると、能力差の分だけダメージが減る", () => {
      expect(damageCountsOf(calculate({}, { magicBuff: 1 }))).toEqual({
        22: 4,
        23: 9,
        24: 10,
        25: 9,
        26: 10,
        27: 6
      });
    });

    it("攻撃側の魔力が防御側を100より大きく上回ると、能力差による増加は50%で頭打ちになる", () => {
      expect(damageCountsOf(calculate({ baseMagic: 2499 }))).toEqual({
        873: 1,
        877: 1,
        881: 1,
        885: 1,
        889: 1,
        894: 1,
        897: 1,
        901: 1,
        906: 1,
        909: 1,
        914: 1,
        918: 1,
        921: 1,
        926: 1,
        930: 1,
        934: 1,
        938: 1,
        942: 1,
        946: 1,
        950: 1,
        954: 1,
        958: 1,
        962: 1,
        966: 1,
        970: 1,
        975: 1,
        978: 1,
        982: 1,
        987: 1,
        990: 1,
        995: 1,
        999: 1,
        1002: 1,
        1007: 1,
        1011: 1,
        1015: 1,
        1019: 1,
        1023: 1,
        1027: 1,
        1031: 1,
        1035: 1,
        1039: 1,
        1043: 1,
        1047: 1,
        1051: 1,
        1056: 1,
        1059: 1,
        1063: 1
      });
    });

    it("防御側の魔力が攻撃側を100より大きく上回ると、能力差による減少は50%で頭打ちになる", () => {
      expect(damageCountsOf(calculate({}, { baseMagic: 2499 }))).toEqual({
        13: 4,
        14: 19,
        15: 14,
        16: 11
      });
    });

    it("防御側に装備魔防御があると、魔防御の分だけダメージが減る", () => {
      expect(
        damageCountsOf(calculate({}, { equipmentMagicDefense: 3 }))
      ).toEqual({
        16: 4,
        17: 14,
        18: 9,
        19: 15,
        20: 6
      });
    });

    it("属性弱点のときは、ダメージが1.25倍になる", () => {
      expect(damageCountsOf(calculate({}, { isWeakElement: true }))).toEqual({
        31: 4,
        32: 9,
        33: 5,
        34: 5,
        35: 9,
        36: 5,
        37: 9,
        38: 2
      });
    });

    it("属性耐性のときは、ダメージが0.8倍になる", () => {
      expect(damageCountsOf(calculate({}, { isResistElement: true }))).toEqual({
        20: 4,
        21: 14,
        22: 5,
        23: 14,
        24: 9,
        25: 2
      });
    });

    it("防御側に対応するスレイヤーを装備していると、ダメージが1.5倍になる", () => {
      expect(
        damageCountsOf(calculate({ equipmentSlayer: ARC_SLAYER_OR_GUARD }))
      ).toEqual({
        37: 4,
        38: 4,
        39: 10,
        40: 5,
        42: 9,
        43: 5,
        44: 5,
        45: 6
      });
    });

    it("攻撃側に対応するガードを防御側が装備していると、ダメージが半分になる", () => {
      expect(
        damageCountsOf(calculate({}, { equipmentGuard: ARC_SLAYER_OR_GUARD }))
      ).toEqual({ 13: 4, 14: 19, 15: 14, 16: 11 });
    });

    it("武器非装備のときは、スレイヤーが効かない", () => {
      expect(
        calculate({ equipmentSlayer: ARC_SLAYER_OR_GUARD, isNoWeapon: true })
          .damages
      ).toEqual(calculate().damages);
    });

    it("防具非装備のときは、ガードが効かない", () => {
      expect(
        calculate({}, { equipmentGuard: ARC_SLAYER_OR_GUARD, isNoArmor: true })
          .damages
      ).toEqual(calculate().damages);
    });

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
  });

  describe("攻撃力に依存する特殊能力(トッシュの真空斬・振り下ろし)", () => {
    it("攻撃側がトッシュの真空斬のとき、攻撃側の攻撃力と防御側の防御力からダメージを求める", () => {
      expect(
        damageCountsOf(calculate({ ...toshAttackSide, abilityName: "真空斬" }))
      ).toEqual({
        32: 5,
        33: 6,
        34: 6,
        35: 9,
        36: 6,
        37: 8,
        38: 3,
        39: 5
      });
    });

    it("攻撃力上昇・武器ATT・他装備ATTがあると、攻撃側の攻撃力が上がる", () => {
      const calculation = calculate({
        ...toshAttackSide,
        abilityName: "真空斬",
        attackBuff: 1,
        weaponAttack: 30,
        equipmentAttack: 10
      });

      expect(damageCountsOf(calculation)).toEqual({
        76: 3,
        77: 2,
        78: 4,
        79: 4,
        80: 1,
        81: 3,
        82: 3,
        83: 4,
        84: 2,
        85: 2,
        86: 3,
        87: 3,
        88: 4,
        89: 3,
        90: 3,
        91: 1,
        92: 3
      });
    });

    it("防御側の防御力が上がると、攻撃側の魔力との能力差が縮みダメージが減る", () => {
      const calculation = calculate(
        { ...toshAttackSide, abilityName: "真空斬" },
        { defenseBuff: 1, armorDefense1: 20 }
      );

      expect(damageCountsOf(calculation)).toEqual({
        21: 5,
        22: 12,
        23: 12,
        24: 11,
        25: 8
      });
    });

    it("威力が1.04の振り下ろしでは、真空斬より威力の分だけダメージが増える", () => {
      expect(
        damageCountsOf(
          calculate({ ...toshAttackSide, abilityName: "振り下ろし" })
        )
      ).toEqual({
        33: 4,
        34: 6,
        35: 9,
        36: 5,
        37: 9,
        38: 3,
        39: 8,
        40: 4
      });
    });

    it("防具を装備できない防御側(エレメンタル)では、防具DEFが無視される", () => {
      const toshSlash = { ...toshAttackSide, abilityName: "真空斬" };
      const elemental = { unitName: "エレメンタル" };

      expect(
        calculate(toshSlash, {
          ...elemental,
          armorDefense1: 20,
          armorDefense2: 20
        }).damages
      ).toEqual(calculate(toshSlash, elemental).damages);
    });
  });

  describe("属性の無い特殊能力(トッシュの桜花雷爆斬)", () => {
    const toshOukaRaibakuzan = {
      ...toshAttackSide,
      abilityName: "桜花雷爆斬"
    };

    it("属性弱点のスイッチが出ないので、入力済みの属性弱点が効かない", () => {
      const calculation = calculate(toshOukaRaibakuzan, {
        isWeakElement: true
      });

      expect(resultPanelOf(calculation)).toEqual({
        damage: [32, 39],
        expectedDamage: 35
      });
    });

    it("属性耐性のスイッチが出ないので、入力済みの属性耐性が効かない", () => {
      const calculation = calculate(toshOukaRaibakuzan, {
        isResistElement: true
      });

      expect(resultPanelOf(calculation)).toEqual({
        damage: [32, 39],
        expectedDamage: 35
      });
    });
  });
});

describe("特殊能力の消費MP", () => {
  it("特殊能力Lvに応じた消費MPになる(バーングラウンド)", () => {
    const burnGround = findAbility("バーングラウンド");
    if (burnGround === undefined) {
      throw new Error("マスターデータにバーングラウンドが無い");
    }

    expect([1, 2, 3].map(lv => resolveAbilityMp(burnGround, lv))).toEqual([
      8, 16, 32
    ]);
  });
});

describe("選べる特殊能力の一覧", () => {
  it("通常のユニット(トッシュ)では、ユニットとクラスの特殊能力だけが選べる", () => {
    expect(listSelectableAbilityNames("トッシュ")).toEqual([
      "桜花雷爆斬",
      "呪縛剣",
      "真空斬",
      "虎影斬",
      "刀破斬",
      "紋次斬り",
      "ファイヤーストーム",
      "エクスプロージョン",
      "振り下ろし"
    ]);
  });

  it("ヂークベックでは、全89の特殊能力が選べる", () => {
    const names = listSelectableAbilityNames("ヂークベック");

    expect(names).toHaveLength(89);
    expect(names).toContain("アースクエイク");
  });

  it.each(["オドン", "ラアピス", "アンデル", "村人"])(
    "該当する特殊能力が無いユニット(%s)では、全89の特殊能力が選べる",
    unitName => {
      const names = listSelectableAbilityNames(unitName);

      expect(names).toHaveLength(89);
      expect(names.slice(0, 3)).toEqual([
        "アースクエイク",
        "マッドストーム",
        "メテオフォール"
      ]);
    }
  );
});

describe("属性のスイッチの表示", () => {
  it("特殊能力に属性があるとき(火のバーングラウンド)は、属性弱点・属性耐性のスイッチが出る", () => {
    expect(resolveAbilityAttackElementToggles(...sidesOf())).toEqual({
      attackElement: "火",
      canToggleWeakElement: true,
      canToggleResistElement: true
    });
  });

  it("特殊能力の属性が防御側(トッシュ)の属性と同じときは、属性耐性のスイッチが出ない", () => {
    expect(
      resolveAbilityAttackElementToggles(
        ...sidesOf({}, { unitName: "トッシュ" })
      )
    ).toEqual({
      attackElement: "火",
      canToggleWeakElement: true,
      canToggleResistElement: false
    });
  });

  it("属性の無い特殊能力(桜花雷爆斬)では、どちらのスイッチも出ない", () => {
    expect(
      resolveAbilityAttackElementToggles(
        ...sidesOf({ ...toshAttackSide, abilityName: "桜花雷爆斬" })
      )
    ).toEqual({
      attackElement: null,
      canToggleWeakElement: false,
      canToggleResistElement: false
    });
  });
});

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
