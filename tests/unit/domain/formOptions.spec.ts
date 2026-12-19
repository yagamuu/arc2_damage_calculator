import { describe, expect, it } from "vitest";
import { abilityLv, counterLevel, skillLevel } from "@/domain/formOptions";

describe("入力欄の選択肢", () => {
  it("熟練Lv は 1 から 15 まで選べる", () => {
    expect(skillLevel).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15
    ]);
  });

  it("能力Lv は 1 から 3 まで選べる", () => {
    expect(abilityLv).toEqual([1, 2, 3]);
  });

  it("反撃Lv は 0 から 3 まで選べる", () => {
    expect(counterLevel).toEqual([0, 1, 2, 3]);
  });
});
