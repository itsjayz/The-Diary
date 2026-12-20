const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const { createServer } = await import("vite");
  const server = await createServer({
    server: { host: "127.0.0.1", port: 5183 },
  });
  await server.listen();
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const mobile of [false, true])
      for (const reduced of [false, true]) {
        const p = await browser.newPage({
          viewport: mobile
            ? { width: 390, height: 844 }
            : { width: 1280, height: 820 },
          isMobile: mobile,
          hasTouch: mobile,
          reducedMotion: reduced ? "reduce" : "no-preference",
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("console", (m) => {
          if (m.type() === "error") errors.push(m.text());
        });
        const check = async (n) =>
          p.waitForSelector('[data-position="' + n + '"]', { timeout: 8000 });
        await p.goto(server.resolvedUrls.local[0]);
        await check(0);
        await p.evaluate(() => {
          window.turns = 0;
          document
            .querySelector("#stage")
            .addEventListener("flip-progress", () => window.turns++);
        });
        const cdp = await p.context().newCDPSession(p);
        async function step(dir) {
          if (!mobile) {
            await p.mouse.wheel(0, dir * 120);
            await p.mouse.wheel(0, dir * 60);
            return;
          }
          const touch = (type, y) =>
            cdp.send("Input.dispatchTouchEvent", {
              type,
              touchPoints: y ? [{ x: 195, y }] : [],
            });
          await touch("touchStart", 420 + dir * 160);
          for (let j = 1; j <= 8; j++)
            await touch("touchMove", 420 + dir * (160 - j * 40));
          await touch("touchEnd");
        }
        const stage = p.locator("#stage");
        const entry = p.locator("textarea");
        const lines = [
          "Tell me your darkest secrets,",
          "Your deepest depths",
          "your lonely nights,",
          "your brightest days.",
          "Pour out your heavy heart,",
          "and the dreams you tucked away.",
          "For I am right here listening to your every way.",
        ];
        const counts = mobile ? [2, 2, 2, 1] : [4, 3];
        let index = 0;
        async function verifyScene(page, n) {
          await check(page);
          await p.waitForSelector('[data-scenes="' + n + '"]', {timeout:3000});
          const transcript = (await p.locator(".transcript").allTextContents()).filter(Boolean);
          assert.equal(transcript.join("\n"), lines.slice(index - n, index).join("\n"));
        }
        async function write() {
          if (mobile) await p.locator("#write").tap();
          await p.keyboard.type("First words");
          if (!reduced) {
            assert.equal(await p.locator(".entry").evaluate(el => el.style.opacity), "0");
          }
          await p.waitForSelector('.entry[style*="opacity: 1"]');
          assert.equal(await entry.inputValue(), "First words");
          await p.keyboard.press("ArrowLeft");
          await step(1);
          assert.equal(await stage.getAttribute("data-position"), "1");
          assert.equal(await p.evaluate(() => localStorage.getItem("still.entry.v1")), "First words");
          await p.keyboard.press("Escape");
          await p.locator("#write").click();
          await p.waitForSelector('.entry[style*="opacity: 1"]');
          assert.equal(await entry.inputValue(), "First words");
          await p.getByText("Done", {exact:true}).click();
        }
        for (let i = 0; i < counts.length; i++) {
          for (let n = 1; n <= counts[i]; n++) {
            await p.waitForTimeout(230);
            await step(1);
            index++;
            if (!reduced && index === 1) {
              await p.waitForTimeout(210);
              await step(1);
            }
            await verifyScene(i+1, n);
            if (index === 1) {
              const canvas = p.locator("canvas");
              const before = await canvas.screenshot();
              await p.waitForTimeout(540);
              assert.equal(before.equals(await canvas.screenshot()), reduced, "Live ink");
              await write();
            }
            if (!reduced) {
              await p.keyboard.press("ArrowRight");
              await p.keyboard.press("ArrowRight");
              await p.waitForTimeout(2100);
            }
            await verifyScene(i+1, n);
            if (!mobile && index === 4) {
              await p.locator("#write").click();
              await p.waitForSelector('.entry[style*="opacity: 1"]');
              const rect = await entry.boundingBox();
              assert(rect.x + rect.width < p.viewportSize().width / 2, "Entry stays on the left page");
              await p.keyboard.press("Escape");
            }
          }
        }
        assert.equal(await p.locator("#next").getAttribute("aria-label"), "Turn to writing page");
        await p.waitForTimeout(230);
        await step(1);
        await check(counts.length + 1);
        await p.waitForSelector('.entry[style*="opacity: 1"]');
        assert(await entry.evaluate(field => field === document.activeElement));
        assert.equal(await entry.inputValue(), "First words");
        assert.equal(await stage.getAttribute("data-scenes"), "0");
        await p.keyboard.type("!");
        assert((await entry.inputValue()).includes("!"));
        await p.getByText("Done", {exact:true}).click();
        await verifyScene(counts.length, counts.at(-1));
        for (let i = counts.length - 1; i >= 0; i--) {
          for (let n = counts[i]; n > 0; n--) {
            await p.waitForTimeout(230);
            await step(-1);
            index--;
            if (n > 1) await verifyScene(i + 1, n - 1);
            else if (i) await verifyScene(i, counts[i - 1]);
            else await check(0);
          }
        }
        assert.equal(await p.evaluate(() => window.turns > 0), !reduced);
        await p.keyboard.press("ArrowRight");
        index = 1;
        await verifyScene(1, 1);
        // Start a fresh wheel gesture even when the cover opens instantly.
        await p.waitForTimeout(reduced ? 230 : 450);
        await step(-1);
        await check(0);
        await p.keyboard.press("ArrowRight");
        await verifyScene(1, 1);
        await p.locator("#write").click();
        await p.waitForSelector('.entry[style*="opacity: 1"]');
        await entry.fill("Keep this draft");
        await p.waitForTimeout(230);
        await step(-1);
        await check(0);
        assert(await entry.isHidden());
        assert.equal(await p.evaluate(() => localStorage.getItem("still.entry.v1")), "Keep this draft");
        await p.keyboard.press("ArrowRight");
        await verifyScene(1, 1);
        await p.setViewportSize(
          mobile ? { width: 1160, height: 760 } : { width: 390, height: 844 },
        );
        await verifyScene(1, 1);
        assert.deepEqual(errors, []);
        console.log("Passed", { mobile, reduced });
        await p.close();
      }
  } finally {
    await browser.close();
    await server.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
