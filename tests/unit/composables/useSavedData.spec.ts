import { describe, it, expect, beforeEach, vi } from "vitest";
import { reactive } from "vue";
import { useSavedData, type SavedSides } from "@/composables/useSavedData";

interface SideInput {
  unitName: string;
}

interface SideCheckbox {
  appearanceLv: boolean;
}

const STORAGE_KEY = "normalAttack";

const createLocalStorage = (): Storage => {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: key => items.get(key) ?? null,
    key: index => [...items.keys()][index] ?? null,
    removeItem: key => {
      items.delete(key);
    },
    setItem: (key, value) => {
      items.set(key, String(value));
    }
  };
};

const sidesOf = (attack: string, defense: string) => ({
  unitData: { attack: { unitName: attack }, defense: { unitName: defense } },
  checkbox: {
    attack: { appearanceLv: true },
    defense: { appearanceLv: false }
  }
});

const savedEntry = (dataName: string, attack: string, defense: string) => ({
  dataName,
  ...sidesOf(attack, defense)
});

const mountSavedData = (current = sidesOf("アーク", "アーク")) => {
  const applied: SavedSides<SideInput, SideCheckbox>[] = [];
  const savedData = useSavedData<SideInput, SideCheckbox>(
    STORAGE_KEY,
    () => current,
    sides => applied.push(sides)
  );
  return { savedData, applied };
};

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorage());
});

describe("useSavedData を使い始めたときの一覧", () => {
  it("版番号の合う保存データを一覧にする", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        entries: [savedEntry("見本", "トッシュ", "イーガ")]
      })
    );

    const { savedData } = mountSavedData();

    expect(savedData.entries.value).toEqual([
      savedEntry("見本", "トッシュ", "イーガ")
    ]);
  });

  it.each([
    [
      "版番号のない古い形の保存データ",
      JSON.stringify({ storeData: [savedEntry("古い", "トッシュ", "イーガ")] })
    ],
    [
      "版番号が違う保存データ",
      JSON.stringify({
        version: 2,
        entries: [savedEntry("新しい", "トッシュ", "イーガ")]
      })
    ],
    [
      "entries が配列でない保存データ",
      JSON.stringify({ version: 1, entries: {} })
    ],
    [
      "オブジェクトでなく配列の保存データ",
      JSON.stringify([savedEntry("配列", "トッシュ", "イーガ")])
    ],
    ["null だけの保存データ", "null"],
    ["JSON として壊れた保存データ", "{壊れた"]
  ])("%sは捨て、localStorage からも消す", (_, stored) => {
    localStorage.setItem(STORAGE_KEY, stored);

    const { savedData } = mountSavedData();

    expect(savedData.entries.value).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("骨組みの欠けた保存データだけを捨てる", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        entries: [
          savedEntry("正しい", "トッシュ", "イーガ"),
          { ...savedEntry("名前が数値", "トッシュ", "イーガ"), dataName: 1 },
          {
            dataName: "防御側がない",
            unitData: { attack: {} },
            checkbox: { attack: {}, defense: {} }
          },
          { dataName: "チェックがない", unitData: { attack: {}, defense: {} } },
          null
        ]
      })
    );

    const { savedData } = mountSavedData();

    expect(savedData.entries.value.map(entry => entry.dataName)).toEqual([
      "正しい"
    ]);
  });

  it("何も保存されていなければ空の一覧で始める", () => {
    const { savedData } = mountSavedData();

    expect(savedData.entries.value).toEqual([]);
  });
});

describe("useSavedData の保存", () => {
  it("データ名を付けて今の入力を保存し、版番号つきで localStorage に書く", () => {
    const { savedData } = mountSavedData(sidesOf("トッシュ", "イーガ"));
    savedData.dataName.value = "見本";

    savedData.saveEntry();

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) as string)).toEqual({
      version: 1,
      entries: [savedEntry("見本", "トッシュ", "イーガ")]
    });
    expect(savedData.entries.value).toEqual([
      savedEntry("見本", "トッシュ", "イーガ")
    ]);
    expect(savedData.dataName.value).toBe("");
    expect(savedData.notificationMessage.value).toBe(
      "データ名見本を保存しました。"
    );
    expect(savedData.isNotificationShown.value).toBe(true);
  });

  it("同じ名前の保存データは並びを変えずに上書きする", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        entries: [
          savedEntry("一つ目", "アーク", "アーク"),
          savedEntry("二つ目", "アーク", "アーク")
        ]
      })
    );
    const { savedData } = mountSavedData(sidesOf("トッシュ", "イーガ"));
    savedData.dataName.value = "一つ目";

    savedData.saveEntry();

    expect(savedData.entries.value).toEqual([
      savedEntry("一つ目", "トッシュ", "イーガ"),
      savedEntry("二つ目", "アーク", "アーク")
    ]);
  });

  it("データ名が空なら、選んでいる保存データに上書きする", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        entries: [savedEntry("見本", "アーク", "アーク")]
      })
    );
    const { savedData } = mountSavedData(sidesOf("トッシュ", "イーガ"));
    savedData.selectedDataName.value = "見本";

    savedData.saveEntry();

    expect(savedData.entries.value).toEqual([
      savedEntry("見本", "トッシュ", "イーガ")
    ]);
    expect(savedData.notificationMessage.value).toBe(
      "データ名見本を保存しました。"
    );
  });

  it("データ名も選択もなければ保存せずに知らせる", () => {
    const { savedData } = mountSavedData();

    savedData.saveEntry();

    expect(savedData.entries.value).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(savedData.notificationMessage.value).toBe(
      "データ名の入力、またはデータの選択をして下さい。"
    );
  });

  it("reactive な入力も保存できる", () => {
    const { savedData } = mountSavedData(
      reactive(sidesOf("トッシュ", "イーガ"))
    );
    savedData.dataName.value = "見本";

    savedData.saveEntry();

    expect(savedData.entries.value).toEqual([
      savedEntry("見本", "トッシュ", "イーガ")
    ]);
  });

  it("保存したあとに入力を変えても、保存データは変わらない", () => {
    const current = sidesOf("トッシュ", "イーガ");
    const { savedData } = mountSavedData(current);
    savedData.dataName.value = "見本";
    savedData.saveEntry();

    current.unitData.attack.unitName = "エルク";

    expect(savedData.entries.value).toEqual([
      savedEntry("見本", "トッシュ", "イーガ")
    ]);
  });
});

describe("useSavedData の読込（保存データを入力に戻す）", () => {
  beforeEach(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        entries: [savedEntry("見本", "トッシュ", "イーガ")]
      })
    );
  });

  it("選んだ保存データの入力とチェックを渡す", () => {
    const { savedData, applied } = mountSavedData();
    savedData.selectedDataName.value = "見本";

    savedData.loadEntry();

    expect(applied).toEqual([sidesOf("トッシュ", "イーガ")]);
    expect(savedData.notificationMessage.value).toBe(
      "データ名見本を読み込みました。"
    );
  });

  it("読み込んだ入力を変えても、保存データは変わらない", () => {
    const { savedData, applied } = mountSavedData();
    savedData.selectedDataName.value = "見本";
    savedData.loadEntry();

    applied[0].unitData.attack.unitName = "エルク";

    expect(savedData.entries.value).toEqual([
      savedEntry("見本", "トッシュ", "イーガ")
    ]);
  });

  it("選択がなければ読み込まずに知らせる", () => {
    const { savedData, applied } = mountSavedData();

    savedData.loadEntry();

    expect(applied).toEqual([]);
    expect(savedData.notificationMessage.value).toBe(
      "データ名を選択して下さい。"
    );
  });
});

describe("useSavedData の削除", () => {
  beforeEach(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        entries: [
          savedEntry("一つ目", "トッシュ", "イーガ"),
          savedEntry("二つ目", "アーク", "アーク")
        ]
      })
    );
  });

  it("選んだ保存データを消し、選択を外す", () => {
    const { savedData } = mountSavedData();
    savedData.selectedDataName.value = "一つ目";

    savedData.deleteEntry();

    expect(savedData.entries.value).toEqual([
      savedEntry("二つ目", "アーク", "アーク")
    ]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) as string)).toEqual({
      version: 1,
      entries: [savedEntry("二つ目", "アーク", "アーク")]
    });
    expect(savedData.selectedDataName.value).toBeNull();
    expect(savedData.notificationMessage.value).toBe(
      "データ名一つ目を削除しました。"
    );
  });

  it("選択がなければ消さずに知らせる", () => {
    const { savedData } = mountSavedData();

    savedData.deleteEntry();

    expect(savedData.entries.value).toHaveLength(2);
    expect(savedData.notificationMessage.value).toBe(
      "データ名を選択して下さい。"
    );
  });
});
