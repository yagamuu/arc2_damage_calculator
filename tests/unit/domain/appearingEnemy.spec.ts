import { describe, it, expect } from "vitest";
import {
  listCountries,
  listMaps,
  listAreas,
  listAppearingEnemies,
  formatAppearingEnemyLabel
} from "@/domain/appearingEnemy";
import initUnitLvList from "@/assets/initUnitLv.json";
import appearingEnemyList from "@/assets/appearingEnemyData.json";
import type { AppearingEnemy } from "@/types";

// 期待値は元資料（アーク・ザ・ラッド マニアックデータの地域別モンスター）の表から読んだもの

describe("出現敵の一覧", () => {
  it("ミルマーナ → グラウノルン → ５Ｆ左端の部屋 の出現敵は Lv63 のシーフとモンク", () => {
    expect(
      listAppearingEnemies("ミルマーナ", "グラウノルン", "５Ｆ左端の部屋").map(
        formatAppearingEnemyLabel
      )
    ).toEqual(["Lv63 シーフ（ダガー）", "Lv63 モンク（ロザリー）"]);
  });

  it("国は元資料のリンクの順に並び、2 ページに分かれたロマリアは 1 つにまとまる", () => {
    const countries = listCountries();
    expect(countries[0]).toBe("東アルディア");
    expect(countries.filter(country => country === "ロマリア")).toHaveLength(1);
    expect(countries).not.toContain("ロマリアその１");
    expect(countries).not.toContain("ロマリアその２");
  });

  it("ロマリアのマップには、その１・その２ 両方のページのマップが入る", () => {
    const maps = listMaps("ロマリア");
    expect(maps).toContain("クズ鉄の大穴");
    expect(maps).toContain("ロマリア城壁");
  });

  it("遺跡ダンジョンは独立した国ではなく、アララトスのマップになる", () => {
    expect(listCountries()).not.toContain("遺跡ダンジョン");
    expect(listMaps("アララトス")).toContain("遺跡ダンジョン");
    expect(listAreas("アララトス", "遺跡ダンジョン")[0]).toBe("Ｂ1Ｆ");
  });

  it("インディゴスの中の場所は、すべてマップ「インディゴス」のエリアになる", () => {
    expect(
      listMaps("東アルディア").filter(map => map.startsWith("インディゴス"))
    ).toEqual(["インディゴス"]);
    expect(listAreas("東アルディア", "インディゴス")).toEqual(
      expect.arrayContaining(["下水道", "路上", "宝石店", "酒場"])
    );
  });

  it("エリアに分かれていないマップのエリアは null だけ", () => {
    expect(listAreas("ミルマーナ", "ラゼンの沼")).toEqual([null]);
  });

  it("エリアに分かれたマップのエリアは元資料の順に並ぶ", () => {
    expect(listAreas("空中城", "セクション Ｉ")).toEqual([
      "#1",
      "#2",
      "#3",
      "#4"
    ]);
  });

  it("空中城のセクション Ｉ の #1 には Lv112 のブラックスカルが出る", () => {
    expect(listAppearingEnemies("空中城", "セクション Ｉ", "#1")).toEqual([
      {
        country: "空中城",
        map: "セクション Ｉ",
        area: "#1",
        unitName: "ブラックスカル",
        lv: 112,
        weapon: "ライトフレイル"
      }
    ]);
  });

  it("味方と同じ名前の敵は出現敵に入らない", () => {
    const allyNames = new Set(initUnitLvList.map(ally => ally.unitName));
    expect(
      appearingEnemyList.filter(enemy => allyNames.has(enemy.unitName))
    ).toEqual([]);
  });
});

describe("formatAppearingEnemyLabel", () => {
  const blackSkull: AppearingEnemy = {
    country: "空中城",
    map: "セクション Ｉ",
    area: "#1",
    unitName: "ブラックスカル",
    lv: 112,
    weapon: "ライトフレイル"
  };

  it("Lv・ユニット名・武器を並べる", () => {
    expect(formatAppearingEnemyLabel(blackSkull)).toBe(
      "Lv112 ブラックスカル（ライトフレイル）"
    );
  });

  it("Lv が分からないものは「Lv不明」と出す", () => {
    expect(formatAppearingEnemyLabel({ ...blackSkull, lv: null })).toBe(
      "Lv不明 ブラックスカル（ライトフレイル）"
    );
  });

  it("武器が無いものは括弧を付けない", () => {
    expect(formatAppearingEnemyLabel({ ...blackSkull, weapon: null })).toBe(
      "Lv112 ブラックスカル"
    );
  });
});
