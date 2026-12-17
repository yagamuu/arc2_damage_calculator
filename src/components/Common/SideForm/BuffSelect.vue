<template>
  <v-select
    item-title="name"
    item-value="effect"
    :items="field.items"
    v-model="effect"
    :label="field.label"
    density="compact"
  ></v-select>
</template>

<script setup lang="ts">
import { computed } from "vue";
import * as formOptions from "@/domain/formOptions";

type BuffOrDebuff = "attack" | "defense" | "magic" | "debuff";

const fields = {
  attack: { label: "攻撃力上昇or低下", items: formOptions.attackBuff },
  defense: { label: "防御力上昇or低下", items: formOptions.defenseBuff },
  magic: { label: "魔力上昇or低下", items: formOptions.magicBuff },
  debuff: { label: "ヘモジーor石化", items: formOptions.debuff }
} as const satisfies Record<
  BuffOrDebuff,
  { label: string; items: readonly unknown[] }
>;

const { buff } = defineProps<{ buff: BuffOrDebuff }>();

const effect = defineModel<number>({ required: true });

const field = computed(() => fields[buff]);
</script>
