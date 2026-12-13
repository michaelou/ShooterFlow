const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, offline: true });
    page.on('pageerror', (e) => console.error(e));
    page.on('console', (m) => console.log(m.text().slice(0, 320)));
    await page.goto(pathToFileURL(process.cwd() + '/index.html').href);
    await page.waitForFunction(() => typeof scene !== 'undefined' && scene.width);
    await page.waitForTimeout(500);
    console.log(
      await page.evaluate(() => [
        scene.gl.info.render,
        scene.gl
          .getContext()
          .getParameter(
            scene.gl.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
          ),
      ]),
    );
    await page.screenshot({ path: 'tests/menu.png' });
    await page.click('[data-act=campaign]');
    await page.click('[data-act=start]');
    await page.waitForFunction(() => run.time > 0.72);
    await page.screenshot({ path: 'tests/play.png' });
    await page.keyboard.press('Escape');
    await page.screenshot({ path: 'tests/pause.png' });
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
