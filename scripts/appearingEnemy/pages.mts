export interface MonsterPage {
  fileName: string;
  // 元資料のトップページのリンクのテキスト。ロマリアは資料の都合で 2 ページに分かれているが 1 つの国
  country: string;
  // ページ先頭の、国そのものの表の見出し。空中城などは国そのものの表が無く、すべての表がマップ
  countrySectionHeading: string | null;
}

// 元資料のトップページのリンクの並び順。国の並びはこの順で最初に現れた位置になる
export const monsterPages: MonsterPage[] = [
  {
    fileName: "e_aldia",
    country: "東アルディア",
    countrySectionHeading: "東アルディア"
  },
  { fileName: "yagos", country: "ヤゴス島", countrySectionHeading: "ヤゴス島" },
  {
    fileName: "w_aldia",
    country: "西アルディア",
    countrySectionHeading: "西アルディア"
  },
  {
    fileName: "clenia",
    country: "クレニア",
    countrySectionHeading: "クレニア島"
  },
  {
    fileName: "forles",
    country: "フォーレス",
    countrySectionHeading: "フォーレス"
  },
  {
    fileName: "smeria",
    country: "スメリア",
    countrySectionHeading: "スメリア"
  },
  {
    fileName: "romaria1",
    country: "ロマリア",
    countrySectionHeading: "ロマリアその１"
  },
  {
    fileName: "grey",
    country: "グレイシーヌ",
    countrySectionHeading: "グレイシーヌ"
  },
  {
    fileName: "brakia",
    country: "ブラキア",
    countrySectionHeading: "ブラキア"
  },
  {
    fileName: "millmana",
    country: "ミルマーナ",
    countrySectionHeading: "ミルマーナ"
  },
  {
    fileName: "balballard",
    country: "バルバラード",
    countrySectionHeading: "バルバラード"
  },
  { fileName: "amieg", country: "アミーグ", countrySectionHeading: "アミーグ" },
  {
    fileName: "alalatos",
    country: "アララトス",
    countrySectionHeading: "アララトス"
  },
  {
    fileName: "dungeon",
    // 元資料ではトップページに独立したリンクがあるが、アララトスの町にあるダンジョンなので
    // アララトスのマップとして扱う（利用者の判断）
    country: "アララトス",
    countrySectionHeading: null
  },
  {
    fileName: "allibasha",
    country: "アリバーシャ",
    countrySectionHeading: "アリバーシャ"
  },
  {
    fileName: "needel",
    country: "ニーデル",
    countrySectionHeading: "ニーデル"
  },
  { fileName: "pole", country: "北極・南極", countrySectionHeading: null },
  {
    fileName: "romaria2",
    country: "ロマリア",
    countrySectionHeading: "ロマリアその２"
  },
  { fileName: "castle", country: "空中城", countrySectionHeading: null }
];
