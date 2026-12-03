import { expect, test } from "@playwright/test";
import { E2E_ADMINS } from "./database";

// «کاربران» (PRD §13.2). A new phone becomes a tester, then a teacher, and both changes show in «تاریخچه تغییرها».
// It changes the shared database, so it runs once, on the desktop, from its own address (PRD §15.5).
test.use({ extraHTTPHeaders: { "x-forwarded-for": "10.0.0.15" } });

const signIn = async (page: import("@playwright/test").Page, path: string, heading: string) => {
  await page.goto(path);
  await page.getByLabel("شماره موبایل").fill(E2E_ADMINS.users);
  await page.getByRole("button", { name: "دریافت کد" }).click();
  await page.locator("[data-test-code]").click();
  await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
};

test("an admin adds a tester, makes them a teacher and finds both changes in the log", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "the accounts are shared");
  await signIn(page, "/admin/users", "کاربران");
  await expect(page.getByRole("heading", { name: /معلم‌ها/ })).toBeVisible();

  await page.getByRole("searchbox").fill("۰۹۱۲ ۷۷۷ ۶۶۵۵");
  await expect(page.getByRole("heading", { name: "این شماره هنوز حساب ندارد" })).toBeVisible();
  await page.getByRole("button", { name: "بساز، به‌عنوان آزمایش‌کننده" }).click();
  await expect(page).toHaveURL(/\/admin\/users\/\d+$/);
  await expect(page.getByRole("switch", { name: "آزمایش‌کننده" })).toHaveAttribute("aria-checked", "true");

  await page.getByRole("switch", { name: "معلم (دسترسی به پنل)" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("معلم شود؟");
  await page.getByRole("button", { name: "بله، معلم شود" }).click();
  await expect(page.getByRole("status")).toHaveText("ذخیره شد.");
  await page.getByRole("radiogroup", { name: "پنل با این زبان باز می‌شود" }).getByRole("radio", { name: "آلمانی" }).click();
  await expect(page.getByRole("status")).toHaveText("ذخیره شد.");

  await page.goto("/admin/log?kind=users");
  await expect(page.getByText("حساب تازه").first()).toBeVisible();
  await expect(page.getByText("دسترسی").first()).toBeVisible();

  await page.goto("/admin/users");
  await page.getByRole("link", { name: /۰۹۱۲ ۰۰۰ ۰۰۱۵/ }).click();
  await expect(page.getByRole("switch", { name: "معلم (دسترسی به پنل)" })).toBeDisabled();
});
