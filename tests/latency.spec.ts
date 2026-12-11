import { expect, test, type Page } from "@playwright/test";
import worker from "../worker/index";
import pingTargets from "../src/shared/pingTargets";
import datacenters from "../src/shared/pingDcs";

const ids = [
  46, 41, 38, 18, 28, 20, 34, 42, 40, 43, 44, 46, 41, 45, 7, 38, 36, 11, 22, 39,
  16, 19,
];
const times = [
  36, 12, 82, 219, 184, 126, 148, 75, 68, 56, 45, 31, 14, 27, 20, 81, 91, 106,
  109, 125, 165, 222,
];
const fixtures = pingTargets.map(({ id, target }, i) => {
  const dc = datacenters.find((server) => server.id === ids[i])!;
  return {
    id,
    host: target.slice(2),
    result: {
      dc: dc.name.replace(/([a-z])([A-Z0-9])/g, "$1-$2").toLowerCase(),
      dc_id: dc.id,
      region: dc.region,
      latencyAvg: times[i],
      latencyJitter: i + 0.5,
      latencyMax: times[i] + 5,
      latencyMin: times[i] - 5,
      clientIpChanged: false,
      serverIp: "192.0.2.1",
    },
  };
});

test.beforeEach(async ({ page }) => {
  await page.route("**/api/info", (route) =>
    route.fulfill({
      json: { latitude: "40.7", longitude: "-74" },
    }),
  );
  await page.route("**/api/share", (route) =>
    route.fulfill({
      json: {
        shareId: "example12345",
        shareUrl: "https://ping.playit.gg/shared/example12345",
      },
    }),
  );
  await page.route("**/api/share/example12345", (route) =>
    route.fulfill({
      json: {
        version: 1,
        createdAt: "2026-12-01T12:00:00Z",
        bestTargetIndex: 1,
        pingResults: Object.fromEntries(
          fixtures.map(({ id, result }) => [id, result]),
        ),
      },
    }),
  );
});

// Simulate elapsed network time without depending on the test machine's clock.
// Hold an in-flight request so the live view stays stable for screenshots.
async function simulatePings(page: Page, holdAfter = "") {
  await page.addInitScript(
    ({ fixtures, holdAfter }) => {
      const originalFetch = window.fetch;
      let elapsed = 0;
      const start = Date.now();
      Date.now = () => start + elapsed;
      performance.now = () => elapsed;
      let samples = 0;
      window.fetch = async (input, options) => {
        const url = new URL(String(input), location.href);
        if (!url.hostname.endsWith(".rt.playit.gg"))
          return originalFetch(input, options);
        const { result, id } = fixtures.find(
          (item) => item.host === url.hostname,
        )!;
        if (options?.method === "HEAD") samples++;
        else samples = 0;
        if (id === holdAfter && samples === 5) {
          await new Promise((_, reject) =>
            options?.signal?.addEventListener("abort", () =>
              reject(new DOMException("Stopped", "AbortError")),
            ),
          );
        }
        elapsed += result.latencyAvg + (samples % 2 ? 2 : -2);
        return Response.json(result, {
          headers: {
            "X-Client-Ip": "192.0.2.17",
            "X-Server-Ip": result.serverIp,
          },
        });
      };
    },
    { fixtures, holdAfter },
  );
}

test("live map, progress, zoom and stop", async ({ page }) => {
  await simulatePings(page, "India");
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("Testing India");
  await expect(page.locator(".rsm-geographies path").first()).toBeAttached();
  await expect(page).toHaveScreenshot("live.png");
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeEnabled();
  await page.getByRole("button", { name: "Reset map" }).click();
  await page.getByRole("button", { name: "Stop test" }).click();
  await expect(page.getByRole("status")).toContainText("Test stopped");
  await page.getByRole("button", { name: "How it works" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("location failure still allows a complete run and sharing", async ({
  page,
}) => {
  await page.route("**/api/info", (route) => route.abort());
  await simulatePings(page);
  await page.goto("/");
  await expect(page.getByText("Location unavailable")).toBeVisible();
  await expect(page.getByRole("status")).toContainText(
    "Test complete · North America",
  );
  await page.getByRole("button", { name: "View results" }).click();
  await expect(page.getByRole("dialog")).toContainText("25 ms lower");
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveScreenshot("results.png");
});

test("shared results support sorting, filtering and route selection", async ({
  page,
}) => {
  await page.goto("/shared/example12345");
  await expect(page.getByRole("status")).toContainText(
    "Shared results · North America",
  );
  await expect(page.locator(".rsm-geographies path").first()).toBeAttached();
  await expect(page).toHaveScreenshot("shared.png");
  await page.getByRole("button", { name: "Ping", exact: true }).click();
  await expect(page.locator(".region-row").first()).toContainText(
    "North America",
  );
  await page.getByRole("button", { name: "Search regions" }).click();
  await page.getByRole("searchbox").fill("Japan");
  await expect(page.locator(".region-row")).toHaveCount(1);
  await page.getByRole("button", { name: /Japan/ }).click();
  await expect(
    page.getByRole("img", { name: "Active server in Tokyo" }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Japan");
});

test("an unreachable network offers a working retry", async ({ page }) => {
  await page.addInitScript(() => {
    const timeout = window.setTimeout;
    window.setTimeout = (callback, delay, ...args) =>
      timeout(callback, delay === 500 ? 0 : delay, ...args);
  });
  await page.route("**.rt.playit.gg/**", (route) => route.abort());
  await page.goto("/");
  await expect(
    page.getByRole("dialog", { name: "No servers reached" }),
  ).toBeVisible({ timeout: 10000 });
  await page.route("**.rt.playit.gg/**", (route) =>
    route.fulfill({ json: fixtures[0].result }),
  );
  await page.getByRole("button", { name: "Retry test" }).click();
  await expect(page.getByRole("button", { name: "Stop test" })).toBeVisible();
  await expect(page.getByText("Failed", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Stop test" }).click();
});

test("long names fit common screen sizes", async ({ page }, testInfo) => {
  await simulatePings(page, "LosAngelesCalifornia");
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("Los Angeles");
  await expect(page.locator(".rsm-geographies path").first()).toBeAttached();
  const sizes =
    testInfo.project.name === "desktop"
      ? [
          [1280, 720],
          [1366, 768],
          [1024, 768],
          [1536, 864],
        ]
      : [
          [320, 640],
          [768, 1024],
        ];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    const bounds = await page.locator(".readings").boundingBox();
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.screenshot({ path: testInfo.outputPath(`size-${width}.png`) });
  }
});

test("completed test keeps the selected route on the map", async ({
  page,
}, testInfo) => {
  await simulatePings(page);
  // Run the share worker locally with an in-memory bucket for this round trip.
  const bucket = new Map<string, string>();
  await page.route(
    (url) => /^\/api\/share(\/[a-z0-9]+)?$/.test(url.pathname),
    async (route) => {
      const request = route.request();
      const response = await worker.fetch(
        new Request(request.url(), {
          method: request.method(),
          body: request.postData(),
        }),
        {
          ASSETS: { fetch: async () => new Response(null, { status: 404 }) },
          SHARE_RESULTS_BUCKET: {
            async put(key, value) {
              bucket.set(key, value);
            },
            async get(key) {
              const value = bucket.get(key);
              return value ? { text: async () => value } : null;
            },
          },
        },
      );
      await route.fulfill({
        status: response.status,
        json: await response.json(),
      });
    },
  );
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText(
    "Test complete · North America",
  );
  await expect(page.locator(".rsm-geographies path").first()).toBeAttached();
  // The fixture's fastest server is in the same city as the test client.
  const client = await page.locator(".rsm-svg .heart").boundingBox();
  const server = await page
    .locator(".rsm-svg .destination .server")
    .boundingBox();
  expect(client!.y + client!.height).toBeLessThan(server!.y);
  await page.screenshot({ path: testInfo.outputPath("complete.png") });
  await page.getByRole("button", { name: /Japan/ }).click();
  await expect(page.getByRole("status")).toContainText("Test complete · Japan");
  await expect(
    page.getByRole("img", { name: "Active server in Tokyo" }),
  ).toBeInViewport();
  await page.getByRole("button", { name: /Japan/ }).click();
  await expect(page.getByRole("status")).toContainText(
    "Test complete · North America",
  );
  await page.getByRole("button", { name: "View results" }).click();
  const link = await page.getByLabel("Link to results").inputValue();
  const loaded = page.waitForResponse("**/api/share/*");
  await page.goto(link);
  const data = await (await loaded).json();
  expect(data).not.toHaveProperty("userLocation");
  expect(data).not.toHaveProperty("clientIp");
  for (const result of Object.values(data.pingResults)) {
    expect(result).not.toHaveProperty("clientIp");
  }
  await expect(page.getByRole("status")).toContainText(
    "Shared results · North America",
  );
});

test("stopping keeps only finished regions available for inspection", async ({
  page,
}) => {
  await simulatePings(page, "Australia");
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("Testing Australia");
  const progress = page.getByRole("progressbar", { name: "Regions tested" });
  await expect(progress).toHaveAttribute("value", "21");
  await page.getByRole("button", { name: "Stop test" }).click();
  await expect(progress).toHaveAttribute("value", "21");
  await expect(page.getByRole("button", { name: /Australia/ })).toBeDisabled();
  await expect(
    page.getByRole("button", { name: /Australia/ }),
  ).not.toContainText("222");
  await page.getByRole("button", { name: /Japan/ }).click();
  await expect(page.getByRole("status")).toHaveText("Test stopped · Japan");
  await expect(page.getByRole("button", { name: "View results" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Run again" }).click();
  await expect(page.getByRole("status")).toContainText("Testing Australia");
});

test("a zoomed map follows selection and search restores focus", async ({
  page,
}) => {
  await page.goto("/shared/example12345");
  await expect(page.getByRole("status")).toContainText("North America");
  await page.getByRole("button", { name: "Zoom in" }).click();
  const search = page.getByRole("button", { name: "Search regions" });
  await search.click();
  await page.getByRole("searchbox").fill("  TOKYO ");
  await expect(page.locator(".region-row")).toHaveCount(1);
  await page.getByRole("button", { name: /Japan/ }).click();
  const marker = page.locator(".rsm-svg .destination .server");
  await expect(marker).toBeInViewport();
  await expect(page.locator(".destination text")).toHaveText("Tokyo");
  await page.getByRole("searchbox").press("Escape");
  await expect(search).toBeFocused();
  await expect(page.locator(".region-row")).toHaveCount(pingTargets.length);
});

test("a failed share can be retried and copied manually", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await simulatePings(page);
  await page.route("**/api/share", (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.goto("/");
  await page.getByRole("button", { name: "View results" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Couldn’t create a share link");
  await dialog.getByRole("button", { name: "Try again" }).click();
  await dialog.getByRole("button", { name: "Copy link" }).click();
  await expect(dialog.getByRole("alert")).toContainText("manually");
  const input = dialog.getByLabel("Link to results");
  await expect(input).toBeFocused();
  expect(
    await input.evaluate((element: HTMLInputElement) =>
      element.value.slice(element.selectionStart!, element.selectionEnd!),
    ),
  ).toBe("https://ping.playit.gg/shared/example12345");
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(
    page.getByRole("button", { name: "View results" }),
  ).toBeFocused();
});

test("missing shared results offer recovery without an empty dashboard", async ({
  page,
}) => {
  await page.route("**/api/share/example12345", (route) =>
    route.fulfill({ status: 404 }),
  );
  await page.goto("/shared/example12345");
  await expect(page.getByRole("alert")).toContainText(
    "Couldn’t load shared results",
  );
  await expect(page.locator(".region-row")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Run test" })).toBeEnabled();
  await page.route("**/api/share/example12345", (route) =>
    route.fulfill({
      json: {
        version: 1,
        createdAt: "2026-12-01T12:00:00Z",
        pingResults: { GlobalAnycast: fixtures[0].result },
      },
    }),
  );
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Shared results · Global Anycast",
  );
});

test("slow location lookup doesn't block testing or move the mobile layout", async ({
  page,
}, testInfo) => {
  if (testInfo.project.name === "mobile") {
    await page.setViewportSize({ width: 320, height: 640 });
  }
  await page.route("**/api/info", async (route) => {
    await page.waitForEvent("close");
    await route.abort();
  });
  await simulatePings(page, "GlobalAnycast");
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText(
    "Testing Global Anycast",
    { timeout: 3000 },
  );
  await page.evaluate(() => document.fonts.ready);
  const map = page.locator(".network-map");
  const top = (await map.boundingBox())!.y;
  await page.getByRole("button", { name: "Stop test" }).click();
  await expect(page.getByRole("status")).toHaveText("Test stopped");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "0");
  await expect(page.locator(".region-row:enabled")).toHaveCount(0);
  expect((await map.boundingBox())!.y).toBe(top);
});

test("completed results fit small screens", async ({
  page,
  isMobile,
}, testInfo) => {
  await page.setViewportSize(
    isMobile ? { width: 320, height: 640 } : { width: 960, height: 680 },
  );
  await simulatePings(page);
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("Test complete");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: testInfo.outputPath("narrow.png"),
    fullPage: true,
  });
  await expect(page.locator(".region-list")).toHaveJSProperty(
    "scrollWidth",
    await page.locator(".region-list").evaluate((list) => list.clientWidth),
  );
  await page.getByRole("button", { name: "View results" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("North America");
  await expect(dialog.locator(".route-city")).toHaveText([
    "Chicago",
    "New York",
  ]);
  await dialog.screenshot({ path: testInfo.outputPath("narrow-dialog.png") });
  expect(
    await dialog.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    ),
  ).toBe(0);
});
