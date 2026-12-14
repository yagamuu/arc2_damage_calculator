<template>
  <v-container>
    <v-expansion-panels v-model="openPanels" multiple>
      <v-expansion-panel v-for="(panel, i) in panels" :key="i" :value="i">
        <v-expansion-panel-title>{{ panel.header }}</v-expansion-panel-title>
        <v-expansion-panel-text>
          <component :is="panel.component" />
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </v-container>
</template>

<script setup lang="ts">
import { ref } from "vue";
import InputData from "./AbilityAttack/InputData.vue";
import Description from "./AbilityAttack/Description.vue";

const openPanels = ref([0]);
// reactive にしない定数なので、コンポーネントを markRaw で包む必要がない
const panels = [
  { header: "データ入力", component: InputData },
  { header: "データ詳細", component: Description }
];
</script>
