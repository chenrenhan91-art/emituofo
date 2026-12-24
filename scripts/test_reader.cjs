// NODE_PATH must include Playwright. Serve the repository via HTTP before running.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const host = process.argv[2] || 'http://127.0.0.1:8374/';
const engine = process.argv[3] === 'webkit' ? webkit : chromium;
const old = {
  v: 1, corpusVersion: 'cbeta-eb3e0512e76b', savedAt: 1000, onboarded: true,
  sutra: 7, chapter: 24, lastRead: { sutra: 7, verse: 800 }, totalCount: 118,
  dayLog: { '2026-09-10': { count: 6, sutra: 1 } }, fontSize: 2, showPinyin: false
};

async function check(browser) {
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}});
  const page = await ctx.newPage();
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  const click = selector => page.locator(selector).click();
  const titles = selector => page.locator(selector).allTextContents();
  const expected = ['观音心经', '北斗经'];
  await page.goto(host);
  await click('#btn-welcome');
  assert.deepEqual(await titles('#quick-reads .pill'), expected);
  assert.equal(await page.locator('.verse').count(), 0);
  assert.ok(await page.evaluate(() => !SUTRA_DATABASE.find(s => s.id === 'lotus_sutra').verses));
  await click('#home-library');
  assert.deepEqual((await titles('.library-item strong')).slice(0, 2), expected);
  assert.equal(await page.locator('.library-item').count(), 10);
  await click('#close-library');
  await click('#quick-reads [data-i="0"]');
  assert.equal(await page.textContent('.heart-heading h2'), '般若波罗蜜多心经');
  assert.match(await page.textContent('.heart-heading small'), /玄奘译/);
  const heart = (await titles('.verse-text')).join('');
  assert.equal(heart.match(/\p{Script=Han}/gu).length, 260);
  assert.match(heart, /^观自在菩萨.*菩提，莎婆诃」$/);
  assert.equal(await page.locator('.verse .verse-meaning').count(), 0);
  await click('summary:text("逐段白话注释")');
  assert.equal(await page.locator('.verse-meaning:visible').count(), 7);
  await click('[data-view="home"]');
  await click('#quick-reads [data-i="1"]');
  assert.deepEqual((await titles('#sutra-pills button')).slice(0, 2), expected);
  assert.equal(await page.textContent('#sutra-title'), '北斗经');
  assert.equal(await page.locator('#chapter-select option').count(), 6);
  assert.match(await page.textContent('#verse-0'), /尔时太上老君/);
  assert.equal(await page.locator('.verse-meaning').count(), 10);
  assert.ok(await page.evaluate(() => document.querySelector('#verse-list').getBoundingClientRect().bottom <=
    document.querySelector('.read-dock').getBoundingClientRect().top + 1));
  await page.locator('#verse-list').hover();
  await page.mouse.wheel(0, 700);
  await page.waitForFunction(() => S.positions.beidou > 0);
  await click('#btn-read-settings');
  await click('#read-start');
  assert.equal(await page.evaluate(() => S.positions.beidou), 0);
  await page.selectOption('#chapter-select', '3');
  await click('#btn-read-settings');
  await click('#tog-pinyin');
  await click('#close-settings');
  assert.equal(await page.locator('#verse-30 ruby').count(), await page.evaluate(() =>
    Array.from(currentBook().verses[30].text).filter(c => /\p{Script=Han}/u.test(c)).length));
  const glyphs = await page.evaluate(async () => {
    const faces = await document.fonts.load('18px "Lingtai Rare"', '𩲃𩵄䰢魓𩳐魒');
    return faces.length;
  });
  assert.equal(glyphs, 2);
  await click('#btn-play');
  await page.waitForFunction(() => reciter.currentTime > 0.1 && S.readingIndex === 28);
  await click('#btn-play');
  const paused = await page.evaluate(() => reciter.currentTime);
  await page.waitForTimeout(220);
  assert.equal(await page.evaluate(() => reciter.currentTime), paused);
  await click('#btn-play');
  await page.waitForFunction(t => reciter.currentTime > t + 0.1, paused);
  await click('#sutra-pills [data-i="0"]');
  assert.ok(await page.evaluate(() => !S.isReadingAll && reciter.paused && !reciter.getAttribute('src')));
  await click('#sutra-pills [data-i="1"]');
  assert.equal(await page.inputValue('#chapter-select'), '3');
  await page.reload();
  await page.waitForSelector('#verse-28');
  assert.equal(await page.inputValue('#chapter-select'), '3');
  console.log('PASS: library order, full titles, annotations, pinyin, section memory, pause and resume');

  await page.locator('#input-backup').setInputFiles({
    name: 'legacy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old))
  });
  await page.waitForFunction(() => S.totalCount === 118);
  await click('[data-view="read"]');
  await page.waitForSelector('#verse-800');
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('lingtai_v1')));
  assert.equal(restored.sutraId, 'lotus_sutra');
  assert.equal(restored.positions.lotus_sutra, 800);
  assert.equal(restored.dayLog['2026-09-10'].sutraId, 'diamond_sutra');
  assert.equal(restored.fontSize, 2);
  await page.evaluate(() => {
    const ids = SUTRA_DATABASE.filter(s => s.id !== 'beidou').map(s => s.id);
    ids.forEach((id, i) => {
      applySnapshot({v:1, sutra:i, lastRead:{sutra:i,verse:2}});
      if (currentBook().id !== id || S.positions[id] !== 2) throw Error('Legacy mapping failed for ' + id);
    });
    applySnapshot(JSON.parse(localStorage.getItem('lingtai_v1')));
  });
  await click('#btn-library');
  await click('#library-list [data-i="7"]');
  await page.waitForSelector('#verse-0');
  assert.equal(await page.locator('#chapter-select option').count(), 13);
  await click('#btn-library');
  await click('#library-list [data-i="8"]');
  await page.waitForSelector('#verse-800');
  assert.equal(await page.locator('#chapter-select option').count(), 28);
  assert.equal(await page.evaluate(() => S.totalCount), 118);
  console.log('PASS: original nine offsets, v1 backup import, chapter loading, separate book positions');

  if (engine === chromium) {
    await page.waitForFunction(() => navigator.serviceWorker.controller != null);
    await click('#btn-library');
    await click('#library-list [data-i="1"]');
    await click('#btn-read-settings');
    await click('#btn-download');
    await page.waitForFunction(() => document.querySelector('#btn-download').textContent.startsWith('已保存'), null, {timeout: 45000});
    await click('#close-settings');
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('#verse-0');
    const partial = await page.evaluate(async () => {
      const url = currentBook().verses[0].audio;
      const results = [];
      for (const range of ['bytes=0-1', 'bytes=-10', 'bytes=9999999-']) {
        const response = await fetch(url, {headers: {Range: range}});
        results.push([response.status, (await response.arrayBuffer()).byteLength]);
      }
      return results;
    });
    assert.deepEqual(partial, [[206, 2], [206, 10], [416, 0]]);
    await click('#verse-0 .verse-text');
    await page.waitForFunction(() => reciter.currentTime > 0.2);
    await click('#btn-library');
    await click('#library-list [data-i="8"]');
    await page.waitForSelector('#verse-800');
    await click('#btn-library');
    await click('#library-list [data-i="1"]');
    await click('#btn-read-settings');
    await click('#remove-download');
    await page.waitForFunction(() => document.querySelector('#btn-download').textContent.startsWith('保存'));
    await ctx.setOffline(false);
    console.log('PASS: offline restart, cached range playback, long-form reading and audio removal');
  }
  await page.goto(new URL('privacy.html', host).href);
  assert.match(await page.textContent('body'), /隐私政策/);
  await page.goto(new URL('support.html', host).href);
  assert.match(await page.textContent('body'), /常见问题/);
  assert.deepEqual(errors, []);
  console.log('PASS: support and privacy routes, no browser exceptions');
  await ctx.close();
}

(async () => {
  const browser = await engine.launch({executablePath: process.env.BROWSER_PATH});
  try { await check(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
