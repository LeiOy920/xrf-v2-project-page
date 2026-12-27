const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL, fileURLToPath } = require('url');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');

(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  try {
    // 1. Main page: index.html across 1440, 900, 390, 320 px
    for (const width of [1440, 900, 390, 320]) {
      const p = await b.newPage({
        viewport: { width, height: 940 },
        reducedMotion: width === 1440 ? 'no-preference' : 'reduce'
      });
      const errors = [];
      p.on('pageerror', e => errors.push('pageerror: ' + e.message));
      p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
      p.on('requestfailed', r => { if (!r.url().endsWith('.mp4')) errors.push('req: ' + r.url()); });
      p.setDefaultTimeout(6000);
      await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async text => { window.citation = text; } }
      }));

      await p.goto(pathToFileURL(path.resolve('site/index.html')).href, { waitUntil: 'load' });
      const click = s => p.locator(s).click();
      const txt = s => p.locator(s).innerText();

      await p.waitForFunction(() => document.querySelector('#hero-video').readyState > 0);
      await p.evaluate(() => document.fonts.ready);
      assert.equal(await p.locator('.hero-band').evaluate(e => getComputedStyle(e).paddingTop),
        width <= 480 ? '14px' : Math.min(26, Math.max(16, width * .02)) + 'px');
      assert.equal(await p.evaluate(() => getComputedStyle(document.scrollingElement).scrollPaddingTop), '20px');
      const title = await p.locator('.overview-top h2').boundingBox();
      const lead = await p.locator('#overview-lead').boundingBox();
      assert(width > 940 ? title.x + title.width < lead.x : title.y + title.height < lead.y);
      if (width === 1440) {
        await p.waitForFunction(() => document.querySelector('#hero-video').currentTime > 0.3);
        await click('#hero-play');
        await p.evaluate(() => { document.querySelector('#hero-video').currentTime = 4; });
        await p.waitForFunction(() => !document.querySelector('#hero-video').seeking);
      } else {
        assert(await p.locator('#hero-video').evaluate(v => v.paused), 'reduced motion must start paused');
      }

      await p.evaluate(() => Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => {}))));
      await p.screenshot({ path: `checks/home${width}.png` });

      if (width === 1440) {
        // Test replay, mute toggle, offscreen auto-pause
        await click('#hero-mute');
        assert.equal(await p.locator('#hero-video').evaluate(v => v.muted), false);
        await click('#hero-mute');
        assert.equal(await p.locator('#hero-video').evaluate(v => v.muted), true);

        await p.evaluate(() => { document.querySelector('#hero-video').currentTime = 77.7; });
        await click('#hero-play');
        await p.waitForFunction(() => document.querySelector('#hero-video').ended);
        assert.match(await txt('#hero-play'), /Replay/i);
        await click('#hero-play');
        await p.waitForFunction(() => !document.querySelector('#hero-video').paused);
        await p.evaluate(() => window.scrollTo(0, 2200));
        await p.waitForFunction(() => document.querySelector('#hero-video').paused);
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.waitForFunction(() => !document.querySelector('#hero-video').paused);
        await click('#hero-play');

        // Force load all non-details images for crisp fullPage capture
        await p.evaluate(() => {
          document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
          return Promise.all([...document.images].filter(i => !i.closest('details:not([open])')).map(i => i.decode().catch(() => {})));
        });
        await p.waitForTimeout(300);
        await p.screenshot({ path: 'checks/full1440.png', fullPage: true });

        // Verify no top sticky header on index.html
        assert.equal(await p.locator('header').count(), 0, 'index.html should have no top header');
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.waitForTimeout(150);
        await p.screenshot({ path: 'checks/view_hero_top.png' });

        await p.locator('.overview-top').evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await p.screenshot({ path: 'checks/view_overview.png' });

        await p.locator('#method').scrollIntoViewIfNeeded();
        await p.waitForTimeout(150);
        await p.screenshot({ path: 'checks/view_method.png' });

        await p.locator('#device-combinations h3').evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await p.screenshot({ path: 'checks/view_devices.png' });

        // Capture focused section screenshots for visual inspection
        await p.locator('#wearable-stage').scrollIntoViewIfNeeded();
        await p.waitForTimeout(300);
        const sensorBtns = p.locator('#wearable-stage .wear-label');
        const sensorCount = await sensorBtns.count();
        assert.equal(sensorCount, 6, `Expected 6 wearable sensor buttons, got ${sensorCount}`);
        await p.locator('#wearable-stage').screenshot({ path: 'checks/section_dataset_3d.png' });
        await sensorBtns.nth(1).click(); // Click 2 Right Watch
        await p.waitForTimeout(200);
        assert(await p.locator('#wear-preview').evaluate(d => d.open), 'Preview dialog should open');
        await p.screenshot({ path: 'checks/section_dataset_3d_dialog.png' });
        await p.locator('#wear-preview .wear-close').click();
        await p.waitForTimeout(150);

        await p.locator('#results').scrollIntoViewIfNeeded();
        await p.waitForTimeout(200);
        await p.locator('#results').screenshot({ path: 'checks/section_results.png' });

        await p.locator('#supplementary').scrollIntoViewIfNeeded();
        await p.waitForTimeout(200);
        await p.locator('#supplementary').screenshot({ path: 'checks/section_supp.png' });
      }

      if (width === 390) {
        await p.evaluate(() => {
          document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
          return Promise.all([...document.images].filter(i => !i.closest('details:not([open])')).map(i => i.decode().catch(() => {})));
        });
        await p.waitForTimeout(250);
        await p.screenshot({ path: 'checks/full390.png', fullPage: true });
      }

      // Interactive checks across all viewports
      // Dataset rooms (no lab.html link inside #dataset!)
      const datasetLabLinks = await p.locator('#dataset a[href*="lab.html"]').count();
      assert.equal(datasetLabLinks, 0, 'Dataset must have zero links to lab.html');

      await click('#rooms button:nth-child(2)');
      assert.match(await txt('#room-title'), /study|dining/i);
      await click('#rooms button:nth-child(3)');
      assert.match(await txt('#room-title'), /dining|study/i);
      await click('#tracks button:nth-child(2)');

      // Method: clean Fig. 7 only (no stage toggles, no NMS, no Figs. 5-6)
      assert.equal(await p.locator('#method img').count(), 1, 'Method should display only Fig. 7');
      assert.equal(await p.locator('#method details').count(), 0, 'Method should have no collapsible details');

      // Results TAL threshold + Params
      await p.locator('#threshold').press('End');
      const scoreText = await txt('#scores');
      assert(scoreText.includes('35.13') && scoreText.includes('78.38M'), 'Scores must include 35.13 and 78.38M Params');

      // Results Fig. 11 scene switcher (uncollapsed)
      await click('#scenes button:nth-child(2)');
      await click('#scenes button:nth-child(3)');

      // Results Action Summarization E.1
      await click('#answers button:nth-child(2)');
      assert((await txt('#answer')).includes('other actions'));
      await click('#answers button:nth-child(3)');

      // Results Device combinations: tactile presets, sensor toggles, 21-bar chart & not-reported guard
      assert.match(await txt('#score'), /65\.81/);
      if (width !== 1440) await p.locator('.device-lab').screenshot({ path: `checks/device_${width}.png` });
      assert.equal(await p.locator('#device-overlay g').count(), 6);
      assert.equal(await p.locator('#sensor-pills button').count(), 7);
      assert.equal(await p.locator('#case-bars button').count(), 21);
      assert(await p.locator('#device-canvas').evaluate(c =>
        c.width >= c.clientWidth * 1.9 && c.getContext('2d').getImageData(c.width/2, c.height*.4, 1, 1).data[3] > 0));
      assert(await p.locator('#device-overlay text').evaluateAll(labels => labels.every(t => getComputedStyle(t).stroke === 'none')));
      const groups = p.locator('.case-groups span');
      assert.deepEqual(await groups.allTextContents(), ['1 device', '2', '3', '4', '5–7']);
      assert(await groups.evaluateAll(labels => labels.every(e => e.scrollWidth <= e.clientWidth)));
      assert.deepEqual(await groups.evaluateAll(labels => labels.map(e => getComputedStyle(e).gridColumnStart)),
        ['span 7', 'span 5', 'span 4', 'span 2', 'span 3']);
      for (const id of [1, 9, 14, 17, 21]) {
        await click(`#device-presets button[data-case="${id}"]`);
        assert.equal(await p.locator('#case-bars [aria-pressed=true]').getAttribute('data-case'), String(id));
      }
      for (const entry of await p.evaluate(() => paper['fig-15'])) {
        await click(`#case-bars button[data-case="${entry.case}"]`);
        assert.equal(await txt('#score'), entry['mAP@avg']);
        for (const selector of ['.device-stage', '#sensor-pills']) {
          const enabled = await p.locator(selector + ' [aria-pressed=true]').evaluateAll(nodes => nodes.map(n => n.dataset.toggle));
          assert.deepEqual(enabled.sort(), entry.devices.split('|').sort());
        }
      }
      for (const pin of await p.locator('#device-overlay g').all()) {
        const pill = p.locator(`#sensor-pills [data-toggle="${await pin.getAttribute('data-toggle')}"]`);
        await pin.locator('.pin').click();
        assert.equal(await pill.getAttribute('aria-pressed'), 'false');
        await pin.press('Space');
        assert.equal(await pill.getAttribute('aria-pressed'), 'true');
      }
      await click('.wifi-badge');
      assert.equal(await txt('#score'), '75.43');
      await click('#sensor-pills [data-toggle="wifi"]');
      assert.equal(await p.locator('.wifi-badge').getAttribute('aria-pressed'), 'true');
      assert.equal(await txt('#score'), '78.74');
      // Toggle off two sensors to test an unreported subset -> must show "Not reported in Fig. 15"
      await click('#sensor-pills button[data-toggle="right_wrist_watch"]');
      await click('#sensor-pills button[data-toggle="glasses"]');
      assert.equal(await txt('#case-delta'), 'Not reported in Fig. 15');
      await click('#device-reset');
      assert.match(await txt('#score'), /78\.74/);

      // Supplementary Exp 01 timing + Exp 02 10x10 matrix
      await p.locator('#lag').evaluate(el => { el.value = '1000'; el.dispatchEvent(new Event('input')); });
      await click('#reset-time');
      assert.equal(await p.locator('#lag').inputValue(), '750');
      await click('#choices button:last-child');
      assert.equal((await txt('#wins')).trim(), '100');

      // Open all details & verify all images decode cleanly
      await p.evaluate(() => {
        document.querySelectorAll('details').forEach(d => { d.open = true; });
        document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
      });
      await p.evaluate(() => Promise.all([...document.images].map(i => i.decode())));

      // Citation BibTeX
      await click('#copy-bib');
      assert.match(await p.evaluate(() => window.citation || ''), /3749521/);

      // Zero horizontal overflow
      const scrollW = await p.evaluate(() => document.documentElement.scrollWidth);
      console.log(`index.html @ ${width}px: scrollWidth=${scrollW}, errors=${errors.length}`);
      assert.equal(scrollW, width, `Horizontal overflow at ${width}px: scrollWidth=${scrollW}`);
      assert.deepEqual(errors, []);
      await p.close();
    }

    // 2. Interactive Lab: lab.html across 1440 & 390 px (3 tabs only)
    for (const width of [1440, 390]) {
      const p = await b.newPage({ viewport: { width, height: 940 } });
      const errors = [];
      p.on('pageerror', e => errors.push('pageerror: ' + e.message));
      p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
      p.on('requestfailed', r => errors.push('req: ' + r.url()));
      await p.goto(pathToFileURL(path.resolve('site/lab.html')).href + '#explorer', { waitUntil: 'load' });
      await p.waitForTimeout(400);
      assert.equal(await p.locator('header nav a').count(), 3, 'Interactive Lab must have exactly 3 nav tabs');
      assert(await p.evaluate(() => getComputedStyle(document.querySelector('header')).position === 'sticky'
        && getComputedStyle(document.scrollingElement).scrollPaddingTop === getComputedStyle(document.documentElement).getPropertyValue('--nav').trim()));
      if (width === 1440) await p.screenshot({ path: 'checks/lab_explorer1440.png' });
      await p.locator('header nav a[href="#coverage"]').click();
      await p.waitForTimeout(250);
      if (width === 1440) await p.screenshot({ path: 'checks/lab_coverage1440.png' });
      await p.locator('header nav a[href="#sensors"]').click();
      await p.waitForTimeout(250);
      if (width === 1440) await p.screenshot({ path: 'checks/lab_sensors1440.png' });
      const scrollW = await p.evaluate(() => document.documentElement.scrollWidth);
      console.log(`lab.html @ ${width}px: scrollWidth=${scrollW}, errors=${errors.length}`);
      assert.equal(scrollW, width, `lab.html overflow at ${width}px: ${scrollW}`);
      assert.deepEqual(errors, []);
      await p.close();
    }

    // 3. Reproducibility notes: research/notes.html
    {
      const p = await b.newPage({ viewport: { width: 1440, height: 940 } });
      const errors = [];
      p.on('pageerror', e => errors.push('pageerror: ' + e.message));
      p.on('requestfailed', r => errors.push('req: ' + r.url()));
      await p.goto(pathToFileURL(path.resolve('site/research/notes.html')).href, { waitUntil: 'load' });
      for (const href of await p.locator('a[href]').evaluateAll(links => links.map(a => a.href))) {
        const url = new URL(href);
        if (url.protocol !== 'file:') continue;
        const file = fileURLToPath(url);
        assert(existsSync(file), 'Missing local file ' + href);
        if (url.hash) assert(readFileSync(file, 'utf8').includes(`id="${url.hash.slice(1)}"`), 'Missing target ' + href);
      }
      const scrollW = await p.evaluate(() => document.documentElement.scrollWidth);
      console.log(`notes.html @ 1440px: scrollWidth=${scrollW}, errors=${errors.length}`);
      assert.equal(scrollW, 1440);
      assert.deepEqual(errors, []);
      await p.close();
    }

    console.log('ALL SITE CHECKS PASSED!');
  } finally {
    await b.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
