// 防御側フォームの属性弱点・属性耐性のトグルを出すかどうか。
// 計算と同じ判定から決めるため、通常攻撃・特殊能力それぞれのドメインが組み立てる
export interface ElementToggles {
  // トグルのラベルに出す攻撃属性。攻撃側ユニットが見つからず武器属性も無いときは null
  attackElement: string | null;
  canToggleWeakElement: boolean;
  canToggleResistElement: boolean;
}
