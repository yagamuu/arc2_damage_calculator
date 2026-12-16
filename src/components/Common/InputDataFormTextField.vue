<template>
  <div class="d-flex">
    <v-tooltip location="top" v-if="hasCheckbox">
      <template v-slot:activator="{ props: activatorProps }">
        <v-checkbox
          class="flex-grow-0 mt-0"
          v-bind="activatorProps"
          v-model="isManualInput"
          density="compact"
        ></v-checkbox>
      </template>
      <span>{{ checkboxTooltip }}</span>
    </v-tooltip>
    <v-tooltip location="top">
      <template v-slot:activator="{ props: activatorProps }">
        <v-text-field
          :label="label"
          v-model="inputValue"
          @keydown="clampTypedValue"
          @keyup="clampTypedValue"
          @blur="clampTypedValue"
          type="number"
          :min="min"
          :max="max"
          :messages="messages"
          v-bind="activatorProps"
          :disabled="isDisabled"
          density="compact"
        ></v-text-field>
      </template>
      <span v-html="tooltip"></span>
    </v-tooltip>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const {
  hasCheckbox = false,
  checkboxTooltip = "",
  label = "",
  min = 0,
  max = 0,
  messages = "",
  tooltip = "",
  value = 0,
  checkbox = false,
  normalize = (typedNumber: number) => typedNumber
} = defineProps<{
  hasCheckbox?: boolean;
  checkboxTooltip?: string;
  label?: string;
  min?: number;
  max?: number;
  messages?: string;
  tooltip?: string;
  value?: number;
  checkbox?: boolean;
  normalize?: (typedNumber: number) => number;
}>();

const emit = defineEmits<{
  "update:value": [value: number];
  "update:checkbox": [checkbox: boolean];
}>();

const isDisabled = computed(() => hasCheckbox && !checkbox);

// v-text-field は type="number" でも入力中の文字列を渡してくるため、数値にしてから親へ渡す
// （vuetify 4.3.4 の VTextField は onInput で input 要素の value をそのまま model に入れる）
const inputValue = computed({
  get: () => value,
  set: (typedValue: string | number) =>
    emit("update:value", normalize(Number(typedValue)))
});
const isManualInput = computed({
  get: () => checkbox,
  set: (isChecked: boolean) => emit("update:checkbox", isChecked)
});

const clampTypedValue = (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (Number(input.value) > max) {
    input.value = String(max);
    event.preventDefault();
  }
  if (Number(input.value) < min) {
    input.value = String(min);
    event.preventDefault();
  }
};
</script>
