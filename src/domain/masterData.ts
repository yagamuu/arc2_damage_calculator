import type { UnitData, ClassData, AbilityData } from "@/types";
import * as formOptions from "./formOptions";
import unitDataList from "@/assets/unitData.json";
import classDataList from "@/assets/classData.json";
import abilityDataList from "@/assets/abilityData.json";
import initUnitLvList from "@/assets/initUnitLv.json";

export const findUnit = (name: string): UnitData | undefined =>
  unitDataList.find(unit => unit.name === name);

export const findClass = (className: string): ClassData | undefined =>
  classDataList.find(classData => classData.className === className);

export const findAbility = (name: string): AbilityData | undefined =>
  abilityDataList.find(ability => ability.name === name);

// 該当する装備が無いときに "無" を返すのは、ユニットの slayer に "無" を持つものが無く、
// 「スレイヤー/ガード無し」がどのユニットとも一致しない値として扱われているため
export const findSlayerAndGuardName = (id: number): string =>
  formOptions.slayerAndGuard.find(option => option.id === id)?.name ?? "無";

// 図鑑Lvを持たない味方ユニットは、Lv の初期値に加入時の Lv を使うため、別のデータから引く
export const findInitialLv = (unitName: string): number | undefined =>
  initUnitLvList.find(unitInitialLv => unitInitialLv.unitName === unitName)?.lv;

export const unitNames: string[] = unitDataList.map(unit => unit.name);
export const abilityNames: string[] = abilityDataList.map(
  ability => ability.name
);
