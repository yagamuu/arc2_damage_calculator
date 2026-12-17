<template>
  <input-data-form-text-field
    :label="field.label"
    v-model:value="equipmentValue"
    :normalize="clampEquipmentValue"
    :min="0"
    :max="499.8"
    :tooltip="field.tooltip"
  />
</template>

<script setup lang="ts">
import { computed } from "vue";
import InputDataFormTextField from "@/components/Common/InputDataFormTextField.vue";
import { clampEquipmentValue } from "@/domain/parameter";

type EquipmentValue =
  | "weaponAttack"
  | "equipmentAttack"
  | "armorDefense1"
  | "armorDefense2"
  | "equipmentDefense"
  | "equipmentMagic";

const fields = {
  weaponAttack: {
    label: "武器ATT",
    tooltip: "装備武器のATTを入力してください"
  },
  equipmentAttack: {
    label: "他装備ATT",
    tooltip:
      "装備特殊効果「装備すると攻撃力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
  },
  armorDefense1: {
    label: "防具1DEF",
    tooltip: "装備防具のDEFを入力してください(中央)"
  },
  armorDefense2: {
    label: "防具2DEF",
    tooltip: "装備防具のDEFを入力してください(下段)"
  },
  equipmentDefense: {
    label: "他装備DEF",
    tooltip:
      "装備特殊効果「装備すると防御力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
  },
  equipmentMagic: {
    label: "装備MAG",
    tooltip:
      "装備特殊効果「装備すると魔力上昇」を持つアイテムを装備している場合、<br />その上昇値を入力してください"
  }
} as const satisfies Record<EquipmentValue, { label: string; tooltip: string }>;

const { equipment } = defineProps<{ equipment: EquipmentValue }>();

const equipmentValue = defineModel<number>({ required: true });

const field = computed(() => fields[equipment]);
</script>
