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
    <v-row density="compact">
      <v-col cols="6" sm="3" lg="3" v-if="target === 'attack'">
        <base-parameter-field
          parameter="attack"
          :modifier="unit?.basicAttackModifier"
          v-model:value="sideInput.baseAttack"
          v-model:checkbox="sideCheckbox.baseAttack"
        />
      </v-col>
      <v-col cols="6" sm="3" lg="3" v-if="target === 'defense'">
        <base-parameter-field
          parameter="defense"
          :modifier="unit?.basicDefenseModifier"
          v-model:value="sideInput.baseDefense"
          v-model:checkbox="sideCheckbox.baseDefense"
        />
      </v-col>
      <v-col cols="12" sm="3" lg="3" v-if="target === 'attack'">
        <buff-select buff="attack" v-model="sideInput.attackBuff" />
      </v-col>
      <v-col cols="12" sm="3" lg="3" v-if="target === 'defense'">
        <buff-select buff="defense" v-model="sideInput.defenseBuff" />
      </v-col>
      <v-col cols="12" sm="3" lg="3">
        <buff-select buff="debuff" v-model="sideInput.debuff" />
      </v-col>
    </v-row>
    <v-row density="compact">
      <v-col cols="12" sm="3" lg="3">
        <status-switch
          label="ウィークエネミー"
          v-model="sideInput.isWeakEnemy"
        />
      </v-col>
      <v-col cols="12" sm="3" lg="3">
        <status-switch label="毒" v-model="sideInput.isPoison" />
      </v-col>
      <v-col cols="12" sm="3" lg="3" v-if="target === 'attack'">
        <status-switch label="反撃" v-model="sideInput.isCounter" />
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
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="target === 'attack' && !sideInput.isNoWeapon"
      >
        <v-tooltip location="top">
          <template v-slot:activator="{ props: activatorProps }">
            <v-switch
              class="mt-0"
              label="クリティカル"
              v-model="sideInput.isCritical"
              v-bind="activatorProps"
              inset="material"
              density="compact"
              hide-details
            ></v-switch>
          </template>
          <span
            >装備特殊効果「クリティカルが出る」を持つアイテムを装備している場合チェックしてください</span
          >
        </v-tooltip>
      </v-col>
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="target === 'attack' && !sideInput.isNoWeapon"
      >
        <v-tooltip location="top">
          <template v-slot:activator="{ props: activatorProps }">
            <v-switch
              class="mt-0"
              label="飛行敵ダメ増"
              v-model="sideInput.isBonusToFlyable"
              v-bind="activatorProps"
              inset="material"
              density="compact"
              hide-details
            ></v-switch>
          </template>
          <span
            >装備特殊効果「飛行敵にダメージ増」を持つアイテムの装備している場合チェックしてください</span
          >
        </v-tooltip>
      </v-col>
    </v-row>
    <v-row density="compact" v-if="target === 'attack'">
      <v-col cols="12" sm="3" lg="3" v-if="!sideInput.isNoWeapon">
        <equipment-value-field
          equipment="weaponAttack"
          v-model="sideInput.weaponAttack"
        />
      </v-col>
      <v-col cols="12" sm="3" lg="3" v-if="!sideInput.isNoWeapon">
        <v-select
          item-title="name"
          item-value="element"
          v-model="sideInput.weaponElement"
          :items="formOptions.weaponElement"
          label="武器属性"
          density="compact"
        ></v-select>
      </v-col>
      <v-col cols="12" sm="3" lg="3">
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
    </v-row>
    <v-row density="compact" v-if="target === 'defense'">
      <v-col
        cols="12"
        sm="3"
        lg="3"
        v-if="!sideInput.isNoArmor && isEquipableArmor"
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
        v-if="!sideInput.isNoArmor && isEquipableArmor"
      >
        <equipment-value-field
          equipment="armorDefense2"
          v-model="sideInput.armorDefense2"
        />
      </v-col>
      <v-col cols="12" sm="3" lg="3">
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
        <slayer-guard-select kind="guard" v-model="sideInput.equipmentGuard" />
      </v-col>
    </v-row>
    <v-list-subheader class="pl-0">その他</v-list-subheader>
    <v-row density="compact" v-if="target === 'attack'">
      <v-col cols="12" sm="3" lg="3" v-if="!sideInput.isNoWeapon">
        <v-select
          :items="formOptions.skillLevel"
          v-model="sideInput.weaponSkillLv"
          label="熟練Lv"
          density="compact"
        ></v-select>
      </v-col>
      <v-col cols="12" sm="3" lg="3" v-if="sideInput.isCounter">
        <v-select
          :items="formOptions.counterLevel"
          v-model="sideInput.counterLv"
          label="反撃Lv"
          density="compact"
        ></v-select>
      </v-col>
      <v-col cols="12" sm="3" lg="3" v-if="!sideInput.isCounter">
        <v-select
          :items="formOptions.charge"
          v-model="sideInput.charge"
          label="チャージ"
          density="compact"
        ></v-select>
      </v-col>
      <v-col cols="12" sm="3" lg="3">
        <v-select
          item-title="name"
          item-value="effect"
          :items="formOptions.direction"
          v-model="sideInput.direction"
          label="攻撃方向"
          density="compact"
        ></v-select>
      </v-col>
    </v-row>
    <v-row density="compact" v-if="target === 'defense'">
      <v-col cols="12" sm="4" lg="4">
        <v-switch
          label="瀕死"
          inset="material"
          density="compact"
          v-model="sideInput.isDying"
        ></v-switch>
      </v-col>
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
import SideFormCard from "@/components/Common/SideForm/SideFormCard.vue";
import UnitAndLvFields from "@/components/Common/SideForm/UnitAndLvFields.vue";
import BaseParameterField from "@/components/Common/SideForm/BaseParameterField.vue";
import BuffSelect from "@/components/Common/SideForm/BuffSelect.vue";
import StatusSwitch from "@/components/Common/SideForm/StatusSwitch.vue";
import EquipmentValueField from "@/components/Common/SideForm/EquipmentValueField.vue";
import SlayerGuardSelect from "@/components/Common/SideForm/SlayerGuardSelect.vue";
import ElementSwitch from "@/components/Common/SideForm/ElementSwitch.vue";
import * as formOptions from "@/domain/formOptions";
import { findUnit } from "@/domain/masterData";
import { resolveNormalAttackElementToggles } from "@/domain/normalAttack";
import { useNormalAttack } from "@/composables/useNormalAttack";

const { target } = defineProps<{ target: Side }>();

const { state, selectUnit, updateLv, updateAppearanceLv, swapSides } =
  useNormalAttack();

const sideInput = computed(() => state.unitData[target]);
const sideCheckbox = computed(() => state.checkbox[target]);

const unit = computed(() => findUnit(sideInput.value.unitName));
const isEquipableArmor = computed(() => !!unit.value?.isEquipableArmor);

const elementToggles = computed(() =>
  resolveNormalAttackElementToggles(
    state.unitData.attack,
    state.unitData.defense
  )
);
</script>
