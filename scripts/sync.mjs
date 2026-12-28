import { boardFallback } from './board.mjs';
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const source = 'https://islom.uz/taqvim/hijriy/9';
const cities = {
  Tashkent: 'Тошкент', Samarkand: 'Самарқанд', Bukhara: 'Бухоро', Andijan: 'Андижон',
  Fergana: 'Фарғона', Namangan: 'Наманган', Nukus: 'Нукус', Khiva: 'Хива',
  Jizzakh: 'Жиззах', Navoi: 'Навоий', Termez: 'Термиз', Urgench: 'Урганч',
};
// Verified against https://new.islom.uz/api/v1/regions on 2026-12-28.
// The region directory and the prayer-time ranges can be unavailable independently.
const savedRegionIds = {
  Tashkent: 27, Samarkand: 18, Bukhara: 4, Andijan: 1, Fergana: 37, Namangan: 15,
  Nukus: 16, Khiva: 21, Jizzakh: 9, Navoi: 14, Termez: 74, Urgench: 78,
};
const months = 'январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'.split(' ');
const weekdays = 'якшанба душанба сешанба чоршанба пайшанба жума шанба'.split(' ');
const dayMilliseconds = 86_400_000;
const table = '.taqvim-table--desktop';

async function islom(path) {
  for (let attempt = 1; ; attempt++) {
    let response;
    try {
      response = await fetch('https://new.islom.uz/api/v1/' + path, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) {
        const error = Error('Islom.uz HTTP ' + response.status + ' for ' + path);
        error.status = response.status;
        throw error;
      }
      return await response.json();
    } catch (error) {
      if (attempt >= 3 || (response && response.status < 500)) throw error;
      console.warn('Retrying Islom.uz request:', path, error.message);
      await delay(2000 * attempt);
    }
  }
}

async function savedDates() {
  // Preserve the date ranges only. Every time must still come from a fresh API response.
  const saved = JSON.parse(await readFile('data/calendar.json', 'utf8'));
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent' }).format(new Date());
  const seasons = saved.seasons.map(({ year, days }) => {
    if (!Number.isInteger(year) || ![29, 30].includes(days.length) ||
        !days.every(({ date }, i) => /^\d{4}-\d\d-\d\d$/.test(date) &&
          Date.parse(date) === Date.parse(days[0].date) + i * dayMilliseconds))
      throw Error('Invalid saved Ramadan dates');
    return { year, days: days.map(({ date }) => ({ date, times: {} })) };
  });
  if (!seasons.some(s => s.days.at(-1).date >= today)) throw Error('Saved Ramadan dates have expired');
  return { datesCheckedAt: saved.datesCheckedAt ?? saved.checkedAt, seasons };
}

// These are the same region IDs and date ranges the Islom.uz timetable uses.
// Reading each response directly avoids racing the city selector and its previous rows.
async function fillFastingTimes(seasons) {
  let regions;
  try {
    regions = await islom('regions');
    if (!Array.isArray(regions)) throw Error('Invalid region list');
  } catch (error) {
    if (!error.status && !['TimeoutError', 'TypeError'].includes(error.name)) throw error;
    console.warn('Using previously verified Islom.uz region IDs:', error.message);
  }
  const used = new Set();
  for (const [city, name] of Object.entries(cities)) {
    const matches = regions?.filter(r => r.country === 'UZ' && r.name === name && r.status === 1);
    const id = matches ? matches[0]?.id : savedRegionIds[city];
    if ((matches && matches.length !== 1) || !Number.isInteger(id) || used.has(id))
      throw Error('Missing or ambiguous Islom.uz region for ' + city);
    used.add(id);
    for (const { days } of seasons) {
      const params = new URLSearchParams({ from: days[0].date, to: days.at(-1).date, region_id: id });
      const { success, data } = await islom('prayer-times/range?' + params);
      if (!success || !Array.isArray(data) || data.length !== days.length)
        throw Error('Incomplete Islom.uz timetable for ' + city);
      days.forEach(({ date, times }, i) => {
        const { bomdod, shom } = data[i]?.times ?? {};
        if (data[i]?.date !== date || !/^0\d:[0-5]\d$/.test(bomdod) || !/^(1[4-9]|2[01]):[0-5]\d$/.test(shom))
          throw Error('Invalid Islom.uz row for ' + city + ' on ' + date);
        const printed = times[city];
        if (printed && (printed[0] !== bomdod || printed[1] !== shom))
          throw Error('Islom.uz API disagrees with the Ramadan table on ' + date);
        times[city] = [bomdod, shom];
      });
    }
  }
  console.log('Verified saharlik and iftorlik from Islom.uz for', used.size, 'cities.');
}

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
      if (!heading.startsWith(cities.Tashkent + ' ')) throw Error('Expected the Tashkent timetable');
      const days = [];
      const values = await rows.evaluateAll(list => list.map(row => [...row.cells].map(c => c.textContent.trim())));
      if (![29, 30].includes(values.length)) throw Error('Unexpected Ramadan month length');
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
        days.push({ date: iso, times: { Tashkent: [row[dawn], row[sunset]] } });
      });
      console.log('Read Ramadan', year, days.length, 'days from', days[0].date);
      return { year, days };
    } finally { await page.close(); }
  }

  let calendar;
  try {
    const current = await readSeason(new Date());
    const following = await readSeason(new Date(Date.parse(current.days[0].date + 'T12:00:00Z') + 355 * dayMilliseconds));
    const gap = (Date.parse(following.days[0].date) - Date.parse(current.days[0].date))/dayMilliseconds;
    if (following.year !== current.year + 1 || gap < 353 || gap > 356) throw Error('Unexpected interval between seasons');
    calendar = { seasons: [current, following] };
  } catch (error) {
    console.warn('Full table unavailable:', error.message);
    try {
      calendar = await boardFallback(browser);
    } catch (dateError) {
      console.warn('Keeping verified Ramadan dates:', dateError.message);
      calendar = await savedDates();
    }
  }
  try {
    await fillFastingTimes(calendar.seasons);
  } catch (error) {
    // An inaccessible runner may retain a recent complete snapshot, but must never
    // record a successful check or republish old times with a new timestamp.
    if (error.status !== 403 || !process.env.GITHUB_ACTIONS) throw error;
    const prior = JSON.parse(await readFile('data/calendar.json', 'utf8'));
    const age = Date.now() - Date.parse(prior.checkedAt);
    if (!(age >= 0 && age < 2 * dayMilliseconds) || prior.source !== source ||
        prior.seasons.some(s => s.days.some(d => d.calculated || d.boardTashkent))) throw error;
    await savedDates();
    console.warn('::warning::Islom.uz declined the runner request. No refresh published. Last verification: ' + prior.checkedAt);
    calendar = null;
  }
  if (calendar) {
    const snapshot = { version: 1, source, checkedAt: new Date().toISOString(), cities: Object.keys(cities), ...calendar };
    await mkdir('data', { recursive: true });
    await writeFile('data/calendar.tmp', JSON.stringify(snapshot) + '\n');
    await rename('data/calendar.tmp', 'data/calendar.json');
  }
} finally { await browser.close(); }
