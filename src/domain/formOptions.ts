export const debuff = [
  {
    name: "無",
    effect: 0
  },
  {
    name: "ヘモジー",
    effect: 1
  },
  {
    name: "石化",
    effect: 2
  }
];

export const attackBuff = [
  {
    name: "無",
    effect: 0
  },
  {
    name: "攻撃力上昇",
    effect: 1
  },
  {
    name: "攻撃力低下",
    effect: 2
  }
];

export const defenseBuff = [
  {
    name: "無",
    effect: 0
  },
  {
    name: "防御力上昇",
    effect: 1
  },
  {
    name: "防御力低下",
    effect: 2
  }
];

export const magicBuff = [
  {
    name: "無",
    effect: 0
  },
  {
    name: "魔力上昇",
    effect: 1
  },
  {
    name: "魔力低下",
    effect: 2
  }
];

export const skillLevel = Array.from({ length: 15 }, (_, index) => index + 1);

export const abilityLv = Array.from({ length: 3 }, (_, index) => index + 1);

export const counterLevel = [...Array(4).keys()];

export const charge = [...Array(16).keys()];

export const direction = [
  {
    name: "正面",
    effect: 0
  },
  {
    name: "左右",
    effect: 1
  },
  {
    name: "背後",
    effect: 2
  }
];

export const weaponElement = [
  {
    name: "無",
    element: 0
  },
  {
    name: "地",
    element: 1
  },
  {
    name: "水",
    element: 2
  },
  {
    name: "火",
    element: 3
  },
  {
    name: "風",
    element: 4
  },
  {
    name: "光",
    element: 5
  },
  {
    name: "闇",
    element: 6
  }
];

export const slayerAndGuard = [
  { id: 0, name: "無" },
  { id: 1, name: "アーク" },
  { id: 2, name: "ポコ" },
  { id: 3, name: "トッシュ" },
  { id: 4, name: "イーガ" },
  { id: 5, name: "ゴーゲン" },
  { id: 6, name: "エルク" },
  { id: 7, name: "リーザ" },
  { id: 8, name: "シャンテ" },
  { id: 9, name: "シュウ" },
  { id: 10, name: "ヂーク" },
  { id: 11, name: "サニア" },
  { id: 12, name: "グルガ" },
  { id: 13, name: "ケラック" },
  { id: 14, name: "モフリー" },
  { id: 15, name: "ヘモジー" },
  { id: 16, name: "フウジン" },
  { id: 17, name: "ライジン" },
  { id: 18, name: "オドン" },
  { id: 19, name: "ククル" },
  { id: 20, name: "ちょこ" },
  { id: 21, name: "ウイスプ" },
  { id: 22, name: "ゴースト" },
  { id: 23, name: "ゾンビ" },
  { id: 24, name: "メイジ" },
  { id: 25, name: "妖樹" },
  { id: 26, name: "スカル" },
  { id: 27, name: "ナイト" },
  { id: 28, name: "フライ" },
  { id: 29, name: "僧" },
  { id: 30, name: "ニンジャ" },
  { id: 31, name: "ドール" },
  { id: 32, name: "バット" },
  { id: 33, name: "リザード" },
  { id: 34, name: "ハウンド" },
  { id: 35, name: "ゴーレム" },
  { id: 36, name: "スモッグ" },
  { id: 37, name: "ガス" },
  { id: 38, name: "レッサー" },
  { id: 39, name: "ネクロ" },
  { id: 40, name: "ドラゴン" },
  { id: 41, name: "ヘモ" },
  { id: 42, name: "デス" },
  { id: 43, name: "オーク" },
  { id: 44, name: "コボルト" },
  { id: 45, name: "バード" },
  { id: 46, name: "キメラ" },
  { id: 47, name: "マミィ" },
  { id: 48, name: "ロボ" },
  { id: 49, name: "ガーゴ" },
  { id: 50, name: "魔人" },
  { id: 51, name: "シーフ" },
  { id: 52, name: "サーペン" },
  { id: 53, name: "スライム" },
  { id: 54, name: "デーモン" },
  { id: 55, name: "(3B)" },
  { id: 56, name: "(3C)" },
  { id: 57, name: "(3D)" },
  { id: 58, name: "(3E)" },
  { id: 59, name: "(3F)" },
  { id: 60, name: "グランド" },
  { id: 61, name: "アイス" },
  { id: 62, name: "フレイム" },
  { id: 63, name: "ウィンド" },
  { id: 64, name: "シャイン" },
  { id: 65, name: "ダーク" },
  { id: 66, name: "(46)" },
  { id: 67, name: "(47)" },
  { id: 68, name: "(48)" },
  { id: 69, name: "ホーリー" },
  { id: 70, name: "(4A)" }
];
