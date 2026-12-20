import { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import {
  sideCard,
  field,
  chooseOption,
  enterManually,
  unitProfileCard,
  expandUnitProfiles,
  applyAppearingEnemy
} from "./helpers";

const openAbilityAttack = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "特殊能力" }).click();
  const attackSide = sideCard(page, "攻撃側データ");
  // 特殊能力にしかない欄が見えるまで待つ。切り替えが始まる前は通常攻撃の中身だけが見えており、
  // 「データ詳細」の見出しなど両タブにある要素を探すと通常攻撃のものを掴んでしまうため
  await expect(field(attackSide, "基本魔力内部値")).toBeVisible();
  return {
    attackSide,
    defenseSide: sideCard(page, "防御側データ"),
    result: page.getByText(/ダメージ：/)
  };
};

test.describe("特殊能力", () => {
  test("攻撃側と防御側のユニットと特殊能力を選ぶと、ダメージが表示される", async ({
    page
  }) => {
    const { attackSide, defenseSide, result } = await openAbilityAttack(page);
    await expect(result).toContainText("ダメージ：25～31");

    await chooseOption(page, attackSide, "ユニット", "トッシュ");

    await expect(field(attackSide, "Lv")).toHaveValue("46");
    await expect(field(attackSide, "基本攻撃力内部値")).toHaveValue("170");
    await expect(field(attackSide, "基本魔力内部値")).toHaveValue("69");
    await expect(field(attackSide, "特殊能力")).toHaveValue("桜花雷爆斬");
    await expect(result).toContainText("ダメージ：32～39");

    await chooseOption(page, defenseSide, "ユニット", "イーガ");

    await expect(field(defenseSide, "Lv")).toHaveValue("44");
    await expect(field(defenseSide, "基本防御力内部値")).toHaveValue("58");
    await expect(result).toContainText("ダメージ：42～51");

    await chooseOption(page, attackSide, "特殊能力", "振り下ろし");

    await expect(result).toContainText("ダメージ：44～53");
    await expect(result).toContainText("ダメージ期待値：48");

    await chooseOption(page, attackSide, "特殊能力", "ファイヤーストーム");

    await expect(result).toContainText("ダメージ：14～17");
    await expect(result).toContainText("ダメージ期待値：15");
  });

  test("データ詳細には、防御力の直後に、基本魔力内部値から求めた魔力が出る", async ({
    page
  }) => {
    const { attackSide } = await openAbilityAttack(page);
    await expandUnitProfiles(page);
    const attackProfile = unitProfileCard(page, "攻撃側データ詳細");

    await expect(attackProfile).toContainText("防御力22.4魔力21.4敏捷力");

    await chooseOption(page, attackSide, "ユニット", "トッシュ");

    await expect(attackProfile).toContainText("防御力21魔力13.8敏捷力");

    // 手入力した値は Lv・登場Lv から自動計算した値（13.8 の元になる 69）と違うので、
    // 自動計算ではなく入力した基本魔力内部値から求めていることが分かる
    await enterManually(attackSide, "基本魔力内部値", "90");

    await expect(attackProfile).toContainText("防御力21魔力18敏捷力");
  });

  test("マップデータから出現敵を攻撃側に反映すると、基本魔力内部値と特殊能力も変わる", async ({
    page
  }) => {
    const { attackSide } = await openAbilityAttack(page);

    await applyAppearingEnemy(
      page,
      { country: "空中城", map: "セクション Ｉ", area: "#1" },
      "Lv112 ブラックスカル（ライトフレイル）",
      "攻撃側"
    );

    // 期待値はクラス（ソードマン系）の値から手計算したもの: 20 + ⌊111 / 4⌋ + 111 = 158。
    // 特殊能力はブラックスカルが持つもののうち、ダメージを計算できる最初のもの
    await expect(field(attackSide, "ユニット")).toHaveValue("ブラックスカル");
    await expect(field(attackSide, "Lv")).toHaveValue("112");
    await expect(field(attackSide, "基本魔力内部値")).toHaveValue("158");
    await expect(field(attackSide, "特殊能力")).toHaveValue("振り下ろし");
  });
});
