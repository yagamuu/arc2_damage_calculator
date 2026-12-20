export interface MonsterPageRow {
  monsterLines: string[];
  locationLines: string[];
}

export interface MonsterPageSection {
  heading: string;
  rows: MonsterPageRow[];
}

// 空中城のページだけ見出しを </b> で閉じず <br> の直後に 】 を置いている
const sectionHeadingPattern = /【<b>(.*?)(?:<\/b>|<br>)】/;
const rowPattern = /<tr>([\s\S]*?)<\/tr>/g;
const cellPattern = /<td[^>]*>([\s\S]*?)<\/td>/g;

const splitCellIntoLines = (cellHtml: string): string[] =>
  cellHtml
    .replace(/<\/?b>/g, "")
    .split(/<br>/)
    .map(line => line.replace(/\u3000/g, " ").trim())
    .filter(line => line !== "");

// 表の行のうち、モンスター・アイテム・出現場所の 3 列のものだけを読む。
// 見出し行は <tr align=…> なので rowPattern に一致せず、空中城の地図の行は 1 列なので外れる
const parseRows = (sectionHtml: string): MonsterPageRow[] =>
  [...sectionHtml.matchAll(rowPattern)]
    .map(([, rowHtml]) =>
      [...rowHtml.matchAll(cellPattern)].map(([, cell]) => cell)
    )
    .filter(cells => cells.length === 3)
    .map(([monsterCell, , locationCell]) => ({
      monsterLines: splitCellIntoLines(monsterCell),
      locationLines: splitCellIntoLines(locationCell)
    }));

export const parseMonsterPage = (html: string): MonsterPageSection[] => {
  // split に括弧付きの正規表現を渡すと、見出しと本文が交互に並ぶ（先頭は最初の見出しより前）
  const parts = html.split(new RegExp(sectionHeadingPattern.source));
  const sections: MonsterPageSection[] = [];
  for (let index = 1; index < parts.length; index += 2) {
    sections.push({
      heading: parts[index].trim(),
      rows: parseRows(parts[index + 1])
    });
  }
  return sections;
};
