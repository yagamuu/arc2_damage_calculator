// null を許すのは実データに null があるフィールドだけにする（UnitData と同じ方針）
export interface AppearingEnemy {
  country: string;
  map: string;
  // エリアに分かれていないマップでは null
  area: string | null;
  // 元資料の名前（表記ゆれはそろえたもの）。用心棒ジェフリーのようにユニット一覧に無い名前もある
  enemyName: string;
  // 反映するユニット。enemyName と同じことが多い
  unitName: string;
  // 元資料で Lv が分からないものは null
  lv: number | null;
  weapon: string | null;
}
