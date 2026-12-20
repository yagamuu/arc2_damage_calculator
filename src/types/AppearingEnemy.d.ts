// null を許すのは実データに null があるフィールドだけにする（UnitData と同じ方針）
export interface AppearingEnemy {
  country: string;
  map: string;
  // エリアに分かれていないマップでは null
  area: string | null;
  unitName: string;
  // 元資料で Lv が分からないものは null
  lv: number | null;
  weapon: string | null;
}
