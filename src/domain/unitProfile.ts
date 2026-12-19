import type { ClassData, StateUnitData, UnitData } from "@/types";
import { calculateAutoBaseMagic, findClassOfUnit } from "./linkedInput";
import { findClass, findUnit } from "./masterData";
import { calcParameter, fixValue } from "./parameter";

export interface UnitProfile {
  unitName: string;
  className: string;
  element: string;
  weaponTypeLabels: [string, string, string];
  defaultEquipmentLabels: [string, string, string];
  hitPoint: number;
  magicPoint: number;
  attack: number;
  defense: number;
  agility: number;
  basicMove: number;
  basicMagicDefense: number;
  basicDodge: number;
  basicGuard: number;
  conditionType: string;
  ravishRate: string;
  stealableItem: string | null;
  droppableItem: string | null;
  frontDamageScale: number;
  sideDamageScale: number;
  backDamageScale: number;
  equipmentEffectType: string | null;
}

export type UnitProfileInput = Pick<
  StateUnitData,
  "unitName" | "lv" | "appearanceLv" | "baseAttack" | "baseDefense"
>;

const toWeaponTypeLabel = (type: string | null, skillLv: number | null) =>
  type !== null ? `${type}(初期熟練Lv:${skillLv})` : "なし";

const toDefaultEquipmentLabel = (
  equipment: string | null,
  attack: number | null
) => (equipment !== null ? `${equipment}(初期ATT:${attack})` : "なし");

const toDisplayedParameter = (baseValue: number, modifier: number) =>
  fixValue(baseValue * modifier, 1, 2499) / 5;

const calculateLvBasedParameters = (
  input: Pick<UnitProfileInput, "lv" | "appearanceLv">,
  unit: UnitData,
  classData: ClassData
): Pick<UnitProfile, "hitPoint" | "magicPoint" | "agility"> => ({
  hitPoint: calcParameter(
    classData.baseHitPoint,
    input.appearanceLv,
    classData.hasAppearanceLvHitPointBonus,
    input.lv,
    classData.growHitPoint
  ),
  magicPoint: calcParameter(
    classData.baseMagicPoint,
    input.appearanceLv,
    classData.hasAppearanceLvMagicPointBonus,
    input.lv,
    classData.growMagicPoint
  ),
  // hasAppearanceLvAgilityBonus を使わず常に false とするのは、元の計算式に合わせるため。
  // 現行のクラスデータはすべて false なので、表示値は変わらない
  agility:
    (calcParameter(
      classData.baseAgility,
      input.appearanceLv,
      false,
      input.lv,
      classData.growAgility
    ) +
      unit.basicAgilityModifier) /
    5
});

export const calculateUnitProfile = (
  input: UnitProfileInput
): UnitProfile | undefined => {
  const unit = findUnit(input.unitName);
  if (unit === undefined) {
    return undefined;
  }
  const classData = findClass(unit.className);

  return {
    unitName: unit.name,
    className: unit.className,
    element: unit.element,
    weaponTypeLabels: [
      toWeaponTypeLabel(unit.weaponType1, unit.weaponSkillLv1),
      toWeaponTypeLabel(unit.weaponType2, unit.weaponSkillLv2),
      toWeaponTypeLabel(unit.weaponType3, unit.weaponSkillLv3)
    ],
    defaultEquipmentLabels: [
      toDefaultEquipmentLabel(
        unit.defaultEquipment1,
        unit.defaultEquipmentAttack1
      ),
      toDefaultEquipmentLabel(
        unit.defaultEquipment2,
        unit.defaultEquipmentAttack2
      ),
      toDefaultEquipmentLabel(
        unit.defaultEquipment3,
        unit.defaultEquipmentAttack3
      )
    ],
    ...(classData === undefined
      ? { hitPoint: 0, magicPoint: 0, agility: 0 }
      : calculateLvBasedParameters(input, unit, classData)),
    attack: toDisplayedParameter(input.baseAttack, unit.basicAttackModifier),
    defense: toDisplayedParameter(input.baseDefense, unit.basicDefenseModifier),
    basicMove: unit.basicMove,
    basicMagicDefense: unit.basicMagicDefense,
    basicDodge: unit.basicDodge,
    basicGuard: unit.basicGuard,
    conditionType: unit.conditionType,
    ravishRate: unit.ravishRate,
    stealableItem: unit.stealableItem,
    droppableItem: unit.droppableItem,
    frontDamageScale: unit.frontDamageScale,
    sideDamageScale: unit.sideDamageScale,
    backDamageScale: unit.backDamageScale,
    equipmentEffectType: unit.equipmentEffectType
  };
};

export const calculateDisplayedMagic = (
  unitName: string,
  baseMagic: number
): number | undefined => {
  const unit = findUnit(unitName);
  return unit && toDisplayedParameter(baseMagic, unit.basicMagicModifier);
};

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
