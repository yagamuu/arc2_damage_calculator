<template>
  <v-card :color="toolBarColor">
    <v-card-title class="subheading"
      ><v-icon class="mr-2">{{ titleIcon }}</v-icon
      >{{ title }}</v-card-title
    >
    <v-divider></v-divider>
    <v-list v-if="unitData" density="compact">
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ユニット名</div>
          <div class="w-50">{{ unitData.name }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">クラス名</div>
          <div class="w-50">{{ unitData.className }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">属性</div>
          <div class="w-50">{{ unitData.element }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">武器種1</div>
          <div class="w-50">
            {{ weaponType(unitData.weaponType1, unitData.weaponSkillLv1) }}
          </div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">武器種2</div>
          <div class="w-50">
            {{ weaponType(unitData.weaponType2, unitData.weaponSkillLv2) }}
          </div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">武器種3</div>
          <div class="w-50">
            {{ weaponType(unitData.weaponType3, unitData.weaponSkillLv3) }}
          </div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">初期装備1</div>
          <div class="w-50">
            {{
              defaultEquipment(
                unitData.defaultEquipment1,
                unitData.defaultEquipmentAttack1
              )
            }}
          </div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">初期装備2</div>
          <div class="w-50">
            {{
              defaultEquipment(
                unitData.defaultEquipment2,
                unitData.defaultEquipmentAttack2
              )
            }}
          </div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">初期装備3</div>
          <div class="w-50">
            {{
              defaultEquipment(
                unitData.defaultEquipment3,
                unitData.defaultEquipmentAttack3
              )
            }}
          </div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">HP</div>
          <div class="w-50">{{ hp }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">MP</div>
          <div class="w-50">{{ mp }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">攻撃力</div>
          <div class="w-50">{{ attack }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">防御力</div>
          <div class="w-50">{{ defense }}</div>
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
          <div class="w-50">{{ agility }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">基本移動力</div>
          <div class="w-50">{{ unitData.basicMove }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">基本魔防御</div>
          <div class="w-50">{{ unitData.basicMagicDefense }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">基本回避率</div>
          <div class="w-50">{{ unitData.basicDodge }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">基本防御率</div>
          <div class="w-50">{{ unitData.basicGuard }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ステータス異常タイプ</div>
          <div class="w-50">{{ unitData.conditionType }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ラヴィッシュ成功率</div>
          <div class="w-50">{{ unitData.ravishRate }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">盗めるアイテム</div>
          <div class="w-50">{{ unitData.stealableItem }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">落とすアイテム</div>
          <div class="w-50">{{ unitData.droppableItem }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ダメージ補正(正面)</div>
          <div class="w-50">{{ unitData.frontDamageScale }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ダメージ補正(左右)</div>
          <div class="w-50">{{ unitData.sideDamageScale }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">ダメージ補正(背後)</div>
          <div class="w-50">{{ unitData.backDamageScale }}</div>
        </div>
      </v-list-item>
      <v-list-item>
        <div class="d-flex">
          <div class="w-50">装備特殊効果追加タイプ</div>
          <div class="w-50">{{ unitData.equipmentEffectType }}</div>
        </div>
      </v-list-item>
    </v-list>
  </v-card>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import type { Side } from "@/types";
import store from "../store";
import * as masterData from "@/domain/masterData";
import * as parameter from "@/domain/parameter";

export default defineComponent({
  components: {},
  props: {
    target: { type: String as PropType<Side>, required: true }
  },
  data() {
    return {
      sharedState: store.state
    };
  },
  computed: {
    unitData() {
      return masterData.findUnit(
        this.sharedState.unitData[this.target].unitName
      );
    },
    classData() {
      return this.unitData && masterData.findClass(this.unitData.className);
    },
    hp() {
      if (this.classData === undefined) {
        return 0;
      }
      return parameter.calcParameter(
        this.classData.baseHitPoint,
        store.state.unitData[this.target].appearanceLv,
        this.classData.hasAppearanceLvHitPointBonus,
        store.state.unitData[this.target].lv,
        this.classData.growHitPoint
      );
    },
    mp() {
      if (this.classData === undefined) {
        return 0;
      }
      return parameter.calcParameter(
        this.classData.baseMagicPoint,
        store.state.unitData[this.target].appearanceLv,
        this.classData.hasAppearanceLvMagicPointBonus,
        store.state.unitData[this.target].lv,
        this.classData.growMagicPoint
      );
    },
    attack() {
      if (this.unitData === undefined) {
        return 0;
      }
      return (
        parameter.fixValue(
          this.sharedState.unitData[this.target].baseAttack *
            this.unitData.basicAttackModifier,
          1,
          2499
        ) / 5
      );
    },
    defense() {
      if (this.unitData === undefined) {
        return 0;
      }
      return (
        parameter.fixValue(
          this.sharedState.unitData[this.target].baseDefense *
            this.unitData.basicDefenseModifier,
          1,
          2499
        ) / 5
      );
    },
    magic() {
      if (this.unitData === undefined) {
        return 0;
      }
      return (
        parameter.fixValue(
          this.sharedState.unitData[this.target].baseMagic *
            this.unitData.basicMagicModifier,
          1,
          2499
        ) / 5
      );
    },
    agility() {
      if (this.unitData === undefined || this.classData === undefined) {
        return 0;
      }
      const baseAgility = parameter.calcParameter(
        this.classData.baseAgility,
        store.state.unitData[this.target].appearanceLv,
        false,
        store.state.unitData[this.target].lv,
        this.classData.growAgility
      );
      return (baseAgility + this.unitData.basicAgilityModifier) / 5;
    },
    title() {
      return this.target === "attack" ? "攻撃側データ詳細" : "防御側データ詳細";
    },
    titleIcon() {
      return this.target === "attack"
        ? "mdi-sword"
        : "mdi-shield-cross-outline";
    },
    toolBarColor() {
      return this.target === "attack" ? "red" : "indigo";
    }
  },
  methods: {
    weaponType(type: string | null, skillLv: number | null) {
      return type !== null ? `${type}(初期熟練Lv:${skillLv})` : "なし";
    },
    defaultEquipment(
      defaultEquipment: string | null,
      defaultEquipmentAttack: number | null
    ) {
      return defaultEquipment !== null
        ? `${defaultEquipment}(初期ATT:${defaultEquipmentAttack})`
        : "なし";
    }
  }
});
</script>
