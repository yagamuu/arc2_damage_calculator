<template>
  <v-container>
    <p>
      ダメージ：0～9999<br />
      期待値：****
    </p>
    <v-text-field
      type="number"
      min="0"
      max="32767"
      style="max-width: 350px"
      label="入力値以上のダメージが発生する確率"
      messages="**.**%"
      density="compact"
    ></v-text-field>
  </v-container>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  components: {}
});
</script>
