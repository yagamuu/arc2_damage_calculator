import { defineComponent } from "vue";
import store from "./store";
import * as normalAttack from "@/domain/normalAttack";
import * as masterData from "@/domain/masterData";
import type { Side, StateCheckboxInterface } from "@/types";
import { NormalAttackStateUnitData } from "@/types/NormalAttack/State";

const linkedSideOf = (key: Side) => ({
  input: store.state.unitData[key],
  checkbox: store.state.checkbox[key]
});

export const Mixin = defineComponent({
  data() {
    return {
      privateState: {},
      sharedState: store.state,
      unitNameList: masterData.unitNames
    };
  },
  watch: {
    "sharedState.unitData": {
      handler: "onChangeUnitData",
      deep: true,
      immediate: true
    }
  },
  methods: {
    initUnitData() {
      store.initUnitDataAction();
    },
    swapUnitData() {
      store.swapUnitDataAction();
    },
    setUnitName(unitName: string, key: Side) {
      const updated = normalAttack.selectNormalAttackUnit(
        linkedSideOf(key),
        unitName
      );
      Object.assign(store.state.unitData[key], updated.input);
      Object.assign(store.state.checkbox[key], updated.checkbox);
    },
    setLv(lv: number, key: Side) {
      const updated = normalAttack.updateNormalAttackLv(linkedSideOf(key), lv);
      Object.assign(store.state.unitData[key], updated);
    },
    setAppearanceLv(appearanceLv: number, key: Side) {
      const updated = normalAttack.updateNormalAttackAppearanceLv(
        linkedSideOf(key),
        appearanceLv
      );
      Object.assign(store.state.unitData[key], updated);
    },
    setAppearanceLvCheckbox(appearanceLv: boolean, key: Side) {
      store.setAppearanceLvCheckboxAction(appearanceLv, key);
    },
    setBaseAttack(baseAttack: number, key: Side) {
      store.setBaseAttackAction(baseAttack, key);
    },
    setBaseAttackCheckbox(baseAttack: boolean, key: Side) {
      store.setBaseAttackCheckboxAction(baseAttack, key);
    },
    setBaseDefense(baseDefense: number, key: Side) {
      store.setBaseDefenseAction(baseDefense, key);
    },
    setBaseDefenseCheckbox(baseDefense: boolean, key: Side) {
      store.setBaseDefenseCheckboxAction(baseDefense, key);
    },
    setDebuff(debuff: number, key: Side) {
      store.setDebuffAction(debuff, key);
    },
    setAttackBuff(attackBuff: number, key: Side) {
      store.setAttackBuffAction(attackBuff, key);
    },
    setDefenseBuff(defenseBuff: number, key: Side) {
      store.setDefenseBuffAction(defenseBuff, key);
    },
    setIsWeakEnemy(isWeakEnemy: boolean, key: Side) {
      store.setIsWeakEnemyAction(isWeakEnemy, key);
    },
    setIsPoison(isPoison: boolean, key: Side) {
      store.setIsPoisonAction(isPoison, key);
    },
    setIsCounter(isCounter: boolean, key: Side) {
      store.setIsCounter(isCounter, key);
    },
    setIsNoWeapon(isNoWeapon: boolean, key: Side) {
      store.setIsNoWeaponAction(isNoWeapon, key);
    },
    setIsNoArmor(isNoArmor: boolean, key: Side) {
      store.setIsNoArmorAction(isNoArmor, key);
    },
    setIsCritical(isCritical: boolean, key: Side) {
      store.setIsCriticalAction(isCritical, key);
    },
    setIsBonusToFlyable(isBonusToFlyable: boolean, key: Side) {
      store.setIsBonusToFlyableAction(isBonusToFlyable, key);
    },
    setWeaponAttack(weaponAttack: number, key: Side) {
      store.setWeaponAttackAction(weaponAttack, key);
    },
    setWeaponElement(weaponElement: number, key: Side) {
      store.setWeaponElementAction(weaponElement, key);
    },
    setEquipmentAttack(equipmentAttack: number, key: Side) {
      store.setEquipmentAttackAction(equipmentAttack, key);
    },
    setEquipmentSlayer(equipmentSlayer: number, key: Side) {
      store.setEquipmentSlayerAction(equipmentSlayer, key);
    },
    setArmorDefense1(armorDefense1: number, key: Side) {
      store.setArmorDefense1Action(armorDefense1, key);
    },
    setArmorDefense2(armorDefense2: number, key: Side) {
      store.setArmorDefense2Action(armorDefense2, key);
    },
    setEquipmentDefense(equipmentDefense: number, key: Side) {
      store.setEquipmentDefenseAction(equipmentDefense, key);
    },
    setEquipmentGuard(equipmentGuard: number, key: Side) {
      store.setEquipmentGuardAction(equipmentGuard, key);
    },
    setWeaponSkillLv(weaponSkillLv: number, key: Side) {
      store.setWeaponSkillLvAction(weaponSkillLv, key);
    },
    setCounterLv(counterLv: number, key: Side) {
      store.setCounterLvAction(counterLv, key);
    },
    setCharge(charge: number, key: Side) {
      store.setChargeAction(charge, key);
    },
    setDirection(direction: number, key: Side) {
      store.setDirectionAction(direction, key);
    },
    setIsDying(isDying: boolean, key: Side) {
      store.setIsDyingAction(isDying, key);
    },
    setIsWeakElement(isWeakElement: boolean, key: Side) {
      store.setIsWeakElementAction(isWeakElement, key);
    },
    setIsResistElement(isResistElement: boolean, key: Side) {
      store.setIsResistElementAction(isResistElement, key);
    },
    setDamageResult(damageResult: number[][]) {
      store.setDamageResultAction(damageResult);
    },
    setUnitDataAll(
      attack: NormalAttackStateUnitData,
      defense: NormalAttackStateUnitData
    ) {
      store.setUnitDataAllAction(attack, defense);
    },
    setCheckboxAll(
      attack: StateCheckboxInterface,
      defense: StateCheckboxInterface
    ) {
      store.setCheckboxAllAction(attack, defense);
    },
    updateDamageResult() {
      this.setDamageResult(
        normalAttack
          .calculateNormalAttack(
            store.state.unitData.attack,
            store.state.unitData.defense
          )
          .comboPatterns.map(pattern => pattern.damages)
      );
    },
    onChangeUnitData() {
      this.updateDamageResult();
    }
  }
});
