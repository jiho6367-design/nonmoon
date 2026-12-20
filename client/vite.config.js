import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const path = (file) => fileURLToPath(new URL(file, import.meta.url));
export default defineConfig(({ mode }) => {
  const demo = mode === "demo";
  return {
    root: path("."),
    base: demo ? "/nonmoon/" : "/",
    publicDir: demo ? "demo" : false,
    resolve: {
      alias: { "#data": path(demo ? "./src/demo.js" : "./src/api.js") },
    },
    plugins: [
      react(),
      {
        name: "browser-notices",
        generateBundle() {
          const libraries = [
            "react",
            "react-dom",
            "scheduler",
            "lucide-react",
            "pdfjs-dist",
            "@fontsource-variable/dm-sans",
            "@fontsource-variable/noto-sans-kr",
          ];
          const source = libraries
            .map(
              (name) =>
                name +
                "\n\n" +
                readFileSync(
                  path("../node_modules/" + name + "/LICENSE"),
                  "utf8",
                ),
            )
            .join("\n\n-------------------------------------\n\n");
          this.emitFile({ type: "asset", fileName: "NOTICE.txt", source });
        },
      },
      demo && {
        name: "demo-policy",
        transformIndexHtml(html) {
          return html.replace(
            '<meta charset="UTF-8" />',
            `<meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src 'self' blob:; font-src 'self' blob: data:; img-src 'self' blob: data:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'" />`,
          );
        },
      },
    ],
    server: {
      host: "127.0.0.1",
      proxy: demo
        ? {}
        : {
            "/api": "http://127.0.0.1:4000",
            "/pdfjs": "http://127.0.0.1:4000",
          },
    },
    build: { outDir: demo ? "../dist-demo" : "../dist", emptyOutDir: true },
  };
});
