<template>
  <v-tooltip location="top">
    <template v-slot:activator="{ props: activatorProps }">
      <v-select
        item-title="name"
        item-value="id"
        :items="formOptions.slayerAndGuard"
        v-model="equipmentId"
        :label="field.label"
        v-bind="activatorProps"
        density="compact"
      ></v-select>
    </template>
    <span>{{ field.tooltip }}</span>
  </v-tooltip>
</template>

<script setup lang="ts">
import { computed } from "vue";
import * as formOptions from "@/domain/formOptions";

type SlayerOrGuard = "slayer" | "guard";

const fields = {
  slayer: {
    label: "スレイヤー装備",
    tooltip:
      "装備特殊効果「特定敵にダメージ増」を持つスレイヤーの装備の名称を選択してください"
  },
  guard: {
    label: "ガード装備",
    tooltip:
      "装備特殊効果「特定敵からダメージ減」を持つガードの装備の名称を選択してください"
  }
} as const satisfies Record<SlayerOrGuard, { label: string; tooltip: string }>;

const { kind } = defineProps<{ kind: SlayerOrGuard }>();

const equipmentId = defineModel<number>({ required: true });

const field = computed(() => fields[kind]);
</script>
