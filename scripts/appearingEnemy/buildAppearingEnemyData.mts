// 保存済みの元資料の HTML から src/assets/appearingEnemyData.json を作る（#123）。
//
// 元資料: アーク・ザ・ラッド マニアックデータ（https://www.h-eba.jp/arc2/arc2/arc2.html の
// 「地域別モンスターと得られるアイテム」配下）。他サイトのページそのものなので HTML はコミットせず、
// 実行のたびに外部へアクセスしないよう取得と変換を分けている。取得は次のコマンドで行う
// （サイトに負荷をかけないよう 1 秒ずつ空ける）:
//
//   mkdir -p scripts/appearingEnemy/source && cd scripts/appearingEnemy/source && \
//   for p in e_aldia yagos w_aldia clenia forles smeria romaria1 grey brakia millmana balballard \
//     amieg alalatos dungeon allibasha needel pole romaria2 castle; do \
//     sleep 1; curl -s -o $p.html https://www.h-eba.jp/arc2/arc2/monster/$p.html; done
//
// 実行: npm run build:appearing-enemy-data
// 標準出力の「除外した名前」は、対応表（overrides.mts）に入れるかを決める対象、「使われなかった表の項目」は
// 元資料か規則が変わって不要になった項目、「マップとエリア」は上書き表を見直すための一覧

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { AppearingEnemy } from "../../src/types/AppearingEnemy";
import { monsterPages } from "./pages.mts";
import { parseMonsterPage } from "./parseMonsterPage.mts";
import { convertMonsterPage, type UnitCatalog } from "./convertRows.mts";
import {
  unitNameAliases,
  locationOverrides,
  mapRenames,
  excludedEnemyNames,
  unitNamesByEnemyName,
  unitNamesByEnemyNameAndLv,
  lvsByEnemyName
} from "./overrides.mts";

const resolvePath = (relativePath: string): string =>
  fileURLToPath(new URL(relativePath, import.meta.url));

const loadJson = <T,>(relativePath: string): T =>
  JSON.parse(readFileSync(resolvePath(relativePath), "utf-8")) as T;

const loadUnitCatalog = (): UnitCatalog => {
  const units = loadJson<{ name: string; bookLv: number | null }[]>(
    "../../src/assets/unitData.json"
  );
  const allies = loadJson<{ unitName: string }[]>(
    "../../src/assets/initUnitLv.json"
  );
  return {
    // 図鑑Lv 0 を「持たない」と扱ってきたので（linkedInput.ts の applyInitialLv）、真偽値で判定する
    enemyUnitNames: new Set(
      units.filter(unit => unit.bookLv).map(unit => unit.name)
    ),
    allyUnitNames: new Set(allies.map(ally => ally.unitName))
  };
};

const shiftJisDecoder = new TextDecoder("shift_jis");

const appearingEnemyKey = (enemy: AppearingEnemy): string =>
  JSON.stringify([
    enemy.country,
    enemy.map,
    enemy.area,
    enemy.enemyName,
    enemy.unitName,
    enemy.lv,
    enemy.weapon
  ]);

const catalog = loadUnitCatalog();
const tables = {
  aliases: unitNameAliases,
  locationOverrides,
  mapRenames,
  excludedEnemyNames,
  unitNamesByEnemyName,
  unitNamesByEnemyNameAndLv,
  lvsByEnemyName
};
const appearingEnemies = new Map<string, AppearingEnemy>();
const allyNames = new Set<string>();
const unknownNames = new Set<string>();
const excludedNames = new Set<string>();
const usedMapRenameKeys = new Set<string>();
const usedAliases = new Set<string>();
const usedLocationOverrideKeys = new Set<string>();
const usedUnitNameKeys = new Set<string>();
const usedLvKeys = new Set<string>();

for (const page of monsterPages) {
  const html = shiftJisDecoder.decode(
    readFileSync(resolvePath(`./source/${page.fileName}.html`))
  );
  const converted = convertMonsterPage(
    page,
    parseMonsterPage(html),
    catalog,
    tables
  );
  for (const enemy of converted.appearingEnemies) {
    const key = appearingEnemyKey(enemy);
    if (!appearingEnemies.has(key)) {
      appearingEnemies.set(key, enemy);
    }
  }
  converted.allyNames.forEach(name => allyNames.add(name));
  converted.unknownNames.forEach(name => unknownNames.add(name));
  converted.excludedNames.forEach(name => excludedNames.add(name));
  converted.usedMapRenameKeys.forEach(key => usedMapRenameKeys.add(key));
  converted.usedAliases.forEach(name => usedAliases.add(name));
  converted.usedLocationOverrideKeys.forEach(key =>
    usedLocationOverrideKeys.add(key)
  );
  converted.usedUnitNameKeys.forEach(key => usedUnitNameKeys.add(key));
  converted.usedLvKeys.forEach(key => usedLvKeys.add(key));
}

const appearingEnemyList = [...appearingEnemies.values()];
writeFileSync(
  resolvePath("../../src/assets/appearingEnemyData.json"),
  JSON.stringify(appearingEnemyList, null, 2) + "\n"
);

console.log(`出現敵: ${appearingEnemyList.length} 件`);
console.log(`\n除外した名前（味方と同じ名前）: ${[...allyNames].join("、")}`);
console.log(
  `\n除外した名前（ユニット一覧に無い）: ${[...unknownNames].join("、")}`
);
console.log(
  `\n除外した名前（除外する名前の一覧）: ${[...excludedNames].join("、")}`
);

const unusedAliases = Object.keys(unitNameAliases).filter(
  name => !usedAliases.has(name)
);
const unusedOverrideKeys = Object.keys(locationOverrides).filter(
  key => !usedLocationOverrideKeys.has(key)
);
const unusedMapRenameKeys = Object.keys(mapRenames).filter(
  key => !usedMapRenameKeys.has(key)
);
const unusedExcludedNames = [...excludedEnemyNames].filter(
  name => !excludedNames.has(name)
);
const unusedUnitNameKeys = [
  ...Object.keys(unitNamesByEnemyName),
  ...Object.keys(unitNamesByEnemyNameAndLv)
].filter(key => !usedUnitNameKeys.has(key));
const unusedLvKeys = Object.keys(lvsByEnemyName).filter(
  name => !usedLvKeys.has(name)
);
const unusedTableItems = [
  ...unusedAliases,
  ...unusedOverrideKeys,
  ...unusedMapRenameKeys,
  ...unusedExcludedNames,
  ...unusedUnitNameKeys,
  ...unusedLvKeys
];
if (unusedTableItems.length > 0) {
  console.log("\n使われなかった表の項目:");
  unusedTableItems.forEach(item => console.log(`  ${item}`));
}

console.log("\nマップとエリア:");
const areasByMap = new Map<string, Set<string>>();
for (const enemy of appearingEnemyList) {
  const mapKey = `${enemy.country} / ${enemy.map}`;
  const areas = areasByMap.get(mapKey) ?? new Set<string>();
  areas.add(enemy.area ?? "（なし）");
  areasByMap.set(mapKey, areas);
}
for (const [mapKey, areas] of areasByMap) {
  console.log(`  ${mapKey}: ${[...areas].join(" | ")}`);
}
