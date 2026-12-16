<template>
  <v-container class="pt-1">
    <!-- Vuetify 4 はパネル本文とコンテナの上の余白が広く、列の上の余白がないため、ボタンが下に寄る。
         Vuetify 2 と同じく、ボタンの上下の余白が 20px ずつになるよう、コンテナの上の余白を減らし、
         ボタン行の下に余白を足す -->
    <!-- 狭い画面でボタンがはみ出して切れないよう折り返す -->
    <v-card-actions class="flex-wrap mb-3">
      <v-btn color="info" variant="elevated" disabled
        ><v-icon start>mdi-magnify</v-icon
        >マップデータからユニットを選択(未実装)</v-btn
      >
      <v-btn color="info" variant="elevated" @click="initUnitData"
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
        <v-card border tile>
          <v-toolbar density="compact">
            <v-toolbar-title
              ><v-icon class="mr-2">mdi-content-save</v-icon
              >データ保存</v-toolbar-title
            >
          </v-toolbar>
          <v-sheet tile>
            <v-card-text>
              <v-text-field
                label="データ名"
                v-model="dataName"
                density="compact"
              ></v-text-field>
              <v-autocomplete
                label="保存したデータ"
                item-title="dataName"
                :items="normalAttack.storeData"
                v-model="selectedData"
                density="compact"
              ></v-autocomplete>
              <!-- ボタン 3 つは左右の余白があると枠に収まらない。Vuetify 2 では枠からはみ出して表示されたが、
                   Vuetify 3 以降のカードは、はみ出した部分を表示しないため、余白をなくし、狭い画面では折り返す -->
              <v-card-actions class="flex-wrap px-0">
                <v-btn color="red" variant="elevated" @click="saveData"
                  >保存</v-btn
                >
                <v-btn color="info" variant="elevated" @click="loadData"
                  >読込</v-btn
                >
                <v-btn color="grey" variant="elevated" @click="deleteData"
                  >削除</v-btn
                >
              </v-card-actions>
            </v-card-text>
          </v-sheet>
        </v-card>
      </v-col>
    </v-row>
    <v-snackbar v-model="snackbar">
      {{ snackbarText }}
      <template v-slot:actions>
        <v-btn color="pink" variant="text" @click="snackbar = false">
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import InputDataForm from "./InputData/InputDataForm.vue";
import { Mixin } from "./Mixin";
import {
  calculateNormalAttack,
  type NormalAttackCalculation
} from "@/domain/normalAttack";
import { NormalAttackStateInterface } from "@/types/NormalAttack/State";
import clone from "clone";

interface LocalStorageNormalAttack extends NormalAttackStateInterface {
  dataName: string;
}

interface NormalAttackInterface {
  storeData: Array<LocalStorageNormalAttack>;
}

export default defineComponent({
  mixins: [Mixin],
  components: { InputDataForm },
  data() {
    return {
      normalAttack: {
        storeData: []
      } as NormalAttackInterface,
      selectedData: null,
      dataName: "",
      snackbarText: "",
      snackbar: false,
      damageThreshold: 0
    };
  },
  computed: {
    calculation(): NormalAttackCalculation {
      return calculateNormalAttack(
        this.sharedState.unitData.attack,
        this.sharedState.unitData.defense
      );
    },
    damageThresholdProbabilityMessage(): string {
      return (
        this.calculation
          .calculateProbabilityOfDamageAtLeast(Number(this.damageThreshold))
          .toFixed(2) + "％"
      );
    }
  },
  mounted() {
    if (localStorage.getItem("normalAttack")) {
      try {
        const data = localStorage.getItem("normalAttack");
        this.normalAttack =
          data !== null ? JSON.parse(data) : this.normalAttack;
      } catch (e) {
        localStorage.removeItem("normalAttack");
      }
    }
  },
  methods: {
    saveData() {
      if (this.dataName === "" && !this.selectedData) {
        this.snackbarText = "データ名の入力、またはデータの選択をして下さい。";
        this.snackbar = true;
        return;
      }

      const state = JSON.parse(JSON.stringify(this.sharedState));
      let index = -1;
      if (this.dataName !== "") {
        state["dataName"] = this.dataName;
        index = this.normalAttack.storeData.findIndex(
          data => data?.dataName === this.dataName
        );
      } else {
        state["dataName"] = this.selectedData;
        index = this.normalAttack.storeData.findIndex(
          data => data?.dataName === this.selectedData
        );
      }
      if (index !== -1) {
        this.normalAttack.storeData[index] = state;
      } else {
        this.normalAttack.storeData.push(state);
      }
      const parsed = JSON.stringify(this.normalAttack);
      localStorage.setItem("normalAttack", parsed);

      this.dataName = "";
      this.snackbarText = `データ名${state["dataName"]}を保存しました。`;
      this.snackbar = true;
    },
    loadData() {
      if (!this.selectedData) {
        this.snackbarText = "データ名を選択して下さい。";
        this.snackbar = true;
        return;
      }
      const dataName = this.selectedData;
      const index = this.normalAttack.storeData.findIndex(
        data => data?.dataName === this.selectedData
      );

      const store = clone(this.normalAttack.storeData[index]);
      this.setUnitDataAll(store.unitData.attack, store.unitData.defense);
      this.setCheckboxAll(store.checkbox.attack, store.checkbox.defense);
      this.setDamageResult(store.damageResult);

      this.snackbarText = `データ名${dataName}を読み込みました。`;
      this.snackbar = true;
    },
    deleteData() {
      if (!this.selectedData) {
        this.snackbarText = "データ名を選択して下さい。";
        this.snackbar = true;
        return;
      }

      const dataName = this.selectedData;
      const index = this.normalAttack.storeData.findIndex(
        data => data?.dataName === this.selectedData
      );
      this.normalAttack.storeData.splice(index, 1);
      this.selectedData = null;

      const parsed = JSON.stringify(this.normalAttack);
      localStorage.setItem("normalAttack", parsed);

      this.snackbarText = `データ名${dataName}を削除しました。`;
      this.snackbar = true;
    }
  }
});
</script>
