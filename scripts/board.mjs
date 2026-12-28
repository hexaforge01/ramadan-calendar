// If the Ramadan page is unavailable, use the Muslim Board's date observation
// to align the Hijri calendar. Islom.uz still supplies every fasting time.
import { readFile } from 'node:fs/promises';
const DAY = 86400000;
const boardURL = 'https://muslim.uz/uz';
const dayKey = ms => new Date(ms).toISOString().slice(0,10);
const plus = (day,n) => dayKey(Date.parse(day+'T12:00:00Z')+n*DAY);
const localDate = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tashkent',year:'numeric',month:'2-digit',day:'2-digit'});
const hijri = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura',{timeZone:'Asia/Tashkent',year:'numeric',month:'numeric',day:'numeric'});
function lunar(day) {
  const p=Object.fromEntries(hijri.formatToParts(new Date(day+'T12:00:00Z')).map(x=>[x.type,parseInt(x.value)]));
  return {year:p.year,month:p.month,day:p.day};
}
const gregMonths='yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr'.split(' ');
const lunarMonths=[/^muharram/,/^safar/,/^rabi.*(avval|awal)/,/^rabi.*(soniy|oxir)/,/^jum.*(avval|ulo)/,/^jum.*(soniy|oxir)/,/^rajab/,/^sha.*bon/,/^rama[dz]/,/^sha[vw][vw]?ol/,/^zul.*qa/,/^zul.*hij/];
async function boardToday(browser,today) {
  const context=await browser.newContext({javaScriptEnabled:false});
  try {
    const response=await context.request.get(boardURL,{timeout:20000});
    if(!response.ok()) throw Error('Muslim.uz HTTP '+response.status());
    const page=await context.newPage();
    await page.route('**/*',r=>r.abort());
    await page.setContent(await response.text(),{waitUntil:'domcontentloaded'});
    const body=(await page.locator('body').textContent()).replace(/\s+/g,' ');
    const pattern=/(\d{1,2})\s+([A-Za-zʻ’‘ʼ'`]+)\s*,?\s*(20\d{2})\s*[|,]\s*(\d{1,2})\s+([^,|<>]{2,35}?)\s*,\s*(14\d{2})/gi;
    for(const m of body.matchAll(pattern)){
      const gMonth=gregMonths.indexOf(m[2].toLowerCase())+1;
      const date=[m[3],String(gMonth).padStart(2,'0'),m[1].padStart(2,'0')].join('-');
      const month=lunarMonths.findIndex(p=>p.test(m[5].toLowerCase()))+1;
      if(date!==today || !month || +m[4]<1 || +m[4]>30) continue;
      console.log('Muslim Board local calendar:', date, m[4],m[5],m[6]);
      return {month,day:+m[4],year:+m[6]};
    }
    throw Error('Could not verify the current date on Muslim.uz');
  } finally {await context.close();}
}
function predictedSeasons(today,official,prior) {
  // Align the current Hijri year to the Board's dated observation. Later years are estimates.
  let shift=0;
  if(official){
    const match=[-2,-1,0,1,2].find(k=>{const d=lunar(plus(today,k));return d.year===official.year&&d.month===official.month&&d.day===official.day;});
    if(match!==undefined) shift=-match;
  }
  const groups=new Map();
  for(let i=-36;i<760;i++){
    const date=plus(today,i), h=lunar(date);
    if(h.month!==9) continue;
    if(!groups.has(h.year)) groups.set(h.year,[]);
    groups.get(h.year).push(date);
  }
  return [...groups].flatMap(([year,dates])=>{
    if(![29,30].includes(dates.length)||lunar(dates[0]).day!==1) return [];
    const known=prior.seasons.find(s=>s.year===year);
    let start=known?.days[0].date || dates[0], length=known?.days.length || dates.length;
    if(official?.year===year && official.month<=9) start=plus(dates[0],shift);
    if(official?.year===year && official.month===9) {
      start=plus(today,1-official.day);
      length=Math.max(length,official.day);
    }
    if(official?.year===year && official.month===10){
      const eid=plus(today,1-official.day);
      const days=(Date.parse(eid)-Date.parse(start))/DAY;
      if([29,30].includes(days)) length=days;
      else start=plus(eid,-length);
    }
    return plus(start,length-1)<today?[]:[{year,days:Array.from({length},(_,i)=>({date:plus(start,i),times:{}}))}];
  }).slice(0,2);
}
export async function boardFallback(browser){
  const prior=JSON.parse(await readFile('data/calendar.json','utf8'));
  const today=localDate.format(new Date());
  const official=await boardToday(browser,today);
  const seasons=predictedSeasons(today,official,prior);
  if(!seasons.length)throw Error('No upcoming Ramadan from local calendar');
  return {calendarSource:boardURL,seasons};
}
