import { Page, Locator } from "@playwright/test";
import { test, expect } from "./fixtures";
import {
  sideCard,
  field,
  chooseOption,
  turnOnSwitch,
  unitProfileCard,
  expandUnitProfiles,
  applyAppearingEnemy
} from "./helpers";

const openNormalAttack = async (page: Page) => {
  await page.goto("/");
  return {
    attackSide: sideCard(page, "攻撃側データ"),
    defenseSide: sideCard(page, "防御側データ"),
    result: page.getByText(/ダメージ\(ヒット\)：/)
  };
};

// 入れ替えボタンはアイコンだけで名前を持たないため、アプリのテンプレートが指定しているアイコン名で探す
const pressSwapButton = async (attackSide: Locator) => {
  await attackSide
    .getByRole("button")
    .filter({ has: attackSide.page().locator(".mdi-swap-vertical") })
    .click();
};

test.describe("通常攻撃", () => {
  test("攻撃側と防御側のユニットを選ぶと、パラメータが自動で入り、ダメージが表示される", async ({
    page
  }) => {
    const { attackSide, defenseSide, result } = await openNormalAttack(page);
    await expect(result).toContainText("ダメージ(ヒット)：16～28");

    await chooseOption(page, attackSide, "ユニット", "トッシュ");

    await expect(field(attackSide, "Lv")).toHaveValue("46");
    await expect(field(attackSide, "登場Lv")).toHaveValue("46");
    await expect(field(attackSide, "基本攻撃力内部値")).toHaveValue("170");
    await expect(result).toContainText("ダメージ(ヒット)：35～52");

    await chooseOption(page, defenseSide, "ユニット", "イーガ");

    await expect(field(defenseSide, "Lv")).toHaveValue("44");
    await expect(field(defenseSide, "登場Lv")).toHaveValue("44");
    await expect(field(defenseSide, "基本防御力内部値")).toHaveValue("58");
    await expect(result).toContainText("ダメージ(ヒット)：51～68");
    await expect(result).toContainText("ダメージ(ヒット)期待値：55");
  });

  test("Lvを変えたり、クリティカル・瀕死を切り替えたりすると、ダメージが変わる", async ({
    page
  }) => {
    const { attackSide, defenseSide, result } = await openNormalAttack(page);
    await expect(result).toContainText("ダメージ(ヒット)：16～28");

    await field(attackSide, "Lv").fill("60");

    await expect(field(attackSide, "基本攻撃力内部値")).toHaveValue("149");
    await expect(result).toContainText("ダメージ(ヒット)：26～42");

    await turnOnSwitch(attackSide, "クリティカル");

    await expect(result).toContainText("ダメージ(ヒット)：26～92");
    await expect(result).toContainText("ダメージ(ヒット)期待値：39");

    await turnOnSwitch(defenseSide, "瀕死");

    await expect(result).toContainText("ダメージ(ヒット)：17～83");
    await expect(result).toContainText("ダメージ(ヒット)期待値：30");
  });

  test("入れ替えボタンで攻撃側と防御側の入力が入れ替わり、リセットボタンで初期状態に戻る", async ({
    page
  }) => {
    const { attackSide, defenseSide, result } = await openNormalAttack(page);
    await chooseOption(page, attackSide, "ユニット", "トッシュ");
    await chooseOption(page, defenseSide, "ユニット", "イーガ");
    await expect(result).toContainText("ダメージ(ヒット)：51～68");

    await pressSwapButton(attackSide);

    await expect(field(attackSide, "ユニット")).toHaveValue("イーガ");
    await expect(field(attackSide, "Lv")).toHaveValue("44");
    await expect(field(attackSide, "基本攻撃力内部値")).toHaveValue("162");
    await expect(field(defenseSide, "ユニット")).toHaveValue("トッシュ");
    await expect(field(defenseSide, "Lv")).toHaveValue("46");
    await expect(field(defenseSide, "基本防御力内部値")).toHaveValue("105");
    await expect(result).toContainText("ダメージ(ヒット)：17～26");

    await page.getByRole("button", { name: "入力項目のリセット" }).click();

    for (const side of [attackSide, defenseSide]) {
      await expect(field(side, "ユニット")).toHaveValue("アーク");
      await expect(field(side, "Lv")).toHaveValue("47");
    }
    await expect(field(attackSide, "基本攻撃力内部値")).toHaveValue("123");
    await expect(field(defenseSide, "基本防御力内部値")).toHaveValue("112");
    await expect(result).toContainText("ダメージ(ヒット)：16～28");
  });

  test("データ詳細には、防御力の直後に、Lv・登場Lvから自動計算した魔力が出る", async ({
    page
  }) => {
    const { attackSide } = await openNormalAttack(page);
    await expandUnitProfiles(page);
    const attackProfile = unitProfileCard(page, "攻撃側データ詳細");
    const defenseProfile = unitProfileCard(page, "防御側データ詳細");

    await expect(attackProfile).toContainText("防御力22.4魔力21.4敏捷力");
    await expect(defenseProfile).toContainText("防御力22.4魔力21.4敏捷力");

    await chooseOption(page, attackSide, "ユニット", "トッシュ");

    await expect(attackProfile).toContainText("魔力13.8敏捷力");

    await field(attackSide, "Lv").fill("60");

    await expect(attackProfile).toContainText("魔力16.6敏捷力");

    await pressSwapButton(attackSide);

    await expect(attackProfile).toContainText("魔力21.4敏捷力");
    await expect(defenseProfile).toContainText("魔力16.6敏捷力");
  });

  test("マップデータから出現敵を選ぶと、攻撃側・防御側のユニットと Lv が変わる", async ({
    page
  }) => {
    const { attackSide, defenseSide } = await openNormalAttack(page);

    await applyAppearingEnemy(
      page,
      { country: "ミルマーナ", map: "グラウノルン", area: "５Ｆ左端の部屋" },
      "Lv63 シーフ（ダガー）",
      "攻撃側"
    );

    await expect(field(attackSide, "ユニット")).toHaveValue("シーフ");
    await expect(field(attackSide, "Lv")).toHaveValue("63");
    await expect(field(attackSide, "登場Lv")).toHaveValue("63");

    // 期待値はクラス（ソードマン系）の値から手計算したもの: 30 + (112 - 1) × 2 = 252
    await applyAppearingEnemy(
      page,
      { country: "空中城", map: "セクション Ｉ", area: "#1" },
      "Lv112 ブラックスカル（ライトフレイル）",
      "防御側"
    );

    await expect(field(defenseSide, "ユニット")).toHaveValue("ブラックスカル");
    await expect(field(defenseSide, "Lv")).toHaveValue("112");
    await expect(field(defenseSide, "登場Lv")).toHaveValue("112");
    await expect(field(defenseSide, "基本防御力内部値")).toHaveValue("252");
    await expect(field(attackSide, "ユニット")).toHaveValue("シーフ");
  });
});
