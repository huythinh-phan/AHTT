import { expect, test, type Page } from "@playwright/test";

import { createClient } from "@supabase/supabase-js";

import { ADMIN, SUPER } from "./accounts";
import { testDb } from "./global-setup";

// Invented people. The group draw is random; results are chosen from the names.
const PLAYERS = Array.from({ length: 15 }, (_, i) => `Họ${i + 1} Đệm${i + 1} Tên${i + 1}`);
const display = (i: number) => `Đệm${i + 1} Tên${i + 1}`;
const phoneOf = (i: number) => `09000000${String(i + 10)}`;
const CSV = [
  "Dấu thời gian,Họ và tên,Cụm nhà,SĐT",
  ...PLAYERS.map((name, i) => `12/12/2026,${name},${i % 3 ? `CumNha${i}` : ""},${phoneOf(i)}`),
  `12/12/2026,${PLAYERS[0]},,${phoneOf(0)}`,
].join("\n");

async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto("/admin/dang-nhap");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Mật khẩu").fill(account.password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

const status = (page: Page) => page.getByRole("status").filter({ visible: true });
const tab = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Các phần của giải" }).getByRole("link", { name }).click();

async function advance(page: Page, button: string, now: string) {
  await tab(page, "Tổng quan");
  await page.getByRole("button", { name: button }).click();
  await expect(page.locator("[aria-current=step]").filter({ visible: true })).toContainText(now);
}

/** The two players on a result page, read from the score inputs. */
async function playersOn(page: Page) {
  const read = async (side: string) => {
    const input = page.locator(`input[name=set1_${side}]:visible`);
    return (await input.getAttribute("aria-label"))!.replace("Set 1, điểm của ", "");
  };
  return [await read("p1"), await read("p2")] as const;
}

async function enterWin(page: Page, winner: string, sets: number) {
  const [p1] = await playersOn(page);
  for (let set = 1; set <= sets; set++) {
    for (const side of ["p1", "p2"] as const) {
      const won = (side === "p1") === (winner === p1);
      await page.locator(`input[name=set${set}_${side}]:visible`).fill(won ? "11" : "9");
    }
  }
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(status(page).filter({ hasText: "Đã lưu." })).toBeVisible();
}

/** Plays every match that still needs a result, following the “next match” links. */
async function playAll(page: Page, sets: number, pickWinner: (a: string, b: string) => string) {
  const first = page
    .getByRole("main")
    .getByRole("link", { name: /^Nhập kết quả trận|^Nhập kết quả TK|^Nhập kết quả BK/ });
  await first.first().click();
  for (;;) {
    const [a, b] = await playersOn(page);
    await enterWin(page, pickWinner(a, b), sets);
    const next = page.getByRole("link", { name: /^Trận chưa nhập tiếp theo/ });
    if ((await next.count()) === 0) return;
    const url = page.url();
    await next.click();
    await expect(page).not.toHaveURL(url);
  }
}

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, page.url()).toBeLessThanOrEqual(0);
}

const PUBLIC_PATHS = ["", "/lich", "/bang", "/so-do", "/vdv", "/tong-ket"];

/** Raw responses of every public page, including the data sent for hydration. */
async function publicSource(page: Page, base: string) {
  const paths = ["/", "/giai", "/luat", ...PUBLIC_PATHS.map((path) => base + path)];
  const bodies = [];
  for (const path of paths) {
    const response = await page.request.get(path);
    expect(response.status(), path).toBe(200);
    bodies.push(await response.text());
  }
  const all = bodies.join("\n");
  for (const secret of [
    /Họ\d+ Đệm/,
    /09000000\d\d/,
    /CumNha/,
    /LYDO-RIENG/,
    /fee_?paid/i,
    /cluster/i,
  ]) {
    expect(all, `${secret} bị lộ`).not.toMatch(secret);
  }
  return all;
}

const PUBLIC = "/giai/giai-thu-99";
const number = (name: string) => Number(name.match(/\d+/)![0]);

test("runs a whole tournament, from sign-up to the final table", async ({ page, browser }) => {
  const serverErrors: string[] = [];
  page.on("pageerror", (error) => serverErrors.push(String(error)));
  let adminUrl = "";

  await test.step("a plain admin creates and opens a tournament", async () => {
    await signIn(page, ADMIN);
    await page.goto("/admin/giai/moi");
    await page.getByLabel("Tên giải").fill("Giải thử");
    await page.getByLabel(/Lần/).fill("99");
    await page.getByLabel(/giờ/i).fill("2026-12-12T15:00");
    await page.getByRole("button", { name: /Tạo giải/ }).click();
    await expect(page).toHaveURL(/\/admin\/giai\/[0-9a-f-]{36}$/);
    adminUrl = page.url();
    await page.goto(PUBLIC);
    await expect(page.getByRole("heading", { name: "Không tìm thấy giải này" })).toBeVisible();
    await page.goto(adminUrl);
    await advance(page, "Mở đăng ký", "Nhận đăng ký");
  });

  await test.step("imports the Google Form file", async () => {
    await tab(page, "VĐV");
    await page
      .locator("input[type=file]")
      .setInputFiles({ name: "form.csv", mimeType: "text/csv", buffer: Buffer.from(CSV) });
    await expect(page.getByText("Trùng số điện thoại với dòng trên.")).toBeVisible();
    await page.getByRole("button", { name: "Thêm 15 VĐV" }).click();
    await expect(status(page)).toHaveText("Đã thêm 15 VĐV.");
    await expect(page.getByText("15 người tham gia")).toBeVisible();
    await expect(page.getByText("Còn 15 người chưa có hạng.")).toBeVisible();
  });

  await test.step("adds one by hand, edits, then withdraws them", async () => {
    await page.getByLabel("Họ tên đầy đủ").fill("Người Thêm Tay");
    await page.getByLabel("Số điện thoại").fill("123");
    await expect(page.getByText("Số điện thoại gồm 10 số")).toBeVisible();
    await page.getByLabel("Số điện thoại").fill("");
    await page.getByRole("button", { name: "Thêm VĐV" }).click();
    await expect(page.getByText("Đã thêm 1 VĐV.")).toBeVisible();
    await page.getByRole("button", { name: "Sửa Thêm Tay" }).click();
    await page.getByLabel("Biệt danh (không bắt buộc)").fill("Tay Vợt");
    await page.getByRole("button", { name: "Lưu VĐV" }).click();
    await expect(page.getByText("Khách thấy: Thêm Tay (Tay Vợt)")).toBeVisible();
    await page.getByRole("button", { name: "Ghi nhận rút lui" }).click();
    await expect(page.getByText("Đã rút lui (Tay Vợt)")).toBeVisible();
    await expect(page.getByText("15 người tham gia")).toBeVisible();
  });

  await test.step("ranks everyone", async () => {
    for (let i = 0; i < PLAYERS.length; i++) {
      const rank = i < 3 ? "A" : i < 7 ? "B" : "C";
      const box = page
        .getByRole("group", { name: `Hạng của ${display(i)}`, exact: true })
        .getByRole("radio", { name: rank });
      await box.check({ force: true });
      await expect(box).toBeEnabled();
      await expect(box).toBeChecked();
    }
    await expect(page.getByText("3 hạng A, 4 hạng B, 8 hạng C")).toBeVisible();
    await page.getByRole("checkbox", { name: `Đã đóng phí (${display(0)})` }).check();
    await expect(page.getByText("1 người đã đóng phí")).toBeVisible();
    await advance(page, "Chốt danh sách", "Đã chốt danh sách");
  });

  await test.step("draws, swaps and locks the groups", async () => {
    await page.getByRole("link", { name: "Bốc thăm chia bảng" }).click();
    await page.getByLabel("Mã bốc thăm").fill("ah-thu-99");
    await page.getByRole("button", { name: "Bốc thăm" }).click();
    await expect(page.getByRole("heading", { name: "Kết quả, mã ah-thu-99" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 3 })).toHaveCount(4);
    await page.getByRole("button", { name: "Đổi chỗ" }).click();
    await expect(status(page).filter({ hasText: "Đã đổi chỗ" })).toBeVisible();
    await page.getByRole("button", { name: "Khóa bảng" }).click();
    await expect(page.getByText("Bảng đã khóa, mã bốc thăm ah-thu-99")).toBeVisible();
  });

  let lastGroup: string[] = [];
  await test.step("changes the running order and starts", async () => {
    await tab(page, "Trận vòng bảng");
    const groupA = page.locator("main section").filter({ visible: true }).first();
    const firstTitle = await groupA.locator("ol li p").first().innerText();
    await groupA
      .getByRole("button", { name: /xuống sau$/ })
      .first()
      .click();
    await expect(groupA.locator("ol li p").first()).not.toHaveText(firstTitle);
    const groupD = page.locator("main section").filter({ visible: true }).nth(3);
    lastGroup = (await groupD.locator("tbody th").allInnerTexts()).map(
      (t) => t.match(/Đệm\d+ Tên\d+/)![0],
    );
    expect(lastGroup).toHaveLength(3);
    await advance(page, "Bắt đầu giải", "Đang diễn ra");
  });

  await test.step("rejects an impossible score", async () => {
    await tab(page, "Trận vòng bảng");
    await page
      .getByRole("link", { name: /^Nhập kết quả trận/ })
      .first()
      .click();
    await playersOn(page);
    await page.locator("input[name=set1_p1]:visible").fill("11");
    await page.locator("input[name=set1_p2]:visible").fill("10");
    await expect(page.getByText("Set 1: Cần hơn đối thủ 2 điểm mới thắng set.")).toBeVisible();
    await page.getByRole("button", { name: "Lưu kết quả" }).click();
    await expect(status(page)).toContainText("Set 1");
    await page.getByRole("link", { name: "Các trận vòng bảng" }).click();
  });

  // Lower number wins, except in the last group where everyone beats the next one.
  const groupWinner = (a: string, b: string) => {
    if (!lastGroup.includes(a)) return number(a) < number(b) ? a : b;
    return (lastGroup.indexOf(a) + 1) % 3 === lastGroup.indexOf(b) ? a : b;
  };

  await test.step("plays the groups, extra matches and the tiebreak draw", async () => {
    await playAll(page, 2, groupWinner);
    await page.getByRole("link", { name: "Các trận vòng bảng" }).click();
    await page.getByRole("button", { name: "Tạo trận đánh thêm" }).click();
    await expect(page.getByText("Nhập kết quả các trận đánh thêm bên dưới.")).toBeVisible();
    await playAll(page, 1, groupWinner);
    await page.getByRole("link", { name: "Các trận vòng bảng" }).click();
    await page.getByRole("button", { name: "Bốc thăm phân định" }).click();
    await page.getByRole("link", { name: "Tạo vòng loại trực tiếp" }).click();
    await page.getByRole("button", { name: "Tạo vòng loại trực tiếp" }).click();
    await expect(page.getByRole("link", { name: /^Nhập kết quả TK/ })).toHaveCount(4);
  });

  await test.step("plays the knockout", async () => {
    await page.getByRole("link", { name: /^Nhập kết quả TK1/ }).click();
    for (let played = 0; ; played++) {
      const [a, b] = await playersOn(page);
      const bestOf = await page.locator("input[name^=set]:visible").count();
      await enterWin(page, number(a) < number(b) ? a : b, bestOf === 10 ? 3 : 2);
      const next = page.getByRole("link", { name: /^Trận chưa nhập tiếp theo/ });
      if ((await next.count()) === 0) {
        expect(played).toBe(6);
        break;
      }
      const url = page.url();
      await next.click();
      await expect(page).not.toHaveURL(url);
    }
  });

  await test.step("warns before a correction that undoes later rounds", async () => {
    await page.getByRole("link", { name: "Vòng loại trực tiếp" }).click();
    await page.getByRole("link", { name: /^Sửa kết quả TK1/ }).click();
    await playersOn(page);
    await page.getByRole("button", { name: "Xóa kết quả" }).click();
    await expect(page.getByText(/Kết quả các trận sau sẽ bị xóa/)).toBeVisible();
    await page.getByRole("link", { name: "Vòng loại trực tiếp" }).click();
    await expect(page.getByRole("link", { name: /^Sửa kết quả/ })).toHaveCount(7);
  });

  await test.step("adds a third-place match by forfeit, then completes", async () => {
    await page.getByRole("button", { name: "Tạo trận tranh hạng 3" }).click();
    await page.getByRole("link", { name: /^Nhập kết quả H3/ }).click();
    const [a] = await playersOn(page);
    await page.getByRole("radio", { name: a, exact: true }).check();
    await page.getByRole("textbox", { name: "Lý do (không bắt buộc)" }).fill("LYDO-RIENG");
    await page.getByRole("button", { name: "Lưu xử thua" }).click();
    await expect(page.getByText("3–0, xử thua").first()).toBeVisible();
    await tab(page, "Tổng kết");
    await expect(page.getByText("Đây là bản xem trước.")).toBeVisible();
    await expect(page.locator("tbody tr").filter({ visible: true })).toHaveCount(15);
    await expect(page.locator("tbody tr").filter({ visible: true }).nth(3)).toContainText("Hạng 4");
  });

  await test.step("visitors see no result until the tournament is completed", async () => {
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto(`${PUBLIC}/bang`);
    await expect(visitor.getByText("Kết quả sẽ được cập nhật sau giải.")).toBeVisible();
    await expect(visitor.getByRole("heading", { name: "Bảng D", exact: true })).toBeVisible();
    const before = await publicSource(visitor, PUBLIC);
    expect(before).not.toMatch(/11-9|Đi tiếp|Đánh thêm khi đồng hạng|Vô địch:/);
    expect(before).toContain("Thắng TK1");

    await advance(page, "Tổng kết giải", "Đã tổng kết");
    const after = await publicSource(visitor, PUBLIC);
    expect(after).toContain("Đi tiếp");
    expect(after).toContain("11-9");
    await visitor.goto("/");
    await expect(visitor.getByRole("definition").first()).toHaveText(display(0));
    await visitor.getByRole("link", { name: "Thông tin giải" }).click();
    await visitor.getByRole("link", { name: "Lịch", exact: true }).click();
    await visitor.getByLabel("Tìm trận của bạn").selectOption(display(0));
    const rows = visitor.locator("section ol > li").filter({ visible: true });
    await expect(rows.first()).toContainText(display(0));
    for (const text of await rows.allInnerTexts()) expect(text).toContain(display(0));

    for (const width of [360, 768, 1280]) {
      await visitor.setViewportSize({ width, height: 800 });
      for (const path of ["/", "/giai", "/luat", ...PUBLIC_PATHS.map((p) => PUBLIC + p)]) {
        await visitor.goto(path);
        await expect(visitor.locator("h1").filter({ visible: true }).first()).toBeAttached();
        await expectNoSidewaysScroll(visitor);
      }
    }
  });

  await test.step("admin pages fit a phone", async () => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const path of [
      "",
      "/cau-hinh",
      "/dang-ky",
      "/boc-tham",
      "/tran",
      "/vong-loai",
      "/tong-ket",
    ]) {
      await page.goto(adminUrl + path);
      await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
  });

  await test.step("phones are deleted once the retention date has passed", async () => {
    const db = testDb();
    const stored = async () =>
      (await db.from("registration_private").select("phone").not("phone", "is", null)).data!.length;
    expect(await stored()).toBe(15);
    const secret = { authorization: `Bearer ${process.env.CRON_SECRET}` };
    expect((await page.request.get("/api/cron/purge-phones")).status()).toBe(401);
    expect((await page.request.get("/api/cron/purge-phones", { headers: secret })).ok()).toBe(true);
    expect(await stored()).toBe(15);
    await db
      .from("registration_private")
      .update({ purge_after: "2026-01-01T00:00:00Z" })
      .not("registration_id", "is", null);
    expect((await page.request.get("/api/cron/purge-phones", { headers: secret })).ok()).toBe(true);
    expect(await stored()).toBe(0);
  });

  await test.step("only a super admin can step back or delete", async () => {
    await page.goto(adminUrl);
    await expect(page.getByRole("heading", { name: "Tổng quan" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Xóa giải" })).toHaveCount(0);
    const other = await (await browser.newContext()).newPage();
    await signIn(other, SUPER);
    await other.goto(adminUrl);
    await expect(other.getByRole("heading", { name: "Xóa giải" })).toBeVisible();
    await expect(other.getByRole("heading", { name: "Lùi trạng thái" })).toBeVisible();
  });

  expect(serverErrors).toEqual([]);
});

test("a super admin steps back to the draw, then deletes the tournament", async ({ page }) => {
  await signIn(page, SUPER);
  await page.getByRole("link", { name: /Giải thử lần 99/ }).click();

  for (const [step, effect] of [
    ["Đang diễn ra", "Kết quả sẽ được cập nhật sau giải."],
    ["Đã bốc thăm", "Đã bốc thăm"],
    ["Đã chốt danh sách", "Đã chốt danh sách"],
  ] as const) {
    await page.getByLabel("Lý do").fill("Thử lùi bước");
    await page.getByRole("button", { name: `Lùi về “${step}”` }).click();
    await expect(page.locator("[aria-current=step]").filter({ visible: true })).toContainText(step);
    const html = await (await page.request.get(`${PUBLIC}/bang`)).text();
    expect(html).toContain(effect);
    expect(html).not.toContain("Đi tiếp");
  }
  // Groups and matches are gone; the draw itself is kept and can be locked again.
  await page.getByRole("link", { name: "Bốc thăm chia bảng" }).click();
  await expect(page.getByRole("heading", { name: "Kết quả, mã ah-thu-99" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Khóa bảng" })).toBeEnabled();
  await tab(page, "Tổng quan");

  await page.getByLabel("Nhập “Giải thử lần 99” để xác nhận").fill("Giải thử lần 99");
  await page.getByRole("button", { name: "Xóa giải" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto(PUBLIC);
  await expect(page.getByRole("heading", { name: "Không tìm thấy giải này" })).toBeVisible();
});

test("the public key reads and writes nothing", async () => {
  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );
  for (const table of [
    "registration_private",
    "registrations",
    "players",
    "tournaments",
    "matches",
    "audit_log",
  ]) {
    const { data } = await anon.from(table).select("*").limit(1);
    expect(data ?? [], table).toEqual([]);
  }
  const { error } = await anon.rpc("purge_expired_contacts");
  expect(error).not.toBeNull();
  const signUp = await anon.auth.signUp({ email: "la@example.test", password: "khong-duoc-vao" });
  expect(signUp.error).not.toBeNull();
});
