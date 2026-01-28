# IT23393202 – Playwright Automation (SwiftTranslator)

This repository contains a complete Playwright test project that automates Singlish → Sinhala translation scenarios using **swifttranslator.com**.

## What’s Included
- Automated **Functional** test cases (Positive + Negative) loaded from a JSON dataset.
- Automated **UI** test case(s) (live output update).
- HTML reporting (`playwright-report/`) and test artifacts (`test-results/`).

Test case dataset: `IT23393202_cases_from_excel.json` (exported from the provided Excel file)

---

## Prerequisites
- Node.js (LTS recommended)
- npm
- Internet connection (tests run against the live website)

---

## Install Dependencies
```bash
npm install

---

## Install Playwright Browsers
npx playwright install

---

## Run Tests
npx playwright test

---

##Run with HTML report
npx playwright test --reporter=html
npx playwright show-report
