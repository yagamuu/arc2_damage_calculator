import type { StateUnitData, UnitData } from "@/types";

// 防具を装備できないユニットで isNoArmor を書き換えずに防具とガードを効かせないのは、防具を装備できる
// ユニットに選び直したときに前の入力を効かせ、保存データの読込や攻守の入れ替えでも同じ結果にするため（Issue #117）
export const isArmorWorn = (
  defenseSide: Pick<StateUnitData, "isNoArmor">,
  defenseUnit: Pick<UnitData, "isEquipableArmor">
): boolean => defenseUnit.isEquipableArmor && !defenseSide.isNoArmor;
