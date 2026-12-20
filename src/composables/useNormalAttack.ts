import { reactive, computed } from "vue";
import type { AppearingEnemy, Side, StateCheckboxInterface } from "@/types";
import type {
  NormalAttackStateInterface,
  NormalAttackStateUnitData
} from "@/types/NormalAttack/State";
import {
  calculateNormalAttack,
  selectNormalAttackUnit,
  selectNormalAttackAppearingEnemy,
  updateNormalAttackLv,
  updateNormalAttackAppearanceLv
} from "@/domain/normalAttack";

const createInitialSideInput = (): NormalAttackStateUnitData => ({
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
  isCritical: false,
  isBonusToFlyable: false,
  weaponAttack: 0,
  weaponElement: 0,
  equipmentAttack: 0,
  equipmentSlayer: 0,
  armorDefense1: 0,
  armorDefense2: 0,
  equipmentDefense: 0,
  equipmentGuard: 0,
  weaponSkillLv: 1,
  counterLv: 2,
  charge: 0,
  direction: 0,
  isDying: false,
  isWeakElement: false,
  isResistElement: false,
  isCounter: false
});

const createInitialCheckbox = (): StateCheckboxInterface => ({
  appearanceLv: true,
  baseAttack: false,
  baseDefense: false
});

// モジュールの評価時に 1 度だけ作り、どのコンポーネントからも同じ state を使う。
// タブを切り替えてコンポーネントが作り直されても入力が保たれる（ADR-0004）
const state: NormalAttackStateInterface = reactive({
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
  calculateNormalAttack(state.unitData.attack, state.unitData.defense)
);

const linkedSideOf = (side: Side) => ({
  input: state.unitData[side],
  checkbox: state.checkbox[side]
});

const selectUnit = (side: Side, unitName: string): void => {
  const updated = selectNormalAttackUnit(linkedSideOf(side), unitName);
  state.unitData[side] = updated.input;
  state.checkbox[side] = updated.checkbox;
};

const selectAppearingEnemy = (
  side: Side,
  appearingEnemy: AppearingEnemy
): void => {
  const updated = selectNormalAttackAppearingEnemy(
    linkedSideOf(side),
    appearingEnemy
  );
  state.unitData[side] = updated.input;
  state.checkbox[side] = updated.checkbox;
};

const updateLv = (side: Side, lv: number): void => {
  state.unitData[side] = updateNormalAttackLv(linkedSideOf(side), lv);
};

const updateAppearanceLv = (side: Side, appearanceLv: number): void => {
  state.unitData[side] = updateNormalAttackAppearanceLv(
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
const applySavedData = (saved: NormalAttackStateInterface): void => {
  state.unitData.attack = saved.unitData.attack;
  state.unitData.defense = saved.unitData.defense;
  state.checkbox.attack = saved.checkbox.attack;
  state.checkbox.defense = saved.checkbox.defense;
};

export const useNormalAttack = () => ({
  state,
  calculation,
  selectUnit,
  selectAppearingEnemy,
  updateLv,
  updateAppearanceLv,
  swapSides,
  resetSides,
  applySavedData
});
