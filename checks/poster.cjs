const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(pathToFileURL('site/index.html').href);
    const video = page.locator('#hero-video');
    await video.evaluate(async element => {
      const poster = new Image();
      poster.src = element.poster;
      await poster.decode();
    });
    await video.screenshot({ path: 'checks/poster.png' });
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
