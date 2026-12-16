<template>
  <v-card border tile>
    <v-toolbar density="compact" :color="toolBarColor">
      <v-toolbar-title
        ><v-icon class="mr-2">{{ titleIcon }}</v-icon
        >{{ title }}</v-toolbar-title
      >
      <v-tooltip location="top">
        <template v-slot:activator="{ props: activatorProps }">
          <v-btn icon v-bind="activatorProps" @click="swapSides">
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
              :items="unitNames"
              :model-value="sideInput.unitName"
              @update:model-value="
                (unitName: string) => selectUnit(target, unitName)
              "
              label="ユニット"
              density="compact"
            ></v-autocomplete>
          </v-col>
          <v-col cols="6" sm="4" lg="4">
            <input-data-form-text-field
              label="Lv"
              :value="sideInput.lv"
              :normalize="clampLv"
              @update:value="(lv: number) => updateLv(target, lv)"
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
              :value="sideInput.appearanceLv"
              :normalize="clampLv"
              @update:value="
                (appearanceLv: number) =>
                  updateAppearanceLv(target, appearanceLv)
              "
              v-model:checkbox="sideCheckbox.appearanceLv"
              tooltip="ユニットの加入時点のLvを入力してください"
            />
          </v-col>
        </v-row>
        <v-row density="compact">
          <v-col cols="6" sm="3" lg="3" v-if="target === 'attack'">
            <input-data-form-text-field
              hasCheckbox
              checkboxTooltip="任意の基本攻撃力内部値を設定したい場合チェックしてください"
              label="基本攻撃力内部値"
              v-model:value="sideInput.baseAttack"
              v-model:checkbox="sideCheckbox.baseAttack"
              :normalize="clampBaseParameter"
              :min="1"
              :max="2499"
              :messages="baseAttackMessage"
              tooltip="ユニットの基本攻撃力内部値を入力してください<br>※初期値はユニット、Lv、登場Lvから自動算出されます"
            />
          </v-col>
          <v-col cols="6" sm="3" lg="3" v-if="target === 'defense'">
            <input-data-form-text-field
              hasCheckbox
              checkboxTooltip="任意の基本防御力内部値を設定したい場合チェックしてください"
              label="基本防御力内部値"
              v-model:value="sideInput.baseDefense"
              v-model:checkbox="sideCheckbox.baseDefense"
              :normalize="clampBaseParameter"
              :min="1"
              :max="2499"
              :messages="baseDefenseMessage"
              tooltip="ユニットの基本防御力内部値を入力してください<br />※初期値はユニット、Lv、登場Lvから自動算出されます"
            />
          </v-col>
          <v-col cols="12" sm="3" lg="3" v-if="target === 'attack'">
            <v-select
              item-title="name"
              item-value="effect"
              :items="formOptions.attackBuff"
              v-model="sideInput.attackBuff"
              label="攻撃力上昇or低下"
              density="compact"
            ></v-select>
          </v-col>
          <v-col cols="12" sm="3" lg="3" v-if="target === 'defense'">
            <v-select
              item-title="name"
              item-value="effect"
              :items="formOptions.defenseBuff"
              v-model="sideInput.defenseBuff"
              label="防御力上昇or低下"
              density="compact"
            ></v-select>
          </v-col>
          <v-col cols="12" sm="3" lg="3">
            <v-select
              item-title="name"
              item-value="effect"
              :items="formOptions.debuff"
              v-model="sideInput.debuff"
              label="ヘモジーor石化"
              density="compact"
            ></v-select>
          </v-col>
        </v-row>
        <v-row density="compact">
          <v-col cols="12" sm="3" lg="3">
            <v-switch
              label="ウィークエネミー"
              v-model="sideInput.isWeakEnemy"
              inset="material"
              density="compact"
              hide-details
              class="mt-0"
            ></v-switch>
          </v-col>
          <v-col cols="12" sm="3" lg="3">
            <v-switch
              label="毒"
              v-model="sideInput.isPoison"
              inset="material"
              density="compact"
              hide-details
              class="mt-0"
            ></v-switch>
          </v-col>
          <v-col cols="12" sm="3" lg="3" v-if="target === 'attack'">
            <v-switch
              label="反撃"
              v-model="sideInput.isCounter"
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
              v-model="sideInput.isNoWeapon"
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
              v-model="sideInput.isNoArmor"
              inset="material"
              density="compact"
              hide-details
            ></v-switch>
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
            <input-data-form-text-field
              label="武器ATT"
              v-model:value="sideInput.weaponAttack"
              :normalize="clampEquipmentValue"
              :min="0"
              :max="499.8"
              tooltip="装備武器のATTを入力してください"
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
            <input-data-form-text-field
              label="他装備ATT"
              v-model:value="sideInput.equipmentAttack"
              :normalize="clampEquipmentValue"
              :min="0"
              :max="499.8"
              tooltip="装備特殊効果「装備すると攻撃力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
            />
          </v-col>
          <v-col cols="12" sm="3" lg="3" v-if="!sideInput.isNoWeapon">
            <v-tooltip location="top">
              <template v-slot:activator="{ props: activatorProps }">
                <v-select
                  item-title="name"
                  item-value="id"
                  :items="formOptions.slayerAndGuard"
                  v-model="sideInput.equipmentSlayer"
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
        </v-row>
        <v-row density="compact" v-if="target === 'defense'">
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="!sideInput.isNoArmor && isEquipableArmor"
          >
            <input-data-form-text-field
              label="防具1DEF"
              v-model:value="sideInput.armorDefense1"
              :normalize="clampEquipmentValue"
              :min="0"
              :max="499.8"
              tooltip="装備防具のDEFを入力してください(中央)"
            />
          </v-col>
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="!sideInput.isNoArmor && isEquipableArmor"
          >
            <input-data-form-text-field
              label="防具2DEF"
              v-model:value="sideInput.armorDefense2"
              :normalize="clampEquipmentValue"
              :min="0"
              :max="499.8"
              tooltip="装備防具のDEFを入力してください(下段)"
            />
          </v-col>
          <v-col cols="12" sm="3" lg="3">
            <input-data-form-text-field
              label="他装備DEF"
              v-model:value="sideInput.equipmentDefense"
              :normalize="clampEquipmentValue"
              :min="0"
              :max="499.8"
              tooltip="装備特殊効果「装備すると防御力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
            />
          </v-col>
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="!sideInput.isNoArmor && isEquipableArmor"
          >
            <v-tooltip location="top">
              <template v-slot:activator="{ props: activatorProps }">
                <v-select
                  item-title="name"
                  item-value="id"
                  :items="formOptions.slayerAndGuard"
                  v-model="sideInput.equipmentGuard"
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
          <v-col
            cols="12"
            sm="4"
            lg="4"
            v-if="elementToggles.canToggleWeakElement"
          >
            <v-switch
              :label="elementToggles.attackElement + '属性弱点'"
              inset="material"
              density="compact"
              v-model="sideInput.isWeakElement"
            ></v-switch>
          </v-col>
          <v-col
            cols="12"
            sm="4"
            lg="4"
            v-if="elementToggles.canToggleResistElement"
          >
            <v-switch
              :label="elementToggles.attackElement + '属性耐性'"
              inset="material"
              density="compact"
              v-model="sideInput.isResistElement"
            ></v-switch>
          </v-col>
        </v-row>
      </v-card-text>
    </v-sheet>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "@/types";
import InputDataFormTextField from "@/components/Common/InputDataFormTextField.vue";
import * as formOptions from "@/domain/formOptions";
import {
  clampLv,
  clampBaseParameter,
  clampEquipmentValue
} from "@/domain/parameter";
import { findUnit, unitNames } from "@/domain/masterData";
import { resolveNormalAttackElementToggles } from "@/domain/normalAttack";
import { useNormalAttack } from "@/composables/useNormalAttack";

const { target } = defineProps<{ target: Side }>();

const { state, selectUnit, updateLv, updateAppearanceLv, swapSides } =
  useNormalAttack();

const sideInput = computed(() => state.unitData[target]);
const sideCheckbox = computed(() => state.checkbox[target]);

const title = computed(() =>
  target === "attack" ? "攻撃側データ" : "防御側データ"
);
const titleIcon = computed(() =>
  target === "attack" ? "mdi-sword" : "mdi-shield-cross-outline"
);
const toolBarColor = computed(() => (target === "attack" ? "red" : "indigo"));

const unit = computed(() => findUnit(sideInput.value.unitName));

const baseAttackMessage = computed(() =>
  unit.value?.basicAttackModifier
    ? "修正値x" + unit.value.basicAttackModifier
    : "修正値x？"
);
const baseDefenseMessage = computed(() =>
  unit.value?.basicDefenseModifier
    ? "修正値x" + unit.value.basicDefenseModifier
    : "修正値x？"
);
const isEquipableArmor = computed(() => !!unit.value?.isEquipableArmor);

const elementToggles = computed(() =>
  resolveNormalAttackElementToggles(
    state.unitData.attack,
    state.unitData.defense
  )
);
</script>
