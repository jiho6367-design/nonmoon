import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readdir, readFile, lstat } from "node:fs/promises";
import { examples } from "../client/src/examples.js";
import { extractPdf } from "../api/summary.js";

// Pages must contain only compiled browser assets and the reviewed sample set.
const allowed = new Set(examples.map((p) => "samples/" + p.id + ".pdf"));
const root = new URL("../dist-demo/", import.meta.url);
const html = await readFile(new URL("index.html", root), "utf8");
assert.ok(html.includes('src="/nonmoon/assets/'), "Incorrect Pages base path");
assert.ok(html.includes("connect-src 'self'"), "Missing network policy");
const movie =
  "d71917247e4afd5bac1fb1691d9d338d1f4708036a5530340d2794d9bdd9a176";
let worker = false;
let recorded = false;
let count = 0;
async function check(prefix = "") {
  for (const name of await readdir(new URL(prefix, root))) {
    const rel = prefix + name,
      file = new URL(rel, root);
    const info = await lstat(file);
    assert.ok(!info.isSymbolicLink(), "Symlinks cannot be deployed");
    if (info.isDirectory()) {
      assert.ok(
        !prefix && ["samples", "assets"].includes(name),
        "Unexpected public directory",
      );
      await check(name + "/");
      continue;
    }
    assert.ok(info.isFile() && info.size > 0, "Expected a regular file");
    count++;
    if (rel === "index.html" || rel === "NOTICE.txt") continue;
    if (rel === "nonmoon.mp4") {
      // Only the reviewed screen recording of the fictional data is public.
      assert.equal(
        createHash("sha256")
          .update(await readFile(file))
          .digest("hex"),
        movie,
      );
      recorded = true;
      continue;
    }
    if (allowed.has(rel)) {
      const bytes = await readFile(file),
        sample = examples.find((p) => name === p.id + ".pdf");
      assert.ok(
        bytes.equals(
          await readFile(new URL("../client/demo/" + rel, import.meta.url)),
        ),
        "Unexpected sample bytes",
      );
      const { pageCount, pages } = await extractPdf(bytes);
      assert.equal(pageCount, sample.pages.length);
      for (const [i, page] of pages.entries()) {
        assert.ok(page.text.replace(/\s/g, "").includes("가상예제"));
        assert.ok(
          page.text
            .replace(/\s/g, "")
            .includes(sample.pages[i][1].replace(/\s/g, "")),
          "Example text missing",
        );
      }
      allowed.delete(rel);
      continue;
    }
    assert.match(
      rel,
      /^assets\/(?:index-|PdfReader-|pdf\.worker\.min-|mark-|(?:dm-sans|noto-sans-kr)-)[\w.-]+\.(?:m?js|css|woff2|svg)$/,
    );
    if (name.startsWith("pdf.worker.min-")) worker = true;
    if (/^index-.*\.js$/.test(name)) {
      const code = await readFile(file, "utf8");
      for (const term of [
        "/api/",
        "localhost:",
        "127.0.0.1",
        "OPENAI_API_KEY",
        "api.openai.com",
        "/auth/register",
        "/auth/login",
        "회원가입",
        "연구팀 만들기",
        "팀원 추가",
        "논문 추가",
        "OpenAI",
      ]) {
        assert.ok(
          !code.includes(term),
          `Unexpected local-only feature: ${term}`,
        );
      }
    }
  }
}
await check();
assert.equal(allowed.size, 0, "Missing sample PDFs");
assert.ok(recorded, "Walkthrough video missing");
assert.ok(worker, "PDF worker missing");
console.log(
  `Checked ${count} static files including ${examples.length} fictional PDFs.`,
);
