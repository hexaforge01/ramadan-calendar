// The Muslim Board publishes the local Gregorian and Hijri dates and today's Tashkent
// times on its home page. Use that independent public source when the full table is offline.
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
const coordinates = {
  Tashkent:[41.300872,69.241813], Samarkand:[39.650650,66.976460], Bukhara:[39.772300,64.423324],
  Andijan:[40.786215,72.328205], Fergana:[40.376952,71.793129], Namangan:[41.005175,71.643583],
  Nukus:[42.471325,59.616820], Khiva:[41.389141,60.350174], Jizzakh:[40.122196,67.873275],
  Navoi:[40.102403,65.367579], Termez:[37.258528,67.308346], Urgench:[41.553823,60.620611],
};
const gregMonths='yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr'.split(' ');
const lunarMonths=[/^muharram/,/^safar/,/^rabi.*(avval|awal)/,/^rabi.*(soniy|oxir)/,/^jum.*(avval|ulo)/,/^jum.*(soniy|oxir)/,/^rajab/,/^sha.*bon/,/^rama[dz]/,/^sha[vw][vw]?ol/,/^zul.*qa/,/^zul.*hij/];
const goodTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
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
      const timings=body.match(/Toshkent shahri\s*(?:Tong|Bomdod)\s*(\d\d:\d\d)\s*Quyosh\s*\d\d:\d\d\s*Peshin\s*\d\d:\d\d\s*Asr\s*\d\d:\d\d\s*Shom\s*(\d\d:\d\d)/i);
      console.log('Muslim Board local calendar:', date, m[4],m[5],m[6]);
      return {month,day:+m[4],year:+m[6],times:timings?.slice(1).filter(goodTime)};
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
async function calculatedMonth(city,month){
  const [lat,lon]=coordinates[city];
  const url=new URL('https://api.aladhan.com/v1/calendar/'+month.replace('-','/'));
  url.search=new URLSearchParams({latitude:lat,longitude:lon,method:99,methodSettings:'15.5,null,15.5',tune:'0,0,0,0,0,4,0,0,0',school:1,timezonestring:'Asia/Tashkent'});
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('AlAdhan HTTP '+response.status);
  const {data}=await response.json();
  return new Map(data.map(row=>{
    const date=row.date.gregorian.date.split('-').reverse().join('-');
    return [date,[row.timings.Fajr.split(' ')[0],row.timings.Maghrib.split(' ')[0]]];
  }));
}
export async function boardFallback(browser){
  const prior=JSON.parse(await readFile('data/calendar.json','utf8'));
  const today=localDate.format(new Date());
  const official=await boardToday(browser,today);
  const seasons=predictedSeasons(today,official,prior);
  if(!seasons.length)throw Error('No upcoming Ramadan from local calendar');
  const previous=new Map(prior.seasons.flatMap(s=>s.days.map(d=>[d.date,d])));
  const fetched=new Map();
  for(const season of seasons)for(const day of season.days){
    const existing=previous.get(day.date);
    for(const city of prior.cities) {
      if(existing?.times[city] && !existing.calculated){
        day.times[city]=existing.times[city];
      }else{
        const month=day.date.slice(0,7),key=city+'/'+month;
        if(!fetched.has(key))fetched.set(key,await calculatedMonth(city,month));
        const pair=fetched.get(key).get(day.date);
        if(pair?.length!==2||!pair.every(goodTime)||pair[0]>=pair[1])throw Error('Incomplete calculated time for '+city+' '+day.date);
        day.times[city]=pair;day.calculated=true;
      }
    }
    if(day.date===today && official.month===9 && official.times?.length===2){
      day.times.Tashkent=official.times;day.boardTashkent=true;
    }
  }
  return {version:1,source:prior.source,calendarSource:boardURL,checkedAt:new Date().toISOString(),islomCheckedAt:prior.islomCheckedAt||prior.checkedAt,cities:prior.cities,seasons};
}
