import { expect, test, type Page } from "@playwright/test";
import { E2E_WRITERS } from "./database";

/**
 * The weekly writing (PRD §8b.6, as changed by DECISIONS.md 30 Nov 2026) on the French demo: a tester at
 * vocabulary B1 sees this week's task in «کتابخانه من», then meets it as the last step of a session,
 * cannot finish before half the word count, finishes, sees the model answer beside the writing, ticks the
 * checklist, goes on to the end screen and finds the writing in «نوشته‌های من».
 */

async function signIn(page: Page, phone: string) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login\?next=%2F$/);
  await page.getByLabel("شماره موبایل").fill(phone);
  await page.getByRole("button", { name: "دریافت کد" }).click();
  await page.locator("[data-test-code]").click();
}

test("a learner writes this week's task as the session's last step, compares it with the model answer and finds it in «نوشته‌های من»", async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  await signIn(page, E2E_WRITERS[testInfo.project.name as keyof typeof E2E_WRITERS]);
  await expect(page).toHaveURL(/\/learn\/fr$/);

  // The task waits at the top of «کتابخانه من»; the home has only the start.
  await page.getByRole("link", { name: /کتابخانه من/ }).click();
  await expect(page).toHaveURL(/\/learn\/fr\/library$/);
  await expect(page.getByRole("link", { name: /نوشتن این هفته/ })).toHaveAttribute("href", "/learn/fr/writing");
  await page.goto("/learn/fr");

  // A whole session, then the writing instead of the end screen.
  await page.getByRole("button", { name: "شروع جلسه" }).click();
  await expect(page).toHaveURL(/\/learn\/fr\/session/);
  const ask = page.getByRole("heading", { name: "نوشتن این هفته" });
  const next = page.locator(".fb").getByRole("button", { name: "ادامه" });
  const seen = page.getByRole("button", { name: /^(یاد گرفتم، برو تمرین|فهمیدم، برو تمرین|فهمیدم)$/ });
  const idk = page.getByRole("button", { name: "نمی‌دانم", exact: true });
  const option = page.locator(".opts .opt:not([disabled])").first();
  const ended = page.getByText("قدم آخر جلسه");
  for (let step = 0; step < 250; step++) {
    await expect(ended.or(next).or(seen).or(idk).or(option).first()).toBeVisible({ timeout: 20_000 });
    if (await ended.isVisible()) break;
    if (await next.isVisible()) await next.click();
    else if (await seen.isVisible()) await seen.click();
    else if (await idk.isVisible()) await idk.click();
    else await option.click();
  }
  await expect(ask).toBeVisible();
  await expect(page.getByText("خودت و خانواده‌ات را معرفی کن", { exact: false })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("writing-step.png"), fullPage: true });
  await page.getByRole("button", { name: "بنویس" }).click();

  const finish = page.getByRole("button", { name: "تمام شد" });
  const box = page.locator("textarea");
  await box.fill("Bonjour ! Je suis Paul.");
  await expect(finish).toBeDisabled();
  await expect(page.getByText("برای «تمام شد» دست‌کم ۳۰ کلمه بنویس.")).toBeVisible();
  await box.fill(Array.from({ length: 8 }, () => "J'habite à Lyon avec ma famille.").join(" "));
  await expect(finish).toBeEnabled();
  await page.screenshot({ path: testInfo.outputPath("writing.png"), fullPage: true });
  await finish.click();

  await expect(page.getByText("نوشته‌ات در «نوشته‌های من» ماند.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "جواب نمونه" })).toBeVisible();
  await expect(page.getByText("J'habite à Lyon avec ma famille, dans une petite maison", { exact: false })).toBeVisible();
  const ticked = page.waitForResponse((response) => response.url().endsWith("/api/learn/writing") && response.request().method() === "PATCH" && response.ok());
  await page.getByRole("checkbox", { name: "گفتم کجا زندگی می‌کنم." }).check();
  await ticked;
  await page.screenshot({ path: testInfo.outputPath("writing-model.png"), fullPage: true });

  // Then the session's own end, and home.
  await page.getByRole("button", { name: "دیدن نتیجه جلسه" }).click();
  await expect(page.getByRole("heading", { name: /تمام شد$/ })).toBeVisible();
  await page.getByRole("button", { name: /^(برگشت|تا فردا)$/ }).click();
  await expect(page).toHaveURL(/\/learn\/fr$/);

  await page.getByRole("link", { name: /کتابخانه من/ }).click();
  await page.getByRole("link", { name: /نوشته‌های من/ }).click();
  await expect(page).toHaveURL(/\/learn\/fr\/writings$/);
  await expect(page.getByText("۱ نوشته")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "گفتم کجا زندگی می‌کنم." })).toBeChecked();

  // The week is done: the library has no task waiting any more.
  await page.goto("/learn/fr/library");
  await expect(page.getByRole("link", { name: /نوشتن این هفته/ })).toHaveCount(0);
});
