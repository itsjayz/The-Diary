const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const { preview } = await import("vite");
  const production = await preview({ preview: { host: "127.0.0.1", port: 5191 } });
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try {
    for (const [url, mobile] of [
      ["http://127.0.0.1:5180/?music=ost", false],
      ["http://127.0.0.1:5180/", true],
      [production.resolvedUrls.local[0]+"?music=ost", false],
    ]) {
      const p = await browser.newPage({reducedMotion:"reduce",hasTouch:mobile,isMobile:mobile,
        viewport:mobile?{width:390,height:844}:{width:1200,height:810}});
      p.setDefaultTimeout(10000);
      await p.addInitScript(() => {
        window.Audio = class extends Audio {
          constructor() {super();window.track=this}
        };
      });
      await p.goto(url);
      await p.waitForSelector('[data-position="0"]');
      assert(await p.evaluate(()=>track.paused && !track.src));
      const button = p.locator("#music");
      if (mobile) await button.tap();
      else await button.click();
      await p.waitForFunction(()=>window.track.currentTime>0.12);
      const info=await p.evaluate(()=>[track.src,track.duration,track.loop]);
      console.log(info);
      assert(info[0].endsWith("/still-morning.wav") && Math.abs(info[1]-20)<0.15 && info[2]);
      await p.keyboard.press("ArrowRight");
      await p.waitForSelector('[data-position="1"]');
      await p.locator("#write").click();
      assert(await p.evaluate(()=>!track.paused));
      await button.click();
      assert(await p.evaluate(()=>track.paused));
      assert.equal(await button.getAttribute("aria-pressed"), "false");
      await p.close();
    }
  } finally {
    await browser.close();
    production.httpServer.close();
  }
})().catch(error => {console.error(error);process.exitCode=1});
