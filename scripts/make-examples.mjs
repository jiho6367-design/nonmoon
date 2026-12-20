// Regenerate only the fictional PDFs. Run from the project root with Chromium installed.
import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { examples } from "../client/src/examples.js";
import { extractPdf } from "../api/summary.js";

const palette = [
  "#5049bd",
  "#276960",
  "#a94a30",
  "#365b9a",
  "#82437c",
  "#8c561b",
];
function figure(n) {
  const curves = Array.from({ length: 15 }, (_, i) => {
    const t = i * 3.8;
    return `<path d="M0 ${40 + t} C140 ${10 - t} 230 ${165 - t} 355 ${66 - t / 2} S520 ${32 + t} 620 ${60 + t / 3}"/>`;
  }).join("");
  return `<svg width="100%" height="128" viewBox="0 0 620 128" preserveAspectRatio="none" aria-hidden="true"><rect width="620" height="128" rx="4" fill="currentColor" opacity=".055"/><circle cx="${410 - n * 11}" cy="60" r="39" fill="#f6c858"/><g stroke="currentColor" fill="none" stroke-width="1.4">${curves}</g></svg>`;
}
function html(doc, index) {
  return `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"/><title>${doc.title} · 비상업용 가상 예제</title>
  <link rel="stylesheet" href="/index.css"/>
  <style>
    @page { size: 760px 972px; margin:0 }
    * { box-sizing:border-box } body{ margin:0; font: 19px/1.85 'Noto Sans KR Variable',sans-serif; color:#222638; word-break:keep-all; --accent:${palette[index]}; }
    article { position:relative; padding:56px 70px; height:972px; break-after:page; }
    header,footer{ display:flex; align-items:center; justify-content:space-between; font-size:15px; font-weight:550; color:#515973 }
    header{padding-bottom:15px; border-bottom:1px solid #cdd1dd}
    header strong {color:var(--accent); letter-spacing:1.8px; font-weight:850; font-size:15px}
    h1{font-size:34px;letter-spacing:-1.2px; margin:8px 0 18px; line-height:1.4}
    h2{font-size:15px; margin:36px 0 0; color:var(--accent); letter-spacing:1px}
    p{margin:20px 0} .lead{font-size:22px;font-weight:650; line-height:1.65} .by{font-size:16px;color:#515973;margin:0 0 25px}
    svg{color:var(--accent); display:block}
    .repeat{margin:24px 0; font-weight:550; font-size:20px}
    aside{position:absolute;bottom:122px; left:70px; right:70px; padding:10px 18px; border-left:4px solid var(--accent);font-size:17px}
    aside b{color:var(--accent);display:block;font-size:15px;margin-bottom:3px}
    footer {position:absolute; left:70px; right:70px; bottom:46px; border-top:1px solid #d3d6e1; padding-top:14px}
  </style><body>${doc.pages
    .map(
      ([head, lead, body, question], i) => `
  <article>
    <header><strong>NONMOON &nbsp; / &nbsp; FIELD NOTES</strong><span>${doc.title}</span></header>
    <h2>읽기 연습 &nbsp; ${String(index + 1).padStart(2, "0")} &nbsp; / &nbsp; ${String(i + 1).padStart(2, "0")}</h2>
    <h1>${head}</h1><p class="by">${doc.author} &nbsp; · &nbsp; ${doc.year} &nbsp; · &nbsp; ${doc.tags.join("  /  ")}</p>
    ${figure(i)}
    <p class="lead">${lead}</p>
    <p>${body}</p>
    ${doc.id === "reading" && i === 6 ? `<p class="repeat">${lead}</p>` : ""}
    <aside><b>함께 생각할 질문</b>${question}</aside>
    <footer><span>논문 읽기 기능을 위한 가상 예제입니다.</span><b>${i + 1} &nbsp; / &nbsp; ${doc.pages.length}</b></footer>
  </article>`,
    )
    .join("")}</body></html>`;
}
const browser = await chromium.launch();
try {
  await mkdir("client/demo/samples", { recursive: true });
  const page = await browser.newPage();
  let content;
  await page.route("**/*", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/")
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: content,
      });
    if (!/^\/(index.css|files\/[\w-]+\.woff2)$/.test(path))
      return route.abort();
    return route.fulfill({
      contentType: path.endsWith("css") ? "text/css" : "font/woff2",
      body: await readFile(
        "node_modules/@fontsource-variable/noto-sans-kr" + path,
      ),
    });
  });
  for (const [i, doc] of examples.entries()) {
    content = html(doc, i);
    await page.goto("https://print.invalid/");
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll("article")].every(
          (article) =>
            article.querySelector("aside").getBoundingClientRect().top >
            article.querySelector("p:last-of-type").getBoundingClientRect()
              .bottom +
              10,
        ),
      ),
      "overlapping text",
    );
    const pdf = await page.pdf({
      path: `client/demo/samples/${doc.id}.pdf`,
      printBackground: true,
      preferCSSPageSize: true,
      tagged: true,
    });
    const result = await extractPdf(pdf);
    assert.equal(result.pageCount, doc.pages.length);
    for (const [j, p] of result.pages.entries()) {
      const clean = (s) => s.replace(/\s/g, "");
      assert.ok(
        clean(p.text).includes(clean(doc.pages[j][1])),
        `${doc.id} page ${j + 1} lost Korean text`,
      );
    }
    console.log(doc.id, result.pageCount, pdf.length);
  }
} finally {
  await browser.close();
}
