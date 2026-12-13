const $ = id => document.getElementById(id);
const DAY = 86_400_000;
const snapshotURL = 'https://raw.githubusercontent.com/hexaforge01/ramadan-calendar/main/data/calendar.json';
const zone = 'Asia/Tashkent';
const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
const dateLabel = (iso, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...opts }).format(new Date(iso + 'T12:00:00+05:00'));
const instant = (iso, clock = '00:00') => Date.parse(iso + 'T' + clock + ':00+05:00');
const isoUTC = date => date.toISOString().slice(0, 10);
const displayLong = { weekday: 'long', day: 'numeric', month: 'long' };
const displayShort = { day: 'numeric', month: 'short', year: 'numeric' };
function saved(key) { try { return localStorage.getItem(key); } catch { return null; } }
function save(key, val) { try { localStorage.setItem(key, val); } catch { /* Private browsing can disable storage. */ } }

let data, season, selected, visibleMonth, today, heroState = '', manualDua = false;
let city = saved('hilal-city') || 'Tashkent';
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
      item.setAttribute('aria-pressed', String(iso === selected));
      item.setAttribute('aria-label', dateLabel(iso, displayLong) + ', Ramadan day ' + (dayIndex+1));
      if (iso === today) item.setAttribute('aria-current', 'date');
      item.onclick = () => { selectDate(iso); document.querySelector('#grid [aria-pressed="true"]')?.focus({ preventScroll: true }); };
    } else item.className = inside ? 'regular' : 'outside';
    fragment.append(item);
  }
  $('grid').replaceChildren(fragment);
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
  setText('day-tag', 'Day ' + String(index+1).padStart(2, '0'));
  const row = season.days[index];
  const official = row.boardTashkent && city === 'Tashkent';
  const link = $('timing-source');
  link.href = official ? 'https://muslim.uz/uz' : row.calculated ? 'https://aladhan.com/calculation-methods' : 'https://islom.uz/taqvim/hijriy/9';
  link.querySelector('span').textContent = official ? 'Times from the Muslim Board' : row.calculated ? 'Calculated times · AlAdhan' : 'Timetable from Islom.uz';
  setText('sahar', dawn);
  setText('iftar', dusk);
  setText('selected-date', dateLabel(selected, displayLong) + ' · ' + city);
}
function rebuild(now, changed = false) {
  const lastToday = today;
  today = localDay.format(now);
  const active = data.seasons.find(s => s.days.at(-1).date >= today);
  if (!active) {
    season = null;
    $('load-error').hidden = false;
    $('load-error').innerHTML = 'A new timetable is due. <a href="https://islom.uz/taqvim/hijriy/9">View the latest on Islom.uz</a>.';
    document.querySelector('.countdown').hidden = true;
    document.querySelector('.dashboard').hidden = true;
    setText('hero-date', 'Awaiting a refreshed timetable.');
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
  let target = instant(first), state = 'before', title = 'Awaiting <em>Ramadan.</em>';
  let sub = 'Time until the first fasting day in Uzbekistan.';
  let info = 'Expected first fast · ' + dateLabel(first, { ...displayLong, year:'numeric' });
  if (index >= 0) {
    const day = season.days[index];
    const [dawn, dusk] = day.times[city];
    if (+now < instant(today, dawn)) {
      state = 'dawn'; target = instant(today,dawn); title = 'Until <em>saharlik ends.</em>';
      sub = 'Time left for the pre-dawn meal in ' + city + '.';
    } else if (+now < instant(today, dusk)) {
      state = 'dusk'; target = instant(today,dusk); title = 'Until <em>iftorlik.</em>';
      sub = 'Time until you can break today’s fast in ' + city + '.';
    } else if (season.days[index+1]) {
      state = 'night'; const next = season.days[index+1]; target = instant(next.date,next.times[city][0]);
      title = 'Until <em>next saharlik.</em>'; sub = 'Time until tomorrow’s pre-dawn meal ends in ' + city + '.';
    } else {
      state = 'complete'; title = 'Fast <em>complete.</em>'; sub = 'The final iftorlik of this Ramadan has arrived in ' + city + '.';
    }
    info = 'Ramadan day ' + (index+1) + ' · ' + dateLabel(today, displayLong);
  }
  const key = [season.year, city, today, state].join('/');
  if (key !== heroState) {
    heroState = key;
    $('hero-title').innerHTML = title;
    setText('hero-sub', sub);
    setText('season-tag', 'Ramadan ' + season.year + ' AH');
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
  $('city').replaceChildren(...data.cities.map(name => new Option(name,name,false,name === city)));
  rebuild(new Date(),true);
  tick();
  const checked = new Intl.DateTimeFormat('en-GB',{ timeZone:zone, ...displayShort }).format(new Date(data.checkedAt));
  setText('source-note',(data.calendarSource ? 'Muslim Board calendar checked ' : 'Timetable checked ') + checked + ' · Dates follow local moon sighting.');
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
        $('load-error').hidden = false;
        $('load-error').innerHTML = 'The timetable could not load. <a href="https://islom.uz/taqvim/hijriy/9">Open Islom.uz</a> or reload to try again.';
        setText('hero-date','Timetable unavailable');
      }
    }
  } finally { refreshing = false; }
}
$('city').addEventListener('change', e => {city = e.target.value;save('hilal-city',city);if (season) {renderTimes();tick();}});
$('prev').onclick = () => changeMonth(-1);
$('next').onclick = () => changeMonth(1);
$('today').onclick = () => selectDate(today);
document.querySelectorAll('summary').forEach(s => s.addEventListener('click',() => { manualDua = true; }));
function navState() {
  const target = location.hash || '#overview';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === target) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  if (target === '#duas' && !$('dawn-dua').open && !$('dusk-dua').open) $('dawn-dua').open = true;
}
window.addEventListener('hashchange',navState);
navState();
try { const cached = saved('hilal-calendar-v1'); if (cached) acceptSnapshot(JSON.parse(cached)); } catch { /* Load the published snapshot instead. */ }
readSnapshot('./data/calendar.json').catch(() => {}).finally(refresh);
setInterval(tick,1000);
setInterval(refresh,15*60*1000);
document.addEventListener('visibilitychange',() => { if (!document.hidden) {tick();refresh();} });
window.addEventListener('online',refresh);
