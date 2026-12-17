import { describe, it, expect } from "vitest";
import {
  calculateNormalAttack,
  resolveNormalAttackElementToggles,
  type NormalAttackCalculation
} from "@/domain/normalAttack";
import type { NormalAttackStateUnitData } from "@/types/NormalAttack/State";

// 期待値はすべて、リファクタリング前のアプリの画面（計算結果・しきい値の欄・データ詳細の表・
// 防御側のスイッチのラベル）に出た値。入力は保存データの読込で画面に与えたものと同じ

const initialArcUnitData = (): NormalAttackStateUnitData => ({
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
});

const sidesOf = (
  attackSide: Partial<NormalAttackStateUnitData> = {},
  defenseSide: Partial<NormalAttackStateUnitData> = {}
): [NormalAttackStateUnitData, NormalAttackStateUnitData] => [
  { ...initialArcUnitData(), ...attackSide },
  { ...initialArcUnitData(), ...defenseSide }
];

const calculate = (
  attackSide: Partial<NormalAttackStateUnitData> = {},
  defenseSide: Partial<NormalAttackStateUnitData> = {}
): NormalAttackCalculation =>
  calculateNormalAttack(...sidesOf(attackSide, defenseSide));

// 画面の表は発生しないパターンの列にダメージを出さないため、期待値は画面に出たパターンだけを番号(1〜8)で持つ
const patternsOf = (
  calculation: NormalAttackCalculation,
  ...patternNumbers: number[]
): Record<number, number[]> =>
  Object.fromEntries(
    patternNumbers.map(n => [n, calculation.comboPatterns[n - 1].damages])
  );

// 画面の表の列のうち、ダメージが出ているパターンの番号
const possiblePatternNumbersOf = (
  calculation: NormalAttackCalculation
): number[] =>
  calculation.comboPatterns.flatMap((pattern, index) =>
    pattern.isPossible ? [index + 1] : []
  );

// 「計算結果」欄の表示。率は画面と同じく小数第2位までで比べる
const resultPanelOf = (calculation: NormalAttackCalculation) => ({
  hitDamage: [calculation.minHitDamage, calculation.maxHitDamage],
  guardedDamage: [calculation.minGuardedDamage, calculation.maxGuardedDamage],
  expectedHitDamage: calculation.expectedHitDamage,
  hitRate: calculation.hitRate.toFixed(2),
  effectiveGuardRate: calculation.effectiveGuardRate.toFixed(2),
  guardRate: calculation.guardRate,
  dodgeRate: calculation.dodgeRate
});

const probabilityOfDamageAtLeast = (
  calculation: NormalAttackCalculation,
  threshold: number
): string =>
  calculation.calculateProbabilityOfDamageAtLeast(threshold).toFixed(2);

// 防御側の条件を変えるテストでは、攻撃側に武器ATT30を持たせる。
// 初期入力のままだと防御力が攻撃力を上回って追加ダメージが0になり、防御力の差が結果に出ないため
const armedAttackSide: Partial<NormalAttackStateUnitData> = {
  weaponAttack: 30
};

// 画面で防御側にトッシュ（属性は火、正面0.5倍・左右1倍・背後1.5倍）を選んだときに自動入力される値
const toshDefenseSide: Partial<NormalAttackStateUnitData> = {
  unitName: "トッシュ",
  lv: 46,
  appearanceLv: 46,
  baseDefense: 105
};

// 武器属性の選択肢の番号
const EARTH = 1;
const WATER = 2;
const FIRE = 3;

// スレイヤー・ガードの選択肢の番号
const ARC_SLAYER_OR_GUARD = 1;
const TOSH_SLAYER_OR_GUARD = 3;

describe("通常攻撃の計算結果", () => {
  describe("計算結果の欄", () => {
    it("攻撃側・防御側ともに初期入力(アーク)のとき、画面を開いた直後の値になる", () => {
      const calculation = calculate();

      expect(resultPanelOf(calculation)).toEqual({
        hitDamage: [16, 28],
        guardedDamage: [2, 3],
        expectedHitDamage: 19,
        hitRate: "72.16",
        effectiveGuardRate: "15.84",
        guardRate: 18,
        dodgeRate: 12
      });
    });

    it("入力値以上のダメージが発生する確率は、ヒットと防御それぞれのダメージから求める", () => {
      const calculation = calculate();

      expect(probabilityOfDamageAtLeast(calculation, 0)).toBe("88.00");
      expect(probabilityOfDamageAtLeast(calculation, 3)).toBe("78.76");
      expect(probabilityOfDamageAtLeast(calculation, 20)).toBe("30.07");
      expect(probabilityOfDamageAtLeast(calculation, 30)).toBe("0.00");
    });

    it("チャージした攻撃は回避されず、回避率が0になる", () => {
      const calculation = calculate({ charge: 3 });

      expect(resultPanelOf(calculation)).toEqual({
        hitDamage: [34, 61],
        guardedDamage: [4, 7],
        expectedHitDamage: 42,
        hitRate: "82.00",
        effectiveGuardRate: "18.00",
        guardRate: 18,
        dodgeRate: 0
      });
      expect(probabilityOfDamageAtLeast(calculation, 0)).toBe("100.00");
      expect(probabilityOfDamageAtLeast(calculation, 60)).toBe("1.71");
    });

    it("反撃ではチャージが効かないので、チャージがあっても回避される", () => {
      const calculation = calculate({ isCounter: true, charge: 5 });

      expect(calculation.dodgeRate).toBe(12);
      expect(probabilityOfDamageAtLeast(calculation, 20)).toBe("24.05");
    });

    it("防御率・回避率は、防御側のLvが攻撃側より高いほど上がる", () => {
      const calculation = calculate({ lv: 1 }, { lv: 99 });

      expect(resultPanelOf(calculation)).toMatchObject({
        hitRate: "12.87",
        effectiveGuardRate: "26.13",
        guardRate: 67,
        dodgeRate: 61
      });
      expect(probabilityOfDamageAtLeast(calculation, 0)).toBe("39.00");
      expect(probabilityOfDamageAtLeast(calculation, 20)).toBe("5.36");
    });

    it("防御率・回避率は100%を超えず、そのときヒット率は0%になる", () => {
      const calculation = calculate({ lv: 1 }, { lv: 1000 });

      expect(resultPanelOf(calculation)).toMatchObject({
        hitRate: "0.00",
        effectiveGuardRate: "0.00",
        guardRate: 100,
        dodgeRate: 100
      });
      expect(probabilityOfDamageAtLeast(calculation, 0)).toBe("0.00");
    });

    it("防御率・回避率は0%を下回らない", () => {
      const calculation = calculate({ lv: 1000 }, { lv: 1 });

      expect(resultPanelOf(calculation)).toMatchObject({
        hitRate: "100.00",
        effectiveGuardRate: "0.00",
        guardRate: 0,
        dodgeRate: 0
      });
      expect(probabilityOfDamageAtLeast(calculation, 20)).toBe("41.67");
    });

    it("ユニットが見つからないときは、ダメージと期待値がすべて0になる", () => {
      // 画面ではユニットを一覧から選ぶため起きないが、保存データのユニット名が一覧から消えたときに通る
      const calculation = calculate({}, { unitName: "存在しないユニット" });

      expect(resultPanelOf(calculation)).toMatchObject({
        hitDamage: [0, 0],
        guardedDamage: [0, 0],
        expectedHitDamage: 0
      });
      expect(
        calculation.comboPatterns.flatMap(pattern => pattern.damages)
      ).toEqual(new Array(48).fill(0));
    });
  });

  describe("攻撃側の攻撃力", () => {
    it("攻撃側・防御側ともに初期入力(アーク)のとき、パターン1は16〜22、パターン2は21〜28になる", () => {
      expect(patternsOf(calculate(), 1, 2)).toEqual({
        1: [16, 17, 18, 19, 21, 22],
        2: [21, 23, 24, 25, 27, 28]
      });
    });

    it("攻撃力上昇・武器ATT・他装備ATTがあると、その分だけ攻撃力が上がる", () => {
      const calculation = calculate({
        attackBuff: 1,
        weaponAttack: 30,
        equipmentAttack: 10
      });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [108, 111, 115, 118, 122, 125],
        2: [113, 117, 121, 124, 128, 132]
      });
    });

    it("攻撃力低下・ヘモジー・毒が重なると、攻撃力が下がる", () => {
      const calculation = calculate({
        attackBuff: 2,
        debuff: 1,
        isPoison: true
      });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [6, 7, 7, 8, 9, 9],
        2: [8, 9, 9, 10, 11, 11]
      });
    });

    it("ウィークエネミーを受けると、基本攻撃力内部値ではなくLvから求めた攻撃力になる", () => {
      const calculation = calculate({ isWeakEnemy: true });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [5, 5, 6, 6, 7, 7],
        2: [6, 7, 8, 8, 9, 9]
      });
    });

    it("武器非装備のときは、武器ATTが無視され他装備ATTだけが加わる", () => {
      const calculation = calculate({
        isNoWeapon: true,
        weaponAttack: 30,
        equipmentAttack: 10
      });

      expect(patternsOf(calculation, 1)).toEqual({
        1: [36, 38, 39, 41, 43, 44]
      });
    });
  });

  describe("防御側の防御力", () => {
    it("攻撃側が武器ATT30で防御側が初期入力のとき、パターン1は76〜89になる", () => {
      expect(patternsOf(calculate(armedAttackSide), 1, 2)).toEqual({
        1: [76, 79, 81, 84, 87, 89],
        2: [81, 84, 87, 90, 93, 96]
      });
    });

    it("防御力上昇・防具1DEF・防具2DEF・他装備DEFがあると、その分だけ防御力が上がる", () => {
      const calculation = calculate(armedAttackSide, {
        defenseBuff: 1,
        armorDefense1: 10,
        armorDefense2: 5,
        equipmentDefense: 2
      });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [42, 45, 47, 50, 53, 55],
        2: [47, 50, 53, 56, 59, 62]
      });
    });

    it("防御力低下・石化・毒が重なると、石化で上がった防御力が低下と毒で下がる", () => {
      const calculation = calculate(armedAttackSide, {
        defenseBuff: 2,
        debuff: 2,
        isPoison: true
      });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [78, 81, 83, 86, 89, 91],
        2: [83, 86, 89, 92, 95, 98]
      });
    });

    it("ヘモジーを受けると、防御力が下がる", () => {
      const calculation = calculate(armedAttackSide, { debuff: 1 });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [84, 87, 89, 92, 95, 97],
        2: [90, 93, 96, 99, 102, 105]
      });
    });

    it("ウィークエネミーを受けると、基本防御力内部値ではなくLvから求めた防御力になる", () => {
      const calculation = calculate(armedAttackSide, { isWeakEnemy: true });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [97, 100, 102, 105, 108, 110],
        2: [102, 105, 108, 111, 114, 117]
      });
    });

    it("防具非装備のときは、防具1DEF・防具2DEFが無視され他装備DEFだけが加わる", () => {
      const calculation = calculate(armedAttackSide, {
        isNoArmor: true,
        armorDefense1: 10,
        armorDefense2: 5,
        equipmentDefense: 2
      });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [73, 76, 78, 81, 84, 86],
        2: [78, 81, 84, 87, 90, 93]
      });
    });

    it("防具を装備できない防御側(エレメンタル)では、防具1DEF・防具2DEFが無視される", () => {
      const elemental = { unitName: "エレメンタル" };
      const withArmor = calculate(armedAttackSide, {
        ...elemental,
        armorDefense1: 10,
        armorDefense2: 5
      });
      const withoutArmor = calculate(armedAttackSide, elemental);

      expect(patternsOf(withArmor, 1, 2)).toEqual({
        1: [84, 87, 89, 92, 95, 97],
        2: [90, 93, 96, 99, 102, 105]
      });
      expect(patternsOf(withoutArmor, 1, 2)).toEqual(
        patternsOf(withArmor, 1, 2)
      );
    });
  });

  describe("追加ダメージ", () => {
    it("防御側が瀕死のときは、防御力を1.25倍して追加ダメージを求める", () => {
      const calculation = calculate(armedAttackSide, { isDying: true });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [67, 70, 72, 75, 78, 80],
        2: [73, 76, 79, 82, 85, 88]
      });
    });

    it("属性弱点のときは、追加ダメージが1.25倍になる", () => {
      const calculation = calculate(
        { ...armedAttackSide, weaponElement: EARTH },
        { isWeakElement: true }
      );

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [88, 91, 93, 96, 99, 101],
        2: [94, 97, 100, 103, 106, 109]
      });
    });

    it("攻撃属性が無属性で弱点のスイッチが画面に出ないときは、入力済みの属性弱点が効かない", () => {
      const calculation = calculate(armedAttackSide, { isWeakElement: true });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [76, 79, 81, 84, 87, 89],
        2: [81, 84, 87, 90, 93, 96]
      });
    });

    it("飛行敵ダメ増の武器で飛行ユニット以外を攻撃するときは、弱点のスイッチが画面に出ず、入力済みの属性弱点が効かない", () => {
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

    it("飛行敵ダメ増の武器で飛行ユニットを攻撃すると、属性弱点と同じく追加ダメージが1.25倍になる", () => {
      const stoneFly = { unitName: "ストーンフライ" };
      const withBonus = calculate(
        { ...armedAttackSide, isBonusToFlyable: true },
        stoneFly
      );
      const withoutBonus = calculate(armedAttackSide, stoneFly);

      expect(patternsOf(withBonus, 1, 2)).toEqual({
        1: [85, 88, 90, 93, 96, 98],
        2: [91, 94, 97, 100, 103, 106]
      });
      expect(patternsOf(withoutBonus, 1, 2)).toEqual({
        1: [74, 77, 79, 82, 85, 87],
        2: [79, 82, 85, 88, 91, 94]
      });
    });

    it("武器非装備のときは、飛行敵ダメ増が効かない", () => {
      // 武器非装備では武器ATTが無視されるため、追加ダメージが出るよう他装備ATTで攻撃力を上げる
      const stoneFly = { unitName: "ストーンフライ" };
      const unarmedAttackSide = { equipmentAttack: 30, isNoWeapon: true };
      const withBonus = calculate(
        { ...unarmedAttackSide, isBonusToFlyable: true },
        stoneFly
      );
      const withoutBonus = calculate(unarmedAttackSide, stoneFly);

      expect(patternsOf(withBonus, 1)).toEqual({
        1: [74, 77, 79, 82, 85, 87]
      });
      expect(patternsOf(withoutBonus, 1)).toEqual(patternsOf(withBonus, 1));
    });

    it("防御力が攻撃力を上回るときは、追加ダメージが0になり基本ダメージだけが残る", () => {
      const calculation = calculate(armedAttackSide, { baseDefense: 2000 });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [28, 31, 33, 36, 39, 41],
        2: [29, 32, 35, 38, 41, 44]
      });
    });
  });

  describe("状態による補正", () => {
    it("属性耐性のときは、ダメージが0.8倍になる", () => {
      const calculation = calculate(
        { weaponElement: EARTH },
        { isResistElement: true }
      );

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [13, 13, 14, 15, 17, 17],
        2: [17, 18, 19, 20, 21, 22]
      });
    });

    it("攻撃属性が無属性のときは、入力済みの属性耐性が効かない", () => {
      const calculation = calculate({}, { isResistElement: true });

      expect(patternsOf(calculation, 1, 2)).toEqual(
        patternsOf(calculate(), 1, 2)
      );
    });

    it("飛行敵ダメ増で耐性のスイッチが画面に出ないときは、入力済みの属性耐性が効かない", () => {
      const bonusAttackSide = { weaponElement: FIRE, isBonusToFlyable: true };
      const calculation = calculate(bonusAttackSide, { isResistElement: true });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [16, 17, 18, 19, 21, 22],
        2: [21, 23, 24, 25, 27, 28]
      });
    });

    it("攻撃属性が防御側(トッシュ)の属性(火)と同じときは、入力しなくても属性耐性が効く", () => {
      const calculation = calculate({ weaponElement: FIRE }, toshDefenseSide);

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [7, 8, 8, 9, 9, 10],
        2: [9, 10, 11, 11, 12, 12]
      });
    });

    it("防御側(トッシュ)の正面から攻撃すると、トッシュの正面のダメージ倍率(0.5倍)がかかる", () => {
      const calculation = calculate({ direction: 0 }, toshDefenseSide);

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [9, 10, 10, 11, 12, 12],
        2: [12, 13, 13, 14, 15, 15]
      });
    });

    it("防御側(トッシュ)の左右から攻撃すると、トッシュの左右のダメージ倍率(1倍)がかかる", () => {
      const calculation = calculate({ direction: 1 }, toshDefenseSide);

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [18, 19, 20, 21, 23, 24],
        2: [23, 25, 26, 27, 29, 30]
      });
    });

    it("防御側(トッシュ)の背後から攻撃すると、トッシュの背後のダメージ倍率(1.5倍)がかかる", () => {
      const calculation = calculate({ direction: 2 }, toshDefenseSide);

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [26, 28, 29, 31, 34, 35],
        2: [34, 37, 38, 40, 43, 44]
      });
    });

    it("チャージがあると、チャージ回数に応じた倍率がかかる", () => {
      expect(patternsOf(calculate({ charge: 3 }), 1, 2)).toEqual({
        1: [34, 37, 39, 41, 46, 48],
        2: [46, 50, 52, 55, 59, 61]
      });
    });

    it("防御側に対応するスレイヤーを装備していると、ダメージが1.5倍になる", () => {
      const calculation = calculate({ equipmentSlayer: ARC_SLAYER_OR_GUARD });

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [23, 25, 26, 28, 31, 32],
        2: [31, 34, 35, 37, 40, 41]
      });
    });

    it("武器非装備のときは、スレイヤーが効かない", () => {
      const calculation = calculate({
        equipmentSlayer: ARC_SLAYER_OR_GUARD,
        isNoWeapon: true
      });

      expect(patternsOf(calculation, 1)).toEqual({
        1: [16, 17, 18, 19, 21, 22]
      });
    });

    it("攻撃側に対応するガードを防御側が装備していると、ダメージが0.5倍になる", () => {
      const calculation = calculate(
        {},
        { equipmentGuard: ARC_SLAYER_OR_GUARD }
      );

      expect(patternsOf(calculation, 1, 2)).toEqual({
        1: [9, 9, 10, 10, 11, 12],
        2: [11, 12, 13, 13, 14, 15]
      });
    });

    it("防具非装備のときは、ガードが効かない", () => {
      const calculation = calculate(
        {},
        { equipmentGuard: ARC_SLAYER_OR_GUARD, isNoArmor: true }
      );

      expect(patternsOf(calculation, 1, 2)).toEqual(
        patternsOf(calculate(), 1, 2)
      );
    });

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

    it("反撃のときは、チャージが無視される", () => {
      const calculation = calculate({
        isCounter: true,
        charge: 5,
        counterLv: 2
      });

      expect(patternsOf(calculation, 1)).toEqual({
        1: [16, 17, 18, 19, 21, 22]
      });
    });
  });

  describe("コンボパターン", () => {
    it("熟練Lv1では、パターン1・2が87.5%・12.5%で発生する", () => {
      const calculation = calculate();

      expect(
        calculation.comboPatterns.map(pattern => pattern.probability)
      ).toEqual([87.5, 12.5, 0, 0, 0, 0, 0, 0]);
      expect(possiblePatternNumbersOf(calculation)).toEqual([1, 2]);
    });

    it("クリティカルで発生するパターン8は、基本攻撃力内部値の7/8が攻撃力に上乗せされる", () => {
      const calculation = calculate({ isCritical: true });

      expect(patternsOf(calculation, 1, 2, 8)).toEqual({
        1: [16, 17, 18, 19, 21, 22],
        2: [21, 23, 24, 25, 27, 28],
        8: [59, 61, 63, 65, 68, 70]
      });
    });

    it("熟練Lv15で発生するパターン3・4は、基本攻撃力内部値の2/8・3/8が攻撃力に上乗せされる", () => {
      const calculation = calculate({ weaponSkillLv: 15 });

      expect(patternsOf(calculation, 3, 4, 8)).toEqual({
        3: [28, 29, 31, 32, 34, 35],
        4: [34, 36, 38, 39, 41, 43],
        8: [59, 61, 63, 65, 68, 70]
      });
    });

    it("熟練Lv15でクリティカルのときは、パターン8の発生率が上がり、ほかのパターンが84%に縮む", () => {
      const calculation = calculate({ isCritical: true, weaponSkillLv: 15 });

      expect(
        calculation.comboPatterns.map(pattern => pattern.probability.toFixed(2))
      ).toEqual([
        "0.00",
        "0.00",
        "31.50",
        "42.00",
        "0.00",
        "0.00",
        "0.00",
        "26.50"
      ]);
      expect(possiblePatternNumbersOf(calculation)).toEqual([3, 4, 8]);
      expect(resultPanelOf(calculation)).toMatchObject({
        hitDamage: [28, 70],
        guardedDamage: [3, 7],
        expectedHitDamage: 43
      });
      expect(probabilityOfDamageAtLeast(calculation, 30)).toBe("64.58");
      expect(probabilityOfDamageAtLeast(calculation, 60)).toBe("15.94");
    });

    it("熟練Lv1でクリティカルのときは、パターン8の発生率が0%でも表に出る", () => {
      // 画面で攻撃側の Lv を 60 にしてからクリティカルをオンにしたときの入力
      const calculation = calculate({
        lv: 60,
        baseAttack: 149,
        isCritical: true
      });

      expect(
        calculation.comboPatterns.map(pattern => pattern.probability.toFixed(2))
      ).toEqual([
        "73.50",
        "10.50",
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        "16.00"
      ]);
      expect(possiblePatternNumbersOf(calculation)).toEqual([1, 2, 8]);
      expect(resultPanelOf(calculation)).toEqual({
        hitDamage: [26, 92],
        guardedDamage: [3, 10],
        expectedHitDamage: 39,
        hitRate: "82.72",
        effectiveGuardRate: "11.28",
        guardRate: 12,
        dodgeRate: 6
      });
      expect(probabilityOfDamageAtLeast(calculation, 30)).toBe("52.32");
    });

    it("クリティカルで防御側が瀕死のときは、どのパターンも追加ダメージが減る", () => {
      const calculation = calculate(
        { lv: 60, baseAttack: 149, isCritical: true },
        { isDying: true }
      );

      expect(patternsOf(calculation, 1, 2, 8)).toEqual({
        1: [17, 19, 20, 22, 23, 25],
        2: [25, 27, 29, 30, 32, 34],
        8: [69, 72, 75, 78, 81, 83]
      });
      expect(resultPanelOf(calculation)).toMatchObject({
        hitDamage: [17, 83],
        guardedDamage: [2, 9],
        expectedHitDamage: 30
      });
      expect(probabilityOfDamageAtLeast(calculation, 3)).toBe("89.85");
    });

    it("武器非装備のときは、熟練Lvが0として扱われ、クリティカルでもパターン8が出ない", () => {
      const calculation = calculate({
        isNoWeapon: true,
        isCritical: true,
        weaponSkillLv: 15
      });

      expect(
        calculation.comboPatterns.map(pattern => pattern.probability)
      ).toEqual([100, 0, 0, 0, 0, 0, 0, 0]);
      expect(possiblePatternNumbersOf(calculation)).toEqual([1]);
      expect(resultPanelOf(calculation)).toMatchObject({
        hitDamage: [16, 22],
        expectedHitDamage: 18
      });
    });

    it("32767を超えるダメージは、65536を引いた負の値になる", () => {
      const calculation = calculate(
        {
          baseAttack: 2499,
          weaponElement: WATER,
          equipmentSlayer: TOSH_SLAYER_OR_GUARD,
          charge: 7,
          direction: 2,
          weaponSkillLv: 15
        },
        { ...toshDefenseSide, baseDefense: 1, isWeakElement: true }
      );

      expect(patternsOf(calculation, 3, 4, 8)).toEqual({
        3: [20008, 20422, 20845, 21259, 21691, 22114],
        4: [22006, 22465, 22933, 23392, 23869, 24328],
        8: [30025, 30655, 31294, 31924, 32545, -32352]
      });
    });
  });

  describe("反撃", () => {
    // 画面で攻撃側の Lv を変えてから反撃をオンにしたときの入力（反撃Lv・基本攻撃力内部値は Lv に連動して入る）
    it("反撃Lv1では、パターン1だけが発生する", () => {
      const calculation = calculate({
        lv: 22,
        baseAttack: 73,
        counterLv: 1,
        isCounter: true
      });

      expect(
        calculation.comboPatterns.map(pattern => pattern.probability)
      ).toEqual([100, 0, 0, 0, 0, 0, 0, 0]);
      expect(resultPanelOf(calculation)).toEqual({
        hitDamage: [8, 11],
        guardedDamage: [1, 2],
        expectedHitDamage: 9,
        hitRate: "53.20",
        effectiveGuardRate: "22.80",
        guardRate: 30,
        dodgeRate: 24
      });
      expect(probabilityOfDamageAtLeast(calculation, 3)).toBe("53.20");
    });

    it("Lv23(反撃Lv2)では、Lv22より基本攻撃力内部値が上がった分だけダメージが上がる", () => {
      const calculation = calculate({
        lv: 23,
        baseAttack: 75,
        counterLv: 2,
        isCounter: true
      });

      expect(resultPanelOf(calculation)).toMatchObject({
        hitDamage: [8, 12],
        expectedHitDamage: 10
      });
    });

    it("反撃Lv3でも熟練Lv1では、パターン1だけが発生する", () => {
      const calculation = calculate({
        lv: 80,
        baseAttack: 189,
        counterLv: 3,
        isCounter: true
      });

      expect(possiblePatternNumbersOf(calculation)).toEqual([1]);
      expect(resultPanelOf(calculation)).toEqual({
        hitDamage: [42, 52],
        guardedDamage: [5, 6],
        expectedHitDamage: 47,
        hitRate: "98.00",
        effectiveGuardRate: "2.00",
        guardRate: 2,
        dodgeRate: 0
      });
      expect(probabilityOfDamageAtLeast(calculation, 20)).toBe("98.00");
    });

    it("熟練Lv15の反撃では、反撃Lvによって発生するパターンが変わる", () => {
      const counterLv2 = calculate({
        isCounter: true,
        counterLv: 2,
        weaponSkillLv: 15
      });
      const counterLv3 = calculate({
        isCounter: true,
        counterLv: 3,
        weaponSkillLv: 15
      });

      expect(
        counterLv2.comboPatterns.map(pattern => pattern.probability)
      ).toEqual([87.5, 12.5, 0, 0, 0, 0, 0, 0]);
      expect(resultPanelOf(counterLv2)).toMatchObject({
        hitDamage: [16, 28],
        expectedHitDamage: 19
      });
      expect(
        counterLv3.comboPatterns.map(pattern => pattern.probability)
      ).toEqual([0, 87.5, 0, 12.5, 0, 0, 0, 0]);
      expect(patternsOf(counterLv3, 2, 4)).toEqual({
        2: [21, 23, 24, 25, 27, 28],
        4: [34, 36, 38, 39, 41, 43]
      });
      expect(resultPanelOf(counterLv3)).toMatchObject({
        hitDamage: [21, 43],
        guardedDamage: [3, 5],
        expectedHitDamage: 26
      });
      expect(probabilityOfDamageAtLeast(counterLv3, 30)).toBe("9.02");
    });

    it("反撃のときは、クリティカルが効かずパターン8が出ない", () => {
      const counterSide = { isCounter: true, counterLv: 3, weaponSkillLv: 15 };
      const withCritical = calculate({ ...counterSide, isCritical: true });

      expect(possiblePatternNumbersOf(withCritical)).toEqual([2, 4]);
      expect(
        withCritical.comboPatterns.map(pattern => pattern.probability)
      ).toEqual(
        calculate(counterSide).comboPatterns.map(pattern => pattern.probability)
      );
      expect(resultPanelOf(withCritical)).toMatchObject({
        hitDamage: [21, 43],
        expectedHitDamage: 26
      });
    });
  });
});

describe("属性のスイッチの表示", () => {
  it("攻撃属性が無属性のときは、属性弱点・属性耐性のどちらのスイッチも出ない", () => {
    expect(resolveNormalAttackElementToggles(...sidesOf())).toEqual({
      attackElement: "無",
      canToggleWeakElement: false,
      canToggleResistElement: false
    });
  });

  it("武器属性を火にすると、火属性弱点・火属性耐性のスイッチが出る", () => {
    expect(
      resolveNormalAttackElementToggles(...sidesOf({ weaponElement: FIRE }))
    ).toEqual({
      attackElement: "火",
      canToggleWeakElement: true,
      canToggleResistElement: true
    });
  });

  it("攻撃属性が防御側(トッシュ)の属性と同じときは、属性耐性のスイッチが出ない", () => {
    expect(
      resolveNormalAttackElementToggles(
        ...sidesOf({ weaponElement: FIRE }, toshDefenseSide)
      )
    ).toEqual({
      attackElement: "火",
      canToggleWeakElement: true,
      canToggleResistElement: false
    });
  });

  it("飛行敵ダメ増の武器のときは、どちらのスイッチも出ない", () => {
    expect(
      resolveNormalAttackElementToggles(
        ...sidesOf({ weaponElement: FIRE, isBonusToFlyable: true })
      )
    ).toMatchObject({
      canToggleWeakElement: false,
      canToggleResistElement: false
    });
  });

  it("武器非装備のときは、武器属性と飛行敵ダメ増を無視し、攻撃側ユニット(トッシュ)の属性でスイッチを出す", () => {
    expect(
      resolveNormalAttackElementToggles(
        ...sidesOf({
          unitName: "トッシュ",
          isNoWeapon: true,
          isBonusToFlyable: true,
          weaponElement: EARTH
        })
      )
    ).toEqual({
      attackElement: "火",
      canToggleWeakElement: true,
      canToggleResistElement: true
    });
  });
});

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

  // 他装備ATT は武器非装備でも効くため、どの組でも追加ダメージが出る。追加ダメージが無いと、
  // スイッチが出ていても属性弱点の入力が結果を変えず、表示と計算の食い違いを見逃す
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
