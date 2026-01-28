const { test, expect } = require("@playwright/test");
const cases = require("../IT23393202_cases_from_excel.json");

const URL = "https://swifttranslator.com";

async function clickIfExists(page, nameRegex) {
  const btn = page.getByRole("button", { name: nameRegex }).first();
  if (await btn.count()) return btn.click().catch(() => {});
  const txt = page.getByText(nameRegex).first();
  if (await txt.count()) return txt.click().catch(() => {});
}

async function getInputBox(page) {
  await clickIfExists(page, /singlish/i);

  const candidates = page.locator(
    [
      'textarea:not([readonly]):not([disabled]):visible',
      'input:not([readonly]):not([disabled]):not([type=checkbox]):not([type=radio]):not([type=hidden]):visible',
      '[contenteditable="true"]:visible',
    ].join(",")
  );

  await expect(candidates.first()).toBeVisible({ timeout: 30000 });
  return candidates.first();
}

async function getSinhalaOutputLocator(page) {
  await clickIfExists(page, /sinhala/i);

  const sinhalaLabel = page.locator("text=/^Sinhala$/i").first();
  if (await sinhalaLabel.count()) {
    const near = sinhalaLabel.locator(
      "xpath=following::*[self::textarea or self::input or self::div or self::p or self::span][1]"
    );
    if (await near.count()) return near.first();
  }

  const ro = page.locator("textarea[readonly], input[readonly], textarea[disabled], input[disabled]").first();
  if (await ro.count()) return ro;

  const out = page.locator('[data-testid*="output"], [data-testid*="result"], [class*="output"], [class*="result"]').first();
  if (await out.count()) return out;

  const all = page.locator("textarea, input");
  if ((await all.count()) >= 2) return all.nth(1);
  return all.first();
}

async function readAny(locator) {
  try {
    return await locator.inputValue();
  } catch {
    return await locator.innerText();
  }
}

test.describe("SwiftTranslator - UI cases", () => {
  const uiCases = cases.filter((c) => String(c.type).startsWith("ui_"));

  for (const tc of uiCases) {
    test(`${tc.id} - ${tc.name}`, async ({ page }) => {
      await page.goto(URL, { waitUntil: "domcontentloaded" });

      const input = await getInputBox(page);
      const outputLoc = await getSinhalaOutputLocator(page);

      await input.fill("");

      const part1 = tc.input.slice(0, Math.min(12, tc.input.length));
      await input.type(part1, { delay: 80 });
      await page.waitForTimeout(800);
      const out1 = (await readAny(outputLoc)).trim();

      await input.fill(tc.input);
      await page.waitForTimeout(800);
      let out2 = (await readAny(outputLoc)).trim();

      if (!out2 || out2 === out1) {
        await clickIfExists(page, /translate/i);
        await page.waitForTimeout(1200);
        out2 = (await readAny(outputLoc)).trim();
      }

      expect(out2.length).toBeGreaterThan(0);
      expect(out2).not.toBe(tc.input);
      expect(out2).toMatch(/[අ-ෆ]/);
    });
  }
});
