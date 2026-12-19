<template>
  <unit-profile-card :side="target" :profile="profile" :magic="magic" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "@/types";
import { useNormalAttack } from "@/composables/useNormalAttack";
import {
  calculateUnitProfile,
  calculateDisplayedMagicFromLv
} from "@/domain/unitProfile";
import UnitProfileCard from "@/components/Common/UnitProfileCard.vue";

const { target } = defineProps<{ target: Side }>();

const { state } = useNormalAttack();

const sideInput = computed(() => state.unitData[target]);

const profile = computed(() => calculateUnitProfile(sideInput.value));
const magic = computed(() => calculateDisplayedMagicFromLv(sideInput.value));
</script>
