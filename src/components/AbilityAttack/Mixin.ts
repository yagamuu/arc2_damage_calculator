import { defineComponent } from "vue";
import store from "./store";
import * as abilityAttack from "@/domain/abilityAttack";
import * as masterData from "@/domain/masterData";
import type { Side } from "@/types";
import {
  AbilityAttackStateUnitData,
  AbilityAttackStateCheckboxInterface
} from "@/types/AbilityAttack/State";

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
  computed: {
    abilityList(): string[] {
      return abilityAttack.listSelectableAbilityNames(
        this.sharedState.unitData.attack.unitName
      );
    }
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
      const updated = abilityAttack.selectAbilityAttackUnit(
        linkedSideOf(key),
        unitName
      );
      Object.assign(store.state.unitData[key], updated.input);
      Object.assign(store.state.checkbox[key], updated.checkbox);

      if (key === "attack") {
        this.setAbilityName(this.abilityList[0], "attack");
      }
    },
    setAbilityName(abilityName: string, key: Side) {
      store.setAbilityNameAction(abilityName, key);
    },
    setAbilityLv(abilityLv: number, key: Side) {
      store.setAbilityLvAction(abilityLv, key);
    },
    setLv(lv: number, key: Side) {
      const updated = abilityAttack.updateAbilityAttackLv(
        linkedSideOf(key),
        lv
      );
      Object.assign(store.state.unitData[key], updated);
    },
    setAppearanceLv(appearanceLv: number, key: Side) {
      const updated = abilityAttack.updateAbilityAttackAppearanceLv(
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
    setBaseMagic(baseMagic: number, key: Side) {
      store.setBaseMagicAction(baseMagic, key);
    },
    setBaseMagicCheckbox(baseMagic: boolean, key: Side) {
      store.setBaseMagicCheckboxAction(baseMagic, key);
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
    setMagicBuff(magicBuff: number, key: Side) {
      store.setMagicBuffAction(magicBuff, key);
    },
    setIsWeakEnemy(isWeakEnemy: boolean, key: Side) {
      store.setIsWeakEnemyAction(isWeakEnemy, key);
    },
    setIsPoison(isPoison: boolean, key: Side) {
      store.setIsPoisonAction(isPoison, key);
    },
    setIsNoWeapon(isNoWeapon: boolean, key: Side) {
      store.setIsNoWeaponAction(isNoWeapon, key);
    },
    setIsNoArmor(isNoArmor: boolean, key: Side) {
      store.setIsNoArmorAction(isNoArmor, key);
    },
    setWeaponAttack(weaponAttack: number, key: Side) {
      store.setWeaponAttackAction(weaponAttack, key);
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
    setIsWeakElement(isWeakElement: boolean, key: Side) {
      store.setIsWeakElementAction(isWeakElement, key);
    },
    setIsResistElement(isResistElement: boolean, key: Side) {
      store.setIsResistElementAction(isResistElement, key);
    },
    setEquipmentMagic(equipmentMagic: number, key: Side) {
      store.setEquipmentMagicAction(equipmentMagic, key);
    },
    setEquipmentMagicDefense(equipmentMagicDefense: number, key: Side) {
      store.setEquipmentMagicDefenseAction(equipmentMagicDefense, key);
    },
    setDamageResult(damageResult: number[]) {
      store.setDamageResultAction(damageResult);
    },
    setUnitDataAll(
      attack: AbilityAttackStateUnitData,
      defense: AbilityAttackStateUnitData
    ) {
      store.setUnitDataAllAction(attack, defense);
    },
    setCheckboxAll(
      attack: AbilityAttackStateCheckboxInterface,
      defense: AbilityAttackStateCheckboxInterface
    ) {
      store.setCheckboxAllAction(attack, defense);
    },
    updateDamageResult() {
      this.setDamageResult(
        abilityAttack.calculateAbilityAttack(
          store.state.unitData.attack,
          store.state.unitData.defense
        ).damages
      );
    },
    onChangeUnitData() {
      this.updateDamageResult();
    }
  }
});
