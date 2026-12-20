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
const noWeaponMarks = new Set(["−", "-"]);

// 「**、46 アイアンナックル」の「**」のように武器を書いていない部分は、同じ武器を省略したものとみなし、
// 同じ行の後ろの部分、無ければ前の行の武器で補う
export const splitLvAndWeapon = (lines: string[]): LvAndWeapon[] => {
  const parts = lines
    // (ネクロマンサー・タイプ) のような補足の行は Lv を持たない
    .filter(line => !line.startsWith("(") && !line.startsWith("（"))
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
  return lvAndWeapons;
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
  // 図鑑Lvを持つユニット。出現敵に対応づけられるのはこれだけ
  enemyUnitNames: Set<string>;
  // 加入する味方。同じ名前の敵は性能が違うことがあるので対応づけない
  allyUnitNames: Set<string>;
}

export interface ConversionTables {
  aliases: Record<string, string>;
  locationOverrides: Record<string, MapAndArea>;
  // キーは `${国}|${規則や上書き表で決めたマップ名}`
  mapRenames: Record<string, string>;
  // ユニット一覧にあっても、ダメージ計算の相手にならないので出さない名前
  excludedUnitNames: Set<string>;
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
}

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
    usedMapRenameKeys: []
  };

  for (const section of sections) {
    for (const row of section.rows) {
      const strippedName = stripMonsterNameNotes(row.monsterLines[0] ?? "");
      const alias = tables.aliases[strippedName];
      if (alias) {
        pushUnique(converted.usedAliases, strippedName);
      }
      const unitName = alias ?? strippedName;
      if (tables.excludedUnitNames.has(unitName)) {
        pushUnique(converted.excludedNames, unitName);
        continue;
      }
      if (catalog.allyUnitNames.has(unitName)) {
        pushUnique(converted.allyNames, unitName);
        continue;
      }
      if (!catalog.enemyUnitNames.has(unitName)) {
        pushUnique(converted.unknownNames, unitName);
        continue;
      }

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
      for (const { lv, weapon } of splitLvAndWeapon(
        row.monsterLines.slice(1)
      )) {
        converted.appearingEnemies.push({
          country: page.country,
          map,
          area,
          unitName,
          lv,
          weapon
        });
      }
    }
  }
  return converted;
};
