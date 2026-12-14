<template>
  <v-card border tile>
    <v-toolbar density="compact" :color="toolBarColor">
      <v-toolbar-title
        ><v-icon class="mr-2">{{ titleIcon }}</v-icon
        >{{ title }}</v-toolbar-title
      >
      <v-tooltip location="top">
        <template v-slot:activator="{ props: activatorProps }">
          <v-btn icon v-bind="activatorProps" @click="swapUnitData">
            <v-icon>mdi-swap-vertical</v-icon>
          </v-btn>
        </template>
        <span>攻撃側と防御側のデータを入れ替えます</span>
      </v-tooltip>
    </v-toolbar>
    <v-sheet tile>
      <v-card-text>
        <v-list-subheader class="pl-0">基礎パラメーター</v-list-subheader>
        <v-row density="compact">
          <v-col cols="12" sm="4" lg="4">
            <v-autocomplete
              :items="unitNameList"
              v-model="unitName"
              label="ユニット"
              density="compact"
            ></v-autocomplete>
          </v-col>
          <v-col cols="6" sm="4" lg="4">
            <input-data-form-text-field
              label="Lv"
              v-model:value="lv"
              :min="1"
              :max="1000"
              tooltip="現在のLvを入力してください"
            />
          </v-col>
          <v-col cols="6" sm="4" lg="4">
            <input-data-form-text-field
              hasCheckbox
              checkboxTooltip="任意の登場Lvを設定したい場合チェックしてください"
              label="登場Lv"
              :min="1"
              :max="1000"
              v-model:value="appearanceLv"
              v-model:checkbox="appearanceLvCheckbox"
              tooltip="ユニットの加入時点のLvを入力してください"
            />
          </v-col>
        </v-row>
        <v-row
          density="compact"
          v-if="target === 'attack'"
          style="margin-bottom: 14px"
        >
          <v-col cols="12" sm="4" lg="4">
            <v-autocomplete
              :items="abilityList"
              v-model="abilityName"
              label="特殊能力"
              :messages="abilityNameMessage"
              density="compact"
            ></v-autocomplete>
          </v-col>
          <v-col cols="12" sm="4" lg="4">
            <v-select
              :items="formOptions.abilityLv"
              v-model="abilityLv"
              label="特殊能力Lv"
              :messages="abilityLvMessage"
              density="compact"
            ></v-select>
          </v-col>
        </v-row>
        <v-row density="compact">
          <v-col
            cols="6"
            sm="3"
            lg="3"
            v-if="target === 'attack' && isStrengthAbility"
          >
            <input-data-form-text-field
              hasCheckbox
              checkboxTooltip="任意の基本攻撃力内部値を設定したい場合チェックしてください"
              label="基本攻撃力内部値"
              v-model:value="baseAttack"
              v-model:checkbox="baseAttackCheckbox"
              :min="1"
              :max="2499"
              :messages="baseAttackMessage"
              tooltip="ユニットの基本攻撃力内部値を入力してください<br>※初期値はユニット、Lv、登場Lvから自動算出されます"
            />
          </v-col>
          <v-col
            cols="6"
            sm="3"
            lg="3"
            v-if="target === 'defense' && isStrengthAbility"
          >
            <input-data-form-text-field
              hasCheckbox
              checkboxTooltip="任意の基本防御力内部値を設定したい場合チェックしてください"
              label="基本防御力内部値"
              v-model:value="baseDefense"
              v-model:checkbox="baseDefenseCheckbox"
              :min="1"
              :max="2499"
              :messages="baseDefenseMessage"
              tooltip="ユニットの基本防御力内部値を入力してください<br />※初期値はユニット、Lv、登場Lvから自動算出されます"
            />
          </v-col>
          <v-col
            cols="6"
            sm="3"
            lg="3"
            v-if="target !== 'defense' || isMagicAbility"
          >
            <input-data-form-text-field
              hasCheckbox
              checkboxTooltip="任意の基本魔力内部値を設定したい場合チェックしてください"
              label="基本魔力内部値"
              v-model:value="baseMagic"
              v-model:checkbox="baseMagicCheckbox"
              :min="1"
              :max="2499"
              :messages="baseMagicMessage"
              tooltip="ユニットの基本魔力内部値を入力してください<br>※初期値はユニット、Lv、登場Lvから自動算出されます"
            />
          </v-col>
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="target === 'attack' && isStrengthAbility"
          >
            <v-select
              item-title="name"
              item-value="effect"
              :items="formOptions.attackBuff"
              v-model="attackBuff"
              label="攻撃力上昇or低下"
              density="compact"
            ></v-select>
          </v-col>
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="target === 'defense' && isStrengthAbility"
          >
            <v-select
              item-title="name"
              item-value="effect"
              :items="formOptions.defenseBuff"
              v-model="defenseBuff"
              label="防御力上昇or低下"
              density="compact"
            ></v-select>
          </v-col>
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="target !== 'defense' || isMagicAbility"
          >
            <v-select
              item-title="name"
              item-value="effect"
              :items="formOptions.magicBuff"
              v-model="magicBuff"
              label="魔力上昇or低下"
              density="compact"
            ></v-select>
          </v-col>
        </v-row>
        <v-row density="compact">
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="target === 'defense' && isStrengthAbility"
          >
            <v-select
              item-title="name"
              item-value="effect"
              :items="formOptions.debuff"
              v-model="debuff"
              label="ヘモジーor石化"
              density="compact"
            ></v-select>
          </v-col>
          <v-col cols="12" sm="4" lg="4">
            <v-switch
              label="ウィークエネミー"
              v-model="isWeakEnemy"
              inset="material"
              density="compact"
              hide-details
              class="mt-0"
            ></v-switch>
          </v-col>
          <v-col cols="12" sm="4" lg="4" v-if="isStrengthAbility">
            <v-switch
              label="毒"
              v-model="isPoison"
              inset="material"
              density="compact"
              hide-details
              class="mt-0"
            ></v-switch>
          </v-col>
        </v-row>
        <v-list-subheader class="pl-0">装備補正</v-list-subheader>
        <v-row
          density="compact"
          style="min-height: 52px"
          v-if="target === 'attack' || isEquipableArmor"
        >
          <v-col cols="12" sm="3" lg="3" v-if="target === 'attack'">
            <v-switch
              class="mt-0"
              label="武器非装備or刀破斬"
              v-model="isNoWeapon"
              inset="material"
              density="compact"
              hide-details
            ></v-switch>
          </v-col>
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="target === 'defense' && isEquipableArmor"
          >
            <v-switch
              class="mt-0"
              label="防具非装備"
              v-model="isNoArmor"
              inset="material"
              density="compact"
              hide-details
            ></v-switch>
          </v-col>
        </v-row>
        <v-row density="compact">
          <template v-if="target === 'attack'">
            <v-col
              cols="12"
              sm="3"
              lg="3"
              v-if="!isNoWeapon && isStrengthAbility"
            >
              <input-data-form-text-field
                label="武器ATT"
                v-model:value="weaponAttack"
                :min="0"
                :max="499.8"
                tooltip="装備武器のATTを入力してください"
              />
            </v-col>
            <v-col cols="12" sm="3" lg="3" v-if="isStrengthAbility">
              <input-data-form-text-field
                label="他装備ATT"
                v-model:value="equipmentAttack"
                :min="0"
                :max="499.8"
                tooltip="装備特殊効果「装備すると攻撃力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
              />
            </v-col>
            <v-col cols="12" sm="3" lg="3" v-if="!isNoWeapon">
              <v-tooltip location="top">
                <template v-slot:activator="{ props: activatorProps }">
                  <v-select
                    item-title="name"
                    item-value="id"
                    :items="formOptions.slayerAndGuard"
                    v-model="equipmentSlayer"
                    label="スレイヤー装備"
                    v-bind="activatorProps"
                    density="compact"
                  ></v-select>
                </template>
                <span
                  >装備特殊効果「特定敵にダメージ増」を持つスレイヤーの装備の名称を選択してください</span
                >
              </v-tooltip>
            </v-col>
          </template>
          <template v-if="target === 'defense'">
            <v-col
              cols="12"
              sm="3"
              lg="3"
              v-if="!isNoArmor && isEquipableArmor && isStrengthAbility"
            >
              <input-data-form-text-field
                label="防具1DEF"
                v-model:value="armorDefense1"
                :min="0"
                :max="499.8"
                tooltip="装備防具のDEFを入力してください(中央)"
              />
            </v-col>
            <v-col
              cols="12"
              sm="3"
              lg="3"
              v-if="!isNoArmor && isEquipableArmor && isStrengthAbility"
            >
              <input-data-form-text-field
                label="防具2DEF"
                v-model:value="armorDefense2"
                :min="0"
                :max="499.8"
                tooltip="装備防具のDEFを入力してください(下段)"
              />
            </v-col>
            <v-col cols="12" sm="3" lg="3" v-if="isStrengthAbility">
              <input-data-form-text-field
                label="他装備DEF"
                v-model:value="equipmentDefense"
                :min="0"
                :max="499.8"
                tooltip="装備特殊効果「装備すると防御力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
              />
            </v-col>
            <v-col
              cols="12"
              sm="3"
              lg="3"
              v-if="!isNoArmor && isEquipableArmor"
            >
              <v-tooltip location="top">
                <template v-slot:activator="{ props: activatorProps }">
                  <v-select
                    item-title="name"
                    item-value="id"
                    :items="formOptions.slayerAndGuard"
                    v-model="equipmentGuard"
                    label="ガード装備"
                    v-bind="activatorProps"
                    density="compact"
                  ></v-select>
                </template>
                <span
                  >装備特殊効果「特定敵からダメージ減」を持つガードの装備の名称を選択してください</span
                >
              </v-tooltip>
            </v-col>
          </template>
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="target !== 'defense' || isMagicAbility"
          >
            <input-data-form-text-field
              label="装備MAG"
              v-model:value="equipmentMagic"
              :min="0"
              :max="499.8"
              tooltip="装備特殊効果「装備すると魔力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
            />
          </v-col>
          <v-col cols="12" sm="3" lg="3" v-if="target === 'defense'">
            <input-data-form-text-field
              label="装備魔防御"
              v-model:value="equipmentMagicDefense"
              :min="0"
              :max="5"
              tooltip="装備特殊効果「装備すると魔防御上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
            />
          </v-col>
        </v-row>
        <v-list-subheader
          class="pl-0"
          v-if="
            target === 'defense' &&
            (isAbleManipWeakElement || isAbleManipResistElement)
          "
          >その他</v-list-subheader
        >
        <v-row density="compact" v-if="target === 'defense'">
          <v-col cols="12" sm="4" lg="4" v-if="isAbleManipWeakElement">
            <v-switch
              :label="attackElement + '属性弱点'"
              inset="material"
              density="compact"
              v-model="isWeakElement"
            ></v-switch>
          </v-col>
          <v-col cols="12" sm="4" lg="4" v-if="isAbleManipResistElement">
            <v-switch
              :label="attackElement + '属性耐性'"
              inset="material"
              density="compact"
              v-model="isResistElement"
            ></v-switch>
          </v-col>
        </v-row>
      </v-card-text>
    </v-sheet>
  </v-card>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import type { Side } from "@/types";
import InputDataFormTextField from "@/components/Common/InputDataFormTextField.vue";
import * as formOptions from "@/domain/formOptions";
import * as parameter from "@/domain/parameter";
import * as masterData from "@/domain/masterData";
import { Mixin } from "../Mixin";

export default defineComponent({
  mixins: [Mixin],
  components: { InputDataFormTextField },
  props: {
    target: { type: String as PropType<Side>, required: true }
  },
  computed: {
    title() {
      return this.target === "attack" ? "攻撃側データ" : "防御側データ";
    },
    titleIcon() {
      return this.target === "attack"
        ? "mdi-sword"
        : "mdi-shield-cross-outline";
    },
    toolBarColor() {
      return this.target === "attack" ? "red" : "indigo";
    },
    formOptions() {
      return formOptions;
    },
    abilityNameMessage() {
      const abilityData = masterData.findAbility(
        this.sharedState.unitData[this.target].abilityName
      );

      if (!abilityData?.power || !abilityData?.type) {
        return "";
      }

      return `威力:${abilityData.power} タイプ:${abilityData.type}`;
    },
    abilityLvMessage() {
      const abilityData = masterData.findAbility(
        this.sharedState.unitData[this.target].abilityName
      );
      if (abilityData === undefined) {
        return "";
      }

      if (this.sharedState.unitData.attack.abilityLv === 1) {
        return `消費MP:${abilityData.mp1}`;
      }

      if (this.sharedState.unitData.attack.abilityLv === 2) {
        return `消費MP:${abilityData.mp2}`;
      }

      return `消費MP:${abilityData.mp3}`;
    },
    baseAttackMessage() {
      const unitData = masterData.findUnit(
        this.sharedState.unitData[this.target].unitName
      );

      if (!unitData?.basicAttackModifier) {
        return "修正値x？";
      }

      return "修正値x" + unitData.basicAttackModifier;
    },
    baseDefenseMessage() {
      const unitData = masterData.findUnit(
        this.sharedState.unitData[this.target].unitName
      );

      if (!unitData?.basicDefenseModifier) {
        return "修正値x？";
      }

      return "修正値x" + unitData.basicDefenseModifier;
    },
    baseMagicMessage() {
      const unitData = masterData.findUnit(
        this.sharedState.unitData[this.target].unitName
      );

      if (!unitData?.basicMagicModifier) {
        return "修正値x？";
      }

      return "修正値x" + unitData.basicMagicModifier;
    },
    isStrengthAbility() {
      const abilityData = masterData.findAbility(
        this.sharedState.unitData.attack.abilityName
      );

      return abilityData?.type === "攻撃力";
    },
    isMagicAbility() {
      const abilityData = masterData.findAbility(
        this.sharedState.unitData.attack.abilityName
      );

      return abilityData?.type === "魔力";
    },
    isEquipableArmor() {
      const unitData = masterData.findUnit(
        this.sharedState.unitData[this.target].unitName
      );

      if (!unitData?.isEquipableArmor) {
        return false;
      }

      return true;
    },
    isAbleManipWeakElement() {
      return this.attackElement !== null;
    },
    isAbleManipResistElement() {
      const unitData = masterData.findUnit(
        this.sharedState.unitData.defense.unitName
      );
      return (
        this.attackElement !== null && this.attackElement !== unitData?.element
      );
    },
    attackElement() {
      const abilityData = masterData.findAbility(
        this.sharedState.unitData.attack.abilityName
      );
      return abilityData?.element ?? null;
    },
    unitName: {
      get() {
        return this.sharedState.unitData[this.target].unitName;
      },
      set(unitName: string) {
        this.setUnitName(unitName, this.target);
      }
    },
    abilityName: {
      get() {
        return this.sharedState.unitData[this.target].abilityName;
      },
      set(abilityName: string) {
        this.setAbilityName(abilityName, this.target);
      }
    },
    abilityLv: {
      get() {
        return this.sharedState.unitData[this.target].abilityLv;
      },
      set(abilityLv: number) {
        this.setAbilityLv(abilityLv, this.target);
      }
    },
    lv: {
      get() {
        return this.sharedState.unitData[this.target].lv;
      },
      set(lv: number) {
        lv = parameter.fixValue(lv, 1, 1000);
        this.setLv(lv, this.target);
      }
    },
    appearanceLv: {
      get() {
        return this.sharedState.unitData[this.target].appearanceLv;
      },
      set(appearanceLv: number) {
        appearanceLv = parameter.fixValue(appearanceLv, 1, 1000);
        this.setAppearanceLv(appearanceLv, this.target);
      }
    },
    appearanceLvCheckbox: {
      get() {
        return this.sharedState.checkbox[this.target].appearanceLv;
      },
      set(appearanceLv: boolean) {
        this.setAppearanceLvCheckbox(appearanceLv, this.target);
      }
    },
    baseAttack: {
      get() {
        return this.sharedState.unitData[this.target].baseAttack;
      },
      set(baseAttack: number) {
        baseAttack = parameter.fixValue(baseAttack, 1, 2499);
        this.setBaseAttack(baseAttack, this.target);
      }
    },
    baseAttackCheckbox: {
      get() {
        return this.sharedState.checkbox[this.target].baseAttack;
      },
      set(baseAttack: boolean) {
        this.setBaseAttackCheckbox(baseAttack, this.target);
      }
    },
    baseDefense: {
      get() {
        return this.sharedState.unitData[this.target].baseDefense;
      },
      set(baseDefense: number) {
        baseDefense = parameter.fixValue(baseDefense, 1, 2499);
        this.setBaseDefense(baseDefense, this.target);
      }
    },
    baseDefenseCheckbox: {
      get() {
        return this.sharedState.checkbox[this.target].baseDefense;
      },
      set(baseDefense: boolean) {
        this.setBaseDefenseCheckbox(baseDefense, this.target);
      }
    },
    baseMagic: {
      get() {
        return this.sharedState.unitData[this.target].baseMagic;
      },
      set(baseMagic: number) {
        baseMagic = parameter.fixValue(baseMagic, 1, 2499);
        this.setBaseMagic(baseMagic, this.target);
      }
    },
    baseMagicCheckbox: {
      get() {
        return this.sharedState.checkbox[this.target].baseMagic;
      },
      set(baseMagic: boolean) {
        this.setBaseMagicCheckbox(baseMagic, this.target);
      }
    },
    debuff: {
      get() {
        return this.sharedState.unitData[this.target].debuff;
      },
      set(debuff: number) {
        this.setDebuff(debuff, this.target);
      }
    },
    attackBuff: {
      get() {
        return this.sharedState.unitData[this.target].attackBuff;
      },
      set(attackBuff: number) {
        this.setAttackBuff(attackBuff, this.target);
      }
    },
    defenseBuff: {
      get() {
        return this.sharedState.unitData[this.target].defenseBuff;
      },
      set(defenseBuff: number) {
        this.setDefenseBuff(defenseBuff, this.target);
      }
    },
    magicBuff: {
      get() {
        return this.sharedState.unitData[this.target].magicBuff;
      },
      set(magicBuff: number) {
        this.setMagicBuff(magicBuff, this.target);
      }
    },
    isWeakEnemy: {
      get() {
        return this.sharedState.unitData[this.target].isWeakEnemy;
      },
      set(isWeakEnemy: boolean) {
        this.setIsWeakEnemy(isWeakEnemy, this.target);
      }
    },
    isPoison: {
      get() {
        return this.sharedState.unitData[this.target].isPoison;
      },
      set(isPoison: boolean) {
        this.setIsPoison(isPoison, this.target);
      }
    },
    isNoWeapon: {
      get() {
        return this.sharedState.unitData[this.target].isNoWeapon;
      },
      set(isNoWeapon: boolean) {
        this.setIsNoWeapon(isNoWeapon, this.target);
      }
    },
    isNoArmor: {
      get() {
        return this.sharedState.unitData[this.target].isNoArmor;
      },
      set(isNoArmor: boolean) {
        this.setIsNoArmor(isNoArmor, this.target);
      }
    },
    weaponAttack: {
      get() {
        return this.sharedState.unitData[this.target].weaponAttack;
      },
      set(weaponAttack: number) {
        weaponAttack = parameter.fixValue(weaponAttack * 5, 0, 2499) / 5;
        this.setWeaponAttack(weaponAttack, this.target);
      }
    },
    equipmentAttack: {
      get() {
        return this.sharedState.unitData[this.target].equipmentAttack;
      },
      set(equipmentAttack: number) {
        equipmentAttack = parameter.fixValue(equipmentAttack * 5, 0, 2499) / 5;
        this.setEquipmentAttack(equipmentAttack, this.target);
      }
    },
    equipmentSlayer: {
      get() {
        return this.sharedState.unitData[this.target].equipmentSlayer;
      },
      set(equipmentSlayer: number) {
        this.setEquipmentSlayer(equipmentSlayer, this.target);
      }
    },
    armorDefense1: {
      get() {
        return this.sharedState.unitData[this.target].armorDefense1;
      },
      set(armorDefense1: number) {
        armorDefense1 = parameter.fixValue(armorDefense1 * 5, 0, 2499) / 5;
        this.setArmorDefense1(armorDefense1, this.target);
      }
    },
    armorDefense2: {
      get() {
        return this.sharedState.unitData[this.target].armorDefense2;
      },
      set(armorDefense2: number) {
        armorDefense2 = parameter.fixValue(armorDefense2 * 5, 0, 2499) / 5;
        this.setArmorDefense2(armorDefense2, this.target);
      }
    },
    equipmentDefense: {
      get() {
        return this.sharedState.unitData[this.target].equipmentDefense;
      },
      set(equipmentDefense: number) {
        equipmentDefense =
          parameter.fixValue(equipmentDefense * 5, 0, 2499) / 5;
        this.setEquipmentDefense(equipmentDefense, this.target);
      }
    },
    equipmentGuard: {
      get() {
        return this.sharedState.unitData[this.target].equipmentGuard;
      },
      set(equipmentGuard: number) {
        this.setEquipmentGuard(equipmentGuard, this.target);
      }
    },
    isWeakElement: {
      get() {
        return this.sharedState.unitData[this.target].isWeakElement;
      },
      set(isWeakElement: boolean) {
        this.setIsWeakElement(isWeakElement, this.target);
      }
    },
    isResistElement: {
      get() {
        return this.sharedState.unitData[this.target].isResistElement;
      },
      set(isResistElement: boolean) {
        this.setIsResistElement(isResistElement, this.target);
      }
    },
    equipmentMagic: {
      get() {
        return this.sharedState.unitData[this.target].equipmentMagic;
      },
      set(equipmentMagic: number) {
        equipmentMagic = parameter.fixValue(equipmentMagic * 5, 0, 2499) / 5;
        this.setEquipmentMagic(equipmentMagic, this.target);
      }
    },
    equipmentMagicDefense: {
      get() {
        return this.sharedState.unitData[this.target].equipmentMagicDefense;
      },
      set(equipmentMagicDefense: number) {
        equipmentMagicDefense = parameter.fixValue(equipmentMagicDefense, 0, 5);
        this.setEquipmentMagicDefense(equipmentMagicDefense, this.target);
      }
    }
  }
});
</script>
