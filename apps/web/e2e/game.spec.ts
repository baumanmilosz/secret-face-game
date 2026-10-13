import { expect, test, type Browser, type Page } from "@playwright/test";

async function openPlayer(browser: Browser, nickname: string, path = "/"): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(path);
  await page.getByLabel("Twój nick").fill(nickname);
  return page;
}

async function createRoom(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Stwórz pokój" }).click();
  const code = (await page.locator(".room-code").innerText()).trim();
  expect(code).toMatch(/^[A-Z]{4}$/);
  return code;
}

async function startTwoPlayerGame(browser: Browser) {
  const host = await openPlayer(browser, "Ania");
  const code = await createRoom(host);
  // The share link pre-fills the room code.
  const guest = await openPlayer(browser, "Bartek", `/?room=${code}`);
  await expect(guest.getByLabel("Kod pokoju")).toHaveValue(code);
  await guest.getByRole("button", { name: "Dołącz", exact: true }).click();
  await expect(host.locator(".player-list")).toContainText("Bartek");
  await host.getByRole("button", { name: "Zaczynamy" }).click();
  for (const page of [host, guest]) {
    await expect(page.locator(".board")).toBeVisible();
    await expect(page.locator(".secret-card strong")).not.toHaveText("…");
  }
  return { host, guest };
}

const secretName = (page: Page) => page.locator(".secret-card strong").innerText();
const isMyTurn = async (page: Page) => (await page.locator(".turn.mine").count()) > 0;

test("two players play a full game and start a rematch", async ({ browser }) => {
  const { host, guest } = await startTwoPlayerGame(browser);
  const [hostSecret, guestSecret] = [await secretName(host), await secretName(guest)];

  const [actor, other] = (await isMyTurn(host)) ? [host, guest] : [guest, host];
  const target = actor === host ? guestSecret : hostSecret;

  await actor.getByRole("tab", { name: "Zgadnij" }).click();
  await actor.locator(".board").getByRole("button", { name: target, exact: true }).click();
  await actor.getByRole("button", { name: `To jest ${target}!` }).click();

  await expect(actor.getByRole("heading", { name: "Wygrywasz!" })).toBeVisible();
  await expect(other.getByRole("heading", { name: /^Wygrywa / })).toBeVisible();

  await host.getByRole("button", { name: "Rewanż" }).click();
  await expect(host.locator(".room-code")).toBeVisible();
  await expect(guest.locator(".room-code")).toBeVisible();
});

test("asking crosses out faces for everyone and a reload keeps your seat", async ({ browser }) => {
  const { host, guest } = await startTwoPlayerGame(browser);
  const [actor, other] = (await isMyTurn(host)) ? [host, guest] : [guest, host];

  await actor.locator(".question:not([disabled])").first().click();
  await expect(actor.locator(".log summary")).toHaveText("Historia (1)");
  await expect(other.locator(".log summary")).toHaveText("Historia (1)");
  await expect(other.locator(".turn.mine")).toBeVisible();

  const before = await secretName(other);
  await other.reload();
  await expect(other.locator(".board")).toBeVisible();
  await expect(other.locator(".secret-card strong")).toHaveText(before);
  await expect(other.locator(".turn.mine")).toBeVisible();
});

test("one click starts a solo game against a bot that plays its turns", async ({ browser }) => {
  const page = await openPlayer(browser, "Solo");
  await page.getByRole("button", { name: "Zagraj z botem" }).click();
  await expect(page.locator(".board")).toBeVisible();
  await expect(page.locator(".player-tabs")).toContainText("Robo");

  if (await isMyTurn(page)) {
    await page.locator(".question:not([disabled])").first().click();
  }
  // The bot answers with its own move and hands the turn back.
  await expect(page.locator(".log summary")).not.toHaveText("Historia (0)", { timeout: 10_000 });
  await expect(page.locator(".turn.mine")).toBeVisible({ timeout: 10_000 });
  await page.locator(".log summary").click();
  await expect(page.locator(".log")).toContainText("Robo");
});

test("reactions appear on the other player's screen", async ({ browser }) => {
  const { host, guest } = await startTwoPlayerGame(browser);
  await host.getByRole("button", { name: "Wyślij reakcję 😂" }).click();
  await expect(guest.locator(".reaction-bubble")).toHaveText("😂");
  await expect(guest.locator(".reaction-bubble")).toHaveCount(0, { timeout: 5000 });
});

test("powers: block skips the opponent's turn and scan reveals a trait", async ({ browser }) => {
  const { host, guest } = await startTwoPlayerGame(browser);
  const [actor, other] = (await isMyTurn(host)) ? [host, guest] : [guest, host];

  await actor.getByRole("tab", { name: /Moce/ }).click();
  await actor.getByRole("button", { name: /^Zablokuj:/ }).click();
  await expect(other.locator(".player-tabs")).toContainText("⛔");

  await actor.getByRole("tab", { name: "Zapytaj" }).click();
  await actor.locator(".question:not([disabled])").first().click();
  // The blocked opponent loses their turn, so it comes straight back.
  await expect(actor.locator(".log summary")).toHaveText("Historia (3)");
  await expect(actor.locator(".turn.mine")).toBeVisible();

  await actor.getByRole("tab", { name: /Moce/ }).click();
  // Any trait whose value is still unknown (known ones are disabled).
  await actor.locator(".power .chip:not([disabled])").first().click();
  await expect(other.locator(".turn.mine")).toBeVisible();
  await other.locator(".log summary").click();
  await expect(other.locator(".log")).toContainText("skanuje");
  await expect(other.locator(".log")).toContainText("traci turę");
});

test("the host picks a theme and everyone plays on that board", async ({ browser }) => {
  const host = await openPlayer(browser, "Ania");
  const code = await createRoom(host);
  const guest = await openPlayer(browser, "Bartek", `/?room=${code}`);
  await guest.getByRole("button", { name: "Dołącz", exact: true }).click();
  await expect(host.locator(".player-list")).toContainText("Bartek");

  await host.getByRole("radio", { name: /Roboty/ }).click();
  await expect(guest.locator(".theme-card")).toContainText("Roboty"); // guests see the choice
  await host.getByRole("button", { name: "Zaczynamy" }).click();

  const [actor] = (await isMyTurn(host)) ? [host] : [guest];
  await actor.locator(".chip", { hasText: "Antena" }).click();
  await expect(actor.locator(".question", { hasText: "Czy ma antenę?" })).toBeVisible();
  await actor.locator(".question", { hasText: "Czy ma antenę?" }).click();
  await actor.locator(".log summary").click();
  await expect(actor.locator(".log")).toContainText("Czy ma antenę?");
});

test("a compound question asks about two traits at once", async ({ browser }) => {
  const { host, guest } = await startTwoPlayerGame(browser);
  const [actor, other] = (await isMyTurn(host)) ? [host, guest] : [guest, host];

  await actor.getByRole("tab", { name: "Złożone (i / albo)" }).click();
  await actor.locator(".question", { hasText: "Czy ma rude włosy?" }).click();
  await actor.getByRole("radio", { name: "ALBO" }).click();
  await actor.locator(".question", { hasText: "Czy ma czarne włosy?" }).click();
  const ask = actor.locator(".ask-compound");
  await expect(ask).toContainText("Czy ma rude włosy albo ma czarne włosy?");
  await ask.click();

  await expect(other.locator(".turn.mine")).toBeVisible();
  await other.locator(".log summary").click();
  await expect(other.locator(".log")).toContainText("Czy ma rude włosy albo ma czarne włosy?");
});

test("is installable: manifest, icons and an active service worker", async ({ page, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "Tajna Twarz", display: "standalone", start_url: "/" });
  for (const icon of manifest.icons as { src: string }[]) {
    expect((await request.get(icon.src)).ok()).toBe(true);
  }
  const sw = await request.get("/sw.js");
  expect(sw.headers()["cache-control"]).toBe("no-cache");

  await page.goto("/");
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(scope).toMatch(/\/$/);
});

test("joining an unknown room shows an error", async ({ browser }) => {
  const page = await openPlayer(browser, "Zosia");
  await page.getByLabel("Kod pokoju").fill("QQQQ");
  await page.getByRole("button", { name: "Dołącz", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Nie ma pokoju o takim kodzie.");
});
