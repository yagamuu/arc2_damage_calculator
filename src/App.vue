<template>
  <v-app>
    <app-bar />
    <v-main>
      <contents />
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import AppBar from "./components/AppBar.vue";
import Contents from "./components/Contents.vue";
</script>
