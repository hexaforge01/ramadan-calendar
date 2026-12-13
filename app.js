import { cityLabel, initialLanguage, locales, translate, uzbekDate } from './languages.js?v=lang1';

let language = initialLanguage(saved('hilal-language'), navigator.languages || [navigator.language]);
const t = (key, values) => translate(language, key, values);
const $ = id => document.getElementById(id);
const DAY = 86_400_000;
const snapshotURL = 'https://raw.githubusercontent.com/hexaforge01/ramadan-calendar/main/data/calendar.json';
const zone = 'Asia/Tashkent';
const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
function dateLabel(iso, options) {
  if (language === 'uz') return uzbekDate(iso, options);
  return new Intl.DateTimeFormat(locales[language], { timeZone: zone, ...options }).format(new Date(iso + 'T12:00:00+05:00'));
}
const instant = (iso, clock = '00:00') => Date.parse(iso + 'T' + clock + ':00+05:00');
const isoUTC = date => date.toISOString().slice(0, 10);
const displayLong = { weekday: 'long', day: 'numeric', month: 'long' };
const displayShort = { day: 'numeric', month: 'short', year: 'numeric' };
function saved(key) { try { return localStorage.getItem(key); } catch { return null; } }
function save(key, val) { try { localStorage.setItem(key, val); } catch { /* Private browsing can disable storage. */ } }

let data, season, selected, visibleMonth, today, heroState = '', manualDua = false;
let city = saved('hilal-city') || 'Tashkent';
let view = saved('hilal-view') === 'list' ? 'list' : 'grid';
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let themeChoice = saved('hilal-theme');
function applyTheme() {
  const night = themeChoice === 'night' || (themeChoice !== 'day' && systemTheme.matches);
  document.documentElement.dataset.theme = night ? 'night' : 'day';
  $('theme').setAttribute('aria-checked', String(night));
  $('theme').title = t(night ? 'switchDay' : 'switchNight');
  document.querySelector('meta[name=theme-color]').content = night ? '#081815' : '#f3f5ec';
}
$('theme').onclick = () => {
  themeChoice = document.documentElement.dataset.theme === 'night' ? 'day' : 'night';
  save('hilal-theme', themeChoice);
  applyTheme();
};
systemTheme.addEventListener('change', applyTheme);
window.addEventListener('storage', event => {
  if (event.key === 'hilal-theme' || event.key === null) {
    themeChoice = saved('hilal-theme');
    applyTheme();
  }
});
applyTheme();
function setText(id, value) {
  const el = $(id);
  if (el.textContent !== value) el.textContent = value;
}
function selectDate(iso) {
  selected = iso;
  visibleMonth = iso.slice(0, 7);
  renderCalendar();
  renderTimes();
}
function focusedDate() {
  return document.querySelector((view === 'list' ? '#schedule-list' : '#grid') + ' [aria-pressed="true"]');
}
function syncView() {
  $('month-grid').hidden = view !== 'grid';
  $('month-list').hidden = view !== 'list';
  $('grid-view').setAttribute('aria-pressed', String(view === 'grid'));
  $('list-view').setAttribute('aria-pressed', String(view === 'list'));
}
for (const option of ['grid', 'list']) {
  $(option + '-view').onclick = () => {
    view = option;
    save('hilal-view', view);
    syncView();
    if (view === 'list') focusedDate()?.scrollIntoView({ block: 'nearest', container: 'nearest' });
  };
}
syncView();
function configureDate(button, row, index) {
  button.type = 'button';
  button.dataset.date = row.date;
  button.tabIndex = row.date === selected ? 0 : -1;
  button.setAttribute('aria-pressed', String(row.date === selected));
  button.setAttribute('aria-label', dateLabel(row.date, displayLong) + ', ' + t('ramadanDay', { n: index + 1 }));
  if (row.date === today) button.setAttribute('aria-current', 'date');
}
for (const group of [$('grid'), $('schedule-list')]) {
  group.addEventListener('click', event => {
    const button = event.target.closest('[data-date]');
    if (button) {
      selectDate(button.dataset.date);
      focusedDate().focus({ preventScroll: true });
    }
  });
  group.addEventListener('keydown', event => {
    if (!event.target.dataset.date || event.altKey || event.ctrlKey || event.metaKey) return;
    const index = season.days.findIndex(row => row.date === event.target.dataset.date);
    const stride = group === $('grid') ? 7 : 1;
    const positions = {
      ArrowLeft: index - 1, ArrowRight: index + 1, ArrowUp: index - stride,
      ArrowDown: index + stride, Home: 0, End: season.days.length - 1
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    const target = Math.min(season.days.length - 1, Math.max(0, positions[event.key]));
    selectDate(season.days[target].date);
    focusedDate().focus();
  });
}
function renderCalendar() {
  const dates = season.days.map(row => row.date);
  const first = new Date(visibleMonth + '-01T12:00:00Z');
  const offset = (first.getUTCDay() + 6) % 7;
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Math.ceil((lastDay + offset) / 7) * 7;
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < cells; i++) {
    const date = new Date(+first + (i - offset)*DAY);
    const iso = isoUTC(date);
    const inside = iso.startsWith(visibleMonth);
    const dayIndex = inside ? dates.indexOf(iso) : -1;
    const item = document.createElement(dayIndex >= 0 ? 'button' : 'span');
    item.textContent = date.getUTCDate();
    if (dayIndex >= 0) {
      configureDate(item, season.days[dayIndex], dayIndex);
    } else item.className = inside ? 'regular' : 'outside';
    fragment.append(item);
  }
  $('grid').replaceChildren(fragment);
  const list = document.createDocumentFragment();
  season.days.forEach((row, index) => {
    if (!row.date.startsWith(visibleMonth)) return;
    const button = document.createElement('button');
    configureDate(button, row, index);
    const [dawn, dusk] = row.times[city];
    button.setAttribute('aria-label', button.getAttribute('aria-label') + ', ' + t('sahar') + ' ' + dawn + ', ' + t('iftar') + ' ' + dusk);
    for (const value of [dateLabel(row.date, { weekday: 'short', day: 'numeric', month: 'short' }), dawn, dusk]) {
      const cell = document.createElement('span');
      cell.textContent = value;
      button.append(cell);
    }
    list.append(button);
  });
  $('schedule-list').replaceChildren(list);
  setText('month', dateLabel(visibleMonth + '-01', { month: 'long', year: 'numeric' }));
  $('prev').disabled = visibleMonth <= dates[0].slice(0, 7);
  $('next').disabled = visibleMonth >= dates.at(-1).slice(0, 7);
  $('today').hidden = selected === today || !dates.includes(today);
}
function changeMonth(direction) {
  const month = new Date(visibleMonth + '-01T12:00:00Z');
  month.setUTCMonth(month.getUTCMonth() + direction);
  const key = isoUTC(month).slice(0,7);
  const first = season.days.find(row => row.date.startsWith(key));
  if (first) selectDate(first.date);
}
function renderTimes() {
  const index = season.days.findIndex(row => row.date === selected);
  const [dawn, dusk] = season.days[index].times[city];
  setText('day-tag', t('dayTag', { n: String(index+1).padStart(2, '0') }));
  const row = season.days[index];
  const official = row.boardTashkent && city === 'Tashkent';
  const link = $('timing-source');
  link.href = official ? 'https://muslim.uz/uz' : row.calculated ? 'https://aladhan.com/calculation-methods' : 'https://islom.uz/taqvim/hijriy/9';
  link.querySelector('span').textContent = t(official ? 'sourceBoard' : row.calculated ? 'sourceCalc' : 'sourceIslom');
  setText('sahar', dawn);
  setText('iftar', dusk);
  setText('selected-date', dateLabel(selected, displayLong) + ' · ' + cityLabel(language, city));
}
function rebuild(now, changed = false) {
  const lastToday = today;
  today = localDay.format(now);
  const active = data.seasons.find(s => s.days.at(-1).date >= today);
  if (!active) {
    season = null;
    showCalendarError('stale');
    document.querySelector('.countdown').hidden = true;
    document.querySelector('.dashboard').hidden = true;
    return;
  }
  $('load-error').hidden = true;
  document.querySelector('.dashboard').hidden = false;
  const sameSeason = active.year === season?.year;
  season = active;
  if (changed || today !== lastToday || !sameSeason) {
    const keep = sameSeason && active.days.some(r => r.date === selected) && (today === lastToday || (selected !== lastToday && selected !== today && lastToday >= active.days[0].date));
    selectDate(keep ? selected : (today >= active.days[0].date ? today : active.days[0].date));
    heroState = '';
    if (today !== lastToday) manualDua = false;
  }
}
function tick() {
  if (!data) return;
  const now = new Date();
  if (today !== localDay.format(now)) rebuild(now);
  if (!season) return;
  const first = season.days[0].date;
  const index = season.days.findIndex(row => row.date === today);
  let target = instant(first), state = 'before';
  if (index >= 0) {
    const [dawn, dusk] = season.days[index].times[city];
    if (+now < instant(today, dawn)) {
      state = 'dawn'; target = instant(today, dawn);
    } else if (+now < instant(today, dusk)) {
      state = 'dusk'; target = instant(today, dusk);
    } else if (season.days[index+1]) {
      const next = season.days[index+1];
      state = 'night'; target = instant(next.date, next.times[city][0]);
    } else state = 'complete';
  }
  const key = [language, season.year, city, today, state].join('/');
  if (key !== heroState) {
    heroState = key;
    $('hero-title').innerHTML = t(state + 'Title');
    setText('hero-sub', t(state + 'Sub', { city: cityLabel(language, city) }));
    setText('season-tag', t('season', { year: season.year }));
    const info = index >= 0
      ? t('ramadanDay', { n: index + 1 }) + ' · ' + dateLabel(today, displayLong)
      : t('firstFast') + ' · ' + dateLabel(first, { ...displayLong, year: 'numeric' });
    setText('hero-date', info);
    document.querySelector('.countdown').hidden = state === 'complete';
    if (index >= 0 && !manualDua) {
      $('dawn-dua').open = state === 'dawn' || state === 'night';
      $('dusk-dua').open = !($('dawn-dua').open);
    }
  }
  const time = Math.max(0, Math.ceil((target - now) / 1000));
  const units = [Math.floor(time/86400),Math.floor(time/3600)%24,Math.floor(time/60)%60,time%60];
  ['days','hours','minutes','seconds'].forEach((id,i) => setText(id,String(units[i]).padStart(2,'0')));
}
function acceptSnapshot(value) {
  if (value?.version !== 1 || !Array.isArray(value.cities) || !value.cities.includes('Tashkent') || !value.seasons?.length || !Number.isFinite(Date.parse(value.checkedAt))) return false;
  if (!value.seasons.every(s => Number.isInteger(s.year) && [29,30].includes(s.days?.length) && s.days.every((d,i) => /^\d{4}-\d\d-\d\d$/.test(d.date) && (!i || instant(d.date) === instant(s.days[i-1].date)+DAY) && value.cities.every(c => Array.isArray(d.times?.[c]) && d.times[c].length === 2 && d.times[c].every(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)))))) return false;
  if (data && Date.parse(value.checkedAt) <= Date.parse(data.checkedAt)) return true;
  data = value;
  if (!data.cities.includes(city)) city = 'Tashkent';
  renderCityOptions();
  rebuild(new Date(),true);
  tick();
  renderSourceNote();
  return true;
}
async function readSnapshot(url) {
  const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw Error('Timetable response ' + response.status);
  const value = await response.json();
  if (!acceptSnapshot(value)) throw Error('Invalid timetable');
  save('hilal-calendar-v1', JSON.stringify(data));
}
let refreshing = false;
async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    // The scheduled refresh commits to main. GitHub Pages may still have an older build.
    await readSnapshot(snapshotURL);
  } catch {
    try { await readSnapshot('./data/calendar.json'); } catch {
      if (!data) {
        showCalendarError('failed');
      }
    }
  } finally { refreshing = false; }
}
$('city').addEventListener('change', e => {
  city = e.target.value;
  save('hilal-city', city);
  if (season) { renderCalendar(); renderTimes(); tick(); }
});
$('prev').onclick = () => changeMonth(-1);
$('next').onclick = () => changeMonth(1);
$('today').onclick = () => selectDate(today);
document.querySelectorAll('summary').forEach(s => s.addEventListener('click',() => { manualDua = true; }));
for (const button of document.querySelectorAll('[data-dua]')) {
  const details = $(button.dataset.dua);
  details.addEventListener('toggle', () => button.setAttribute('aria-expanded', String(details.open)));
  button.onclick = () => {
    manualDua = true;
    details.open = !details.open;
    if (details.open) details.querySelector('summary').focus();
  };
}
for (const button of document.querySelectorAll('.copy-dua')) {
  let reset;
  button.onclick = async () => {
    const content = [...button.parentElement.querySelectorAll('p')].map(p => p.textContent).join('\n\n');
    let copied = false;
    try {
      await navigator.clipboard.writeText(content);
      copied = true;
    } catch {
      const field = document.createElement('textarea');
      field.value = content;
      field.className = 'sr-only';
      document.body.append(field);
      field.select();
      try { copied = document.execCommand('copy'); } catch {}
      field.remove();
      button.focus({ preventScroll: true });
    }
    const label = button.querySelector('span');
    label.textContent = t(copied ? 'copied' : 'copyFailed');
    setText('feedback', copied ? button.closest('details').querySelector('summary').textContent.trim() + ' · ' + t('copied') : t('copyHint'));
    clearTimeout(reset);
    reset = setTimeout(() => { label.textContent = t('copy'); }, 2200);
  };
}
const focusDialog = $('focus-dialog');
const focusToggle = $('focus-toggle');
const hero = $('overview');
let jumpOnClose = false;
function focusMode(open) {
  focusToggle.setAttribute('aria-expanded', String(open));
  focusToggle.querySelector('use').setAttribute('href', open ? '#collapse' : '#expand');
  focusToggle.querySelector('span').textContent = t(open ? 'exitFocus' : 'focus');
  document.body.classList.toggle('timer-open', open);
}
focusToggle.onclick = () => {
  if (focusDialog.open) { focusDialog.close(); return; }
  focusDialog.append(hero);
  focusMode(true);
  focusDialog.showModal();
  focusToggle.focus();
};
function visitCalendar() {
  if (season) {
    const day = season.days.find(row => row.date === today) || season.days[0];
    selectDate(day.date);
  }
  location.hash = 'calendar';
  $('calendar').scrollIntoView({ block: 'start' });
  focusedDate()?.focus({ preventScroll: true });
}
focusDialog.addEventListener('close', () => {
  $('hero-host').append(hero);
  focusMode(false);
  if (jumpOnClose) { jumpOnClose = false; visitCalendar(); }
  else focusToggle.focus({ preventScroll: true });
});
$('jump-to-day').onclick = event => {
  event.preventDefault();
  if (focusDialog.open) { jumpOnClose = true; focusDialog.close(); }
  else visitCalendar();
};
function navState() {
  const target = location.hash || '#overview';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === target) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  if (target === '#duas' && !$('dawn-dua').open && !$('dusk-dua').open) $('dawn-dua').open = true;
}
function renderCityOptions() {
  const names = data?.cities || [city];
  $('city').replaceChildren(...names.map(name => new Option(cityLabel(language, name), name, false, name === city)));
}
function renderSourceNote() {
  const date = dateLabel(localDay.format(new Date(data.checkedAt)), displayShort);
  setText('source-note', t(data.calendarSource ? 'checkedBoard' : 'checked', { date }) + ' · ' + t('moonSighting'));
}
function showCalendarError(reason) {
  const error = $('load-error');
  error.hidden = false;
  error.dataset.reason = reason;
  const link = document.createElement('a');
  link.href = 'https://islom.uz/taqvim/hijriy/9';
  link.textContent = t('openSource');
  error.replaceChildren(t(reason) + ' ', link);
  setText('hero-date', t('unavailable'));
}
function renderLanguage() {
  document.documentElement.lang = language;
  document.title = t('pageTitle');
  document.querySelector('meta[name=description]').content = t('description');
  $('language').value = language;
  setText('language-code', language.toUpperCase());
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  const weekdays = {
    en: ['Mo','Tu','We','Th','Fr','Sa','Su'],
    uz: ['Du','Se','Ch','Pa','Ju','Sh','Ya'],
    ru: ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
  };
  document.querySelectorAll('.weekday span').forEach((el, index) => { el.textContent = weekdays[language][index]; });
  setText('feedback', '');
  applyTheme();
  focusMode(focusDialog.open);
  renderCityOptions();
  if (data) renderSourceNote();
  if (season) {
    renderCalendar(); renderTimes(); tick();
  } else {
    $('hero-title').innerHTML = t('beforeTitle');
    setText('hero-sub', t('beforeSub'));
    setText('hero-date', t('loading'));
    setText('season-tag', t('seasonLabel'));
    setText('selected-date', t('selectHint'));
    setText('month', t('calendar'));
    setText('day-tag', t('monthName'));
    $('timing-source').querySelector('span').textContent = t('sourceIslom');
    if (!$('load-error').hidden) showCalendarError($('load-error').dataset.reason);
  }
}
$('language').addEventListener('change', event => {
  language = initialLanguage(event.target.value, []);
  save('hilal-language', language);
  renderLanguage();
});
renderLanguage();
window.addEventListener('hashchange',navState);
navState();
try { const cached = saved('hilal-calendar-v1'); if (cached) acceptSnapshot(JSON.parse(cached)); } catch { /* Load the published snapshot instead. */ }
readSnapshot('./data/calendar.json').catch(() => {}).finally(refresh);
setInterval(tick,1000);
setInterval(refresh,15*60*1000);
document.addEventListener('visibilitychange',() => { if (!document.hidden) {tick();refresh();} });
window.addEventListener('online',refresh);
