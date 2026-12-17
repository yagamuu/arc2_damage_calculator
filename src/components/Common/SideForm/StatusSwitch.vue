<template>
  <v-switch
    :label="label"
    v-model="isOn"
    inset="material"
    density="compact"
    hide-details
    class="mt-0"
  ></v-switch>
</template>

<script setup lang="ts">
const { label } = defineProps<{ label: string }>();

const isOn = defineModel<boolean>({ required: true });
</script>
