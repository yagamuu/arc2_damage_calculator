import type { StateUnitData, UnitData } from "@/types";
import { isArmorWorn } from "./armor";
import { findSlayerAndGuardName } from "./masterData";

// スレイヤー・ガードの判定は通常攻撃と特殊能力で同じなので、1か所に置く

export const isSlayerApplied = (
  attackSide: Pick<StateUnitData, "isNoWeapon" | "equipmentSlayer">,
  defenseUnit: UnitData
): boolean =>
  !attackSide.isNoWeapon &&
  findSlayerAndGuardName(attackSide.equipmentSlayer) === defenseUnit.slayer;

export const isGuardApplied = (
  defenseSide: Pick<StateUnitData, "isNoArmor" | "equipmentGuard">,
  defenseUnit: UnitData,
  attackUnit: UnitData
): boolean =>
  isArmorWorn(defenseSide, defenseUnit) &&
  findSlayerAndGuardName(defenseSide.equipmentGuard) === attackUnit.slayer;
