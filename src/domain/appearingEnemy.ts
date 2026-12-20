import type { AppearingEnemy } from "@/types";
import appearingEnemyList from "@/assets/appearingEnemyData.json";

// JSON から推論される型（area・lv・weapon が null を含む）を AppearingEnemy へ代入できるかで、
// 生成したデータと型の食い違いが型チェックで分かるようにする
const appearingEnemies: AppearingEnemy[] = appearingEnemyList;

const listUniqueInOrder = <T>(values: T[]): T[] => [...new Set(values)];

// 並びはすべて元資料に現れた順（生成したデータの並び）
export const listCountries = (): string[] =>
  listUniqueInOrder(appearingEnemies.map(enemy => enemy.country));

export const listMaps = (country: string): string[] =>
  listUniqueInOrder(
    appearingEnemies
      .filter(enemy => enemy.country === country)
      .map(enemy => enemy.map)
  );

// エリアに分かれていないマップは [null]。エリアのある出現敵と無い出現敵が混ざるマップもある
export const listAreas = (country: string, map: string): (string | null)[] =>
  listUniqueInOrder(
    appearingEnemies
      .filter(enemy => enemy.country === country && enemy.map === map)
      .map(enemy => enemy.area)
  );

export const listAppearingEnemies = (
  country: string,
  map: string,
  area: string | null
): AppearingEnemy[] =>
  appearingEnemies.filter(
    enemy =>
      enemy.country === country && enemy.map === map && enemy.area === area
  );

// 名前と反映するユニットが違うときは、反映したら画面のユニット名が変わる理由が分かるようにユニットを添える
export const formatAppearingEnemyLabel = (
  appearingEnemy: AppearingEnemy
): string => {
  const lv = appearingEnemy.lv === null ? "Lv不明" : `Lv${appearingEnemy.lv}`;
  const unit =
    appearingEnemy.enemyName === appearingEnemy.unitName
      ? ""
      : `［${appearingEnemy.unitName}］`;
  const weapon =
    appearingEnemy.weapon === null ? "" : `（${appearingEnemy.weapon}）`;
  return `${lv} ${appearingEnemy.enemyName}${unit}${weapon}`;
};
