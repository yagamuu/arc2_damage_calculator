<template>
  <v-btn color="info" variant="elevated" @click="isDialogOpen = true"
    ><v-icon start>mdi-magnify</v-icon>マップデータからユニットを選択</v-btn
  >
  <v-dialog v-model="isDialogOpen" max-width="640">
    <v-card>
      <!-- 狭い画面で見出しが切れないよう折り返す -->
      <v-card-title class="text-headline-medium text-wrap"
        >マップデータからユニットを選択</v-card-title
      >
      <v-card-text>
        <v-select
          label="国"
          :items="countries"
          :model-value="selectedCountry"
          @update:model-value="selectCountry"
          density="compact"
        ></v-select>
        <v-select
          label="マップ"
          :items="maps"
          :model-value="selectedMap"
          @update:model-value="selectMap"
          :disabled="selectedCountry === null"
          density="compact"
        ></v-select>
        <v-select
          v-if="hasAreas"
          label="エリア"
          :items="areaItems"
          :model-value="selectedAreaValue"
          @update:model-value="selectArea"
          density="compact"
        ></v-select>
        <v-select
          label="出現敵"
          :items="appearingEnemyItems"
          v-model="selectedAppearingEnemy"
          :disabled="appearingEnemyItems.length === 0"
          density="compact"
        ></v-select>
      </v-card-text>
      <v-card-actions class="flex-wrap">
        <v-btn
          color="red"
          variant="elevated"
          :disabled="selectedAppearingEnemy === null"
          @click="applyTo('attack')"
          >攻撃側に反映</v-btn
        >
        <v-btn
          color="indigo"
          variant="elevated"
          :disabled="selectedAppearingEnemy === null"
          @click="applyTo('defense')"
          >防御側に反映</v-btn
        >
        <v-spacer></v-spacer>
        <v-btn variant="text" @click="isDialogOpen = false">閉じる</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import type { AppearingEnemy, Side } from "@/types";
import {
  listCountries,
  listMaps,
  listAreas,
  listAppearingEnemies,
  formatAppearingEnemyLabel
} from "@/domain/appearingEnemy";

const emit = defineEmits<{
  select: [side: Side, appearingEnemy: AppearingEnemy];
}>();

// 選んだ国〜出現敵は閉じても残す。続けて反対側にも同じ場所の敵を入れやすいように
const isDialogOpen = ref(false);
const selectedCountry = ref<string | null>(null);
const selectedMap = ref<string | null>(null);
// エリアに分かれていないマップでは、エリアの「無し」（null）を選んだものとして扱う。
// セレクトの値の null は「未選択」の意味になるため、エリアの「無し」は別の値で表す
const noAreaValue = "（エリアの指定なし）";
const selectedAreaValue = ref<string | null>(null);
const selectedAppearingEnemy = ref<AppearingEnemy | null>(null);

const countries = listCountries();

const maps = computed(() =>
  selectedCountry.value === null ? [] : listMaps(selectedCountry.value)
);

const areas = computed(() =>
  selectedCountry.value === null || selectedMap.value === null
    ? []
    : listAreas(selectedCountry.value, selectedMap.value)
);

const hasAreas = computed(() => areas.value.some(area => area !== null));

const areaItems = computed(() =>
  areas.value.map(area => ({
    title: area ?? noAreaValue,
    value: area ?? noAreaValue
  }))
);

// エリアのセレクトを出さないマップでは、エリアの「無し」を選んだことになる
const resolvedArea = computed((): { area: string | null } | undefined => {
  if (!hasAreas.value) {
    return areas.value.length > 0 ? { area: null } : undefined;
  }
  if (selectedAreaValue.value === null) {
    return undefined;
  }
  return {
    area:
      selectedAreaValue.value === noAreaValue ? null : selectedAreaValue.value
  };
});

const appearingEnemyItems = computed(() => {
  if (
    selectedCountry.value === null ||
    selectedMap.value === null ||
    resolvedArea.value === undefined
  ) {
    return [];
  }
  return listAppearingEnemies(
    selectedCountry.value,
    selectedMap.value,
    resolvedArea.value.area
  ).map(appearingEnemy => ({
    title: formatAppearingEnemyLabel(appearingEnemy),
    value: appearingEnemy
  }));
});

// 上のセレクトを変えたら、それより下の選択を空にする
const selectCountry = (country: string | null): void => {
  selectedCountry.value = country;
  selectedMap.value = null;
  selectedAreaValue.value = null;
  selectedAppearingEnemy.value = null;
};

const selectMap = (map: string | null): void => {
  selectedMap.value = map;
  selectedAreaValue.value = null;
  selectedAppearingEnemy.value = null;
};

const selectArea = (areaValue: string | null): void => {
  selectedAreaValue.value = areaValue;
  selectedAppearingEnemy.value = null;
};

const applyTo = (side: Side): void => {
  if (selectedAppearingEnemy.value === null) {
    return;
  }
  emit("select", side, selectedAppearingEnemy.value);
  isDialogOpen.value = false;
};
</script>
