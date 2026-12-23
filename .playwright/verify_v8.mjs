const { chromium } = await import("playwright");
const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
const warnings = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push("CONSOLE_ERR: " + msg.text());
  if (msg.type() === "warning") warnings.push("CONSOLE_WARN: " + msg.text());
});

await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);
await page.screenshot({ path: ".playwright/v8_02_rim_rooftop.png" });

// Open Tekken-style Character Select
await page.getByRole("button", { name: /versus select/i }).click();
await page.waitForTimeout(1400);
await page.screenshot({ path: ".playwright/v8_01_select_tekken.png" });

// Switch stage to Moonlit Ridge Terrace + start fight
await page.getByRole("button", { name: /moonlit ridge terrace/i }).click();
await page.waitForTimeout(900);
await page.getByRole("button", { name: /fight now/i }).click();
await page.waitForTimeout(2100);
await page.screenshot({ path: ".playwright/v8_03_ridge_fight.png" });

// Mobile landscape Tekken Character Select check
const mobCtx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const mobPage = await mobCtx.newPage();
mobPage.on("pageerror", (e) => errors.push("MOB_PAGEERROR: " + e.message));
mobPage.on("console", (msg) => {
  if (msg.type() === "error") errors.push("MOB_CONSOLE_ERR: " + msg.text());
});
await mobPage.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
await mobPage.waitForTimeout(1500);
await mobPage.getByRole("button", { name: /versus select/i }).click();
await mobPage.waitForTimeout(1200);
await mobPage.screenshot({ path: ".playwright/v8_04_mobile_select.png" });

console.log("ERRORS:", errors.length, errors);
console.log("WARNINGS:", warnings.length, warnings);
await browser.close();
