import { expect, test } from "@playwright/test";
import { E2E_ADMINS } from "./database";

// «خطاها» (PRD §15.9): an error in the browser is stored with a short code and shows on the errors page
// with «کپی برای Claude Code»; a sound that did not play shows under «صدا»; «کپی همه تازه‌ها» copies every
// new one in one text and marks them sent, and «خانه» counts what waits. «سلامت محتوا» opens on learners'
// answers. Runs once, on the desktop.

// Signs in from its own address: the suite asks for more codes than one address may in an hour (PRD §15.5).
test.use({ extraHTTPHeaders: { "x-forwarded-for": "10.0.0.13" } });

test("a browser error reaches «خطاها» with its code, «کپی همه تازه‌ها» sends it, and «سلامت محتوا» opens", async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "the error list is shared");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  await page.goto("/admin/errors");
  await page.getByLabel("شماره موبایل").fill(E2E_ADMINS.errors);
  await page.getByRole("button", { name: "دریافت کد" }).click();
  await page.locator("[data-test-code]").click();
  await expect(page.getByRole("heading", { name: "خطاها", level: 1 })).toBeVisible();

  const message = `e2e: player.start is not a function ${Date.now()}`;
  const reported = page.waitForResponse((response) => response.url().endsWith("/api/errors") && response.request().method() === "POST");
  await page.evaluate((text) => setTimeout(() => Promise.reject(new TypeError(text))), message);
  const { code } = await (await reported).json();
  expect(code).toMatch(/^E[2-9A-Z]{6}$/);

  await page.goto(`/admin/errors?q=${code}`);
  const entry = page.locator("li").filter({ hasText: message });
  await expect(entry).toBeVisible();
  await expect(entry).toContainText(code);
  await expect(entry).toContainText("مرورگر");
  await expect(entry.getByRole("button", { name: "کپی برای Claude Code" })).toBeVisible();
  await expect(entry.locator("[data-copy-state]")).toHaveText("تازه");

  // A sound that did not play is its own kind.
  const sound = await page.evaluate(async () => {
    const response = await fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "sound", message: "e2e: The phone's voice failed (synthesis-failed)", where: "/learn/fr/session" }),
    });
    return ((await response.json()) as { code: string }).code;
  });
  await page.goto("/admin/errors?kind=sound");
  await expect(page.locator(`li#${sound}`)).toContainText("صدا");
  await expect(page.locator(`li#${code}`)).toHaveCount(0);

  await page.goto("/admin");
  await expect(page.locator('[data-home-row="errors"]')).toBeVisible();

  await page.goto("/admin/errors");
  const pending = page.locator("[data-errors-pending]");
  await expect(pending).not.toHaveAttribute("data-errors-pending", "0");
  await pending.getByRole("button", { name: "کپی همه تازه‌ها" }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("since the errors were last copied. Find the cause of each and fix it.");
  expect(copied).toContain(`· ${code} ===`);
  expect(copied).toContain(`· ${sound} ===`);
  expect(copied).toContain(message);
  await expect(page.locator("[data-errors-pending]")).toHaveAttribute("data-errors-pending", "0");
  await expect(page.locator(`li#${code} [data-copy-state]`)).toHaveText("فرستاده شد");

  // The same error again: it is not fixed, so it comes back for the next copy.
  await page.evaluate((text) => setTimeout(() => Promise.reject(new TypeError(text))), message);
  await expect.poll(async () => (await page.request.get("/admin/errors")).text()).toContain("دوباره رخ داد");
  await page.reload();
  await expect(page.locator(`li#${code} [data-copy-state]`)).toContainText("دوباره رخ داد");

  await page.goto("/admin/health?lang=fr");
  await expect(page.getByRole("heading", { name: "تمرین‌هایی که زبان‌آموزها از پسش برنمی‌آیند" })).toBeVisible();
});
