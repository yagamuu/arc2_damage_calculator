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

// 攻撃属性が null（属性の無い特殊能力）でも null !== "無" で耐性が効きうるのは、現行の判定を保つため
export const isResistElementApplied = (
  attackElement: string | null,
  defenseSide: Pick<StateUnitData, "isResistElement">,
  defenseUnit: UnitData
): boolean =>
  attackElement !== "無" &&
  (attackElement === defenseUnit.element || defenseSide.isResistElement);
