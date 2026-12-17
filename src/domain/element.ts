import type { StateUnitData, UnitData } from "@/types";

// 防御側フォームの属性弱点・属性耐性のトグルを出すかどうか。
// 計算と同じ判定から決めるため、通常攻撃・特殊能力それぞれのドメインが組み立てる
export interface ElementToggles {
  // トグルのラベルに出す攻撃属性。通常攻撃では攻撃側ユニットが見つからず武器属性も無いとき、
  // 特殊能力では能力に属性が無いか能力が見つからないときに null
  attackElement: string | null;
  canToggleWeakElement: boolean;
  canToggleResistElement: boolean;
}

// スイッチが隠れたときに入力の値を書き換えず計算で無視するのは、スイッチが再び出たときに
// 前の値を効かせ、保存データの読込や攻守の入れ替えでも同じ結果にするため（Issue #117）
export const isWeakElementSwitchedOn = (
  elementToggles: Pick<ElementToggles, "canToggleWeakElement">,
  defenseSide: Pick<StateUnitData, "isWeakElement">
): boolean => elementToggles.canToggleWeakElement && defenseSide.isWeakElement;

// 入力の耐性を elementToggles で絞る理由は isWeakElementSwitchedOn と同じ
export const isResistElementApplied = (
  attackElement: string | null,
  elementToggles: Pick<ElementToggles, "canToggleResistElement">,
  defenseSide: Pick<StateUnitData, "isResistElement">,
  defenseUnit: UnitData
): boolean =>
  (attackElement !== "無" && attackElement === defenseUnit.element) ||
  (elementToggles.canToggleResistElement && defenseSide.isResistElement);
