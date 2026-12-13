---
status: accepted
---

# Store と Mixin を Pinia ではなく composable に置き換える

ADR-0001 で移行中に残した自前の Store と Mixin は、計算の種類ごとの composable（`useNormalAttack()` など。state はモジュールに1つ持つ）に置き換え、Pinia は導入しない。画面は「通常攻撃」と「特殊能力」の2タブだけで、2つの間で state を共有せず、DevTools の連携や SSR も必要ないため、Pinia を入れて得られるものが依存を1つ増やすことに見合わない。

## Considered Options

- **composable にする（採用）**: Vue だけで完結し、Store と Mixin で二重に包んでいた setter をなくせる。
- **Pinia にする（不採用）**: Vue 3 の標準的な選択肢だが、このアプリの規模では利点が小さい。
- **provide/inject で `Contents` から配る（不採用）**: 配る側と受け取る側の配線が増えるだけで、モジュールに1つ持つ state と比べた利点がない。
