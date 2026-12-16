import type { StateUnitData, UnitData } from "@/types";
import { findSlayerAndGuardName } from "./masterData";

// スレイヤー・ガードの判定は通常攻撃と特殊能力で同じなので、1か所に置く

export const isSlayerApplied = (
  attackSide: Pick<StateUnitData, "isNoWeapon" | "equipmentSlayer">,
  defenseUnit: UnitData
): boolean =>
  !attackSide.isNoWeapon &&
  findSlayerAndGuardName(attackSide.equipmentSlayer) === defenseUnit.slayer;

// 防御力計算の「防具なし」と違い isEquipableArmor を見ないのは、現行の判定を保つため。
// 防具を装備できないユニットでも、防具なしのチェックが外れていればガードは効く
export const isGuardApplied = (
  defenseSide: Pick<StateUnitData, "isNoArmor" | "equipmentGuard">,
  attackUnit: UnitData
): boolean =>
  !defenseSide.isNoArmor &&
  findSlayerAndGuardName(defenseSide.equipmentGuard) === attackUnit.slayer;
