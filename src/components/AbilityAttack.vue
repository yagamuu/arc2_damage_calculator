<template>
  <v-container>
    <v-expansion-panels v-model="open" multiple>
      <v-expansion-panel v-for="(panel, i) in panels" :key="i" :value="i">
        <v-expansion-panel-title>{{ panel.header }}</v-expansion-panel-title>
        <v-expansion-panel-text>
          <component :is="panel.component" />
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </v-container>
</template>

<script lang="ts">
import { defineComponent, markRaw } from "vue";
import InputData from "./AbilityAttack/InputData.vue";
import Description from "./AbilityAttack/Description.vue";

export default defineComponent({
  components: { InputData, Description },
  data() {
    return {
      open: [0],
      panels: [
        // data() の値は reactive になるため、コンポーネント自体は markRaw で除外する
        { header: "データ入力", component: markRaw(InputData) },
        { header: "データ詳細", component: markRaw(Description) }
      ]
    };
  }
});
</script>
