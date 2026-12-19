import process from "node:process";
import { globalIgnores } from "eslint/config";
import js from "@eslint/js";
import pluginVue from "eslint-plugin-vue";
import pluginVuetify from "eslint-plugin-vuetify";
import {
  defineConfigWithVueTs,
  vueTsConfigs
} from "@vue/eslint-config-typescript";
import prettierRecommended from "@vue/eslint-config-prettier";

export default defineConfigWithVueTs(
  {
    name: "app/files-to-lint",
    files: ["**/*.{js,mjs,ts,mts,vue}"]
  },
  globalIgnores([
    "docs/**",
    ".ci-build/**",
    "dist/**",
    "playwright-report/**",
    "test-results/**"
  ]),
  js.configs.recommended,
  pluginVue.configs["flat/essential"],
  // Vuetify 2・3 から削除や名前変更されたコンポーネント・props・クラスなどを検出する
  pluginVuetify.configs["flat/recommended-v4"],
  vueTsConfigs.recommended,
  prettierRecommended,
  {
    name: "app/rules",
    rules: {
      "no-console": process.env.NODE_ENV === "production" ? "warn" : "off",
      "no-debugger": process.env.NODE_ENV === "production" ? "warn" : "off",
      // ESLint 9 で caughtErrors の既定が "none" から "all" に変わった。移行では挙動を変えないため、
      // 使わない catch の引数（catch (e)）は以前と同じく指摘しない
      "@typescript-eslint/no-unused-vars": ["error", { caughtErrors: "none" }],
      // クラス構文では検査されていなかった既存の1語のコンポーネント名。移行のためにファイル名は変えない
      "vue/multi-word-component-names": [
        "error",
        { ignores: ["Contents", "Description"] }
      ]
    }
  },
  {
    // 計算・判定を Vue の外で単体テストできるよう、ドメイン層から画面側への依存を禁じる（#91）
    name: "app/domain-layer",
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["vue", "vuetify", "vuetify/*", "@/components/*", "*.vue"],
              message: "src/domain は Vue と画面側のモジュールに依存しない"
            }
          ]
        }
      ]
    }
  }
);
