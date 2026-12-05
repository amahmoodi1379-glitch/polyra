import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import { E2E_ADMINS } from "./database";

// The panel only watches (owner, 3 Dec 2026: content lives in the code): the pages that made, edited, voiced,
// published and reviewed content are gone and their old addresses open «خانه», the menu has no content group,
// and «پشتیبان» still downloads the full backup with the content prepare-db put in. Desktop only: one run is enough.
test("old content addresses open «خانه», and the full backup downloads with the content", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "one run is enough");
  // Its own address, so its sign-in does not count against the other tests' hourly limit per address (PRD §15.5).
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "10.9.0.19" });

  await page.goto("/admin/content?lang=fr&type=words");
  await page.getByLabel("شماره موبایل").fill(E2E_ADMINS.backup);
  await page.getByRole("button", { name: "دریافت کد" }).click();
  await page.locator("[data-test-code]").click();
  // A redirect keeps the query: /admin?lang=fr&type=words.
  const home = /\/admin(\?.*)?$/;
  await expect(page).toHaveURL(home);
  await expect(page.getByRole("heading", { name: "خانه", level: 1 })).toBeVisible();

  for (const gone of ["/admin/audio", "/admin/publish?lang=fr", "/admin/review", "/admin/resolve", "/admin/content/words/1"]) {
    await page.goto(gone);
    await expect(page, gone).toHaveURL(home);
  }
  const menu = page.getByRole("navigation").first();
  await expect(menu.getByRole("link", { name: "خطاها" })).toBeVisible();
  for (const name of ["همه محتوا", "صدا", "انتشار", "بازبینی"]) await expect(menu.getByRole("link", { name, exact: true })).toHaveCount(0);

  await page.goto("/admin/transfer");
  await expect(page.getByRole("heading", { name: "پشتیبان", level: 1 })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /دانلود پشتیبان کامل/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/^polyra-backup-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.polyra$/);
  const lines = gunzipSync(readFileSync((await download.path())!))
    .toString("utf8")
    .split("\n");
  expect(lines[0]).toBe("polyra-backup 1");
  expect(lines.some((line) => line.startsWith("T\tword\t") && line.includes('"lemma": "fourchette"'))).toBe(true);
  expect(lines.filter(Boolean).at(-1)).toMatch(/^E\t/);
  // The content lists are no longer exported from the panel: they are files in the code.
  const old = await page.request.get("/admin/transfer/file?lang=fr&type=words&format=csv");
  expect(old.headers()["content-type"]).not.toContain("csv");
  expect(old.headers()["content-disposition"]).toBeUndefined();
});
