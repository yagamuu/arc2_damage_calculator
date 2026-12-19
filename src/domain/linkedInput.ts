import type { ClassData, StateUnitData, StateCheckboxInterface } from "@/types";
import { findUnit, findClass, findInitialLv } from "./masterData";
import { calcParameter, fixValue } from "./parameter";

export type LinkedSideInput = Pick<
  StateUnitData,
  "unitName" | "lv" | "appearanceLv" | "baseAttack" | "baseDefense"
>;

export interface LinkedSide<
  I extends LinkedSideInput,
  C extends StateCheckboxInterface
> {
  input: I;
  checkbox: C;
}

// 図鑑Lvを持つユニット（敵）はその Lv で登場し、登場Lvは決まっているので手入力を外す。
// 持たないユニット（味方）は加入時の Lv を初期値にし、登場Lvを手入力にする。
// 図鑑Lv 0 を「持たない」と扱ってきたので、?? ではなく真偽値で分岐する
export const applyInitialLv = <
  I extends LinkedSideInput,
  C extends StateCheckboxInterface
>(
  side: LinkedSide<I, C>
): LinkedSide<I, C> => {
  const bookLv = findUnit(side.input.unitName)?.bookLv;
  const initialLv = bookLv ? bookLv : findInitialLv(side.input.unitName);
  if (!initialLv) {
    return side;
  }
  return {
    input: { ...side.input, lv: initialLv, appearanceLv: initialLv },
    checkbox: { ...side.checkbox, appearanceLv: !bookLv }
  };
};

export const applyLv = <
  I extends LinkedSideInput,
  C extends StateCheckboxInterface
>(
  side: LinkedSide<I, C>,
  lv: number
): I => ({
  ...side.input,
  lv,
  appearanceLv: side.checkbox.appearanceLv ? side.input.appearanceLv : lv
});

export const findClassOfUnit = (unitName: string): ClassData | undefined => {
  const unit = findUnit(unitName);
  return unit && findClass(unit.className);
};

export const calculateAutoBaseParameter = (
  classBase: number,
  hasAppearanceLvBonus: boolean,
  growth: number,
  input: Pick<LinkedSideInput, "lv" | "appearanceLv">
): number =>
  fixValue(
    calcParameter(
      classBase,
      input.appearanceLv,
      hasAppearanceLvBonus,
      input.lv,
      growth
    ),
    1,
    2499
  );

export const calculateAutoBaseMagic = (
  classData: ClassData,
  input: Pick<LinkedSideInput, "lv" | "appearanceLv">
): number =>
  calculateAutoBaseParameter(
    classData.baseMagic,
    classData.hasAppearanceLvMagicBonus,
    classData.growMagic,
    input
  );

export const recalculateBaseAttackAndDefense = <I extends LinkedSideInput>(
  input: I,
  checkbox: StateCheckboxInterface,
  classData: ClassData
): I => ({
  ...input,
  baseAttack: checkbox.baseAttack
    ? input.baseAttack
    : calculateAutoBaseParameter(
        classData.baseAttack,
        classData.hasAppearanceLvAttackBonus,
        classData.growAttack,
        input
      ),
  baseDefense: checkbox.baseDefense
    ? input.baseDefense
    : calculateAutoBaseParameter(
        classData.baseDefense,
        classData.hasAppearanceLvDefenseBonus,
        classData.growDefense,
        input
      )
});
