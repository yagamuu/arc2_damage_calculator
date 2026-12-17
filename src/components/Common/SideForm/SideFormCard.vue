<template>
  <v-card border tile>
    <v-toolbar density="compact" :color="toolbar.color">
      <v-toolbar-title
        ><v-icon class="mr-2">{{ toolbar.icon }}</v-icon
        >{{ toolbar.title }}</v-toolbar-title
      >
      <v-tooltip location="top">
        <template v-slot:activator="{ props: activatorProps }">
          <v-btn icon v-bind="activatorProps" @click="emit('swap')">
            <v-icon>mdi-swap-vertical</v-icon>
          </v-btn>
        </template>
        <span>攻撃側と防御側のデータを入れ替えます</span>
      </v-tooltip>
    </v-toolbar>
    <v-sheet tile>
      <v-card-text>
        <slot />
      </v-card-text>
    </v-sheet>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "@/types";

const toolbars = {
  attack: { title: "攻撃側データ", icon: "mdi-sword", color: "red" },
  defense: {
    title: "防御側データ",
    icon: "mdi-shield-cross-outline",
    color: "indigo"
  }
} as const satisfies Record<
  Side,
  { title: string; icon: string; color: string }
>;

const { side } = defineProps<{ side: Side }>();

const emit = defineEmits<{ swap: [] }>();

const toolbar = computed(() => toolbars[side]);
</script>
