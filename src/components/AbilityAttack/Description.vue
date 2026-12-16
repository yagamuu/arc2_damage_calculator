<template>
  <v-container>
    <v-row>
      <v-col cols="12" lg="6">
        <description-unit-data target="attack" />
      </v-col>
      <v-col cols="12" lg="6">
        <description-unit-data target="defense" />
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import DescriptionUnitData from "./Description/DescriptionUnitData.vue";
</script>
