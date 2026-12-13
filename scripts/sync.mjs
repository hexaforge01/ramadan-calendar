import { boardFallback } from './board.mjs';
import { chromium } from 'playwright';
import { mkdir, writeFile, rename } from 'node:fs/promises';

const source = 'https://islom.uz/taqvim/hijriy/9';
const cities = {
  Tashkent: 'Тошкент', Samarkand: 'Самарқанд', Bukhara: 'Бухоро', Andijan: 'Андижон',
  Fergana: 'Фарғона', Namangan: 'Наманган', Nukus: 'Нукус', Khiva: 'Хива',
  Jizzakh: 'Жиззах', Navoi: 'Навоий', Termez: 'Термиз', Urgench: 'Урганч',
};
const months = 'январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'.split(' ');
const weekdays = 'якшанба душанба сешанба чоршанба пайшанба жума шанба'.split(' ');
const dayMilliseconds = 86_400_000;
const table = '.taqvim-table--desktop';
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ timezoneId: 'Asia/Tashkent', locale: 'uz-Cyrl-UZ' });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const needed = ['islom.uz', 'www.islom.uz', 'new.islom.uz'].includes(url.hostname);
    if (!needed || ['image', 'media', 'font'].includes(route.request().resourceType())) return route.abort();
    return route.continue();
  });

  async function readSeason(clock) {
    const page = await context.newPage();
    try {
      // Islom.uz displays Ramadan in the Hijri year of the browser's clock.
      await page.clock.setFixedTime(clock);
      page.on('response', r => {
        const u = new URL(r.url());
        if (r.status() >= 400 || u.pathname === '/api/v1/regions') console.log('Source HTTP', r.status(), u.origin + u.pathname);
      });
      page.on('pageerror', e => console.warn('Source rendering:', e.message));
      page.on('requestfailed', req => {
        const u = new URL(req.url());
        if (['document','script','fetch'].includes(req.resourceType()) && u.hostname.endsWith('islom.uz')) console.warn('Source request:', u.hostname + u.pathname, req.failure()?.errorText);
      });
      const response = await page.goto(source, { waitUntil: 'domcontentloaded', timeout: 60000 });
      console.log('Timetable page', response?.status(), await page.title());
      if (!response?.ok()) throw Error('Islom.uz returned HTTP ' + response?.status());
      const title = page.locator('.taqvim-table-title');
      const rows = page.locator(table + ' tbody tr');
      try { await rows.first().waitFor({ state: 'attached', timeout: 45000 }); }
      catch (error) {
        console.warn('Source page:', (await page.locator('body').innerText()).slice(0, 420));
        throw error;
      }
      const heading = await title.innerText();
      const year = Number(heading.match(/Ҳижрий\s+(\d{4})/i)?.[1]);
      if (!/Рамазон/i.test(heading) || !year) throw Error('Unexpected Ramadan heading: ' + heading);
      const headers = await page.locator(table + ' th').allTextContents();
      const dawn = headers.findIndex(h => h.includes('Саҳарлик тугаши'));
      const sunset = headers.findIndex(h => h.includes('Ифторлик'));
      if (dawn < 0 || sunset < 0) throw Error('Fasting columns are missing');
      const result = { year, days: [] };
      for (const [city, name] of Object.entries(cities)) {
        const selector = page.locator('.taqvim-city-btn');
        if ((await selector.innerText()).trim() !== name) {
          await selector.click();
          await page.locator('.taqvim-city-list').getByRole('button', { name, exact: true }).click();
        }
        await page.waitForFunction(n => document.querySelector('.taqvim-table-title')?.textContent.startsWith(n + ' '), name);
        const values = await rows.evaluateAll(list => list.map(row => [...row.cells].map(c => c.textContent.trim())));
        if (![29, 30].includes(values.length)) throw Error('Unexpected month length in ' + city);
        let first;
        values.forEach((row, i) => {
          const [d, m] = row[1].toLowerCase().split(/\s+/);
          const month = months.indexOf(m);
          const weekday = weekdays.indexOf(row[2].toLowerCase());
          if (!i) {
            // The printed local weekday disambiguates the Gregorian year near the source clock.
            const ref = clock.getUTCFullYear();
            const candidates = [ref-1, ref, ref+1].map(y => new Date(Date.UTC(y,month,Number(d))));
            first = candidates.find(date => date.getUTCDay() === weekday);
          }
          if (!first || month < 0) throw Error('Unrecognized source date: ' + row.slice(0,3));
          const date = new Date(first.getTime() + i*dayMilliseconds);
          const iso = date.toISOString().slice(0, 10);
          if (date.getUTCDay() !== weekday || date.getUTCDate() !== Number(d) || date.getUTCMonth() !== month || Number(row[0]) !== i+1)
            throw Error('Nonconsecutive source date: ' + row.slice(0,3));
          if (!/^(0[0-9]):[0-5]\d$/.test(row[dawn]) || !/^(1[4-9]|2[01]):[0-5]\d$/.test(row[sunset])) throw Error('Invalid source times: ' + iso);
          result.days[i] ??= { date: iso, times: {} };
          if (result.days[i].date !== iso) throw Error('Cities disagree on Ramadan dates');
          result.days[i].times[city] = [row[dawn], row[sunset]];
        });
      }
      console.log('Read Ramadan', year, result.days.length, 'days from', result.days[0].date, 'across', Object.keys(cities).length, 'cities.');
      return result;
    } finally { await page.close(); }
  }

  let snapshot;
  try {
    const current = await readSeason(new Date());
    const following = await readSeason(new Date(Date.parse(current.days[0].date + 'T12:00:00Z') + 355 * dayMilliseconds));
    const gap = (Date.parse(following.days[0].date) - Date.parse(current.days[0].date))/dayMilliseconds;
    if (following.year !== current.year + 1 || gap < 353 || gap > 356) throw Error('Unexpected interval between seasons');
    snapshot = { version: 1, source, checkedAt: new Date().toISOString(), cities: Object.keys(cities), seasons: [current, following] };
  } catch (error) {
    console.warn('Full table unavailable:', error.message);
    snapshot = await boardFallback(browser);
  }
  await mkdir('data', { recursive: true });
  await writeFile('data/calendar.tmp', JSON.stringify(snapshot) + '\n');
  await rename('data/calendar.tmp', 'data/calendar.json');
} finally { await browser.close(); }
