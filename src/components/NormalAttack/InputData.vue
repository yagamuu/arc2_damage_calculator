<template>
  <v-container class="pt-1">
    <!-- Vuetify 4 はパネル本文とコンテナの上の余白が広く、列の上の余白がないため、ボタンが下に寄る。
         Vuetify 2 と同じく、ボタンの上下の余白が 20px ずつになるよう、コンテナの上の余白を減らし、
         ボタン行の下に余白を足す -->
    <!-- 狭い画面でボタンがはみ出して切れないよう折り返す -->
    <v-card-actions class="flex-wrap mb-3">
      <appearing-enemy-dialog @select="selectAppearingEnemy" />
      <v-btn color="info" variant="elevated" @click="resetSides"
        ><v-icon start>mdi-autorenew</v-icon>入力項目のリセット</v-btn
      >
    </v-card-actions>
    <v-row>
      <v-col cols="12" lg="5">
        <input-data-form target="attack" />
      </v-col>
      <v-col cols="12" lg="5">
        <input-data-form target="defense" />
      </v-col>
      <v-col cols="12" lg="2">
        <v-card border tile class="mb-4">
          <v-toolbar density="compact" color="teal">
            <v-toolbar-title
              ><v-icon class="mr-2">mdi-calculator</v-icon
              >計算結果</v-toolbar-title
            >
          </v-toolbar>
          <v-sheet tile>
            <v-card-text
              ><p>
                ダメージ(ヒット)：{{ calculation.minHitDamage }}～{{
                  calculation.maxHitDamage
                }}<br />
                ダメージ(防御)：{{ calculation.minGuardedDamage }}～{{
                  calculation.maxGuardedDamage
                }}<br />
                ダメージ(ヒット)期待値：{{ calculation.expectedHitDamage
                }}<br />
                ヒット率：{{ calculation.hitRate.toFixed(2) }}％<br />
                防御率：{{ calculation.effectiveGuardRate.toFixed(2) }}％({{
                  calculation.guardRate
                }}％)<br />
                回避率：{{ calculation.dodgeRate }}％
              </p>
              <v-text-field
                type="number"
                min="0"
                max="32767"
                style="max-width: 350px"
                label="入力値以上のダメージが発生する確率"
                v-model="damageThreshold"
                :messages="damageThresholdProbabilityMessage"
                density="compact"
              ></v-text-field
            ></v-card-text>
          </v-sheet>
        </v-card>
        <saved-data-card
          storage-key="normalAttack"
          :capture-sides="captureSides"
          :apply-sides="applySavedData"
        />
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import InputDataForm from "./InputData/InputDataForm.vue";
import SavedDataCard from "@/components/Common/SavedDataCard.vue";
import AppearingEnemyDialog from "@/components/Common/AppearingEnemyDialog.vue";
import { useNormalAttack } from "@/composables/useNormalAttack";

const { state, calculation, resetSides, applySavedData, selectAppearingEnemy } =
  useNormalAttack();

// 保存データに含めない、このタブだけの入力
const damageThreshold = ref(0);

const damageThresholdProbabilityMessage = computed(
  () =>
    calculation.value
      .calculateProbabilityOfDamageAtLeast(Number(damageThreshold.value))
      .toFixed(2) + "％"
);

const captureSides = () => ({
  unitData: state.unitData,
  checkbox: state.checkbox
});
</script>
