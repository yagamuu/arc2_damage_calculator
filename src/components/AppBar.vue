<template>
  <v-app-bar absolute>
    <!-- Vuetify 2 では画面上部に固定せず、ページと一緒にスクロールしていたため absolute にする -->
    <v-toolbar-title>アークザラッド2 ダメージ計算機(改)</v-toolbar-title>
    <v-spacer></v-spacer>
    <v-switch
      v-model="isDarkTheme"
      class="flex-grow-0"
      hide-details
      inset="material"
      label="ダークモード"
    ></v-switch>
    <v-btn
      color="primary"
      variant="elevated"
      @click.stop="isDialogOpen = true"
      class="ml-3"
    >
      クレジット
    </v-btn>
    <v-dialog v-model="isDialogOpen" max-width="640">
      <v-card>
        <v-card-title class="text-headline-medium">クレジット</v-card-title>

        <v-card-text>
          <p>
            各種データ元:
            <a
              href="http://arinosu.ari-jigoku.com/arc2/index.html"
              target="_blank"
              rel="noopener"
              >アークザラッド２データベース</a
            >(ありのす様)<br />
            出現敵データ元:
            <a
              href="https://www.h-eba.jp/arc2/index.html"
              target="_blank"
              rel="noopener"
              >アーク・ザ・ラッド&#x3000;マニアックデータ</a
            >
          </p>
          計算機制作:
          <a href="https://twitter.com/yagamuu" target="_blank" rel="noopener"
            >@yagamuu</a
          >
        </v-card-text>

        <v-card-actions>
          <v-spacer></v-spacer>

          <v-btn
            color="green-darken-1"
            variant="text"
            @click="isDialogOpen = false"
          >
            閉じる
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-app-bar>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { useTheme } from "vuetify";

const isDialogOpen = ref(false);
const theme = useTheme();
const isDarkTheme = computed({
  get: () => theme.global.name.value === "dark",
  set: (isDark: boolean) => {
    theme.change(isDark ? "dark" : "light");
  }
});
</script>
