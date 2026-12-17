<template>
  <side-form-card :side="target" @swap="swapSides">
    <v-list-subheader class="pl-0">基礎パラメーター</v-list-subheader>
    <unit-and-lv-fields
      :unit-name="sideInput.unitName"
      :lv="sideInput.lv"
      :appearance-lv="sideInput.appearanceLv"
      v-model:is-appearance-lv-manual="sideCheckbox.appearanceLv"
      @select-unit="(unitName: string) => selectUnit(target, unitName)"
      @update-lv="(lv: number) => updateLv(target, lv)"
      @update-appearance-lv="
        (appearanceLv: number) => updateAppearanceLv(target, appearanceLv)
      "
    />
    <v-row
      density="compact"
      v-if="target === 'attack'"
      style="margin-bottom: 14px"
    >
      <v-col cols="12" sm="4" lg="4">
        <v-autocomplete
          :items="selectableAbilityNames"
          v-model="sideInput.abilityName"
          label="特殊能力"
          :messages="abilityNameMessage"
          density="compact"
        ></v-autocomplete>
      </v-col>
      <v-col cols="12" sm="4" lg="4">
        <v-select
          :items="formOptions.abilityLv"
          v-model="sideInput.abilityLv"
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
        <base-parameter-field
          parameter="attack"
          :modifier="unit?.basicAttackModifier"
          v-model:value="sideInput.baseAttack"
          v-model:checkbox="sideCheckbox.baseAttack"
        />
      </v-col>
      <v-col
        cols="6"
        sm="3"
        lg="3"
        v-if="target === 'defense' && isStrengthAbility"
      >
        <base-parameter-field
          parameter="defense"
          :modifier="unit?.basicDefenseModifier"
          v-model:value="sideInput.baseDefense"
          v-model:checkbox="sideCheckbox.baseDefense"
        />
      </v-col>
      <v-col
        cols="6"
        sm="3"
        lg="3"
        v-if="target !== 'defense' || isMagicAbility"
      >
        <base-parameter-field
          parameter="magic"
          :modifier="unit?.basicMagicModifier"
          v-model:value="sideInput.baseMagic"
          v-model:checkbox="sideCheckbox.baseMagic"
        />
      </v-col>
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="target === 'attack' && isStrengthAbility"
      >
        <buff-select buff="attack" v-model="sideInput.attackBuff" />
      </v-col>
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="target === 'defense' && isStrengthAbility"
      >
        <buff-select buff="defense" v-model="sideInput.defenseBuff" />
      </v-col>
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="target !== 'defense' || isMagicAbility"
      >
        <buff-select buff="magic" v-model="sideInput.magicBuff" />
      </v-col>
    </v-row>
    <v-row density="compact">
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="target === 'defense' && isStrengthAbility"
      >
        <buff-select buff="debuff" v-model="sideInput.debuff" />
      </v-col>
      <v-col cols="12" sm="4" lg="4">
        <status-switch
          label="ウィークエネミー"
          v-model="sideInput.isWeakEnemy"
        />
      </v-col>
      <v-col cols="12" sm="4" lg="4" v-if="isStrengthAbility">
        <status-switch label="毒" v-model="sideInput.isPoison" />
      </v-col>
    </v-row>
    <v-list-subheader class="pl-0">装備補正</v-list-subheader>
    <v-row
      density="compact"
      style="min-height: 52px"
      v-if="target === 'attack' || isEquipableArmor"
    >
      <v-col cols="12" sm="3" lg="3" v-if="target === 'attack'">
        <status-switch
          label="武器非装備or刀破斬"
          v-model="sideInput.isNoWeapon"
        />
      </v-col>
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="target === 'defense' && isEquipableArmor"
      >
        <status-switch label="防具非装備" v-model="sideInput.isNoArmor" />
      </v-col>
    </v-row>
    <v-row density="compact">
      <template v-if="target === 'attack'">
        <v-col
          cols="12"
          sm="3"
          lg="3"
          v-if="!sideInput.isNoWeapon && isStrengthAbility"
        >
          <equipment-value-field
            equipment="weaponAttack"
            v-model="sideInput.weaponAttack"
          />
        </v-col>
        <v-col cols="12" sm="3" lg="3" v-if="isStrengthAbility">
          <equipment-value-field
            equipment="equipmentAttack"
            v-model="sideInput.equipmentAttack"
          />
        </v-col>
        <v-col cols="12" sm="3" lg="3" v-if="!sideInput.isNoWeapon">
          <slayer-guard-select
            kind="slayer"
            v-model="sideInput.equipmentSlayer"
          />
        </v-col>
      </template>
      <template v-if="target === 'defense'">
        <v-col
          cols="12"
          sm="3"
          lg="3"
          v-if="!sideInput.isNoArmor && isEquipableArmor && isStrengthAbility"
        >
          <equipment-value-field
            equipment="armorDefense1"
            v-model="sideInput.armorDefense1"
          />
        </v-col>
        <v-col
          cols="12"
          sm="3"
          lg="3"
          v-if="!sideInput.isNoArmor && isEquipableArmor && isStrengthAbility"
        >
          <equipment-value-field
            equipment="armorDefense2"
            v-model="sideInput.armorDefense2"
          />
        </v-col>
        <v-col cols="12" sm="3" lg="3" v-if="isStrengthAbility">
          <equipment-value-field
            equipment="equipmentDefense"
            v-model="sideInput.equipmentDefense"
          />
        </v-col>
        <v-col
          cols="12"
          sm="3"
          lg="3"
          v-if="!sideInput.isNoArmor && isEquipableArmor"
        >
          <slayer-guard-select
            kind="guard"
            v-model="sideInput.equipmentGuard"
          />
        </v-col>
      </template>
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="target !== 'defense' || isMagicAbility"
      >
        <equipment-value-field
          equipment="equipmentMagic"
          v-model="sideInput.equipmentMagic"
        />
      </v-col>
      <v-col cols="12" sm="3" lg="3" v-if="target === 'defense'">
        <input-data-form-text-field
          label="装備魔防御"
          v-model:value="sideInput.equipmentMagicDefense"
          :normalize="clampMagicDefense"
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
        (elementToggles.canToggleWeakElement ||
          elementToggles.canToggleResistElement)
      "
      >その他</v-list-subheader
    >
    <v-row density="compact" v-if="target === 'defense'">
      <v-col cols="12" sm="4" lg="4" v-if="elementToggles.canToggleWeakElement">
        <element-switch
          :attack-element="elementToggles.attackElement"
          kind="weak"
          v-model="sideInput.isWeakElement"
        />
      </v-col>
      <v-col
        cols="12"
        sm="4"
        lg="4"
        v-if="elementToggles.canToggleResistElement"
      >
        <element-switch
          :attack-element="elementToggles.attackElement"
          kind="resist"
          v-model="sideInput.isResistElement"
        />
      </v-col>
    </v-row>
  </side-form-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "@/types";
import InputDataFormTextField from "@/components/Common/InputDataFormTextField.vue";
import SideFormCard from "@/components/Common/SideForm/SideFormCard.vue";
import UnitAndLvFields from "@/components/Common/SideForm/UnitAndLvFields.vue";
import BaseParameterField from "@/components/Common/SideForm/BaseParameterField.vue";
import BuffSelect from "@/components/Common/SideForm/BuffSelect.vue";
import StatusSwitch from "@/components/Common/SideForm/StatusSwitch.vue";
import EquipmentValueField from "@/components/Common/SideForm/EquipmentValueField.vue";
import SlayerGuardSelect from "@/components/Common/SideForm/SlayerGuardSelect.vue";
import ElementSwitch from "@/components/Common/SideForm/ElementSwitch.vue";
import * as formOptions from "@/domain/formOptions";
import { clampMagicDefense } from "@/domain/parameter";
import { findAbility, findUnit } from "@/domain/masterData";
import {
  resolveAbilityMp,
  resolveAbilityAttackElementToggles
} from "@/domain/abilityAttack";
import { useAbilityAttack } from "@/composables/useAbilityAttack";

const { target } = defineProps<{ target: Side }>();

const {
  state,
  selectableAbilityNames,
  selectUnit,
  updateLv,
  updateAppearanceLv,
  swapSides
} = useAbilityAttack();

const sideInput = computed(() => state.unitData[target]);
const sideCheckbox = computed(() => state.checkbox[target]);

// 特殊能力を選ぶのは攻撃側だけで、防御側のフォームの項目もこの特殊能力のタイプで出し分ける
const attackSideAbility = computed(() =>
  findAbility(state.unitData.attack.abilityName)
);

const abilityNameMessage = computed(() =>
  attackSideAbility.value?.power && attackSideAbility.value?.type
    ? `威力:${attackSideAbility.value.power} タイプ:${attackSideAbility.value.type}`
    : ""
);
const abilityLvMessage = computed(() =>
  attackSideAbility.value
    ? `消費MP:${resolveAbilityMp(attackSideAbility.value, state.unitData.attack.abilityLv)}`
    : ""
);

const unit = computed(() => findUnit(sideInput.value.unitName));
const isEquipableArmor = computed(() => !!unit.value?.isEquipableArmor);

const isStrengthAbility = computed(
  () => attackSideAbility.value?.type === "攻撃力"
);
const isMagicAbility = computed(() => attackSideAbility.value?.type === "魔力");

const elementToggles = computed(() =>
  resolveAbilityAttackElementToggles(
    state.unitData.attack,
    state.unitData.defense
  )
);
</script>
