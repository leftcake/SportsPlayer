import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const port = Number(process.env.TEST_PORT || 3198),
  url = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  { stdio: ["ignore", "pipe", "inherit"] },
);
let browser;
try {
  await new Promise((resolve, reject) => {
    server.once("exit", (code) => reject(Error("Server exit " + code)));
    server.stdout.on("data", (d) => {
      if (String(d).includes("Ready")) resolve();
    });
  });
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } }),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text() + " " + m.location().url);
    });
    await page.goto(url);
    await page
      .getByRole("button", { name: "开始配置", exact: true })
      .first()
      .click();
    await page
      .locator("article")
      .filter({
        has: page.getByRole("heading", { name: "羽毛球", exact: true }),
      })
      .getByRole("button")
      .click();
    await page.getByLabel("竖线磅数").selectOption("24");
    await page.getByRole("button", { name: "保存装备" }).click();
    await page.getByRole("button", { name: "加入对比" }).click();
    await page.getByRole("link", { name: "维护记录" }).click();
    await page.getByLabel("维护项目").fill("更换球线");
    await page.getByRole("button", { name: "记录维护" }).click();
    await page.getByText(/· 更换球线/).waitFor();
    await page.goto(url + "/#sport/tennis");
    await page.getByLabel("配重 g").selectOption("4");
    await page.getByRole("button", { name: "保存装备" }).click();
    await page.getByRole("button", { name: "加入对比" }).click();
    await page.getByText("请先移除其他运动的对比配置").waitFor();
    await page.goto(url + "/#fit");
    for (let i = 0; i < 7; i++)
      await page.getByRole("button", { name: "下一步" }).click();
    await page.getByRole("button", { name: "生成三个方案" }).click();
    await page.getByRole("heading", { name: "性能方案" }).waitFor();
    for (const route of [
      "lab",
      "sports",
      "library",
      "versus",
      "locker",
      "care",
      "sport/bike",
      "sport/badminton",
      "sport/tennis",
    ]) {
      await page.goto(url + "/#" + route);
      await page.waitForTimeout(80);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route + " overflow " + width,
      );
    }
    await page.goto(url + "/table-tennis?ref=legacy#catalog");
    await page.waitForURL("**/sports/table-tennis?ref=legacy#catalog");
    for (const slug of [
      "badminton",
      "tennis",
      "cycling",
      "skateboarding",
      "inline-skating",
      "golf",
      "running",
      "football",
      "snow-sports",
    ]) {
      await page.goto(url + "/sports/" + slug);
      await page.locator("main h2").first().waitFor();
    }
    await page.goto(url + "/#builder");
    await page.waitForURL("**/sports/table-tennis#builder");
    await page.getByRole("button", { name: "保存配置" }).click();
    await page.goto(url + "/#locker");
    await page.getByRole("button", { name: /乒乓球 \/ 我的训练拍/ }).waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width + "px flows passed");
  }
} finally {
  await browser?.close();
  server.kill();
}
