<template>
  <v-switch
    :label="attackElement + labelSuffixes[kind]"
    inset="material"
    density="compact"
    v-model="isOn"
  ></v-switch>
</template>

<script setup lang="ts">
const labelSuffixes = { weak: "属性弱点", resist: "属性耐性" } as const;

const { attackElement, kind } = defineProps<{
  attackElement: string | null;
  kind: "weak" | "resist";
}>();

const isOn = defineModel<boolean>({ required: true });
</script>
