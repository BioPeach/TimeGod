import {bundled} from './holiday-seed.mjs'
const notices={...bundled}
export function installNotices(extra){
 if(extra)for(const [year,entry] of Object.entries(extra)){
  if(/^\d{4}$/.test(year)&&entry?.days&&/^https:\/\/www\.gov\.cn\/zhengce\/(?:content|zhengceku)\/\d{6}\/content_\d+\.htm$/.test(entry.url))notices[year]=entry
 }
}
export const sources=()=>({...notices})
export function holiday(day){
 const year=+day.slice(0,4)
 const source=notices[year]?.days[day]?notices[year]:notices[year+1]
 const raw=source?.days[day]
 if(!raw||!['班','休'].includes(raw[0]))return null
 const work=raw[0]==='班',name=raw.slice(1)
 return {work,name,mark:raw[0],label:name+(work?'调休补班':'放假'),url:source.url,number:source.number}
}
export const markedDate=(date,label)=>label+(holiday(date)?'  ·  '+holiday(date).label:'')
