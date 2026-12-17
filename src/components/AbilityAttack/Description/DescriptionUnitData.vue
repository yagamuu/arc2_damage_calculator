<template>
  <unit-profile-card :side="target" :profile="profile">
    <template #after-defense>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">魔力</div>
          <div class="w-50">{{ magic }}</div>
        </div>
      </v-list-item>
    </template>
  </unit-profile-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "@/types";
import { useAbilityAttack } from "@/composables/useAbilityAttack";
import {
  calculateUnitProfile,
  calculateDisplayedMagic
} from "@/domain/unitProfile";
import UnitProfileCard from "@/components/Common/UnitProfileCard.vue";

const { target } = defineProps<{ target: Side }>();

const { state } = useAbilityAttack();

const sideInput = computed(() => state.unitData[target]);

const profile = computed(() => calculateUnitProfile(sideInput.value));
const magic = computed(() =>
  calculateDisplayedMagic(sideInput.value.unitName, sideInput.value.baseMagic)
);
</script>
