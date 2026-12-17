<template>
  <unit-profile-card :side="target" :profile="profile" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "@/types";
import { useNormalAttack } from "@/composables/useNormalAttack";
import { calculateUnitProfile } from "@/domain/unitProfile";
import UnitProfileCard from "@/components/Common/UnitProfileCard.vue";

const { target } = defineProps<{ target: Side }>();

const { state } = useNormalAttack();

const profile = computed(() => calculateUnitProfile(state.unitData[target]));
</script>
