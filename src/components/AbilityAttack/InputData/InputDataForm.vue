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
              v-model:value="sideInput.baseDefense"
              v-model:checkbox="sideCheckbox.baseDefense"
              :normalize="clampBaseParameter"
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
              v-model:value="sideInput.baseMagic"
              v-model:checkbox="sideCheckbox.baseMagic"
              :normalize="clampBaseParameter"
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
              v-model="sideInput.attackBuff"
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
              v-model="sideInput.defenseBuff"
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
              v-model="sideInput.magicBuff"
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
              v-model="sideInput.debuff"
              label="ヘモジーor石化"
              density="compact"
            ></v-select>
          </v-col>
          <v-col cols="12" sm="4" lg="4">
            <v-switch
              label="ウィークエネミー"
              v-model="sideInput.isWeakEnemy"
              inset="material"
              density="compact"
              hide-details
              class="mt-0"
            ></v-switch>
          </v-col>
          <v-col cols="12" sm="4" lg="4" v-if="isStrengthAbility">
            <v-switch
              label="毒"
              v-model="sideInput.isPoison"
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
        </v-row>
        <v-row density="compact">
          <template v-if="target === 'attack'">
            <v-col
              cols="12"
              sm="3"
              lg="3"
              v-if="!sideInput.isNoWeapon && isStrengthAbility"
            >
              <input-data-form-text-field
                label="武器ATT"
                v-model:value="sideInput.weaponAttack"
                :normalize="clampEquipmentValue"
                :min="0"
                :max="499.8"
                tooltip="装備武器のATTを入力してください"
              />
            </v-col>
            <v-col cols="12" sm="3" lg="3" v-if="isStrengthAbility">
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
          </template>
          <template v-if="target === 'defense'">
            <v-col
              cols="12"
              sm="3"
              lg="3"
              v-if="
                !sideInput.isNoArmor && isEquipableArmor && isStrengthAbility
              "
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
              v-if="
                !sideInput.isNoArmor && isEquipableArmor && isStrengthAbility
              "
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
            <v-col cols="12" sm="3" lg="3" v-if="isStrengthAbility">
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
          </template>
          <v-col
            cols="12"
            sm="3"
            lg="3"
            v-if="target !== 'defense' || isMagicAbility"
          >
            <input-data-form-text-field
              label="装備MAG"
              v-model:value="sideInput.equipmentMagic"
              :normalize="clampEquipmentValue"
              :min="0"
              :max="499.8"
              tooltip="装備特殊効果「装備すると魔力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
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
  clampEquipmentValue,
  clampMagicDefense
} from "@/domain/parameter";
import { findAbility, findUnit, unitNames } from "@/domain/masterData";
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

const title = computed(() =>
  target === "attack" ? "攻撃側データ" : "防御側データ"
);
const titleIcon = computed(() =>
  target === "attack" ? "mdi-sword" : "mdi-shield-cross-outline"
);
const toolBarColor = computed(() => (target === "attack" ? "red" : "indigo"));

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
const baseMagicMessage = computed(() =>
  unit.value?.basicMagicModifier
    ? "修正値x" + unit.value.basicMagicModifier
    : "修正値x？"
);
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
