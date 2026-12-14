import type {
  AbilityAttackStateUnitData,
  AbilityAttackStateCheckboxInterface
} from "@/types/AbilityAttack/State";
import {
  applyInitialLv,
  applyLv,
  calculateAutoBaseParameter,
  findClassOfUnit,
  recalculateBaseAttackAndDefense,
  type LinkedSide
} from "./linkedInput";

/**
 * 初期化ダメージ配列(特殊能力)を取得
 * @return {number[]} ダメージ配列
 */
export const initAbilityDamageResult = (): number[] => {
  const result = new Array<number>(48).fill(0);
  return result;
};

/**
 * 特殊能力ダメージを計算
 * @param {number} power 最終攻撃値
 * @param {number} abilityPower 特殊能力威力
 * @param {number} mp 消費MP
 * @param {number} difference 能力差補正
 * @param {boolean} isSlayer スレイヤー装備補正
 * @param {boolean} isGuard ガード装備補正
 * @param {boolean} isWeakElement 属性弱点
 * @param {boolean} isResistElement 属性耐性
 * @return {number[]} 計算結果
 */
export const calcAbilityDamage = (
  power: number,
  abilityPower: number,
  mp: number,
  difference: number,
  magicDefense: number,
  isSlayer: boolean,
  isGuard: boolean,
  isWeakElement: boolean,
  isResistElement: boolean
): number[] => {
  const damageResult = initAbilityDamageResult();
  const slayerPow = isSlayer ? 1.5 : 1;
  const guardPow = isGuard ? 0.5 : 0;
  const weakElementPow = isWeakElement ? 1.25 : 1;
  const resistElementPow = isResistElement ? 0.8 : 1;

  if (difference > 100) {
    difference = 0.5;
  } else if (difference < -100) {
    difference = -0.5;
  } else {
    difference = Math.floor(difference / 2) / 100;
  }

  for (let i = 0; i < 48; i++) {
    let damage = power;
    damage = Math.floor((damage * Math.round(abilityPower * 100)) / 100);
    damage = Math.floor((damage * (216 + i)) / 100);
    damage = Math.floor((damage * (100 + mp)) / 100);
    const differenceDamage =
      difference >= 0
        ? Math.floor((damage * (difference * 100)) / 100)
        : Math.ceil((damage * (difference * 100)) / 100);
    damage = damage + differenceDamage;
    damage = Math.floor(damage * slayerPow);
    damage = damage - Math.floor(damage * guardPow);
    damage = Math.floor(damage * weakElementPow);
    damage = Math.floor((damage * Math.round(resistElementPow * 10)) / 10);
    damage = damage - Math.floor((damage * magicDefense) / 16);

    damageResult[i] = damage + 1;
  }
  return damageResult;
};

type AbilityAttackSide = LinkedSide<
  AbilityAttackStateUnitData,
  AbilityAttackStateCheckboxInterface
>;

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
      : calculateAutoBaseParameter(
          classData.baseMagic,
          classData.hasAppearanceLvMagicBonus,
          classData.growMagic,
          side.input
        )
  };
};

export const selectAbilityAttackUnit = (
  side: AbilityAttackSide,
  unitName: string
): AbilityAttackSide => {
  const withInitialLv = applyInitialLv({
    ...side,
    input: { ...side.input, unitName }
  });
  return {
    ...withInitialLv,
    input: recalculateLinkedParameters(withInitialLv)
  };
};

export const updateAbilityAttackLv = (
  side: AbilityAttackSide,
  lv: number
): AbilityAttackStateUnitData =>
  recalculateLinkedParameters({ ...side, input: applyLv(side, lv) });

export const updateAbilityAttackAppearanceLv = (
  side: AbilityAttackSide,
  appearanceLv: number
): AbilityAttackStateUnitData =>
  recalculateLinkedParameters({
    ...side,
    input: { ...side.input, appearanceLv }
  });
