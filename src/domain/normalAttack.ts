import type {
  AppearingEnemy,
  ClassData,
  StateCheckboxInterface,
  UnitData
} from "@/types";
import type { NormalAttackStateUnitData } from "@/types/NormalAttack/State";
import { isArmorWorn } from "./armor";
import {
  isResistElementApplied,
  isWeakElementSwitchedOn,
  type ElementToggles
} from "./element";
import * as formOptions from "./formOptions";
import { findClass, findUnit } from "./masterData";
import { isGuardApplied, isSlayerApplied } from "./slayerAndGuard";
import {
  calcAttack,
  calcBasicAttack,
  calcBasicDefense,
  calcDefense
} from "./parameter";
import {
  applyInitialLv,
  applyLv,
  findClassOfUnit,
  recalculateBaseAttackAndDefense,
  type LinkedSide
} from "./linkedInput";

// チャージ補正
const chargePowList = [
  1, 1.75, 2, 2.25, 2.5, 4, 4.5, 6, 4.5, 4.563, 5.25, 2.063, 2.063, 0, 0.125, 0
];

// 熟練Lvパターン
const skillPattern = [
  [100, 0, 0, 0, 0, 0, 0, 0],
  [87.5, 12.5, 0, 0, 0, 0, 0, 0],
  [75, 12.5, 6.25, 0, 6.25, 0, 0, 0],
  [62.5, 12.5, 12.5, 0, 12.5, 0, 0, 0],
  [62.5, 12.5, 12.5, 0, 12.5, 0, 0, 0],
  [12.5, 62.5, 12.5, 0, 6.25, 6.25, 0, 0],
  [12.5, 62.5, 12.5, 0, 6.25, 6.25, 0, 0],
  [12.5, 62.5, 12.5, 0, 0, 12.5, 0, 0],
  [0, 62.5, 12.5, 12.5, 0, 12.5, 0, 0],
  [0, 12.5, 62.5, 12.5, 0, 6.25, 6.25, 0],
  [0, 12.5, 62.5, 12.5, 0, 6.25, 6.25, 0],
  [0, 12.5, 62.5, 12.5, 0, 0, 12.5, 0],
  [0, 12.5, 62.5, 12.5, 0, 0, 12.5, 0],
  [0, 12.5, 62.5, 12.5, 0, 0, 6.25, 6.25],
  [0, 12.5, 62.5, 12.5, 0, 0, 6.25, 6.25],
  [0, 0, 37.5, 50, 0, 0, 0, 12.5]
];

// 反撃時の熟練Lvパターン
const counterSkillPattern = [
  // 反撃Lv0
  [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0]
  ],
  // 反撃Lv1
  [
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0]
  ],
  // 反撃Lv2
  [
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [93.75, 6.25, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0],
    [87.5, 12.5, 0, 0, 0, 0, 0, 0]
  ],
  // 反撃Lv3
  [
    [100, 0, 0, 0, 0, 0, 0, 0],
    [100, 0, 0, 0, 0, 0, 0, 0],
    [87.5, 6.25, 6.25, 0, 0, 0, 0, 0],
    [75, 12.5, 12.5, 0, 0, 0, 0, 0],
    [75, 12.5, 12.5, 0, 0, 0, 0, 0],
    [75, 12.5, 12.5, 0, 0, 0, 0, 0],
    [75, 12.5, 12.5, 0, 0, 0, 0, 0],
    [75, 12.5, 12.5, 0, 0, 0, 0, 0],
    [62.5, 25, 12.5, 0, 0, 0, 0, 0],
    [12.5, 75, 6.25, 6.25, 0, 0, 0, 0],
    [12.5, 75, 6.25, 6.25, 0, 0, 0, 0],
    [12.5, 75, 0, 12.5, 0, 0, 0, 0],
    [12.5, 75, 0, 12.5, 0, 0, 0, 0],
    [12.5, 75, 0, 12.5, 0, 0, 0, 0],
    [12.5, 75, 0, 12.5, 0, 0, 0, 0],
    [0, 87.5, 0, 12.5, 0, 0, 0, 0]
  ]
];

/**
 * 初期化ダメージ配列を取得
 * @return {number[][]} ダメージ配列
 */
const initDamageResult = (): number[][] => {
  const result = new Array(8);
  for (let i = 0; i < 8; i++) {
    result[i] = new Array<number>(6).fill(0);
  }
  return result;
};

/**
 * 基本ダメージを計算
 * @param {number} attack 最終攻撃力
 * @param {number} baseAttack 基本攻撃力内部値
 * @return {number[][]} 計算結果(number[i][j],iがコンボパターン,jが乱数部分)
 */
const calcBasicDamage = (attack: number, baseAttack: number): number[][] => {
  const damageResult = initDamageResult();

  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 6; j++) {
      damageResult[i][j] = Math.floor(
        (1 + 0.1 * j) *
          10 *
          0.01 *
          (attack + Math.floor(0.125 * baseAttack * i))
      );
    }
  }
  return damageResult;
};

/**
 * 防御力を考慮したダメージを計算し追加
 * @param {number[][]} damageList ダメージ配列
 * @param {number} attack 最終攻撃力
 * @param {number} baseAttack 基本攻撃力内部値
 * @param {number} defense 最終防御力
 * @param {boolean} isDying 瀕死
 * @param {boolean} isWeakElement 属性弱点
 * @return {number[][]} 計算結果(number[i][j],iがコンボパターン,jが乱数部分)
 */
const calcAddDamage = (
  damageList: number[][],
  attack: number,
  baseAttack: number,
  defense: number,
  isDying: boolean,
  isWeakElement: boolean
): number[][] => {
  const damageResult = initDamageResult();
  const dyingPow = isDying ? 1.25 : 1;
  const weakElementPow = isWeakElement ? 1.25 : 1;
  for (let i = 0; i < 8; i++) {
    let addDamage = Math.floor(
      3 *
        0.1 *
        (Math.floor(0.125 * baseAttack * i) +
          attack -
          Math.floor(defense * dyingPow))
    );
    if (addDamage < 0) {
      addDamage = 0;
    }
    addDamage = Math.floor(addDamage * weakElementPow);
    for (let j = 0; j < 6; j++) {
      //基本ダメージに追加ダメージを加算する
      damageResult[i][j] = damageList[i][j] + addDamage;
    }
  }
  return damageResult;
};

/**
 * 各種条件を考慮したダメージを計算し反映
 * @param {number[][]} damageList ダメージ配列
 * @param {boolean} isResistElement 属性耐性
 * @param {number} directionPow 方向補正
 * @param {number} charge チャージ
 * @param {boolean} isSlayer スレイヤー装備補正
 * @param {boolean} isGuard ガード装備補正
 * @param {boolean} isCounter 反撃か否か
 * @return {number[][]} 計算結果(number[i][j],iがコンボパターン,jが乱数部分)
 */
const calcConditionDamage = (
  damageList: number[][],
  isResistElement: boolean,
  directionPow: number,
  charge: number,
  isSlayer: boolean,
  isGuard: boolean,
  isCounter: boolean
): number[][] => {
  const damageResult = initDamageResult();
  const resistElementPow = isResistElement ? 0.8 : 1;
  const slayerPow = isSlayer ? 1.5 : 1;
  const guardPow = isGuard ? 0.5 : 1;
  const chargePow = isCounter ? 1 : chargePowList[charge];

  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 6; j++) {
      damageResult[i][j] =
        Math.ceil(
          Math.floor(
            Math.floor(
              Math.floor(
                Math.floor(damageList[i][j] * resistElementPow) * directionPow
              ) * chargePow
            ) * slayerPow
          ) * guardPow
        ) + 1;
      if (damageResult[i][j] > 32767) {
        damageResult[i][j] = damageResult[i][j] - 65536;
      }
    }
  }
  return damageResult;
};

/**
 * 熟練Lvパターンの発生率を計算
 * @param {number} skillLv 熟練Lv
 * @param {number} index 元の値
 * @param {boolean} isCritical クリティカル装備の有無
 * @param {boolean} isCounter 反撃か否か
 * @param {boolean} counterLv 反撃Lv
 * @return {number} 計算結果
 */
const skillPatternProbability = (
  skillLv: number,
  index: number,
  isCritical: boolean,
  isCounter: boolean,
  counterLv: number
): number => {
  if (isCounter) {
    return counterSkillPattern[counterLv][skillLv][index];
  }

  if (isCritical && index === 7) {
    return (
      (1 - (84 / 100) * ((100 - skillPattern[skillLv][index]) / 100)) * 100
    );
  }
  if (isCritical && index < 7) {
    return (84 / 100) * (skillPattern[skillLv][index] / 100) * 100;
  }
  return skillPattern[skillLv][index];
};

type NormalAttackSide = LinkedSide<
  NormalAttackStateUnitData,
  StateCheckboxInterface
>;

export const calculateCounterLv = (
  classData: ClassData,
  lv: number
): number => {
  if (classData.counterLv3 && lv >= classData.counterLv3) {
    return 3;
  }
  if (classData.counterLv2 && lv >= classData.counterLv2) {
    return 2;
  }
  if (classData.counterLv1 && lv >= classData.counterLv1) {
    return 1;
  }
  return 0;
};

const recalculateLinkedParameters = (
  side: NormalAttackSide
): NormalAttackStateUnitData => {
  const classData = findClassOfUnit(side.input.unitName);
  if (!classData) {
    return side.input;
  }
  return {
    ...recalculateBaseAttackAndDefense(side.input, side.checkbox, classData),
    counterLv: calculateCounterLv(classData, side.input.lv)
  };
};

export const selectNormalAttackUnit = (
  side: NormalAttackSide,
  unitName: string
): NormalAttackSide => {
  const withInitialLv = applyInitialLv({
    ...side,
    input: { ...side.input, unitName }
  });
  return {
    ...withInitialLv,
    input: recalculateLinkedParameters(withInitialLv)
  };
};

export const updateNormalAttackLv = (
  side: NormalAttackSide,
  lv: number
): NormalAttackStateUnitData =>
  recalculateLinkedParameters({ ...side, input: applyLv(side, lv) });

// 手でユニットと Lv を選んだときと同じ結果にするため、既存の 2 つの操作を組み合わせる。
// 出現敵は敵として現れた時点の Lv なので、味方のユニット（にせ者など）に対応づけたものでも
// 登場Lvの手入力を外し、登場Lv を Lv と同じ値にする。Lv 不明なら Lv はユニットを選んだときの初期値のまま
export const selectNormalAttackAppearingEnemy = (
  side: NormalAttackSide,
  appearingEnemy: AppearingEnemy
): NormalAttackSide => {
  const selected = selectNormalAttackUnit(side, appearingEnemy.unitName);
  const asEnemy = {
    ...selected,
    checkbox: { ...selected.checkbox, appearanceLv: false }
  };
  return {
    ...asEnemy,
    input: updateNormalAttackLv(asEnemy, appearingEnemy.lv ?? asEnemy.input.lv)
  };
};

export const updateNormalAttackAppearanceLv = (
  side: NormalAttackSide,
  appearanceLv: number
): NormalAttackStateUnitData =>
  recalculateLinkedParameters({
    ...side,
    input: { ...side.input, appearanceLv }
  });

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
  // 回避された分を除いた、実際に防御される率（％）
  effectiveGuardRate: number;
  guardRate: number;
  dodgeRate: number;
  calculateProbabilityOfDamageAtLeast: (threshold: number) => number;
}

// フォームのラベルに出す攻撃属性。ダメージ計算では飛行敵ダメ増でさらに置き換わるが、ラベルには出さない
const resolveDisplayedAttackElement = (
  attackSide: NormalAttackStateUnitData,
  attackUnit: UnitData | undefined
): string | null =>
  attackSide.weaponElement !== 0 && !attackSide.isNoWeapon
    ? formOptions.weaponElement[attackSide.weaponElement].name
    : (attackUnit?.element ?? null);

const isBonusToFlyableApplied = (
  attackSide: NormalAttackStateUnitData
): boolean => !attackSide.isNoWeapon && attackSide.isBonusToFlyable;

const resolveAttackElementForDamage = (
  attackSide: NormalAttackStateUnitData,
  attackUnit: UnitData
): string | null =>
  isBonusToFlyableApplied(attackSide)
    ? "飛行敵"
    : resolveDisplayedAttackElement(attackSide, attackUnit);

export const resolveNormalAttackElementToggles = (
  attackSide: NormalAttackStateUnitData,
  defenseSide: NormalAttackStateUnitData
): ElementToggles => {
  const attackElement = resolveDisplayedAttackElement(
    attackSide,
    findUnit(attackSide.unitName)
  );
  const canToggleWeakElement =
    attackElement !== "無" && !isBonusToFlyableApplied(attackSide);
  return {
    attackElement,
    canToggleWeakElement,
    canToggleResistElement:
      canToggleWeakElement &&
      attackElement !== findUnit(defenseSide.unitName)?.element
  };
};

const isWeakElementApplied = (
  attackSide: NormalAttackStateUnitData,
  defenseSide: NormalAttackStateUnitData,
  defenseUnit: UnitData,
  elementToggles: ElementToggles
): boolean =>
  (isBonusToFlyableApplied(attackSide) && defenseUnit.isFlyable) ||
  isWeakElementSwitchedOn(elementToggles, defenseSide);

const resolveDirectionScale = (
  direction: number,
  defenseUnit: UnitData
): number => {
  switch (direction) {
    case 0:
      return defenseUnit.frontDamageScale;
    case 1:
      return defenseUnit.sideDamageScale;
    case 2:
      return defenseUnit.backDamageScale;
    default:
      return 1;
  }
};

const calculateDamageTable = (
  attackSide: NormalAttackStateUnitData,
  defenseSide: NormalAttackStateUnitData
): number[][] => {
  const attackUnit = findUnit(attackSide.unitName);
  const attackClass = attackUnit && findClass(attackUnit.className);
  const defenseUnit = findUnit(defenseSide.unitName);
  const defenseClass = defenseUnit && findClass(defenseUnit.className);
  if (
    attackUnit === undefined ||
    attackClass === undefined ||
    defenseUnit === undefined ||
    defenseClass === undefined
  ) {
    return initDamageResult();
  }

  const attack = calcAttack(
    calcBasicAttack(attackSide, attackUnit, attackClass),
    attackSide
  );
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
};

const buildComboPatterns = (
  attackSide: NormalAttackStateUnitData,
  damageTable: number[][]
): ComboPattern[] => {
  const skillLv = attackSide.isNoWeapon ? 0 : attackSide.weaponSkillLv;
  const isCritical = attackSide.isCritical && !attackSide.isNoWeapon;
  const patternTable = attackSide.isCounter
    ? counterSkillPattern[attackSide.counterLv]
    : skillPattern;
  return damageTable.map((damages, index) => ({
    damages,
    probability: skillPatternProbability(
      skillLv,
      index,
      isCritical,
      attackSide.isCounter,
      attackSide.counterLv
    ),
    isPossible:
      (isCritical && index === 7 && !attackSide.isCounter) ||
      patternTable[skillLv][index] > 0
  }));
};

const calculateLvAdjustedRate = (
  basicRate: number,
  defenseLv: number,
  attackLv: number
): number => {
  if (basicRate === 0) {
    return 0;
  }
  const rate =
    Math.floor((basicRate * 100) / 16) + Math.trunc((defenseLv - attackLv) / 2);
  if (rate > 100) {
    return 100;
  }
  if (rate < 0) {
    return 0;
  }
  return rate;
};

export const calculateNormalAttack = (
  attackSide: NormalAttackStateUnitData,
  defenseSide: NormalAttackStateUnitData
): NormalAttackCalculation => {
  const comboPatterns = buildComboPatterns(
    attackSide,
    calculateDamageTable(attackSide, defenseSide)
  );
  const possibleDamages = comboPatterns
    .filter(pattern => pattern.isPossible)
    .flatMap(pattern => pattern.damages);
  const minHitDamage =
    possibleDamages.length === 0 ? 0 : Math.min(...possibleDamages);
  const maxHitDamage = Math.max(0, ...possibleDamages);

  const defenseUnit = findUnit(defenseSide.unitName);
  const guardRate = defenseUnit
    ? calculateLvAdjustedRate(
        defenseUnit.basicGuard,
        defenseSide.lv,
        attackSide.lv
      )
    : 0;
  // 反撃を除くのは、反撃ではチャージの倍率も掛からない（calcConditionDamage）のと揃えるため
  const isDodgeImpossible = attackSide.charge > 0 && !attackSide.isCounter;
  const dodgeRate =
    defenseUnit && !isDodgeImpossible
      ? calculateLvAdjustedRate(
          defenseUnit.basicDodge,
          defenseSide.lv,
          attackSide.lv
        )
      : 0;
  const hitRate = 100 * ((100 - dodgeRate) / 100) * ((100 - guardRate) / 100);
  const effectiveGuardRate =
    100 * ((100 - dodgeRate) / 100) * (guardRate / 100);

  let expectedHitDamage = 0;
  comboPatterns.forEach(pattern => {
    expectedHitDamage +=
      ((pattern.damages.reduce((sum, damage) => sum + damage) / 6) *
        pattern.probability) /
      100;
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
          probability +=
            threshold <= damage ? (patternRatio / 6) * hitRatio : 0;
          probability +=
            threshold <= Math.ceil(damage * 0.1)
              ? (patternRatio / 6) * guardRatio
              : 0;
        });
      });
      return probability * 100;
    }
  };
};
