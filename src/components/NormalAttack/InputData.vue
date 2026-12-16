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
                :items="savedList.storeData"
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

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import InputDataForm from "./InputData/InputDataForm.vue";
import { useNormalAttack } from "@/composables/useNormalAttack";
import type { NormalAttackStateInterface } from "@/types/NormalAttack/State";
import clone from "clone";

interface LocalStorageNormalAttack extends NormalAttackStateInterface {
  dataName: string;
}

interface NormalAttackSavedList {
  storeData: Array<LocalStorageNormalAttack>;
}

const { state, calculation, resetSides, applySavedData } = useNormalAttack();

const savedList = ref<NormalAttackSavedList>({ storeData: [] });
const selectedData = ref<string | null>(null);
const dataName = ref("");
const snackbarText = ref("");
const snackbar = ref(false);
// 保存データに含めない、このタブだけの入力
const damageThreshold = ref(0);

const damageThresholdProbabilityMessage = computed(
  () =>
    calculation.value
      .calculateProbabilityOfDamageAtLeast(Number(damageThreshold.value))
      .toFixed(2) + "％"
);

const showMessage = (text: string) => {
  snackbarText.value = text;
  snackbar.value = true;
};

const findSavedIndex = (name: string) =>
  savedList.value.storeData.findIndex(data => data?.dataName === name);

onMounted(() => {
  if (localStorage.getItem("normalAttack")) {
    try {
      const data = localStorage.getItem("normalAttack");
      savedList.value = data !== null ? JSON.parse(data) : savedList.value;
    } catch {
      localStorage.removeItem("normalAttack");
    }
  }
});

const saveData = () => {
  const savedName = dataName.value || selectedData.value;
  if (!savedName) {
    showMessage("データ名の入力、またはデータの選択をして下さい。");
    return;
  }

  const entry: LocalStorageNormalAttack = {
    ...JSON.parse(JSON.stringify(state)),
    dataName: savedName
  };
  const index = findSavedIndex(savedName);
  if (index !== -1) {
    savedList.value.storeData[index] = entry;
  } else {
    savedList.value.storeData.push(entry);
  }
  localStorage.setItem("normalAttack", JSON.stringify(savedList.value));

  dataName.value = "";
  showMessage(`データ名${savedName}を保存しました。`);
};

const loadData = () => {
  if (!selectedData.value) {
    showMessage("データ名を選択して下さい。");
    return;
  }
  const loadedName = selectedData.value;
  const index = findSavedIndex(loadedName);

  applySavedData(clone(savedList.value.storeData[index]));

  showMessage(`データ名${loadedName}を読み込みました。`);
};

const deleteData = () => {
  if (!selectedData.value) {
    showMessage("データ名を選択して下さい。");
    return;
  }

  const deletedName = selectedData.value;
  const index = findSavedIndex(deletedName);
  savedList.value.storeData.splice(index, 1);
  selectedData.value = null;

  localStorage.setItem("normalAttack", JSON.stringify(savedList.value));

  showMessage(`データ名${deletedName}を削除しました。`);
};
</script>
