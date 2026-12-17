import { ref, shallowRef, toRaw } from "vue";

const SAVED_DATA_VERSION = 1;

export type SavedDataStorageKey = "normalAttack" | "abilityAttack";

export interface SavedSides<I, C> {
  unitData: { attack: I; defense: I };
  checkbox: { attack: C; defense: C };
}

export interface SavedEntry<I, C> extends SavedSides<I, C> {
  dataName: string;
}

// 版番号は一覧全体に 1 つ持つ。1 つのキーの中の保存データは、すべて同じ版のアプリが書くため
interface SavedDataStorage<I, C> {
  version: number;
  entries: SavedEntry<I, C>[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const hasBothSides = (value: unknown): boolean =>
  isObject(value) && isObject(value.attack) && isObject(value.defense);

// 版番号と骨組みだけを確かめ、各入力の中身までは確かめない。
// 中身の形を変えるときは SAVED_DATA_VERSION を上げ、古いデータを丸ごと捨てる方針のため（#91）
const isSavedEntry = (value: unknown): boolean =>
  isObject(value) &&
  typeof value.dataName === "string" &&
  hasBothSides(value.unitData) &&
  hasBothSides(value.checkbox);

// 片側の入力とチェックは数値・文字列・真偽値だけを持つ平らなオブジェクトなので、
// 片側ごとに proxy を外せば structuredClone できる（reactive な proxy のままだと DataCloneError）
const cloneSides = <I, C>(sides: SavedSides<I, C>): SavedSides<I, C> => ({
  unitData: {
    attack: structuredClone(toRaw(sides.unitData.attack)),
    defense: structuredClone(toRaw(sides.unitData.defense))
  },
  checkbox: {
    attack: structuredClone(toRaw(sides.checkbox.attack)),
    defense: structuredClone(toRaw(sides.checkbox.defense))
  }
});

const loadEntries = <I, C>(
  storageKey: SavedDataStorageKey
): SavedEntry<I, C>[] => {
  const stored = localStorage.getItem(storageKey);
  if (stored === null) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(stored);
    if (
      isObject(parsed) &&
      parsed.version === SAVED_DATA_VERSION &&
      Array.isArray(parsed.entries)
    ) {
      return parsed.entries.filter(isSavedEntry) as SavedEntry<I, C>[];
    }
  } catch {
    // 壊れたデータも通知せずに捨てる。保存データは一時的なメモで、
    // 版をまたいで引き継ぐことを約束していない（#91・GLOSSARY.md）
  }
  localStorage.removeItem(storageKey);
  return [];
};

export const useSavedData = <I, C>(
  storageKey: SavedDataStorageKey,
  captureSides: () => SavedSides<I, C>,
  applySides: (sides: SavedSides<I, C>) => void
) => {
  // 一覧は丸ごと置き換えて更新する。ref だとジェネリックな要素型が UnwrapRef で包まれ、
  // SavedEntry<I, C> をそのまま代入できなくなるため shallowRef にする
  const entries = shallowRef<SavedEntry<I, C>[]>(loadEntries<I, C>(storageKey));
  const dataName = ref("");
  const selectedDataName = ref<string | null>(null);
  const notificationMessage = ref("");
  const isNotificationShown = ref(false);

  const notify = (message: string): void => {
    notificationMessage.value = message;
    isNotificationShown.value = true;
  };

  const storeEntries = (): void => {
    const storage: SavedDataStorage<I, C> = {
      version: SAVED_DATA_VERSION,
      entries: entries.value
    };
    localStorage.setItem(storageKey, JSON.stringify(storage));
  };

  const saveEntry = (): void => {
    const name = dataName.value || selectedDataName.value;
    if (!name) {
      notify("データ名の入力、またはデータの選択をして下さい。");
      return;
    }
    const entry: SavedEntry<I, C> = {
      ...cloneSides(captureSides()),
      dataName: name
    };
    const exists = entries.value.some(saved => saved.dataName === name);
    entries.value = exists
      ? entries.value.map(saved => (saved.dataName === name ? entry : saved))
      : [...entries.value, entry];
    storeEntries();
    dataName.value = "";
    notify(`データ名${name}を保存しました。`);
  };

  const loadEntry = (): void => {
    const name = selectedDataName.value;
    if (!name) {
      notify("データ名を選択して下さい。");
      return;
    }
    const entry = entries.value.find(saved => saved.dataName === name);
    if (!entry) {
      return;
    }
    // 複製せずに渡すと、読み込んだあとの入力の変更が一覧の中の保存データまで書き換える
    applySides(cloneSides(entry));
    notify(`データ名${name}を読み込みました。`);
  };

  const deleteEntry = (): void => {
    const name = selectedDataName.value;
    if (!name) {
      notify("データ名を選択して下さい。");
      return;
    }
    entries.value = entries.value.filter(saved => saved.dataName !== name);
    selectedDataName.value = null;
    storeEntries();
    notify(`データ名${name}を削除しました。`);
  };

  return {
    entries,
    dataName,
    selectedDataName,
    notificationMessage,
    isNotificationShown,
    saveEntry,
    loadEntry,
    deleteEntry
  };
};
