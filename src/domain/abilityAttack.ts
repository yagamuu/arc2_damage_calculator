import type { AbilityData, AppearingEnemy } from "@/types";
import type {
  AbilityAttackStateUnitData,
  AbilityAttackStateCheckboxInterface
} from "@/types/AbilityAttack/State";
import { isArmorWorn } from "./armor";
import {
  isResistElementApplied,
  isWeakElementSwitchedOn,
  type ElementToggles
} from "./element";
import { abilityNames, findAbility, findClass, findUnit } from "./masterData";
import { isGuardApplied, isSlayerApplied } from "./slayerAndGuard";
import {
  calcAttack,
  calcBasicAttack,
  calcBasicDefense,
  calcBasicMagic,
  calcDefense,
  calcMagic,
  fixValue
} from "./parameter";
import {
  applyInitialLv,
  applyLv,
  calculateAutoBaseMagic,
  findClassOfUnit,
  recalculateBaseAttackAndDefense,
  type LinkedSide
} from "./linkedInput";

/**
 * 初期化ダメージ配列(特殊能力)を取得
 * @return {number[]} ダメージ配列
 */
const initAbilityDamageResult = (): number[] => {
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
const calcAbilityDamage = (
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
      : calculateAutoBaseMagic(classData, side.input)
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

// 登場Lvの扱いは selectNormalAttackAppearingEnemy と同じ
export const selectAbilityAttackAppearingEnemy = (
  side: AbilityAttackSide,
  appearingEnemy: AppearingEnemy
): AbilityAttackSide => {
  const selected = selectAbilityAttackUnit(side, appearingEnemy.unitName);
  const asEnemy = {
    ...selected,
    checkbox: { ...selected.checkbox, appearanceLv: false }
  };
  return {
    ...asEnemy,
    input: updateAbilityAttackLv(asEnemy, appearingEnemy.lv ?? asEnemy.input.lv)
  };
};

export const updateAbilityAttackAppearanceLv = (
  side: AbilityAttackSide,
  appearanceLv: number
): AbilityAttackStateUnitData =>
  recalculateLinkedParameters({
    ...side,
    input: { ...side.input, appearanceLv }
  });

export interface AbilityAttackCalculation {
  // 乱数 0〜47 のダメージ
  damages: number[];
  minDamage: number;
  maxDamage: number;
  expectedDamage: number;
  calculateProbabilityOfDamageAtLeast: (threshold: number) => number;
}

export const resolveAbilityMp = (
  ability: AbilityData,
  abilityLv: number
): number => {
  if (abilityLv === 1) {
    return ability.mp1;
  }
  if (abilityLv === 2) {
    return ability.mp2;
  }
  return ability.mp3;
};

export const resolveAbilityAttackElementToggles = (
  attackSide: AbilityAttackStateUnitData,
  defenseSide: AbilityAttackStateUnitData
): ElementToggles => {
  const attackElement = findAbility(attackSide.abilityName)?.element ?? null;
  return {
    attackElement,
    canToggleWeakElement: attackElement !== null,
    canToggleResistElement:
      attackElement !== null &&
      attackElement !== findUnit(defenseSide.unitName)?.element
  };
};

const calculateAbilityDamages = (
  attackSide: AbilityAttackStateUnitData,
  defenseSide: AbilityAttackStateUnitData
): number[] => {
  const attackUnit = findUnit(attackSide.unitName);
  const attackClass = attackUnit && findClass(attackUnit.className);
  const defenseUnit = findUnit(defenseSide.unitName);
  const defenseClass = defenseUnit && findClass(defenseUnit.className);
  const ability = findAbility(attackSide.abilityName);
  if (
    attackUnit === undefined ||
    attackClass === undefined ||
    defenseUnit === undefined ||
    defenseClass === undefined ||
    ability === undefined
  ) {
    return initAbilityDamageResult();
  }

  const attackerMagic = calcMagic(
    calcBasicMagic(attackSide, attackUnit, attackClass),
    attackSide.equipmentMagic
  );
  let power: number;
  let difference: number;
  if (ability.type === "攻撃力") {
    const attack = calcAttack(
      calcBasicAttack(attackSide, attackUnit, attackClass),
      attackSide
    );
    const defense = calcDefense(
      calcBasicDefense(defenseSide, defenseUnit, defenseClass),
      defenseSide,
      !isArmorWorn(defenseSide, defenseUnit)
    );
    power = Math.floor(attack / 5);
    difference = attackerMagic - defense;
  } else {
    const defenderMagic = calcMagic(
      calcBasicMagic(defenseSide, defenseUnit, defenseClass),
      defenseSide.equipmentMagic
    );
    power = Math.floor(attackerMagic / 5);
    difference = attackerMagic - defenderMagic;
  }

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
};

export const calculateAbilityAttack = (
  attackSide: AbilityAttackStateUnitData,
  defenseSide: AbilityAttackStateUnitData
): AbilityAttackCalculation => {
  const damages = calculateAbilityDamages(attackSide, defenseSide);
  return {
    damages,
    minDamage: damages.reduce((a, b) => Math.min(a, b)),
    maxDamage: damages.reduce((a, b) => Math.max(a, b)),
    expectedDamage: Math.floor(
      damages.reduce((a, b) => a + b) / damages.length
    ),
    calculateProbabilityOfDamageAtLeast: threshold => {
      let count = 0;
      damages.forEach(damage => {
        count += threshold <= damage ? 1 : 0;
      });
      return (count / damages.length) * 100;
    }
  };
};

export const listSelectableAbilityNames = (unitName: string): string[] => {
  if (unitName === "ヂークベック") {
    return abilityNames;
  }
  const unit = findUnit(unitName);
  const classData = unit && findClass(unit.className);
  // ユニット・クラスが見つからないときも、該当する能力が無いときと同じく全能力にする
  if (unit === undefined || classData === undefined) {
    return abilityNames;
  }

  const selectableNames = [
    unit.abilityName1,
    unit.abilityName2,
    unit.abilityName3,
    unit.abilityName4,
    unit.abilityName5,
    unit.abilityName6,
    unit.abilityName7,
    unit.abilityName8,
    classData.addAbilityName1,
    classData.addAbilityName2,
    classData.addAbilityName3,
    classData.addAbilityName4,
    classData.addAbilityName5,
    classData.addAbilityName6
  ].filter(
    (name): name is string => name !== null && abilityNames.includes(name)
  );

  return selectableNames.length > 0 ? selectableNames : abilityNames;
};
