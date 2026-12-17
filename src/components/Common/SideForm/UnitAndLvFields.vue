<template>
  <v-row density="compact">
    <v-col cols="12" sm="4" lg="4">
      <v-autocomplete
        :items="unitNames"
        :model-value="unitName"
        @update:model-value="
          (selectedUnitName: string) => emit('selectUnit', selectedUnitName)
        "
        label="ユニット"
        density="compact"
      ></v-autocomplete>
    </v-col>
    <v-col cols="6" sm="4" lg="4">
      <input-data-form-text-field
        label="Lv"
        :value="lv"
        :normalize="clampLv"
        @update:value="(typedLv: number) => emit('updateLv', typedLv)"
        :min="1"
        :max="1000"
        tooltip="現在のLvを入力してください"
      />
    </v-col>
    <v-col cols="6" sm="4" lg="4">
      <input-data-form-text-field
        has-checkbox
        checkbox-tooltip="任意の登場Lvを設定したい場合チェックしてください"
        label="登場Lv"
        :min="1"
        :max="1000"
        :value="appearanceLv"
        :normalize="clampLv"
        @update:value="
          (typedAppearanceLv: number) =>
            emit('updateAppearanceLv', typedAppearanceLv)
        "
        v-model:checkbox="isAppearanceLvManual"
        tooltip="ユニットの加入時点のLvを入力してください"
      />
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
import InputDataFormTextField from "@/components/Common/InputDataFormTextField.vue";
import { clampLv } from "@/domain/parameter";
import { unitNames } from "@/domain/masterData";

// ユニット・Lv・登場Lv は変えると他の値も連動して書き換えるため、v-model にせず個別のイベントで親へ伝える
const { unitName, lv, appearanceLv } = defineProps<{
  unitName: string;
  lv: number;
  appearanceLv: number;
}>();

const isAppearanceLvManual = defineModel<boolean>("isAppearanceLvManual", {
  required: true
});

const emit = defineEmits<{
  selectUnit: [unitName: string];
  updateLv: [lv: number];
  updateAppearanceLv: [appearanceLv: number];
}>();
</script>
