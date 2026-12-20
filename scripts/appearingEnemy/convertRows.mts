import type { AppearingEnemy } from "../../src/types/AppearingEnemy";
import type { MonsterPage } from "./pages.mts";
import type { MonsterPageSection } from "./parseMonsterPage.mts";
import { sectionMapNames, type MapAndArea } from "./overrides.mts";

// 名前の先頭の識別子（ボス・ギルド戦闘など、このアプリに関係のない区別）は半角英大文字で、
// 後ろに半角スペースが付くものと付かないもの（BWジーン）がある。
// 英字の直後が「-」の TYPE-Aクローン は名前の一部なので、直後が半角スペースか ASCII 以外のときだけ外す
const monsterNameIdentifierPattern = /^[A-Z]+(?: |(?=\P{ASCII}))/u;
const headcountNotePattern = /[(（][0-9０-９]+体[)）]$/;

export const stripMonsterNameNotes = (rawName: string): string =>
  rawName
    .replace(monsterNameIdentifierPattern, "")
    .replace(headcountNotePattern, "")
    // 元資料はマイナス記号、unitData.json は全角ハイフンマイナスで書いている（ＳＡ－１００ など）
    .replace(/−/g, "－")
    .trim();

export interface LvAndWeapon {
  lv: number | null;
  weapon: string | null;
}

const lvAndWeaponPattern = /^(\d+|\*+)\s*(.*)$/;
const noWeaponMarks = new Set(["−", "－", "-"]);
const monsterTypeNotePattern = /^[(（](.+)・タイプ[)）]$/;

const isMonsterNoteLine = (line: string): boolean =>
  line.startsWith("(") || line.startsWith("（");

// ピエール・ベロニカの (ネクロマンサー・タイプ) のように、同じ名前の敵の正体を書いた補足の行から、
// 正体のユニット名を取り出す
export const extractMonsterType = (lines: string[]): string | null =>
  lines
    .map(line => line.trim().match(monsterTypeNotePattern)?.[1])
    .find(type => type !== undefined) ?? null;

// 「**、46 アイアンナックル」の「**」のように武器を書いていない部分は、同じ武器を省略したものとみなし、
// 同じ行の後ろの部分、無ければ前の行の武器で補う。
// Lv の行が無いもの（B50Ｆのちょこ）は、Lv も武器も分からない 1 体として扱う
export const splitLvAndWeapon = (lines: string[]): LvAndWeapon[] => {
  const parts = lines
    // (ネクロマンサー・タイプ) のような補足の行は Lv を持たない
    .filter(line => !isMonsterNoteLine(line))
    .map(line =>
      line
        .split("、")
        .map(part => part.trim().match(lvAndWeaponPattern))
        .filter(match => match !== null)
        .map(([, lvText, weaponText]) => ({
          lv: lvText.startsWith("*") ? null : Number(lvText),
          weaponText: weaponText.trim()
        }))
    );

  const lvAndWeapons: LvAndWeapon[] = [];
  let previousWeapon: string | null = null;
  for (const lineParts of parts) {
    lineParts.forEach((part, index) => {
      const writtenWeapon =
        part.weaponText !== ""
          ? part.weaponText
          : lineParts.slice(index + 1).find(later => later.weaponText !== "")
              ?.weaponText;
      const weaponText = writtenWeapon ?? previousWeapon ?? "";
      const weapon =
        weaponText === "" || noWeaponMarks.has(weaponText) ? null : weaponText;
      lvAndWeapons.push({ lv: part.lv, weapon });
      previousWeapon = weapon;
    });
  }
  return lvAndWeapons.length > 0 ? lvAndWeapons : [{ lv: null, weapon: null }];
};

// 同じ場所での戦闘の区別（(最初の戦闘)・＃１４）や条件（(赤外線に触れる)・※…）を書いた行
const isLocationNoteLine = (line: string): boolean => /^[(（＃※]/.test(line);
// 時期による敵の違いは Lv で見分けられるので、時期の括弧を外して同じマップにまとめる
const periodNotePattern = /[(（](過去|ロマリア、キメ研破壊[前後])[)）]/g;

const trailingParenthesesPattern = /^(.+?)[(（](.+)[)）]$/;
const floorPattern = /^(.+?)\s*([BＢ]?\s*[0-9０-９]+[FＦ].*)$/;

export const locationOverrideKey = (
  page: MonsterPage,
  sectionHeading: string,
  location: string
): string => `${page.fileName}|${sectionHeading}|${location}`;

const normalizeLocation = (locationLines: string[]): string => {
  const location =
    locationLines.filter(line => !isLocationNoteLine(line)).at(-1) ?? "";
  return location
    .replace(/^[ＳＧ]/, "")
    .replace(periodNotePattern, "")
    .trim();
};

const splitIntoMapAndArea = (location: string): MapAndArea => {
  const parenthesesMatch = location.match(trailingParenthesesPattern);
  if (parenthesesMatch) {
    return {
      map: parenthesesMatch[1].trim(),
      area: parenthesesMatch[2].trim()
    };
  }
  const floorMatch = location.match(floorPattern);
  if (floorMatch) {
    return { map: floorMatch[1].trim(), area: floorMatch[2].trim() };
  }
  const separatorIndex = location.indexOf("・");
  if (separatorIndex > 0) {
    return {
      map: location.slice(0, separatorIndex),
      area: location.slice(separatorIndex + 1)
    };
  }
  return { map: location, area: null };
};

export const resolveLocation = (
  page: MonsterPage,
  sectionHeading: string,
  locationLines: string[],
  locationOverrides: Record<string, MapAndArea>
): MapAndArea => {
  const location = normalizeLocation(locationLines);
  const overridden =
    locationOverrides[locationOverrideKey(page, sectionHeading, location)];
  if (overridden) {
    return overridden;
  }
  if (sectionHeading === page.countrySectionHeading) {
    return splitIntoMapAndArea(location);
  }
  return {
    map: sectionMapNames[sectionHeading] ?? sectionHeading,
    area: location
  };
};

export interface UnitCatalog {
  // 図鑑Lvを持つユニット。対応表に無い出現敵は、名前がこれに一致するときだけ候補に出す
  enemyUnitNames: Set<string>;
  // 加入する味方。同じ名前の敵は性能が違うことがあるので、対応表で決めたときだけ対応づける
  allyUnitNames: Set<string>;
}

export interface ConversionTables {
  aliases: Record<string, string>;
  locationOverrides: Record<string, MapAndArea>;
  // キーは `${国}|${規則や上書き表で決めたマップ名}`
  mapRenames: Record<string, string>;
  // ダメージ計算の相手にならないので出さない出現敵の名前
  excludedEnemyNames: Set<string>;
  // 出現敵の名前 → 反映するユニット
  unitNamesByEnemyName: Record<string, string>;
  // Lv で反映するユニットが変わる出現敵。キーは `${出現敵の名前}|${Lv。不明は null}`
  unitNamesByEnemyNameAndLv: Record<string, string>;
  // 元資料で Lv が分からない出現敵に補う Lv
  lvsByEnemyName: Record<string, number>;
}

export interface ConvertedMonsterPage {
  appearingEnemies: AppearingEnemy[];
  // 除外した名前（別名表を通した後）。重複なしで現れた順
  allyNames: string[];
  unknownNames: string[];
  excludedNames: string[];
  // 表の項目のうち実際に使ったもの。使われない項目に気付くため
  usedAliases: string[];
  usedLocationOverrideKeys: string[];
  usedMapRenameKeys: string[];
  usedUnitNameKeys: string[];
  usedLvKeys: string[];
}

export const enemyNameAndLvKey = (enemyName: string, lv: number | null) =>
  `${enemyName}|${lv}`;

const pushUnique = (list: string[], value: string): void => {
  if (!list.includes(value)) {
    list.push(value);
  }
};

export const convertMonsterPage = (
  page: MonsterPage,
  sections: MonsterPageSection[],
  catalog: UnitCatalog,
  tables: ConversionTables
): ConvertedMonsterPage => {
  const converted: ConvertedMonsterPage = {
    appearingEnemies: [],
    allyNames: [],
    unknownNames: [],
    excludedNames: [],
    usedAliases: [],
    usedLocationOverrideKeys: [],
    usedMapRenameKeys: [],
    usedUnitNameKeys: [],
    usedLvKeys: []
  };

  // タイプの補足行・Lv 別の表・名前の表のどれかで決めたユニットを返す。決めていなければ undefined
  const resolveAssignedUnitName = (
    enemyName: string,
    monsterType: string | null,
    lv: number | null
  ): string | undefined => {
    if (monsterType !== null) {
      return monsterType;
    }
    const lvKey = enemyNameAndLvKey(enemyName, lv);
    const byLv = tables.unitNamesByEnemyNameAndLv[lvKey];
    if (byLv) {
      pushUnique(converted.usedUnitNameKeys, lvKey);
      return byLv;
    }
    const byName = tables.unitNamesByEnemyName[enemyName];
    if (byName) {
      pushUnique(converted.usedUnitNameKeys, enemyName);
    }
    return byName;
  };

  // 対応表で決めたユニットは味方でもよい。決めていない名前は図鑑Lvを持つユニットだけを候補にする
  const isAppliableUnit = (unitName: string, isAssigned: boolean): boolean => {
    if (isAssigned) {
      if (
        catalog.enemyUnitNames.has(unitName) ||
        catalog.allyUnitNames.has(unitName)
      ) {
        return true;
      }
      pushUnique(converted.unknownNames, unitName);
      return false;
    }
    if (catalog.allyUnitNames.has(unitName)) {
      pushUnique(converted.allyNames, unitName);
      return false;
    }
    if (!catalog.enemyUnitNames.has(unitName)) {
      pushUnique(converted.unknownNames, unitName);
      return false;
    }
    return true;
  };

  for (const section of sections) {
    for (const row of section.rows) {
      const strippedName = stripMonsterNameNotes(row.monsterLines[0] ?? "");
      const alias = tables.aliases[strippedName];
      if (alias) {
        pushUnique(converted.usedAliases, strippedName);
      }
      const enemyName = alias ?? strippedName;
      if (tables.excludedEnemyNames.has(enemyName)) {
        pushUnique(converted.excludedNames, enemyName);
        continue;
      }
      const lvLines = row.monsterLines.slice(1);
      const monsterType = extractMonsterType(lvLines);

      const overrideKey = locationOverrideKey(
        page,
        section.heading,
        normalizeLocation(row.locationLines)
      );
      if (tables.locationOverrides[overrideKey]) {
        pushUnique(converted.usedLocationOverrideKeys, overrideKey);
      }
      const { map: resolvedMap, area } = resolveLocation(
        page,
        section.heading,
        row.locationLines,
        tables.locationOverrides
      );
      const mapRenameKey = `${page.country}|${resolvedMap}`;
      const renamedMap = tables.mapRenames[mapRenameKey];
      if (renamedMap) {
        pushUnique(converted.usedMapRenameKeys, mapRenameKey);
      }
      const map = renamedMap ?? resolvedMap;
      for (const { lv: writtenLv, weapon } of splitLvAndWeapon(lvLines)) {
        const assignedUnitName = resolveAssignedUnitName(
          enemyName,
          monsterType,
          writtenLv
        );
        const unitName = assignedUnitName ?? enemyName;
        if (!isAppliableUnit(unitName, assignedUnitName !== undefined)) {
          continue;
        }
        const supplementedLv =
          writtenLv === null ? tables.lvsByEnemyName[enemyName] : undefined;
        if (supplementedLv !== undefined) {
          pushUnique(converted.usedLvKeys, enemyName);
        }
        converted.appearingEnemies.push({
          country: page.country,
          map,
          area,
          enemyName,
          unitName,
          lv: supplementedLv ?? writtenLv,
          weapon
        });
      }
    }
  }
  return converted;
};
