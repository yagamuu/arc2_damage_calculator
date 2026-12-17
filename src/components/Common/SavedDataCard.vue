<template>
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
          :items="entries"
          v-model="selectedDataName"
          density="compact"
        ></v-autocomplete>
        <!-- ボタン 3 つは左右の余白があると枠に収まらない。Vuetify 2 では枠からはみ出して表示されたが、
             Vuetify 3 以降のカードは、はみ出した部分を表示しないため、余白をなくし、狭い画面では折り返す -->
        <v-card-actions class="flex-wrap px-0">
          <v-btn color="red" variant="elevated" @click="saveEntry">保存</v-btn>
          <v-btn color="info" variant="elevated" @click="loadEntry">読込</v-btn>
          <v-btn color="grey" variant="elevated" @click="deleteEntry"
            >削除</v-btn
          >
        </v-card-actions>
      </v-card-text>
    </v-sheet>
  </v-card>
  <v-snackbar v-model="isNotificationShown">
    {{ notificationMessage }}
    <template v-slot:actions>
      <v-btn color="pink" variant="text" @click="isNotificationShown = false">
        Close
      </v-btn>
    </template>
  </v-snackbar>
</template>

<script setup lang="ts" generic="I extends object, C extends object">
import {
  useSavedData,
  type SavedDataStorageKey,
  type SavedSides
} from "@/composables/useSavedData";

const { storageKey, captureSides, applySides } = defineProps<{
  storageKey: SavedDataStorageKey;
  captureSides: () => SavedSides<I, C>;
  applySides: (sides: SavedSides<I, C>) => void;
}>();

// 親は固定の値を渡すので、setup の時点の props で 1 度だけ作る
const {
  entries,
  dataName,
  selectedDataName,
  notificationMessage,
  isNotificationShown,
  saveEntry,
  loadEntry,
  deleteEntry
} = useSavedData<I, C>(storageKey, captureSides, applySides);
</script>
