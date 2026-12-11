import { chromium, firefox, webkit, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const output = process.env.BROWSER_RESULTS_DIR || "output/compatibility";
await mkdir(output, { recursive: true });
const engines = [
  ["Chrome", chromium, { channel: "chrome" }],
  ["Firefox", firefox, {}],
  ["WebKit", webkit, {}],
  [
    "Edge",
    chromium,
    process.env.EDGE_BINARY
      ? { executablePath: process.env.EDGE_BINARY }
      : { channel: "msedge" },
  ],
];
const { COMPAT_EMAIL, COMPAT_PASSWORD, COMPAT_MESSAGE } = process.env;
if (
  [COMPAT_EMAIL, COMPAT_PASSWORD, COMPAT_MESSAGE].some(Boolean) &&
  !(COMPAT_EMAIL && COMPAT_PASSWORD && COMPAT_MESSAGE)
)
  throw new Error(
    "Provide all three COMPAT variables for an authenticated check.",
  );
const results = [];
for (const [name, engine, options] of engines) {
  const browser = await engine.launch(options);
  try {
    for (const [width, height] of [
      [1280, 720],
      [1920, 1080],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        ignoreHTTPSErrors: true,
      });
      try {
        await page.goto("https://localhost:4443/login");
        await expect(page.locator("[name=email]")).toBeVisible();
        await expect(page.locator("[name=password]")).toBeVisible();
        await expect(page.locator("button[type=submit]")).toBeVisible();
        const overflows = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        );
        expect(overflows).toBe(false);
        const response = await page.request.get(
          "https://localhost:4443/api/v1/health",
        );
        expect(response.ok()).toBe(true);
        if (COMPAT_EMAIL) {
          await page.locator("[name=email]").fill(COMPAT_EMAIL);
          await page.locator("[name=password]").fill(COMPAT_PASSWORD);
          await page.locator("button[type=submit]").click();
          await expect(page).toHaveURL(/\/discover$/);
          await expect(
            page.locator("img.pointer-events-none.object-cover").first(),
          ).toBeVisible();
          await expect
            .poll(() =>
              page
                .locator("img.pointer-events-none.object-cover")
                .first()
                .evaluate((image) => image.complete && image.naturalWidth > 0),
            )
            .toBe(true);
          await expect(
            page.locator('[aria-label^="Actions for"]'),
          ).toBeVisible();
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
          await page.goto("https://localhost:4443/chat");
          await expect(
            page.getByRole("log").getByText(COMPAT_MESSAGE, { exact: true }),
          ).toBeVisible();
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
        const screenshot = name + "-" + width + ".png";
        if (name === "Edge") {
          const session = await page.context().newCDPSession(page);
          const capture = await session.send("Page.captureScreenshot", {
            format: "png",
            fromSurface: false,
          });
          await writeFile(
            path.join(output, screenshot),
            Buffer.from(capture.data, "base64"),
          );
        } else {
          await page.screenshot({ path: path.join(output, screenshot) });
        }
        const row = {
          name,
          version: browser.version(),
          width,
          height,
          screenshot,
          health: response.status(),
          authenticated: Boolean(COMPAT_EMAIL),
          result: "passed",
        };
        results.push(row);
        console.log(row);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    await writeFile(
      path.join(output, "results.json"),
      JSON.stringify(results, null, 2),
    );
  }
}
