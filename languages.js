// Each entry has English, Uzbek (Latin), and Russian text, in that order.
const columns = { en: 0, uz: 1, ru: 2 };
export const locales = { en: 'en-GB', uz: 'uz-Latn-UZ', ru: 'ru-RU' };
const text = {
  pageTitle: ['Hilal · Ramadan calendar for Uzbekistan', 'Hilal · O‘zbekiston uchun Ramazon taqvimi', 'Hilal · Календарь Рамадана для Узбекистана'],
  description: ['Ramadan countdown and fasting times for twelve cities in Uzbekistan.', 'O‘zbekistonning o‘n ikki shahri uchun Ramazon taqvimi, saharlik va iftorlik vaqtlari.', 'Обратный отсчёт до Рамадана и расписание поста для двенадцати городов Узбекистана.'],
  language: ['Language', 'Til', 'Язык'],
  skip: ['Skip to countdown', 'Taymerga o‘tish', 'Перейти к таймеру'],
  home: ['Hilal home', 'Hilal bosh sahifasi', 'Главная страница Hilal'],
  navigation: ['Main navigation', 'Asosiy menyu', 'Основное меню'],
  overview: ['Overview', 'Asosiy', 'Главная'],
  calendar: ['Calendar', 'Taqvim', 'Календарь'],
  duas: ['Duas', 'Duolar', 'Дуа'],
  nightMode: ['Night mode', 'Tungi rejim', 'Ночной режим'],
  switchNight: ['Switch to night mode', 'Tungi rejimga o‘tish', 'Включить ночной режим'],
  switchDay: ['Switch to day mode', 'Kunduzgi rejimga o‘tish', 'Включить дневной режим'],
  location: ['City in Uzbekistan', 'O‘zbekistondagi shahar', 'Город в Узбекистане'],
  focus: ['Focus timer', 'Taymerni yoyish', 'Развернуть таймер'],
  exitFocus: ['Exit focus', 'Taymerni yopish', 'Свернуть таймер'],
  timer: ['Time remaining', 'Qolgan vaqt', 'Оставшееся время'],
  seasonLabel: ['Ramadan countdown', 'Ramazongacha', 'До Рамадана'],
  season: ['Ramadan {year} AH', 'Ramazon · hijriy {year}', 'Рамадан · {year} г. х.'],
  beforeTitle: ['Awaiting <em>Ramadan.</em>', '<em>Ramazongacha</em> qoldi.', 'До <em>Рамадана.</em>'],
  beforeSub: ['Time until the first fasting day in Uzbekistan.', 'O‘zbekistonda ro‘zaning birinchi kunigacha qolgan vaqt.', 'Время до первого дня поста в Узбекистане.'],
  dawnTitle: ['Until <em>saharlik ends.</em>', '<em>Saharlik</em> tugashiga.', 'До конца <em>сухура.</em>'],
  dawnSub: ['Time left for the pre-dawn meal in {city}.', '{city} — saharlik tugashigacha qolgan vaqt.', '{city} · Время до окончания сухура.'],
  duskTitle: ['Until <em>iftorlik.</em>', '<em>Iftorlikkacha</em> qoldi.', 'До <em>ифтара.</em>'],
  duskSub: ['Time until you can break today’s fast in {city}.', '{city} — bugungi iftorlikkacha qolgan vaqt.', '{city} · Время до сегодняшнего ифтара.'],
  nightTitle: ['Until <em>next saharlik.</em>', 'Keyingi <em>saharlikkacha.</em>', 'До следующего <em>сухура.</em>'],
  nightSub: ['Time until tomorrow’s pre-dawn meal ends in {city}.', '{city} — ertangi saharlik tugashigacha qolgan vaqt.', '{city} · Время до окончания завтрашнего сухура.'],
  completeTitle: ['Fast <em>complete.</em>', 'Ro‘za <em>yakunlandi.</em>', 'Пост <em>завершён.</em>'],
  completeSub: ['The final iftorlik of this Ramadan has arrived in {city}.', '{city} — bu Ramazonning so‘nggi iftorlik vaqti kirdi.', '{city} · Наступил последний ифтар этого Рамадана.'],
  firstFast: ['Expected first fast', 'Ro‘zaning kutilayotgan birinchi kuni', 'Ожидаемый первый день поста'],
  ramadanDay: ['Ramadan day {n}', 'Ramazonning {n}-kuni', '{n}-й день Рамадана'],
  dayTag: ['Day {n}', '{n}-kun', 'День {n}'],
  days: ['Days', 'Kun', 'Дни'],
  hours: ['Hours', 'Soat', 'Часы'],
  minutes: ['Minutes', 'Daqiqa', 'Минуты'],
  seconds: ['Seconds', 'Soniya', 'Секунды'],
  loading: ['Loading the Ramadan calendar…', 'Ramazon taqvimi yuklanmoqda…', 'Загружаем календарь Рамадана…'],
  calendarTitle: ['Ramadan calendar', 'Ramazon taqvimi', 'Календарь Рамадана'],
  view: ['Calendar view', 'Taqvim ko‘rinishi', 'Вид календаря'],
  grid: ['Calendar grid', 'Katakli taqvim', 'Сетка календаря'],
  list: ['Timetable list', 'Vaqtlar ro‘yxati', 'Список дат и времени'],
  prev: ['Previous month', 'Oldingi oy', 'Предыдущий месяц'],
  next: ['Next month', 'Keyingi oy', 'Следующий месяц'],
  chooseDate: ['Select a Ramadan date', 'Ramazon kunini tanlang', 'Выберите день Рамадана'],
  chooseRow: ['Choose a day from the timetable', 'Jadvaldan kunni tanlang', 'Выберите день из расписания'],
  keys: ['Use the arrow keys to move between fasting dates. Home and End select the first and last days of Ramadan.', 'Ro‘za kunlari orasida o‘tish uchun yo‘nalish tugmalaridan foydalaning. Home va End tugmalari Ramazonning birinchi va oxirgi kunlarini tanlaydi.', 'Перемещайтесь по дням поста с помощью стрелок. Клавиши Home и End выбирают первый и последний дни Рамадана.'],
  date: ['Date', 'Sana', 'Дата'],
  sahar: ['Saharlik', 'Saharlik', 'Сухур'],
  iftar: ['Iftorlik', 'Iftorlik', 'Ифтар'],
  fastingDay: ['Fasting day', 'Ro‘za kuni', 'День поста'],
  selected: ['Selected', 'Tanlangan', 'Выбрано'],
  today: ['Back to today', 'Bugunga qaytish', 'К сегодняшней дате'],
  times: ['Fasting times', 'Ro‘za vaqtlari', 'Время поста'],
  monthName: ['Ramadan', 'Ramazon', 'Рамадан'],
  selectHint: ['Select a date in the calendar', 'Taqvimdan sanani tanlang', 'Выберите дату в календаре'],
  suhoorEnds: ['Suhoor ends', 'Og‘iz yopish', 'Окончание сухура'],
  breakFast: ['Break the fast', 'Og‘iz ochish', 'Разговение'],
  dawnTip: ['Read the saharlik intention', 'Ro‘za niyatini o‘qish', 'Прочитать намерение на пост'],
  duskTip: ['Read the iftorlik dua', 'Iftorlik duosini o‘qish', 'Прочитать дуа ифтара'],
  prayers: ['Fasting duas', 'Ro‘za duolari', 'Дуа для поста'],
  dawnPrayer: ['Saharlik intention', 'Ro‘za tutish niyati', 'Намерение на пост'],
  duskPrayer: ['Iftorlik dua', 'Iftorlik duosi', 'Дуа ифтара'],
  dawnReading: ['Nawaytu an aṣūma ṣawma shahri Ramaḍāna mina-l-fajri ila-l-maghribi khāliṣan lillāhi taʿālā.', 'Navaytu an asuma savma shahri Ramazona minal fajri ilal mag‘ribi xolisan lillahi taolo.', 'Навайту ан асума саума шахри Рамадана миналь-фаджри иляль-магриби халисан лилляхи тааля.'],
  duskReading: ['Allāhumma laka ṣumtu wa ʿalā rizqika afṭartu.', 'Allohumma laka sumtu va ’ala rizqika aftortu.', 'Аллахумма ляка сумту ва аля ризкыкя афтарту.'],
  dawnMeaning: ['I intend to fast this Ramadan from dawn until sunset, sincerely for Allah Most High.', 'Bu Ramazon oyida tongdan quyosh botguncha xolis Alloh taolo uchun ro‘za tutishni niyat qildim.', 'Я намереваюсь держать пост в этот Рамадан от рассвета до заката искренне ради Всевышнего Аллаха.'],
  duskMeaning: ['O Allah, I fasted for You and broke my fast with what You provided.', 'Allohim, Sen uchun ro‘za tutdim va Sen bergan rizq bilan og‘zimni ochdim.', 'О Аллах, ради Тебя я постился и разговелся тем, чем Ты меня наделил.'],
  board: ['Muslim Board of Uzbekistan', 'O‘zbekiston musulmonlari idorasi', 'Управление мусульман Узбекистана'],
  copy: ['Copy', 'Nusxa olish', 'Копировать'],
  copyDawn: ['Copy saharlik intention', 'Ro‘za niyatidan nusxa olish', 'Скопировать намерение на пост'],
  copyDusk: ['Copy iftorlik dua', 'Iftorlik duosidan nusxa olish', 'Скопировать дуа ифтара'],
  copied: ['Copied', 'Nusxa olindi', 'Скопировано'],
  copyFailed: ['Copy failed', 'Nusxa olinmadi', 'Не удалось скопировать'],
  copyHint: ['Select the prayer text to copy it.', 'Nusxa olish uchun duo matnini belgilang.', 'Выделите текст дуа, чтобы скопировать его.'],
  country: ['Uzbekistan', 'O‘zbekiston', 'Узбекистан'],
  sourceBoard: ['Times from the Muslim Board', 'Vaqtlar · O‘zbekiston musulmonlari idorasi', 'Время по данным Управления мусульман'],
  sourceCalc: ['Calculated times · AlAdhan', 'Hisoblangan vaqtlar · AlAdhan', 'Расчётное время · AlAdhan'],
  sourceIslom: ['Timetable from Islom.uz', 'Taqvim · Islom.uz', 'Расписание Islom.uz'],
  checkedBoard: ['Muslim Board calendar checked {date}', 'Musulmonlar idorasi taqvimi tekshirildi · {date}', 'Дата сверки с календарём Управления мусульман · {date}'],
  checked: ['Timetable checked {date}', 'Jadval tekshirildi · {date}', 'Дата проверки расписания · {date}'],
  moonSighting: ['Dates follow local moon sighting.', 'Sanalar mahalliy hilol kuzatuviga bog‘liq.', 'Даты зависят от местного наблюдения за луной.'],
  stale: ['A new timetable is due.', 'Yangi jadval kutilmoqda.', 'Ожидается новое расписание.'],
  failed: ['The timetable could not load.', 'Jadvalni yuklab bo‘lmadi.', 'Не удалось загрузить расписание.'],
  openSource: ['View the timetable on Islom.uz', 'Jadvalni Islom.uz saytida ko‘rish', 'Открыть расписание на Islom.uz'],
  unavailable: ['Timetable unavailable', 'Jadval mavjud emas', 'Расписание недоступно']
};
const cities = {
  Tashkent: ['Tashkent', 'Toshkent', 'Ташкент'], Samarkand: ['Samarkand', 'Samarqand', 'Самарканд'],
  Bukhara: ['Bukhara', 'Buxoro', 'Бухара'], Andijan: ['Andijan', 'Andijon', 'Андижан'],
  Fergana: ['Fergana', 'Farg‘ona', 'Фергана'], Namangan: ['Namangan', 'Namangan', 'Наманган'],
  Nukus: ['Nukus', 'Nukus', 'Нукус'], Khiva: ['Khiva', 'Xiva', 'Хива'],
  Jizzakh: ['Jizzakh', 'Jizzax', 'Джизак'], Navoi: ['Navoi', 'Navoiy', 'Навои'],
  Termez: ['Termez', 'Termiz', 'Термез'], Urgench: ['Urgench', 'Urganch', 'Ургенч']
};
export const cityLabel = (code, name) => cities[name]?.[columns[code]] ?? name;
export function translate(code, key, values = {}) {
  return text[key][columns[code]].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}
export function initialLanguage(stored, preferences) {
  const codes = [stored, ...preferences].filter(Boolean).map(value => value.toLowerCase().split('-')[0]);
  return codes.find(code => Object.hasOwn(columns, code)) || 'en';
}

// Some browsers ship a limited Uzbek locale that renders February as “M02”.
const uzMonths = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
const uzWeek = ['yakshanba','dushanba','seshanba','chorshanba','payshanba','juma','shanba'];
export function uzbekDate(iso, options) {
  const date = new Date(iso + 'T12:00:00Z');
  const month = uzMonths[date.getUTCMonth()];
  if (!options.day) return month[0].toUpperCase() + month.slice(1) + ' ' + date.getUTCFullYear();
  const day = date.getUTCDate() + '-' + month;
  const stamp = options.year ? date.getUTCFullYear() + '-yil ' + day : day;
  const weekday = uzWeek[date.getUTCDay()];
  if (options.weekday === 'short') return weekday.slice(0, 2) + ', ' + day;
  return options.weekday ? stamp + ', ' + weekday : stamp;
}
