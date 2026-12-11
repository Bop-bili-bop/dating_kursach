import { test, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

const url = process.env.E2E_WEB_URL || "http://localhost:3000";
const api = process.env.E2E_API_URL || "http://localhost:3001/api/v1";
for (const endpoint of [url, api]) {
  if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(endpoint).hostname))
    throw new Error("Use the local test installation with an empty database.");
}
const password = "Coursework42!";
const email = (name) => name + "-" + randomUUID() + "@example.test";
const accounts = { a: email("anna"), b: email("bohdan"), c: email("sofia") };
let a, b, c, memberB;
const avatar = new URL("./portrait.jpg", import.meta.url);

async function shot(page, name) {
  const path = test.info().outputPath(name + ".png");
  await page.screenshot({ path, animations: "disabled" });
  await test.info().attach(name, { path, contentType: "image/png" });
}
async function submit(page, email, value = password) {
  await page.locator("[name=email]").fill(email);
  await page.locator("[name=password]").fill(value);
  await page.locator("form button[type=submit]").click();
}
async function login(page, email) {
  await page.goto(url + "/login");
  await submit(page, email);
  await expect(page).toHaveURL(/\/discover/);
}
async function seed(request, email, displayName, birthDate) {
  const registration = await request.post(api + "/auth/register", {
    data: { email, password },
  });
  expect(registration.ok()).toBe(true);
  const { user, tokens } = await registration.json();
  const headers = { Authorization: "Bearer " + tokens.accessToken };
  const profile = await request.put(api + "/profiles/me", {
    headers,
    data: {
      displayName,
      birthDate,
      birthCity: "Київ",
      city: "Київ",
      gender: "unspecified",
      interestedIn: "everyone",
      relationshipGoal: "friends",
      minCompatibility: 0,
      interests: ["Музика"],
      bio: "Тестова анкета",
    },
  });
  expect(profile.ok()).toBe(true);
  const photo = await request.post(api + "/profiles/me/photo", {
    headers,
    multipart: {
      photo: {
        name: "portrait.jpg",
        mimeType: "image/jpeg",
        buffer: await readFile(avatar),
      },
    },
  });
  expect(photo.ok()).toBe(true);
  return { user, headers };
}
function checkResponseTime(action, start) {
  const elapsed = Math.round(performance.now() - start);
  console.log(action + ": " + elapsed + " ms");
  expect(elapsed).toBeLessThanOrEqual(2000);
}
async function save(page) {
  await page.locator("form button[type=submit]").first().click();
  await expect(
    page.getByText("Профіль збережено", { exact: true }),
  ).toBeVisible();
}
async function birthday(page, date) {
  const [year, month] = date.split("-");
  await page.getByRole("button", { name: "Обрати дату народження" }).click();
  await page
    .locator("select")
    .filter({ has: page.locator('option[value="' + year + '"]') })
    .selectOption(year);
  const calendar = page.locator('[data-slot="popover-content"]');
  await calendar
    .locator("select")
    .filter({ has: page.locator('option[value="0"]') })
    .selectOption(String(Number(month) - 1));
  await calendar
    .getByRole("gridcell")
    .getByText(String(Number(date.slice(-2))), { exact: true })
    .click();
}

test.describe.configure({ mode: "serial" });
test.beforeAll(async ({ browser }) => {
  a = await browser.newPage();
  b = await browser.newPage();
  c = await browser.newPage();
});
test.afterAll(async () => {
  await Promise.all(
    [a, b, c].filter(Boolean).map((page) => page.context().close()),
  );
});

test("4.2 · Реєстрація, короткий пароль та повторна адреса", async () => {
  await a.goto(url);
  await expect(a).toHaveURL(/\/login/);
  await a.locator('a[href="/register"]').click();
  await submit(a, accounts.a, "1234567");
  await expect(a.locator("#password-error")).toBeVisible();
  await shot(a, "01-password");
  await submit(a, accounts.a);
  await expect(a).toHaveURL(/\/profile/);
  await c.goto(url + "/register");
  await submit(c, accounts.a);
  await expect(c.locator("form [role=alert]")).toContainText("зареєстрована");
  await shot(c, "02-duplicate");
});
test("4.3 · Вхід, помилковий пароль і завершення сеансу", async () => {
  await a.goto(url + "/settings");
  await a.getByRole("button", { name: "Вийти" }).click();
  await a.goto(url + "/profile");
  await expect(a).toHaveURL(/\/login/);
  await submit(a, accounts.a, "WrongPass42!");
  await expect(a.locator("form [role=alert]")).toBeVisible();
  await shot(a, "03-login");
  await login(a, accounts.a);
});
test("4.4 · Анкета, дата народження, оновлення і ліміт фото", async () => {
  await a.goto(url + "/profile");
  for (const [field, value] of Object.entries({
    displayName: "Анна",
    city: "Київ",
    birthCity: "Київ",
    bio: "Люблю музику",
    minCompatibility: "0",
  }))
    await a.locator("[name=" + field + "]").fill(value);
  await a.getByRole("button", { name: "Обрати дату народження" }).click();
  await a.getByText("Знайти дату за віком і знаком").click();
  const today = new Date();
  const beforeBirthday =
    today.getMonth() < 7 || (today.getMonth() === 7 && today.getDate() < 15);
  await a
    .getByLabel("Вік у роках")
    .fill(String(today.getFullYear() - 2000 - Number(beforeBirthday)));
  await a.getByLabel("Знак зодіаку", { exact: true }).selectOption("Leo");
  await a
    .getByLabel("Підтвердьте точну дату народження")
    .selectOption("2000-08-15");
  const upload = a.locator("input[type=file]");
  await upload.setInputFiles({
    name: "large.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });
  await expect(a.getByText("Обери фото розміром до 5 МБ")).toBeVisible();
  await shot(a, "04-size");
  await upload.setInputFiles(fileURLToPath(avatar));
  await save(a);
  await a.reload();
  await expect(a.locator("[name=bio]")).toHaveValue("Люблю музику");
  await expect(a.getByText(/Лев/).first()).toBeVisible();
  await a.locator("[name=bio]").fill("Музика та кіно");
  const profileStart = performance.now();
  await save(a);
  checkResponseTime("Profile save", profileStart);
  await a.reload();
  await expect(a.locator("[name=bio]")).toHaveValue("Музика та кіно");
  await shot(a, "05-profile");
  await birthday(a, "1985-08-19");
  await save(a);
});
test("4.5 · Рекомендації, оцінки 64 і 61 та порожній список", async ({
  request,
}) => {
  await a.goto(url + "/discover");
  await expect(a.getByText("Ти переглянув усі профілі")).toBeVisible();
  memberB = await seed(request, accounts.b, "Богдан", "1996-08-19");
  await seed(request, accounts.c, "Софія", "1996-05-11");
  const feed = a.waitForResponse(
    (r) => r.url().endsWith("/matching/feed") && r.ok(),
  );
  const feedStart = performance.now();
  await a.reload();
  const rows = await (await feed).json();
  expect(
    rows.map((x) => [x.profile.displayName, x.compatibility.overallScore]),
  ).toEqual([
    ["Богдан", 64],
    ["Софія", 61],
  ]);
  await expect(a.getByRole("button", { name: "Like Богдан" })).toBeVisible();
  checkResponseTime("Feed display", feedStart);
  await shot(a, "06-ranking");
  await a.goto(url + "/profile");
  await a.locator("[name=minCompatibility]").fill("100");
  await save(a);
  await a.goto(url + "/discover");
  await expect(a.getByText("Ти переглянув усі профілі")).toBeVisible();
  await shot(a, "07-empty");
  await a.goto(url + "/profile");
  await a.locator("[name=minCompatibility]").fill("0");
  await save(a);
});
test("4.6 · Односторонній і взаємний лайки, повторна дія", async ({
  request,
}) => {
  await a.goto(url + "/discover");
  const decision = a.waitForResponse(
    (r) => r.url().endsWith("/matching/decisions") && r.ok(),
  );
  await a.getByRole("button", { name: "Like Богдан" }).click();
  expect((await (await decision).json()).matched).toBe(false);
  await expect(a.getByRole("button", { name: "Like Софія" })).toBeVisible();
  await a.goto(url + "/matches");
  await expect(a.getByText("Взаємних симпатій поки немає")).toBeVisible();
  await login(b, accounts.b);
  const pass = b.getByRole("button", { name: "Pass on Софія" });
  await expect(b.locator('[aria-label^="Actions for"]')).toBeVisible();
  if (await pass.isVisible()) await pass.click();
  const back = b.waitForRequest(
    (r) =>
      r.url().endsWith("/matching/decisions") &&
      r.postDataJSON().action === "like",
  );
  await b.getByRole("button", { name: "Like Анна" }).click();
  const payload = (await back).postDataJSON();
  await b.goto(url + "/matches");
  await expect(b.getByRole("link", { name: "Message Анна" })).toBeVisible();
  const again = await request.post(api + "/matching/decisions", {
    headers: memberB.headers,
    data: payload,
  });
  expect(again.ok()).toBe(true);
  await b.reload();
  await expect(b.locator("article")).toHaveCount(1);
  await a.goto(url + "/matches");
  await expect(a.locator("article")).toHaveCount(1);
  await shot(a, "08-match");
});
test("4.7 · Діалог учасників та порожній список сторонньої особи", async () => {
  await a.getByRole("link", { name: "Message Богдан" }).click();
  await expect(a.getByRole("log")).toBeVisible();
  await login(c, accounts.c);
  await c.goto(a.url());
  await expect(c.getByText("Розмов поки немає")).toBeVisible();
  await expect(c.getByRole("log")).toHaveCount(0);
  await shot(c, "09-private");
});
test("4.8 · Доставка, межі тексту та історія після перепідключення", async () => {
  await b.goto(url + "/chat");
  await expect(b.getByRole("log")).toBeVisible();
  const field = a.getByPlaceholder("Напиши повідомлення…");
  const send = a.getByRole("button", { name: "Надіслати повідомлення" });
  await expect(send).toBeDisabled();
  await field.fill("я".repeat(2001));
  await expect(field).toHaveValue("я".repeat(2000));
  const message = "Привіт! Побачимося на концерті?";
  await field.fill(message);
  const chatStart = performance.now();
  await send.click();
  const delivered = b.getByRole("log").getByText(message, { exact: true });
  await expect(delivered).toHaveCount(1);
  checkResponseTime("Chat delivery", chatStart);
  await shot(b, "10-realtime");
  await b.context().setOffline(true);
  await b.context().setOffline(false);
  await b.reload();
  await expect(delivered).toHaveCount(1);
  await shot(b, "11-history");
});
test("Мобільний екран · навігація, деталі пари та перемикання мови", async () => {
  await a.setViewportSize({ width: 390, height: 844 });
  await a.goto(url + "/matches");
  await a.getByRole("link", { name: "Богдан", exact: true }).click();
  await expect(a.getByRole("heading", { level: 1 })).toContainText("Богдан");
  await expect(a.locator('a[href^="/chat?with="]')).toBeVisible();
  await a.evaluate(() => window.scrollTo(0, 0));
  await shot(a, "12-mobile");
  await a.goto(url + "/settings");
  const language = a.getByRole("combobox", { name: "Мова інтерфейсу" });
  await language.focus();
  await language.press("e");
  await expect(a.locator("html")).toHaveAttribute("lang", "en");
  await a.reload();
  await expect(a.getByRole("button", { name: "Sign out" })).toBeVisible();
  await a.getByRole("combobox", { name: "Interface language" }).selectOption("uk");
  await expect(a.getByRole("button", { name: "Вийти" })).toBeVisible();
});
