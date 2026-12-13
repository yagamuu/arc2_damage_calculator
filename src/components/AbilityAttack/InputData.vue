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
      <v-col cols="12" lg="5"><input-data-form target="attack" /></v-col>
      <v-col cols="12" lg="5"><input-data-form target="defense" /></v-col>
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
                ダメージ：{{ minDamage }}～{{ maxDamage }}<br />
                ダメージ期待値：{{ expected }}
              </p>
              <v-text-field
                type="number"
                min="0"
                max="32767"
                style="max-width: 350px"
                label="入力値以上のダメージが発生する確率"
                v-model="damage"
                :messages="damageProbabilityMessage"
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
                :items="abilityAttack.storeData"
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
import { AbilityAttackStateInterface } from "@/types/AbilityAttack/State";
import clone from "clone";

interface LocalStorageAbilityAttack extends AbilityAttackStateInterface {
  dataName: string;
}

interface AbilityAttackInterface {
  storeData: Array<LocalStorageAbilityAttack>;
}

export default defineComponent({
  mixins: [Mixin],
  components: { InputDataForm },
  data() {
    return {
      abilityAttack: {
        storeData: []
      } as AbilityAttackInterface,
      selectedData: null,
      dataName: "",
      snackbarText: "",
      snackbar: false,
      damage: 0
    };
  },
  computed: {
    minDamage() {
      return this.sharedState.damageResult.reduce((a, b) => Math.min(a, b));
    },
    maxDamage() {
      return this.sharedState.damageResult.reduce((a, b) => Math.max(a, b));
    },
    expected() {
      return Math.floor(
        this.sharedState.damageResult.reduce((a, b) => a + b) /
          this.sharedState.damageResult.length
      );
    },
    damageProbabilityMessage() {
      let count = 0;
      this.sharedState.damageResult.forEach(value => {
        count += this.damage <= value ? 1 : 0;
      });

      return (
        ((count / this.sharedState.damageResult.length) * 100).toFixed(2) + "％"
      );
    }
  },
  mounted() {
    if (localStorage.getItem("abilityAttack")) {
      try {
        const data = localStorage.getItem("abilityAttack");
        this.abilityAttack =
          data !== null ? JSON.parse(data) : this.abilityAttack;
      } catch (e) {
        localStorage.removeItem("abilityAttack");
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
        index = this.abilityAttack.storeData.findIndex(
          data => data?.dataName === this.dataName
        );
      } else {
        state["dataName"] = this.selectedData;
        index = this.abilityAttack.storeData.findIndex(
          data => data?.dataName === this.selectedData
        );
      }
      if (index !== -1) {
        this.abilityAttack.storeData[index] = state;
      } else {
        this.abilityAttack.storeData.push(state);
      }
      const parsed = JSON.stringify(this.abilityAttack);
      localStorage.setItem("abilityAttack", parsed);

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
      const index = this.abilityAttack.storeData.findIndex(
        data => data?.dataName === this.selectedData
      );

      const store = clone(this.abilityAttack.storeData[index]);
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
      const index = this.abilityAttack.storeData.findIndex(
        data => data?.dataName === this.selectedData
      );
      this.abilityAttack.storeData.splice(index, 1);
      this.selectedData = null;

      const parsed = JSON.stringify(this.abilityAttack);
      localStorage.setItem("abilityAttack", parsed);

      this.snackbarText = `データ名${dataName}を削除しました。`;
      this.snackbar = true;
    }
  }
});
</script>
