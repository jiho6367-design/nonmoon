import { sentenceRects } from "./ranges.js";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const quote = "좋은 질문은 다시 읽을 곳을 알려 준다.";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const open = async (page) => {
  await page.goto("./");
  await expect(page.locator(".paper-tile")).toHaveCount(6);
};
const read = async (page) => {
  await button(page, "함께 읽는 논문, 오래 남는 질문").click();
  await expect(page.locator(".textLayer span").first()).toBeVisible();
};
async function audit(page) {
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    axe.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
}
test("static demo limits traffic to the project, keeps edits in one tab and can reset", async ({
  page,
  browser,
  baseURL,
}) => {
  const faults = [];
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      (!r.url().startsWith(baseURL) ||
        /\/api\//.test(r.url()) ||
        r.method() !== "GET")
    )
      faults.push(r.url());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) faults.push(r.url());
  });
  page.on("pageerror", (e) => faults.push(e.message));
  await open(page);
  await expect(
    page.locator("input[type=file],input[type=password]"),
  ).toHaveCount(0);
  await expect(page.getByText("체험판", { exact: true }).first()).toBeVisible();
  await audit(page);
  await read(page);
  await expect(page.locator(".pdf-toolbar a").first()).toHaveAttribute(
    "href",
    /\/nonmoon\/samples\/reading\.pdf$/,
  );
  await button(page, "인용 카드 작성").click();
  await page.getByLabel("원문 인용문").fill("탭 격리 확인");
  await page.getByLabel("내 메모").fill("브라우저 임시 메모");
  await page.getByLabel("팀에 공유").check();
  await button(page, "저장하기").click();
  await expect(
    page.getByText("브라우저 임시 메모", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: /요약/ }).click();
  await button(page, "원문 기반 요약 만들기").click();
  const summary = page.locator(".summary-card").first();
  await expect(summary).toContainText("원문 발췌");
  await summary.getByRole("button", { name: /p\.1$/ }).first().click();
  await expect(page.getByLabel("PDF 페이지 번호")).toHaveValue("1");
  await button(summary, "수정").click();
  await page.getByLabel("요약 내용").fill("직접 수정한 문장");
  await button(page, "저장하기").click();
  await expect(summary).toContainText("직접 작성");
  await expect(summary.getByRole("button", { name: /p\./ })).toHaveCount(0);
  await page.reload();
  await button(page, "인용 카드").click();
  await expect(
    page.getByText("브라우저 임시 메모", { exact: true }),
  ).toBeVisible();
  const other = await browser.newPage({ baseURL });
  await open(other);
  await button(other, "인용 카드").click();
  await expect(other.locator(".quote-card").first()).toBeVisible();
  await expect(
    other.getByText("브라우저 임시 메모", { exact: true }),
  ).toHaveCount(0);
  await other.close();
  await button(page, "체험판 초기화").click();
  await button(page.getByRole("dialog"), "초기화하기").click();
  await expect(page.locator(".paper-tile")).toHaveCount(6);
  await button(page, "인용 카드").click();
  await expect(page.locator(".quote-card").first()).toBeVisible();
  await expect(
    page.getByText("브라우저 임시 메모", { exact: true }),
  ).toHaveCount(0);
  expect(faults).toEqual([]);
});
test("select the second matching sentence on p.7, resume p.9 and recover its exact location", async ({
  page,
}) => {
  await open(page);
  await read(page);
  const input = page.getByLabel("PDF 페이지 번호");
  await input.fill("7");
  await input.press("Enter");
  await expect(page.locator(".pdf-page-text pre")).toContainText(
    "질문을 남기는",
  );
  const matches = await sentenceRects(page, quote, true);
  expect(matches).toHaveLength(2);
  const rect = matches[1];
  await page.mouse.move(rect.x + 1, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width - 1, rect.y + rect.height / 2, {
    steps: 20,
  });
  await page.mouse.up();
  await button(page, "선택한 문장 인용").click();
  await expect(page.getByLabel("원문 인용문")).toHaveValue(quote);
  await expect(page.getByLabel("원문 페이지")).toHaveValue("7");
  await button(page, "저장하기").click();
  const created = page
    .locator(".quote-card")
    .filter({ hasText: quote })
    .first();
  await expect(created).toContainText("나만 보기");
  await input.fill("9");
  await input.press("Enter");
  await expect(page.locator(".pdf-page-text pre")).toContainText(
    "다시 돌아올 곳",
  );
  await page.reload();
  await read(page);
  await expect(input).toHaveValue("9");
  await created.getByRole("button", { name: /p\.7/ }).click();
  await expect(page.locator(".pdf-page-text pre")).toContainText(
    "질문을 남기는",
  );
  await expect(page.locator(".source-mark")).toHaveCount(1);
  for (const width of [1440, 390, 820, 1190]) {
    await page.setViewportSize({ width, height: 920 });
    await expect(page.locator(".source-mark")).toHaveCount(1);
    await expect
      .poll(async () => {
        const a = (await sentenceRects(page, quote))[1],
          b = await page.locator(".source-mark").first().boundingBox();
        return Math.max(
          Math.abs(a.y - b.y),
          Math.abs(a.x - b.x),
          Math.abs(a.width - b.width),
        );
      })
      .toBeLessThan(5);
  }
});
test("phone layouts keep archive, table and reading tools accessible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const fits = async () =>
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  await open(page);
  await fits();
  await button(page, "인용 카드").click();
  await button(page, "표로 보기").click();
  await expect(page.getByRole("row").last()).toBeVisible();
  await fits();
  await audit(page);
  await button(page, "논문 서가").click();
  await read(page);
  await fits();
  await audit(page);
  await button(page, "인용 카드 작성").click();
  await fits();
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
