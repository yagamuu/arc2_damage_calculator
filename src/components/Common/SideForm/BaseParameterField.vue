<template>
  <input-data-form-text-field
    has-checkbox
    :checkbox-tooltip="field.checkboxTooltip"
    :label="field.label"
    v-model:value="value"
    v-model:checkbox="checkbox"
    :normalize="clampBaseParameter"
    :min="1"
    :max="2499"
    :messages="modifierMessage"
    :tooltip="field.tooltip"
  />
</template>

<script setup lang="ts">
import { computed } from "vue";
import InputDataFormTextField from "@/components/Common/InputDataFormTextField.vue";
import { clampBaseParameter } from "@/domain/parameter";

type BaseParameter = "attack" | "defense" | "magic";

// 防御力の tooltip だけ <br /> なのは移す前の文言のまま。v-html での描画は <br> と同じ
const fields = {
  attack: {
    label: "基本攻撃力内部値",
    checkboxTooltip:
      "任意の基本攻撃力内部値を設定したい場合チェックしてください",
    tooltip:
      "ユニットの基本攻撃力内部値を入力してください<br>※初期値はユニット、Lv、登場Lvから自動算出されます"
  },
  defense: {
    label: "基本防御力内部値",
    checkboxTooltip:
      "任意の基本防御力内部値を設定したい場合チェックしてください",
    tooltip:
      "ユニットの基本防御力内部値を入力してください<br />※初期値はユニット、Lv、登場Lvから自動算出されます"
  },
  magic: {
    label: "基本魔力内部値",
    checkboxTooltip: "任意の基本魔力内部値を設定したい場合チェックしてください",
    tooltip:
      "ユニットの基本魔力内部値を入力してください<br>※初期値はユニット、Lv、登場Lvから自動算出されます"
  }
} as const satisfies Record<
  BaseParameter,
  { label: string; checkboxTooltip: string; tooltip: string }
>;

const { parameter, modifier } = defineProps<{
  parameter: BaseParameter;
  modifier: number | undefined;
}>();

const value = defineModel<number>("value", { required: true });
const checkbox = defineModel<boolean>("checkbox", { required: true });

const field = computed(() => fields[parameter]);

const modifierMessage = computed(() =>
  modifier ? "修正値x" + modifier : "修正値x？"
);
</script>
