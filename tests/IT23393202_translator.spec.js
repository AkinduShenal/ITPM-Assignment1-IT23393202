const { test, expect } = require("@playwright/test");
const cases = require("../IT23393202_cases_from_excel.json");

const URL = "https://swifttranslator.com";

function loosenSinhala(s) {
  return (s || "")
    .replace(/ණ/g, "න")
    .replace(/ඳ/g, "ද")
    .replace(/ඟ/g, "ග")
    .replace(/ළ/g, "ල");
}

function normalizeText(s) {
  return loosenSinhala(
    (s || "")
      .normalize("NFC")
      .replace(/[\u200B-\u200F\uFEFF]/g, "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function compactForMatch(s) {
  return normalizeText(s).replace(/[^0-9A-Za-z\p{Script=Sinhala}\p{M}]/gu, "");
}

function extractTokens(s) {
  const t = normalizeText(s);
  const toks = t.match(/[\p{Script=Sinhala}\p{M}]+|[A-Za-z0-9]+/gu) || [];
  return toks
    .map((x) => x.trim())
    .filter((x) => {
      if (!x) return false;
      if (/^[\p{Script=Sinhala}\p{M}]+$/u.test(x)) return x.length >= 2;
      if (/^\d+$/u.test(x)) return true;
      return x.length >= 2;
    })
    .slice(0, 80);
}

function coverageRatio(haystack, target) {
  const hay = compactForMatch(haystack);
  const toks = extractTokens(target).map((tok) => compactForMatch(tok));
  if (!toks.length) return 0;
  let hit = 0;
  for (const tok of toks) if (tok && hay.includes(tok)) hit++;
  return hit / toks.length;
}

function minRatioByLength(lenType) {
  const t = (lenType || "").toLowerCase();
  if (t.includes("long")) return 0.45;
  if (t.includes("medium")) return 0.60;
  return 0.70;
}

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

test.describe("SwiftTranslator - Functional cases from Excel", () => {
  const functional = cases.filter((c) => String(c.type).startsWith("functional_"));

  for (const tc of functional) {
    test(`${tc.id} - ${tc.name}`, async ({ page }) => {
      await page.goto(URL, { waitUntil: "domcontentloaded" });

      const input = await getInputBox(page);
      const outputLoc = await getSinhalaOutputLocator(page);

      await input.fill("");
      await input.fill(tc.input);

      await clickIfExists(page, /translate/i);

      await expect
        .poll(async () => (await readAny(outputLoc)).trim(), { timeout: 20000 })
        .not.toBe("");

      const sinhalaOutput = await readAny(outputLoc);

      const target = tc.assertMode === "match_expected" ? tc.expected : tc.actualRecorded;
      const ratio = coverageRatio(sinhalaOutput, target);
      const minRatio = minRatioByLength(tc.lenType);

      expect(
        ratio,
        `Token coverage too low for ${tc.id}. ratio=${ratio} min=${minRatio}\nSinhalaOutput="${sinhalaOutput}"`
      ).toBeGreaterThanOrEqual(minRatio);
    });
  }
});
