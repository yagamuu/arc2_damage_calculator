import { reactive, computed } from "vue";
import type { AppearingEnemy, Side } from "@/types";
import type {
  AbilityAttackStateCheckboxInterface,
  AbilityAttackStateInterface,
  AbilityAttackStateUnitData
} from "@/types/AbilityAttack/State";
import {
  calculateAbilityAttack,
  listSelectableAbilityNames,
  selectAbilityAttackUnit,
  selectAbilityAttackAppearingEnemy,
  updateAbilityAttackLv,
  updateAbilityAttackAppearanceLv
} from "@/domain/abilityAttack";

const createInitialSideInput = (): AbilityAttackStateUnitData => ({
  unitName: "アーク",
  lv: 47,
  appearanceLv: 47,
  baseAttack: 123,
  baseDefense: 112,
  debuff: 0,
  attackBuff: 0,
  defenseBuff: 0,
  isWeakEnemy: false,
  isPoison: false,
  isNoWeapon: false,
  isNoArmor: false,
  weaponAttack: 0,
  equipmentAttack: 0,
  equipmentSlayer: 0,
  armorDefense1: 0,
  armorDefense2: 0,
  equipmentDefense: 0,
  equipmentGuard: 0,
  isWeakElement: false,
  isResistElement: false,
  abilityName: "バーングラウンド",
  abilityLv: 1,
  baseMagic: 107,
  magicBuff: 0,
  equipmentMagic: 0,
  equipmentMagicDefense: 0
});

const createInitialCheckbox = (): AbilityAttackStateCheckboxInterface => ({
  appearanceLv: true,
  baseAttack: false,
  baseDefense: false,
  baseMagic: false
});

// モジュールの評価時に 1 度だけ作り、どのコンポーネントからも同じ state を使う。
// タブを切り替えてコンポーネントが作り直されても入力が保たれる（ADR-0004）
const state: AbilityAttackStateInterface = reactive({
  unitData: {
    attack: createInitialSideInput(),
    defense: createInitialSideInput()
  },
  checkbox: {
    attack: createInitialCheckbox(),
    defense: createInitialCheckbox()
  }
});

const calculation = computed(() =>
  calculateAbilityAttack(state.unitData.attack, state.unitData.defense)
);

const selectableAbilityNames = computed(() =>
  listSelectableAbilityNames(state.unitData.attack.unitName)
);

const linkedSideOf = (side: Side) => ({
  input: state.unitData[side],
  checkbox: state.checkbox[side]
});

// ユニットが変わると、攻撃側の特殊能力は選べるものの先頭に変える
const assignSelectedUnit = (
  side: Side,
  updated: ReturnType<typeof selectAbilityAttackUnit>
): void => {
  state.unitData[side] = updated.input;
  state.checkbox[side] = updated.checkbox;

  if (side === "attack") {
    state.unitData.attack.abilityName = selectableAbilityNames.value[0];
  }
};

const selectUnit = (side: Side, unitName: string): void => {
  assignSelectedUnit(
    side,
    selectAbilityAttackUnit(linkedSideOf(side), unitName)
  );
};

const selectAppearingEnemy = (
  side: Side,
  appearingEnemy: AppearingEnemy
): void => {
  assignSelectedUnit(
    side,
    selectAbilityAttackAppearingEnemy(linkedSideOf(side), appearingEnemy)
  );
};

const updateLv = (side: Side, lv: number): void => {
  state.unitData[side] = updateAbilityAttackLv(linkedSideOf(side), lv);
};

const updateAppearanceLv = (side: Side, appearanceLv: number): void => {
  state.unitData[side] = updateAbilityAttackAppearanceLv(
    linkedSideOf(side),
    appearanceLv
  );
};

// 手入力のチェックは入れ替えない（入れ替えはユニットの入力だけが対象）
const swapSides = (): void => {
  const attack = state.unitData.attack;
  state.unitData.attack = state.unitData.defense;
  state.unitData.defense = attack;
};

// 手入力のチェックは初期値に戻さない
const resetSides = (): void => {
  state.unitData.attack = createInitialSideInput();
  state.unitData.defense = createInitialSideInput();
};

// 呼び出し側で複製したものを渡す。保存一覧の要素をそのまま state にすると、
// 入力を変えたときに一覧の中身まで書き換わる
const applySavedData = (saved: AbilityAttackStateInterface): void => {
  state.unitData.attack = saved.unitData.attack;
  state.unitData.defense = saved.unitData.defense;
  state.checkbox.attack = saved.checkbox.attack;
  state.checkbox.defense = saved.checkbox.defense;
};

export const useAbilityAttack = () => ({
  state,
  calculation,
  selectableAbilityNames,
  selectUnit,
  selectAppearingEnemy,
  updateLv,
  updateAppearanceLv,
  swapSides,
  resetSides,
  applySavedData
});
