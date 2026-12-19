import { Page, Locator } from "@playwright/test";
import { expect } from "./fixtures";

// Vue/Vuetify のバージョンに依存しないよう、内部のクラス名ではなく見出しの文言とラベルで
// 攻撃側・防御側の入力欄のまとまりを探す（両方に「ユニット」等の同じラベルがあるため）。
// タブを切り替えても前のタブの中身が非表示のまま DOM に残るため、表示されているものに絞る
export const sideCard = (
  page: Page,
  title: "攻撃側データ" | "防御側データ"
): Locator =>
  page
    .locator("div")
    .filter({ has: page.getByText(title, { exact: true }) })
    .filter({ has: page.getByLabel("ユニット", { exact: true }) })
    .filter({ visible: true })
    .last();

export const field = (card: Locator, label: string): Locator =>
  card.getByLabel(label, { exact: true });

// 文字を入力して候補を絞り込み、一覧から選ぶ入力欄（ユニット・特殊能力）で値を選ぶ
export const chooseOption = async (
  page: Page,
  card: Locator,
  label: string,
  option: string
): Promise<void> => {
  await field(card, label).click();
  await field(card, label).fill(option);
  await page.getByRole("option", { name: option, exact: true }).click();
};

// Vuetify 2 のスイッチは input の上に波紋用の要素が重なっていて input を直接操作できないため、
// 利用者と同じくラベルをクリックして切り替える
export const turnOnSwitch = async (
  card: Locator,
  label: string
): Promise<void> => {
  await card.getByText(label, { exact: true }).click();
  await expect(field(card, label)).toBeChecked();
};

// 基本攻撃力内部値などの横にあるラベルのないチェック欄。オンにすると自動計算をやめて手入力できる。
// Vuetify 2 のチェック欄は input の上に波紋用の要素が重なり、ラベルもないため force でクリックする
const manualInputCheckbox = (card: Locator, label: string): Locator =>
  card
    .locator("div")
    .filter({ has: card.page().getByLabel(label, { exact: true }) })
    .filter({ has: card.page().getByRole("checkbox") })
    .last()
    .getByRole("checkbox");

export const enterManually = async (
  card: Locator,
  label: string,
  value: string
): Promise<void> => {
  await manualInputCheckbox(card, label).check({ force: true });
  await field(card, label).fill(value);
};

// 入力欄のまとまり（sideCard）と同じく、内部のクラス名ではなく見出しの文言と項目名でカードを探す。
// 攻撃側・防御側の両方のカードを含む外側の div も見出しを含むため、最も内側（最後）のものに絞る
export const unitProfileCard = (
  page: Page,
  title: "攻撃側データ詳細" | "防御側データ詳細"
): Locator =>
  page
    .locator("div")
    .filter({ has: page.getByText(title, { exact: true }) })
    .filter({ has: page.getByText("ユニット名", { exact: true }) })
    .filter({ visible: true })
    .last();

// データ詳細のパネルは初期状態で閉じている。タブの切り替え中は両方のタブの見出しが見えるため、
// 見出しが 1 つになってからクリックする。切り替えが始まる前（見出しが切り替え前のタブの 1 つだけ）は
// 区別できないので、呼び出し側で切り替え先のタブにしかない要素が見えるまで待っておく
export const expandUnitProfiles = async (page: Page): Promise<void> => {
  const header = page
    .getByRole("button", { name: "データ詳細", exact: true })
    .filter({ visible: true });
  await expect(header).toHaveCount(1);
  await header.click();
};
