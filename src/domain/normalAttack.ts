import type { ClassData, StateCheckboxInterface } from "@/types";
import type { NormalAttackStateUnitData } from "@/types/NormalAttack/State";
import {
  applyInitialLv,
  applyLv,
  findClassOfUnit,
  recalculateBaseAttackAndDefense,
  type LinkedSide
} from "./linkedInput";

// チャージ補正
export const chargePowList = [
  1,
  1.75,
  2,
  2.25,
  2.5,
  4,
  4.5,
  6,
  4.5,
  4.563,
  5.25,
  2.063,
  2.063,
  0,
  0.125,
  0
];

// 熟練Lvパターン
export const skillPattern = [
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
export const counterSkillPattern = [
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
export const initDamageResult = (): number[][] => {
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
export const calcBasicDamage = (
  attack: number,
  baseAttack: number
): number[][] => {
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
export const calcAddDamage = (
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
export const calcConditionDamage = (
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
export const skillPatternProbability = (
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

export const updateNormalAttackAppearanceLv = (
  side: NormalAttackSide,
  appearanceLv: number
): NormalAttackStateUnitData =>
  recalculateLinkedParameters({
    ...side,
    input: { ...side.input, appearanceLv }
  });
