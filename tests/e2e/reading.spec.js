import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function start(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "샘플 연구 공간 둘러보기" }).click();
  await expect(page.locator(".paper-tile").first()).toBeVisible();
}
const openSample = (page) =>
  page
    .getByRole("button", {
      name: "함께 읽는 연구: 협업 독서의 설계",
      exact: true,
    })
    .click();
async function importTwoPages(page) {
  const request = page.request;
  const team = (await (await request.get("/api/teams")).json())[0];
  const r = await request.post(`/api/teams/${team.id}/papers`, {
    multipart: {
      file: {
        name: "two.pdf",
        mimeType: "application/pdf",
        buffer: await readFile(
          new URL("./fixtures/two-page.pdf", import.meta.url),
        ),
      },
      title: "복원할 논문",
      author: "연구자",
    },
  });
  expect(r.status()).toBe(201);
  await page.reload();
  await page.getByRole("button", { name: "복원할 논문", exact: true }).click();
}
test("select PDF text, cite, persist the reading position and return to a scaled source highlight", async ({
  page,
}) => {
  await start(page);
  await importTwoPages(page);
  const span = page
    .locator(".textLayer span")
    .filter({ hasText: "Shared Reading" })
    .first();
  await expect(span).toBeVisible();
  await span.evaluate((e) => {
    const sel = window.getSelection();
    const r = document.createRange();
    r.selectNodeContents(e);
    sel.removeAllRanges();
    sel.addRange(r);
  });
  await page.getByRole("button", { name: "선택한 문장 인용" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("원문 인용문")).toHaveValue(/Shared Reading/);
  await expect(dialog.getByLabel("원문 페이지")).toHaveValue("1");
  await expect(dialog.getByLabel("나만 보기")).toBeChecked();
  await dialog.getByLabel("내 메모").fill("비공개 테스트");
  await dialog.getByRole("button", { name: "저장하기" }).click();
  await expect(dialog).toHaveCount(0);
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/position") && r.request().postDataJSON()?.page === 2,
  );
  await page.getByLabel("다음 PDF 페이지").click();
  await saved;
  await page.reload();
  await page.getByRole("button", { name: "복원할 논문", exact: true }).click();
  await expect(page.getByLabel("PDF 페이지 번호")).toHaveValue("2");
  await page
    .locator(".quote-card")
    .filter({ hasText: "비공개 테스트" })
    .getByRole("button", { name: /p\.1/ })
    .click();
  await expect(page.getByLabel("PDF 페이지 번호")).toHaveValue("1");
  const mark = page.locator(".source-mark").first();
  await expect(mark).toBeVisible();
  for (const width of [1280, 820, 390]) {
    await page.setViewportSize({ width, height: 870 });
    await expect
      .poll(async () => {
        const a = await span.boundingBox(),
          b = await mark.boundingBox();
        if (!a || !b) return false;
        return (
          Math.abs(a.x - b.x) < 4 &&
          Math.abs(a.y - b.y) < 5 &&
          Math.abs(a.width - b.width) < 6
        );
      })
      .toBe(true);
  }
  await page.getByLabel("다음 PDF 페이지").click();
  await expect(mark).toHaveCount(0);
});
test("card table saves in place, cancels drafts and recovers from an HTTP failure", async ({
  page,
}) => {
  await start(page);
  await page.getByRole("button", { name: "인용 카드", exact: true }).click();
  await page.getByRole("button", { name: "표로 보기" }).click();
  const row = page
    .getByRole("row")
    .filter({ hasText: "Readers should" })
    .first();
  await row.getByRole("button", { name: "행 수정" }).click();
  await row.getByLabel("내 메모").fill("임시 입력");
  await row.getByRole("button", { name: "취소" }).click();
  await expect(row).not.toContainText("임시 입력");
  await row.getByRole("button", { name: "행 수정" }).click();
  await row.getByLabel("내 메모").fill("내부 검토가 필요함");
  await page.route("**/api/cards/*", (r) =>
    r.fulfill({ status: 503, json: { error: { message: "저장 장애 검증" } } }),
  );
  await row.getByRole("button", { name: "행 저장" }).click();
  await expect(page.getByRole("alert")).toContainText("저장 장애 검증");
  await expect(row.getByLabel("내 메모")).toHaveValue("내부 검토가 필요함");
  await page.unroute("**/api/cards/*");
  await row.getByRole("button", { name: "행 저장" }).click();
  await expect(row.getByRole("button", { name: "행 수정" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "인용 카드", exact: true }).click();
  await expect(
    page.getByText("내부 검토가 필요함", { exact: true }).first(),
  ).toBeVisible();
});
test("a reader can explicitly share and unshare a quote without giving up a personal note", async ({
  page,
}) => {
  await start(page);
  await openSample(page);
  await page.getByRole("button", { name: "인용 카드 작성" }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("원문 인용문").fill("어떤 근거가 더 필요할까");
  await modal.getByLabel("내 메모").fill("개인만 볼 수 있는 의견");
  await modal.getByLabel("팀에 공유").check();
  await modal.getByLabel("팀 메모").fill("다음 주에 읽을 부분");
  await modal.getByRole("button", { name: "저장하기" }).click();
  const card = page.locator(".quote-card").filter({ hasText: "어떤 근거" });
  await expect(card).toContainText("팀 공유");
  await expect(card).toContainText("다음 주에 읽을 부분");
  await card.getByRole("button", { name: "수정", exact: true }).click();
  await modal.getByLabel("나만 보기").check();
  await modal.getByRole("button", { name: "저장하기" }).click();
  await expect(card).toContainText("나만 보기");
  await expect(card).toContainText("개인만 볼 수 있는 의견");
});

test("bundled CJK character maps and PDF fonts are served locally in production", async ({
  page,
}) => {
  for (const file of [
    "cmaps/UniKS-UCS2-H.bcmap",
    "standard_fonts/LiberationSans-Regular.ttf",
    "wasm/openjpeg.wasm",
  ]) {
    const response = await page.request.get("/pdfjs/" + file);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).not.toMatch(/html/);
    expect((await response.body()).length).toBeGreaterThan(100);
  }
});
test("row edits include the quotation and page, invalidating the old source highlight", async ({
  page,
}) => {
  await start(page);
  await importTwoPages(page);
  const [team] = await (await page.request.get("/api/teams")).json();
  const [paper] = await (
    await page.request.get(`/api/teams/${team.id}/papers?q=복원`)
  ).json();
  const post = await page.request.post(`/api/papers/${paper.id}/cards`, {
    data: {
      quote: "처음 인용한 문장",
      page: 1,
      anchor: [[0.12, 0.13, 0.34, 0.04]],
    },
  });
  expect(post.status()).toBe(201);
  await page.getByRole("button", { name: "인용 카드", exact: true }).click();
  await page.getByRole("button", { name: "표로 보기" }).click();
  const row = page.getByRole("row").filter({ hasText: "복원할 논문" });
  await row.getByRole("button", { name: "행 수정" }).click();
  await row.getByLabel("원문 인용문").fill("다른 쪽으로 고친 문장");
  await row.getByLabel("원문 페이지").fill("2");
  await row.getByRole("button", { name: "행 저장" }).click();
  await expect(row).toContainText("다른 쪽으로 고친 문장");
  await row.getByRole("button", { name: /p\.2/ }).click();
  await expect(page.getByLabel("PDF 페이지 번호")).toHaveValue("2");
  await expect(page.locator(".pdf-page-text pre")).toContainText("Page Two");
  await expect(page.locator(".source-mark")).toHaveCount(0);
});
