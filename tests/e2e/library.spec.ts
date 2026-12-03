import { expect, test } from "@playwright/test";
import { E2E_ADMINS } from "./database";

// Editing in «همه محتوا» and «تاریخچه تغییرها» (PRD §13.2) on a German word of prepare-db: the panel only edits
// and watches now (owner, 3 Dec 2026). Saving changes the shared database, so it runs once, on the desktop project.
test("an admin edits a word's meaning, and puts the old meaning back from the change log", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "the word is shared");

  await page.goto("/admin/content?lang=de&type=words&q=Tisch");
  await page.getByLabel("شماره موبایل").fill(E2E_ADMINS.order);
  await page.getByRole("button", { name: "دریافت کد" }).click();
  await page.locator("[data-test-code]").click();
  await expect(
    page.getByRole("heading", { name: "همه محتوا", level: 1 }),
  ).toBeVisible();

  await page.getByRole("link", { name: /^Tisch / }).click();
  await expect(page).toHaveURL(/\/admin\/content\/words\/\d+$/);
  const meaning = page.locator('[data-field="meaning_fa"] input');
  await expect(meaning).toHaveValue("میز");
  // The prepare-db word is a draft without concept and gender: the form will not save until they are there.
  await meaning.fill("میز تحریر");
  await page.getByRole("textbox", { name: "مفهوم" }).fill("میز");
  await page
    .getByRole("radiogroup", { name: "جنسیت" })
    .getByRole("radio", { name: "der" })
    .click();
  await page.getByRole("button", { name: "ذخیره", exact: true }).click();
  await expect(page.getByText("ذخیره شد.")).toBeVisible();
  const item = page.url();

  await page.goto("/admin/log?kind=words");
  const entry = page.getByRole("listitem").filter({ hasText: "میز تحریر" });
  await expect(entry).toHaveCount(1);
  await entry.getByRole("button", { name: "برگردان" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "برگردان" })
    .click();
  await expect(entry.getByRole("status")).toHaveText("برگردانده شد.");

  await page.goto(item);
  await expect(page.locator('[data-field="meaning_fa"] input')).toHaveValue(
    "میز",
  );
  await expect(page.getByRole("textbox", { name: "مفهوم" })).toHaveValue("");
});
