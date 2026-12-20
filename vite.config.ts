import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import vue from "@vitejs/plugin-vue";
import vuetify, { transformAssetUrls } from "vite-plugin-vuetify";

// Vite はチャンクサイズの警告をログに出すだけでビルドを成功扱いにするので、
// 上限を超えたら止めて CI で気付けるようにする（#121）
const failOnOversizedChunks = (): Plugin => {
  let chunkSizeLimitKb = 0;
  return {
    name: "fail-on-oversized-chunks",
    apply: "build",
    configResolved(config) {
      chunkSizeLimitKb = config.build.chunkSizeWarningLimit;
    },
    generateBundle(_outputOptions, bundle) {
      const oversizedChunkFileNames = Object.values(bundle)
        .filter(
          output =>
            output.type === "chunk" &&
            Buffer.byteLength(output.code) / 1000 > chunkSizeLimitKb
        )
        .map(output => output.fileName);
      if (oversizedChunkFileNames.length > 0) {
        this.error(
          `chunkSizeWarningLimit (${chunkSizeLimitKb} kB) を超えたチャンクがあります: ${oversizedChunkFileNames.join(", ")}`
        );
      }
    }
  };
};

export default defineConfig({
  base: "./",
  plugins: [
    vue({ template: { transformAssetUrls } }),
    vuetify(),
    failOnOversizedChunks()
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url))
    }
  },
  build: {
    outDir: "docs",
    // 名前は警告の上限だが、超えると failOnOversizedChunks がビルドを止める
    // マスタデータのチャンクは約 614 kB あり、既定の 500 kB を超える。gzip 後は約 48 kB で
    // 通信量の問題はないため、上限を上げて受け入れる。JSON を 1 ファイルずつ分けると
    // 500 kB を下回るが、unitData が 489 kB で余裕がなく、データが少し増えるだけで再び警告になる（#121）
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(moduleId) {
          if (moduleId.includes("/node_modules/vuetify/")) {
            return "vuetify";
          }
          if (
            moduleId.includes("/node_modules/vue/") ||
            moduleId.includes("/node_modules/@vue/")
          ) {
            return "vue";
          }
          // 出現敵データは約 165 kB あり、マスターデータのチャンクに入れると上限を超えるため分ける（#123）
          if (moduleId.endsWith("/src/assets/appearingEnemyData.json")) {
            return "appearing-enemy-data";
          }
          if (moduleId.includes("/src/assets/") && moduleId.endsWith(".json")) {
            return "master-data";
          }
        }
      }
    }
  }
});
