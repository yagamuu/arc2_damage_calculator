import { describe, it, expect } from "vitest";
import {
  stripMonsterNameNotes,
  splitLvAndWeapon,
  extractMonsterType,
  resolveLocation,
  convertMonsterPage,
  type UnitCatalog,
  type ConversionTables,
  type ConvertedMonsterPage
} from "../../../../scripts/appearingEnemy/convertRows.mts";
import type { MonsterPage } from "../../../../scripts/appearingEnemy/pages.mts";

// 入力はすべて元資料の表記をそのまま写したもの

const millmana: MonsterPage = {
  fileName: "millmana",
  country: "ミルマーナ",
  countrySectionHeading: "ミルマーナ"
};
const castle: MonsterPage = {
  fileName: "castle",
  country: "空中城",
  countrySectionHeading: null
};

describe("stripMonsterNameNotes", () => {
  it.each([
    ["B ミリル", "ミリル"],
    ["BWジーン", "ジーン"],
    ["WGデスドルイド", "デスドルイド"],
    ["W あやし火", "あやし火"],
    ["Wグロヴィス", "グロヴィス"],
    ["TYPE-Aクローン", "TYPE-Aクローン"],
    ["バジリスク(５体)", "バジリスク"],
    ["ＳＡ−１００", "ＳＡ－１００"],
    ["シーフ", "シーフ"]
  ])("%s → %s", (rawName, expected) => {
    expect(stripMonsterNameNotes(rawName)).toBe(expected);
  });
});

describe("splitLvAndWeapon", () => {
  it.each([
    [["63 フィスト"], [{ lv: 63, weapon: "フィスト" }]],
    [["112ライトフレイル"], [{ lv: 112, weapon: "ライトフレイル" }]],
    [["***シューズ"], [{ lv: null, weapon: "シューズ" }]],
    [["** -"], [{ lv: null, weapon: null }]],
    [["18−"], [{ lv: 18, weapon: null }]],
    [["52－"], [{ lv: 52, weapon: null }]],
    [[], [{ lv: null, weapon: null }]],
    [
      ["**、46 アイアンナックル"],
      [
        { lv: null, weapon: "アイアンナックル" },
        { lv: 46, weapon: "アイアンナックル" }
      ]
    ],
    [
      ["11 ファング", "16 ファング"],
      [
        { lv: 11, weapon: "ファング" },
        { lv: 16, weapon: "ファング" }
      ]
    ],
    [
      ["38 クロー", "44"],
      [
        { lv: 38, weapon: "クロー" },
        { lv: 44, weapon: "クロー" }
      ]
    ],
    [["(ヨミの使い)", "49サイズ"], [{ lv: 49, weapon: "サイズ" }]]
  ])("%j → %j", (lines, expected) => {
    expect(splitLvAndWeapon(lines)).toEqual(expected);
  });
});

describe("extractMonsterType", () => {
  it("補足の行 (〜・タイプ) からタイプを取り出す", () => {
    expect(extractMonsterType(["(ネクロマンサー・タイプ)", "18 ワンド"])).toBe(
      "ネクロマンサー"
    );
  });

  it("タイプの補足が無ければ null", () => {
    expect(extractMonsterType(["(ヨミの使い)", "49サイズ"])).toBeNull();
  });
});

describe("resolveLocation", () => {
  const resolve = (
    page: MonsterPage,
    heading: string,
    lines: string[],
    overrides = {}
  ) => resolveLocation(page, heading, lines, overrides);

  it("注記の行を無視し、先頭の Ｓ・Ｇ を外す", () => {
    expect(
      resolve(millmana, "ミルマーナ", ["(最初の戦闘)", "ニエンの森"])
    ).toEqual({ map: "ニエンの森", area: null });
    expect(
      resolve(millmana, "ミルマーナ", ["(石板・１番目)", "Ｇニエンの森"])
    ).toEqual({ map: "ニエンの森", area: null });
    expect(
      resolve(millmana, "ミルマーナ", ["＃１４", "Ｇ空き家(左端)"])
    ).toEqual({ map: "空き家", area: "左端" });
    expect(
      resolve(millmana, "ミルマーナ", ["Ｓテュケの洞窟", "※下から来たときのみ"])
    ).toEqual({ map: "テュケの洞窟", area: null });
  });

  it("時期の括弧を外して同じマップにする", () => {
    expect(resolve(millmana, "ミルマーナ", ["Ｓアゼンダ高地(過去)"])).toEqual({
      map: "アゼンダ高地",
      area: null
    });
    expect(
      resolve(millmana, "ミルマーナ", [
        "(ロマリア、キメ研破壊後)",
        "クズ鉄の大穴・Ａ"
      ])
    ).toEqual({ map: "クズ鉄の大穴", area: "Ａ" });
    expect(
      resolve(millmana, "ミルマーナ", ["カルミオの丘(ロマリア、キメ研破壊前)"])
    ).toEqual({ map: "カルミオの丘", area: null });
  });

  it("国そのものの表では、末尾の括弧・階・「・」の順でマップとエリアに分ける", () => {
    expect(resolve(millmana, "ミルマーナ", ["Ｓ領主の館(右の部屋)"])).toEqual({
      map: "領主の館",
      area: "右の部屋"
    });
    expect(resolve(millmana, "ミルマーナ", ["闘技場（幻魔陣）"])).toEqual({
      map: "闘技場",
      area: "幻魔陣"
    });
    expect(resolve(millmana, "ミルマーナ", ["封印の遺跡Ｂ 2Ｆ左上"])).toEqual({
      map: "封印の遺跡",
      area: "Ｂ 2Ｆ左上"
    });
    expect(resolve(millmana, "ミルマーナ", ["バンザ山 3Ｆ"])).toEqual({
      map: "バンザ山",
      area: "3Ｆ"
    });
    expect(
      resolve(millmana, "ミルマーナ", ["(通路)", "ＳパレンシアタワーB2F"])
    ).toEqual({ map: "パレンシアタワー", area: "B2F" });
    expect(resolve(millmana, "ミルマーナ", ["廃墟の町・廃屋"])).toEqual({
      map: "廃墟の町",
      area: "廃屋"
    });
    expect(resolve(millmana, "ミルマーナ", ["ラゼンの沼"])).toEqual({
      map: "ラゼンの沼",
      area: null
    });
  });

  it("国そのものでない表では、見出しがマップで出現場所がエリアになる", () => {
    expect(
      resolve(millmana, "グラウノルン", [
        "(赤外線に触れる)",
        "Ｓ５Ｆ左端の部屋"
      ])
    ).toEqual({ map: "グラウノルン", area: "５Ｆ左端の部屋" });
    expect(resolve(millmana, "神の塔", ["Ｓ 2Ｆ"])).toEqual({
      map: "神の塔",
      area: "2Ｆ"
    });
  });

  it("空中城は見出しの国名を外してマップにする", () => {
    expect(resolve(castle, "空中城・セクション Ｉ", ["Ｓ#1"])).toEqual({
      map: "セクション Ｉ",
      area: "#1"
    });
  });

  it("上書き表にある出現場所は、規則より上書き表を優先する", () => {
    expect(
      resolve(millmana, "ミルマーナ", ["＃４", "Ｇインディゴス・(下水道)"], {
        "millmana|ミルマーナ|インディゴス・(下水道)": {
          map: "インディゴス",
          area: "下水道"
        }
      })
    ).toEqual({ map: "インディゴス", area: "下水道" });
  });
});

describe("convertMonsterPage", () => {
  const emptyTables: ConversionTables = {
    aliases: {},
    locationOverrides: {},
    mapRenames: {},
    excludedEnemyNames: new Set(),
    unitNamesByEnemyName: {},
    unitNamesByEnemyNameAndLv: {},
    lvsByEnemyName: {}
  };
  const catalog: UnitCatalog = {
    enemyUnitNames: new Set(["シーフ", "モンク", "ミリル"]),
    allyUnitNames: new Set(["トッシュ"])
  };

  it("出現敵を組み立て、味方と同じ名前の敵とユニット一覧に無い敵を除外して一覧にする", () => {
    const converted = convertMonsterPage(
      millmana,
      [
        {
          heading: "グラウノルン",
          rows: [
            {
              monsterLines: ["シーフ", "63 ダガー", "65 ダガー"],
              locationLines: ["Ｓ５Ｆ左端の部屋"]
            },
            {
              monsterLines: ["B トッシュ", "46 ソード"],
              locationLines: ["Ｓ５Ｆ左端の部屋"]
            },
            {
              monsterLines: ["にせアーク", "** ソード"],
              locationLines: ["Ｓ５Ｆ左端の部屋"]
            },
            {
              monsterLines: ["B ミリル", "***クロー"],
              locationLines: ["Ｓ５Ｆ通路"]
            }
          ]
        }
      ],
      catalog,
      emptyTables
    );

    expect(converted.appearingEnemies).toEqual([
      {
        country: "ミルマーナ",
        map: "グラウノルン",
        area: "５Ｆ左端の部屋",
        enemyName: "シーフ",
        unitName: "シーフ",
        lv: 63,
        weapon: "ダガー"
      },
      {
        country: "ミルマーナ",
        map: "グラウノルン",
        area: "５Ｆ左端の部屋",
        enemyName: "シーフ",
        unitName: "シーフ",
        lv: 65,
        weapon: "ダガー"
      },
      {
        country: "ミルマーナ",
        map: "グラウノルン",
        area: "５Ｆ通路",
        enemyName: "ミリル",
        unitName: "ミリル",
        lv: null,
        weapon: "クロー"
      }
    ]);
    expect(converted.allyNames).toEqual(["トッシュ"]);
    expect(converted.unknownNames).toEqual(["にせアーク"]);
  });

  it("別名表で元資料の表記をユニットの名前にそろえる", () => {
    const converted = convertMonsterPage(
      millmana,
      [
        {
          heading: "ミルマーナ",
          rows: [
            {
              monsterLines: ["ウイッチクラフト", "30 ワンド"],
              locationLines: ["ラゼンの沼"]
            }
          ]
        }
      ],
      {
        enemyUnitNames: new Set(["ウィッチクラフト"]),
        allyUnitNames: new Set()
      },
      { ...emptyTables, aliases: { ウイッチクラフト: "ウィッチクラフト" } }
    );

    expect(converted.appearingEnemies.map(enemy => enemy.unitName)).toEqual([
      "ウィッチクラフト"
    ]);
    expect(converted.usedAliases).toEqual(["ウイッチクラフト"]);
  });

  it("マップ名の付け替え表で、規則や上書き表で決めたマップ名を国ごとに付け替える", () => {
    const converted = convertMonsterPage(
      millmana,
      [
        {
          heading: "ミルマーナ",
          rows: [
            {
              monsterLines: ["シーフ", "63 ダガー"],
              locationLines: ["Ｓキメ研(左下)"]
            },
            {
              monsterLines: ["シーフ", "63 ダガー"],
              locationLines: ["Ｓキメラ研究所実験室"]
            }
          ]
        }
      ],
      catalog,
      {
        ...emptyTables,
        locationOverrides: {
          "millmana|ミルマーナ|キメラ研究所実験室": {
            map: "キメ研",
            area: "実験室"
          }
        },
        mapRenames: { "ミルマーナ|キメ研": "キメラ研究所" }
      }
    );

    expect(
      converted.appearingEnemies.map(enemy => [enemy.map, enemy.area])
    ).toEqual([
      ["キメラ研究所", "左下"],
      ["キメラ研究所", "実験室"]
    ]);
    expect(converted.usedMapRenameKeys).toEqual(["ミルマーナ|キメ研"]);
  });

  it("除外する名前の敵は、ユニット一覧にあっても出現敵に入れない", () => {
    const converted = convertMonsterPage(
      millmana,
      [
        {
          heading: "ミルマーナ",
          rows: [
            {
              monsterLines: ["シーフ", "1"],
              locationLines: ["闘技場（連魔陣）"]
            }
          ]
        }
      ],
      catalog,
      { ...emptyTables, excludedEnemyNames: new Set(["シーフ"]) }
    );

    expect(converted.appearingEnemies).toEqual([]);
    expect(converted.excludedNames).toEqual(["シーフ"]);
  });

  const lab = (rows: { monsterLines: string[] }[]) => [
    {
      heading: "ミルマーナ",
      rows: rows.map(row => ({ ...row, locationLines: ["ラゼンの沼"] }))
    }
  ];
  const toNameAndUnitAndLv = (converted: ConvertedMonsterPage) =>
    converted.appearingEnemies.map(enemy => [
      enemy.enemyName,
      enemy.unitName,
      enemy.lv
    ]);

  it("対応表で、ユニット一覧に無い名前の敵と味方と同じ名前の敵をユニットに対応づける", () => {
    const converted = convertMonsterPage(
      millmana,
      lab([
        { monsterLines: ["用心棒ジェフリー", "24 ワンド"] },
        { monsterLines: ["B トッシュ", "46 ソード"] },
        { monsterLines: ["にせアーク", "** ソード"] }
      ]),
      catalog,
      {
        ...emptyTables,
        unitNamesByEnemyName: {
          用心棒ジェフリー: "シーフ",
          トッシュ: "トッシュ",
          にせアーク: "アーク"
        }
      }
    );

    expect(toNameAndUnitAndLv(converted)).toEqual([
      ["用心棒ジェフリー", "シーフ", 24],
      ["トッシュ", "トッシュ", 46]
    ]);
    // 対応づけた先がユニット一覧にも味方にも無ければ、候補に出さず一覧にする
    expect(converted.unknownNames).toEqual(["アーク"]);
    expect(converted.allyNames).toEqual([]);
    expect(converted.usedUnitNameKeys).toEqual([
      "用心棒ジェフリー",
      "トッシュ",
      "にせアーク"
    ]);
  });

  it("Lv 別の表で、同じ名前の敵を Lv ごとに別のユニットに対応づける", () => {
    const converted = convertMonsterPage(
      millmana,
      lab([
        { monsterLines: ["B 闇黒の支配者", "***-"] },
        { monsterLines: ["B 闇黒の支配者", "124ミレニアム"] },
        { monsterLines: ["B 闇黒の支配者", "128キル・ザ・***"] }
      ]),
      catalog,
      {
        ...emptyTables,
        unitNamesByEnemyNameAndLv: {
          "闇黒の支配者|null": "シーフ",
          "闇黒の支配者|124": "シーフ",
          "闇黒の支配者|128": "モンク"
        }
      }
    );

    expect(toNameAndUnitAndLv(converted)).toEqual([
      ["闇黒の支配者", "シーフ", null],
      ["闇黒の支配者", "シーフ", 124],
      ["闇黒の支配者", "モンク", 128]
    ]);
  });

  it("補足の行のタイプを、反映するユニットにする", () => {
    const converted = convertMonsterPage(
      millmana,
      lab([
        {
          monsterLines: [
            "G ピエール・ベロニカ",
            "(モンク・タイプ)",
            "18 ワンド"
          ]
        }
      ]),
      catalog,
      emptyTables
    );

    expect(toNameAndUnitAndLv(converted)).toEqual([
      ["ピエール・ベロニカ", "モンク", 18]
    ]);
  });

  it("Lv が空欄の敵に、Lv の表の Lv を補う", () => {
    const converted = convertMonsterPage(
      millmana,
      lab([{ monsterLines: ["B ちょこ"] }, { monsterLines: ["シーフ", "**"] }]),
      { ...catalog, allyUnitNames: new Set(["ちょこ"]) },
      {
        ...emptyTables,
        unitNamesByEnemyName: { ちょこ: "ちょこ" },
        lvsByEnemyName: { ちょこ: 64 }
      }
    );

    expect(toNameAndUnitAndLv(converted)).toEqual([
      ["ちょこ", "ちょこ", 64],
      ["シーフ", "シーフ", null]
    ]);
    expect(converted.usedLvKeys).toEqual(["ちょこ"]);
  });
});
