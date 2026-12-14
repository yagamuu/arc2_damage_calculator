import { describe, it, expect } from "vitest";
import {
  findUnit,
  findSlayerAndGuardName,
  findInitialLv
} from "@/domain/masterData";

describe("findUnit", () => {
  it("存在しないユニット名で探すと、見つからない", () => {
    expect(findUnit("存在しないユニット")).toBeUndefined();
  });

  it("トッシュを探すと、トッシュのユニットデータが見つかる", () => {
    expect(findUnit("トッシュ")?.slayer).toBe("トッシュ");
  });
});

describe("findSlayerAndGuardName", () => {
  it("ID 0 で探すと「無」", () => {
    expect(findSlayerAndGuardName(0)).toBe("無");
  });

  it("ID 3 で探すと「トッシュ」", () => {
    expect(findSlayerAndGuardName(3)).toBe("トッシュ");
  });

  it("存在しない ID で探すと「無」", () => {
    expect(findSlayerAndGuardName(9999)).toBe("無");
  });
});

describe("findInitialLv", () => {
  it("トッシュの加入時の Lv は 46", () => {
    expect(findInitialLv("トッシュ")).toBe(46);
  });

  it("図鑑Lvを持つ敵ユニット（デスフレイム）の加入時の Lv は、見つからない", () => {
    expect(findInitialLv("デスフレイム")).toBeUndefined();
  });
});
