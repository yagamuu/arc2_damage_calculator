import type { ClassData, UnitData, StateUnitData } from "@/types";
import type { AbilityAttackStateUnitData } from "@/types/AbilityAttack/State";

export type AttackParameterInput = Pick<
  StateUnitData,
  | "baseAttack"
  | "isWeakEnemy"
  | "lv"
  | "debuff"
  | "isPoison"
  | "attackBuff"
  | "weaponAttack"
  | "equipmentAttack"
  | "isNoWeapon"
>;

export type DefenseParameterInput = Pick<
  StateUnitData,
  | "baseDefense"
  | "isWeakEnemy"
  | "lv"
  | "debuff"
  | "isPoison"
  | "defenseBuff"
  | "armorDefense1"
  | "armorDefense2"
  | "equipmentDefense"
>;

export type MagicParameterInput = Pick<
  AbilityAttackStateUnitData,
  "baseMagic" | "isWeakEnemy" | "lv" | "magicBuff"
>;

/**
 * 正しいデータ範囲内に修正
 * @param {number} value 元の値
 * @param {number} min 最小値
 * @param {number} max 最大値
 * @return {number} 計算結果
 */
export const fixValue = (value: number, min: number, max: number): number => {
  value = Math.floor(value);
  if (value > max) {
    return max;
  }
  if (value < min) {
    return min;
  }

  return value;
};

/**
 * 現在の基礎パラメーターを計算
 * @param {number} baseValue クラス別の初期パラメーター
 * @param {number} appearanceLv 登場Lv
 * @param {boolean} hasAppearanceLvBonus 登場Lvボーナスの有無
 * @param {number} lv 現在Lv
 * @param {number} growValue 成長値
 * @return {number} 計算結果
 */
export const calcParameter = (
  baseValue: number,
  appearanceLv: number,
  hasAppearanceLvBonus: boolean,
  lv: number,
  growValue: number
): number => {
  baseValue = hasAppearanceLvBonus
    ? baseValue + Math.floor((appearanceLv - 1) / 4)
    : baseValue;
  return baseValue + (lv - 1) * growValue;
};

/**
 * 現在の基礎パラメーターを計算(ウィークエネミー時)
 * @param {number} baseValue クラス別の初期パラメーター
 * @param {boolean} hasAppearanceLvBonus 登場Lvボーナスの有無
 * @param {number} lv 現在Lv
 * @param {number} growValue 成長値
 * @return {number} 計算結果
 */
export const calcParameterWithWeakEnemy = (
  baseValue: number,
  hasAppearanceLvBonus: boolean,
  lv: number,
  growValue: number
): number => {
  baseValue = hasAppearanceLvBonus
    ? baseValue + Math.floor((lv - 1) / 16)
    : baseValue;
  return baseValue + Math.floor((lv - 1) / 4) * growValue;
};

/**
 * 基本攻撃力を計算
 * @param {AttackParameterInput} attackSide 攻撃側の入力
 * @param {UnitData} unitData ユニットの固有データ
 * @param {ClassData} classData クラスの固有データ
 * @return {number} 計算結果
 */
export const calcBasicAttack = (
  attackSide: AttackParameterInput,
  unitData: UnitData,
  classData: ClassData
): number => {
  let basicAttack = fixValue(
    attackSide.baseAttack * unitData.basicAttackModifier,
    1,
    2499
  );
  // ウィークエネミー
  if (attackSide.isWeakEnemy) {
    basicAttack = fixValue(
      calcParameterWithWeakEnemy(
        classData.baseAttack,
        classData.hasAppearanceLvAttackBonus,
        attackSide.lv,
        classData.growAttack
      ),
      1,
      2499
    );
  } else {
    // ヘモジー
    if (attackSide.debuff === 1) {
      basicAttack = fixValue(basicAttack * 0.75, 1, 2499);
    }
    // 毒
    if (attackSide.isPoison) {
      basicAttack = fixValue(basicAttack * 0.85, 1, 2499);
    }

    // 攻撃力バフ
    if (attackSide.attackBuff === 1) {
      basicAttack = fixValue(basicAttack * 1.25, 1, 2499);
    } else if (attackSide.attackBuff === 2) {
      basicAttack = fixValue(basicAttack * 0.75, 1, 2499);
    }
  }

  return basicAttack;
};

/**
 * 攻撃力を計算
 * @param {number} basicAttack: 基本攻撃力
 * @param {AttackParameterInput} attackSide 攻撃側の入力
 * @return {number} 計算結果
 */
export const calcAttack = (
  basicAttack: number,
  attackSide: AttackParameterInput
): number => {
  let attack = basicAttack;
  const weaponAttack = fixValue(attackSide.weaponAttack * 5, 0, 2499) / 5;
  const equipmentAttack = fixValue(attackSide.equipmentAttack * 5, 0, 2499) / 5;
  if (attackSide.isNoWeapon) {
    attack = fixValue((attack / 5 + equipmentAttack) * 5, 1, 2499);
  } else {
    attack = fixValue(
      (attack / 5 + weaponAttack + equipmentAttack) * 5,
      1,
      2499
    );
  }

  return attack;
};

/**
 * 基本防御力を計算
 * @param {DefenseParameterInput} defenseSide 防御側の入力
 * @param {UnitData} unitData ユニットの固有データ
 * @param {ClassData} classData クラスの固有データ
 * @return {number} 計算結果
 */
export const calcBasicDefense = (
  defenseSide: DefenseParameterInput,
  unitData: UnitData,
  classData: ClassData
): number => {
  let basicDefense = fixValue(
    defenseSide.baseDefense * unitData.basicDefenseModifier,
    1,
    2499
  );
  // ウィークエネミー
  if (defenseSide.isWeakEnemy) {
    basicDefense = fixValue(
      calcParameterWithWeakEnemy(
        classData.baseDefense,
        classData.hasAppearanceLvDefenseBonus,
        defenseSide.lv,
        classData.growDefense
      ),
      1,
      2499
    );
  } else {
    // ヘモジーor石化
    if (defenseSide.debuff === 1) {
      basicDefense = fixValue(basicDefense * 0.75, 1, 2499);
    } else if (defenseSide.debuff === 2) {
      basicDefense = fixValue(basicDefense * 1.5, 1, 2499);
    }
    // 毒
    if (defenseSide.isPoison) {
      basicDefense = fixValue(basicDefense * 0.85, 1, 2499);
    }

    // 防御力バフ
    if (defenseSide.defenseBuff === 1) {
      basicDefense = fixValue(basicDefense * 1.25, 1, 2499);
    } else if (defenseSide.defenseBuff === 2) {
      basicDefense = fixValue(basicDefense * 0.75, 1, 2499);
    }
  }

  return basicDefense;
};

/**
 * 防御力を計算
 * @param {number} basicDefense: 基本防御力
 * @param {DefenseParameterInput} defenseSide 防御側の入力
 * @param {boolean} isNoArmor 防具の有無
 * @return {number} 計算結果
 */
export const calcDefense = (
  basicDefense: number,
  defenseSide: DefenseParameterInput,
  isNoArmor: boolean
): number => {
  let defense = basicDefense;
  const armorDefense1 = isNoArmor
    ? 0
    : fixValue(defenseSide.armorDefense1 * 5, 0, 2499) / 5;
  const armorDefense2 = isNoArmor
    ? 0
    : fixValue(defenseSide.armorDefense2 * 5, 0, 2499) / 5;
  const equipmentDefense =
    fixValue(defenseSide.equipmentDefense * 5, 0, 2499) / 5;
  defense = fixValue(
    (defense / 5 + armorDefense1 + armorDefense2 + equipmentDefense) * 5,
    1,
    2499
  );

  return defense;
};

/**
 * 基本魔力を計算
 * @param {MagicParameterInput} stateUnitData 片側の入力
 * @param {UnitData} unitData ユニットの固有データ
 * @param {ClassData} classData クラスの固有データ
 * @return {number} 計算結果
 */
export const calcBasicMagic = (
  stateUnitData: MagicParameterInput,
  unitData: UnitData,
  classData: ClassData
): number => {
  let basicMagic = fixValue(
    stateUnitData.baseMagic * unitData.basicMagicModifier,
    1,
    2499
  );
  // ウィークエネミー
  if (stateUnitData.isWeakEnemy) {
    basicMagic = fixValue(
      calcParameterWithWeakEnemy(
        classData.baseMagic,
        classData.hasAppearanceLvMagicBonus,
        stateUnitData.lv,
        classData.growMagic
      ),
      1,
      2499
    );
  } else {
    // 魔力バフ
    if (stateUnitData.magicBuff === 1) {
      basicMagic = fixValue(basicMagic * 1.25, 1, 2499);
    } else if (stateUnitData.magicBuff === 2) {
      basicMagic = fixValue(basicMagic * 0.75, 1, 2499);
    }
  }

  return basicMagic;
};

/**
 * 魔力を計算
 * @param {number} basicMagic: 基本魔力
 * @param {number} equipmentMagic: 装備MAG
 * @return {number} 計算結果
 */
export const calcMagic = (
  basicMagic: number,
  equipmentMagic: number
): number => {
  let magic = basicMagic;
  equipmentMagic = fixValue(equipmentMagic * 5, 0, 2499) / 5;
  magic = fixValue((magic / 5 + equipmentMagic) * 5, 1, 2499);

  return magic;
};

export const clampLv = (lv: number): number => fixValue(lv, 1, 1000);

export const clampBaseParameter = (value: number): number =>
  fixValue(value, 1, 2499);

// 装備の値は内部で 5 倍した整数で持つため、0.2 刻みに切り捨てる
export const clampEquipmentValue = (value: number): number =>
  fixValue(value * 5, 0, 2499) / 5;

export const clampMagicDefense = (value: number): number =>
  fixValue(value, 0, 5);
