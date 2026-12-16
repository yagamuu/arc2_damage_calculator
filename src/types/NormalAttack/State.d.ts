import { Side, StateCheckboxInterface, StateUnitData } from "@/types";

export interface NormalAttackStateUnitData extends StateUnitData {
  isCritical: boolean;
  isBonusToFlyable: boolean;
  weaponElement: number;
  weaponSkillLv: number;
  counterLv: number;
  charge: number;
  direction: number;
  isDying: boolean;
  isCounter: boolean;
}

export interface NormalAttackStateInterface {
  unitData: Record<Side, NormalAttackStateUnitData>;
  checkbox: Record<Side, StateCheckboxInterface>;
}
