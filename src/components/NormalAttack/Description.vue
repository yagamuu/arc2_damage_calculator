<template>
  <v-container>
    <v-table>
      <thead>
        <tr>
          <th class="text-center">最終ダメージ</th>
          <th
            class="text-center"
            v-for="(pattern, i) in calculation.comboPatterns"
            :key="i"
          >
            パターン{{ i + 1 }}<br />
            ({{ pattern.probability.toFixed(2) }}%)
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, i) in 6" :key="i">
          <td class="text-center">{{ i }}</td>
          <td
            class="text-center"
            v-for="(pattern, j) in calculation.comboPatterns"
            :key="j"
          >
            <template v-if="pattern.isPossible">{{
              pattern.damages[i]
            }}</template>
          </td>
        </tr>
      </tbody>
    </v-table>
    <v-row>
      <v-col cols="12" lg="6">
        <description-unit-data target="attack" />
      </v-col>
      <v-col cols="12" lg="6">
        <description-unit-data target="defense" />
      </v-col>
    </v-row>
  </v-container>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import DescriptionUnitData from "./Description/DescriptionUnitData.vue";
import store from "./store";
import {
  calculateNormalAttack,
  type NormalAttackCalculation
} from "@/domain/normalAttack";

export default defineComponent({
  components: { DescriptionUnitData },
  data() {
    return {
      sharedState: store.state
    };
  },
  computed: {
    calculation(): NormalAttackCalculation {
      return calculateNormalAttack(
        this.sharedState.unitData.attack,
        this.sharedState.unitData.defense
      );
    }
  }
});
</script>
