const lunar=new Intl.DateTimeFormat('en-US-u-ca-chinese',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric'});
function lunarDay(ms){
  const parts=Object.fromEntries(lunar.formatToParts(ms).map(p=>[p.type,p.value]));
  // ICU marks leap months with a suffix. Do not repeat the festival.
  return parts.month+'-'+parts.day;
}
const traditional={'1-15':'元宵节','5-5':'端午节','7-7':'七夕','8-15':'中秋节','9-9':'重阳节','12-8':'腊八节'};
const solar={'1-1':'元旦','5-1':'劳动节','6-1':'儿童节','10-1':'国庆节'};
// Hong Kong Observatory, almanac table 1, UTC+8. The February 2027 new
// moon is at 23:56. Some ICU versions place it on the following civil day.
// https://www.hko.gov.hk/sc/天文台网志/109092/2025年起连续五年没有年三十
const firstMonths={2025:[1,29],2026:[2,17],2027:[2,6],2028:[1,26],2029:[2,13],
  2030:[2,3],2031:[1,23],2032:[2,11],2033:[1,31],2034:[2,19]};
export function beijingCalendar(ms){
  const local=new Date(ms+8*3600000),month=local.getUTCMonth()+1,day=local.getUTCDate();
  const year=local.getUTCFullYear(),first=firstMonths[year];
  let festival;
  if(first){
    const offset=Math.floor((local.getTime()-Date.UTC(year,first[0]-1,first[1]))/86400000);
    if(offset>=-2&&offset<=15){
      festival=offset===-1?'除夕':offset>=0&&offset<7?'春节':offset===14?'元宵节':'';
    }
  }
  if(festival===undefined){
    const today=lunarDay(ms);
    festival=traditional[today]||(/^1-[1-7]$/.test(today)?'春节':
      lunarDay(ms+86400000)==='1-1'?'除夕':solar[month+'-'+day]||'');
  }
  return {season:['winter','spring','summer','autumn'][Math.floor(month%12/3)],festival};
}
export function springDay(name){return ['除夕','春节','元宵节'].includes(name);}
