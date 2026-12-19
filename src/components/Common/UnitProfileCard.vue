<template>
  <v-card :color="heading.color">
    <v-card-title class="subheading"
      ><v-icon class="mr-2">{{ heading.icon }}</v-icon
      >{{ heading.title }}</v-card-title
    >
    <v-divider></v-divider>
    <v-list v-if="profile" density="compact">
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ユニット名</div>
          <div class="w-50">{{ profile.unitName }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">クラス名</div>
          <div class="w-50">{{ profile.className }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">属性</div>
          <div class="w-50">{{ profile.element }}</div>
        </div>
      </v-list-item>
      <v-list-item
        v-for="(label, index) in profile.weaponTypeLabels"
        :key="`weaponType${index}`"
      >
        <div class="d-flex">
          <div class="w-50">武器種{{ index + 1 }}</div>
          <div class="w-50">
            {{ label }}
          </div>
        </div>
      </v-list-item>
      <v-list-item
        v-for="(label, index) in profile.defaultEquipmentLabels"
        :key="`defaultEquipment${index}`"
      >
        <div class="d-flex">
          <div class="w-50">初期装備{{ index + 1 }}</div>
          <div class="w-50">
            {{ label }}
          </div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">HP</div>
          <div class="w-50">{{ profile.hitPoint }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">MP</div>
          <div class="w-50">{{ profile.magicPoint }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">攻撃力</div>
          <div class="w-50">{{ profile.attack }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">防御力</div>
          <div class="w-50">{{ profile.defense }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">魔力</div>
          <div class="w-50">{{ magic }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">敏捷力</div>
          <div class="w-50">{{ profile.agility }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">基本移動力</div>
          <div class="w-50">{{ profile.basicMove }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">基本魔防御</div>
          <div class="w-50">{{ profile.basicMagicDefense }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">基本回避率</div>
          <div class="w-50">{{ profile.basicDodge }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">基本防御率</div>
          <div class="w-50">{{ profile.basicGuard }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ステータス異常タイプ</div>
          <div class="w-50">{{ profile.conditionType }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ラヴィッシュ成功率</div>
          <div class="w-50">{{ profile.ravishRate }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">盗めるアイテム</div>
          <div class="w-50">{{ profile.stealableItem }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">落とすアイテム</div>
          <div class="w-50">{{ profile.droppableItem }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ダメージ補正(正面)</div>
          <div class="w-50">{{ profile.frontDamageScale }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ダメージ補正(左右)</div>
          <div class="w-50">{{ profile.sideDamageScale }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ダメージ補正(背後)</div>
          <div class="w-50">{{ profile.backDamageScale }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">装備特殊効果追加タイプ</div>
          <div class="w-50">{{ profile.equipmentEffectType }}</div>
        </div>
      </v-list-item>
    </v-list>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "@/types";
import type { UnitProfile } from "@/domain/unitProfile";

const headings = {
  attack: { title: "攻撃側データ詳細", icon: "mdi-sword", color: "red" },
  defense: {
    title: "防御側データ詳細",
    icon: "mdi-shield-cross-outline",
    color: "indigo"
  }
} as const satisfies Record<
  Side,
  { title: string; icon: string; color: string }
>;

const { side } = defineProps<{
  side: Side;
  profile: UnitProfile | undefined;
  magic: number | undefined;
}>();

const heading = computed(() => headings[side]);
</script>
