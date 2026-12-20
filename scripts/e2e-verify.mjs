import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE_URL = process.env.E2E_BASE_URL || "http://127.0.0.1:3199";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const SCREENSHOT_DIR = path.resolve("docs", "screenshots");

async function main() {
  await fs.mkdir(SCREENSHOT_DIR, { recursive: true });

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const consoleErrors = [];
  const pageErrors = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 1. Load Home Page
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.waitForSelector("h1");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-builder.png"),
      fullPage: false,
    });

    // 2. Test AI intake graceful fallback when AI_ENABLED=false
    await page.fill(
      "#plain-english-input",
      "We run 40k chats a month on GPT-4-class models with a long system prompt."
    );
    await page.click('button:has-text("Extract into form")');
    await page.waitForSelector('[role="alert"]');

    // 3. Test localStorage persistence across reload
    await page.fill("#line-0-label", "E2E Verified Support Bot");
    await page.reload({ waitUntil: "networkidle" });
    const persistedVal = await page.inputValue("#line-0-label");
    assert.equal(
      persistedVal,
      "E2E Verified Support Bot",
      "Workload label must persist across reload"
    );

    // 4. Calculate Savings and verify chart + table + assumptions
    await page.click('button:has-text("Calculate Savings")');
    await page.waitForSelector("#results-headline");
    await page.waitForSelector("#lever-chart-heading");

    // Toggle accessible table & expand assumptions
    await page.click('button:has-text("View accessible data table")');
    await page.click('button:has-text("Show visual chart")');
    await page.click('button:has-text("How we calculated this")');

    await page
      .locator("#results-headline")
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-results.png"),
      fullPage: false,
    });

    // 5. Submit Lead Capture (post-results)
    await page.fill("#lead-email", "secret-e2e@example.com");
    await page.fill("#lead-company", "SecretE2E Corp");
    await page.click('input[type="checkbox"][class*="mt-0.5"]');
    await page.click('button:has-text("Book Meterline call & email report")');

    const linkLocator = page.locator('a[href^="/r/"]').first();
    await linkLocator.waitFor({ state: "visible" });
    const href = await linkLocator.getAttribute("href");
    assert.ok(href && href.startsWith("/r/"), "Expected /r/[id] link after save");

    // 6. Visit Public Sanitized Report (/r/[id]) and verify zero PII + OG tags
    await page.goto(`${BASE_URL}${href}`, { waitUntil: "networkidle" });
    await page.waitForSelector("#results-headline");

    const bodyText = await page.textContent("body");
    assert.ok(
      !bodyText?.includes("secret-e2e@example.com"),
      "Public page must never contain email"
    );
    assert.ok(
      !bodyText?.includes("SecretE2E"),
      "Public page must never contain company"
    );

    const ogTitle = await page.getAttribute('meta[property="og:title"]', "content");
    const twitterCard = await page.getAttribute('meta[name="twitter:card"]', "content");
    assert.ok(ogTitle && ogTitle.includes("Savings Report"), "Missing og:title");
    assert.equal(twitterCard, "summary_large_image", "Missing Twitter card tag");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-public-report.png"),
      fullPage: false,
    });

    // 7. Render dynamic OG image in Chrome & capture
    await page.goto(`${BASE_URL}${href}/opengraph-image`, {
      waitUntil: "networkidle",
    });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-og-card.png"),
      fullPage: false,
    });

    // 8. Check /embed widget, /catalog, and root /opengraph-image
    await page.goto(`${BASE_URL}/embed`, { waitUntil: "networkidle" });
    await page.waitForSelector("#embed-model");

    await page.goto(`${BASE_URL}/catalog`, { waitUntil: "networkidle" });
    await page.waitForSelector("table");

    const homeOgRes = await page.goto(`${BASE_URL}/opengraph-image`, {
      waitUntil: "networkidle",
    });
    assert.equal(homeOgRes?.status(), 200, "Home OG image must return HTTP 200");

    // 8b. Test CSV sample loader on Home page
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.click('button:has-text("Import CSV")');
    await page.click('button:has-text("Load sample usage CSV")');
    await page.click('button:has-text("Populate form")');
    await page.waitForSelector('input[value*="Imported:"]');

    // 9. Check Mobile 390x844 layout has zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    assert.equal(overflow, false, "Mobile viewport must not overflow horizontally");

    assert.equal(
      consoleErrors.length,
      0,
      `Console errors found: ${consoleErrors.join("; ")}`
    );
    assert.equal(
      pageErrors.length,
      0,
      `Page errors found: ${pageErrors.join("; ")}`
    );

    console.log("E2E_VERIFICATION_PASSED", {
      reportPath: href,
      ogTitle,
      screenshotsCaptured: 4,
    });
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("E2E_VERIFICATION_FAILED:", err);
  process.exit(1);
});
