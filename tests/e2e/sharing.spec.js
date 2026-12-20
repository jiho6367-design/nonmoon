import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const btn = (p, name) => p.getByRole("button", { name, exact: true });
const click = async (p, name) => btn(p, name).click();
const save = async (page) => {
  await click(page.getByRole("dialog"), "저장하기");
  await expect(page.getByRole("dialog")).toHaveCount(0);
};

test("two signed-in researchers see distinct annotations before and after unsharing", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto("/");
  await click(page, "샘플 연구 공간 둘러보기");
  await expect(page.locator(".paper-tile")).toHaveCount(2);
  const other = await browser.newPage({ baseURL });
  const email = `member-${Date.now()}@example.test`;
  const signup = await other.request.post("/api/auth/register", {
    data: { email, name: "실험 동료", password: "Nonmoon!local-24" },
  });
  expect(signup.status()).toBe(201);
  const [team] = await (await page.request.get("/api/teams")).json();
  const add = await page.request.post(`/api/teams/${team.id}/members`, {
    data: { email },
  });
  expect(add.status()).toBe(201);
  await click(page, "함께 읽는 연구: 협업 독서의 설계");
  await click(page, "인용 카드 작성");
  await page.getByLabel("원문 인용문").fill("공유 단계의 예시 문장");
  await page.getByLabel("내 메모").fill("작성자만 보는 내용");
  await save(page);
  const item = (p) => p.locator(".quote-card").filter({ hasText: "공유 단계" });
  await expect(item(page)).toBeVisible();
  async function viewCards(tab) {
    await tab.goto("/");
    await click(tab, "인용 카드");
    await expect(tab.locator(".quote-card").first()).toBeVisible();
  }
  await viewCards(other);
  await expect(item(other)).toHaveCount(0);
  await click(item(page), "수정");
  await page.getByLabel("팀에 공유").check();
  await page.getByLabel("팀 메모").fill("팀원 공동 열람");
  await save(page);
  await viewCards(other);
  await expect(item(other)).toContainText("팀원 공동 열람");
  await expect(item(other)).not.toContainText("작성자만 보는 내용");
  await expect(btn(item(other), "삭제")).toHaveCount(0);
  await click(item(other), "내 메모 수정");
  await expect(other.getByLabel("원문 인용문")).toHaveCount(0);
  await other
    .getByRole("textbox", { name: "내 메모", exact: true })
    .fill("동료가 남긴 개인 기록");
  await save(other);
  await expect(item(other)).toContainText("동료가 남긴 개인 기록");
  await viewCards(page);
  await expect(item(page)).toContainText("작성자만 보는 내용");
  await expect(item(page)).not.toContainText("동료가 남긴 개인 기록");
  await click(item(page), "수정");
  await page.getByLabel("나만 보기").check();
  await save(page);
  await expect(item(page)).toContainText("나만 보기");
  await viewCards(other);
  await expect(item(other)).toHaveCount(0);
  await click(other, "보관 메모");
  await expect(
    other.getByText("동료가 남긴 개인 기록", { exact: true }),
  ).toBeVisible();
  await expect(other.locator("main")).not.toContainText("공유 단계");
  await expect(other.locator("main")).not.toContainText("팀원 공동 열람");
  await other.close();
});

test("image-only PDF supports a manual citation and the original PDF downloads unchanged", async ({
  page,
  browser,
}) => {
  const make = await browser.newPage();
  await make.setContent("<canvas width='600' height='700'></canvas>");
  await make.evaluate(() => {
    const context = document.querySelector("canvas").getContext("2d");
    context.font = "26px sans-serif";
    context.fillText("Scan for a manual citation", 60, 120);
  });
  const buffer = await make.pdf({ printBackground: true });
  await make.close();
  await page.goto("/");
  await click(page, "샘플 연구 공간 둘러보기");
  await click(page, "논문 추가");
  await page
    .getByLabel("PDF 파일")
    .setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer });
  await page.getByLabel("논문 제목").fill("스캔 문서");
  await save(page);
  await click(page, "스캔 문서");
  await expect(page.locator(".pdf-canvas-host canvas")).toBeVisible();
  await page.locator(".pdf-page-text summary").click();
  await expect(page.locator(".pdf-page-text pre")).toContainText("직접 입력");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "내려받기" }).click();
  expect(
    Buffer.compare(buffer, await readFile(await (await download).path())),
  ).toBe(0);
  await click(page, "인용 카드 작성");
  await page.getByLabel("원문 인용문").fill("Scan for a manual citation");
  await save(page);
  await page
    .locator(".quote-card")
    .getByRole("button", { name: /p\.1/ })
    .click();
  await expect(page.locator(".source-info")).toContainText("원문");
  await expect(page.locator(".source-mark")).toHaveCount(0);
  await page.getByRole("tab", { name: "요약" }).click();
  await click(page, "원문 기반 요약 만들기");
  await expect(page.getByRole("alert")).toContainText("OCR");
  await click(page, "직접 요약 작성");
  await page.getByLabel("요약 내용").fill("직접 확인했습니다.");
  await save(page);
  await expect(page.locator(".summary-card")).toContainText("직접 작성");
});
