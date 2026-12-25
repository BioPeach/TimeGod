import ICAL from './lib/ical.mjs'
import {stamp,plus,validDay,validStamp,shift,diff,pad} from './core.mjs'
const times=new Map()
const zones={'China Standard Time':'Asia/Shanghai','Tokyo Standard Time':'Asia/Tokyo','Eastern Standard Time':'America/New_York','Pacific Standard Time':'America/Los_Angeles','GMT Standard Time':'Europe/London','Taipei Standard Time':'Asia/Taipei','Hong Kong Standard Time':'Asia/Hong_Kong'}
function convert(t,zoneId){
 if(!t)return null
 const wall=t.toString().slice(0,16)
 if(t.isDate)return wall+'T00:00'
 if(t.zone===ICAL.Timezone.utcTimezone||t.zone?.component)return stamp(t.toUnixTime()*1000)
 const zone=zones[zoneId]||zoneId
 if(!zone||zone==='Asia/Shanghai'||zone==='floating')return wall
 if(!times.has(zone))times.set(zone,new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))
 const fmt=times.get(zone),w=Date.parse(wall+'Z')
 let guess=w
 for(let i=0;i<4;i++){
  const seen=Date.parse(fmt.format(guess).replace(' ','T')+'Z')
  if(seen===w)return stamp(guess)
  guess+=w-seen
 }
 throw Error('时区不明确')
}
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('')
function guess(label,cats){
 const match=cats.find(x=>label.includes(x.name))
 return match?.id||(/睡|sleep/i.test(label)?'sleep':/课程|读书|学习/.test(label)?'study':/运动|健身/.test(label)?'sport':/公司|办公|work/i.test(label)?'work':/英语|外语|English/i.test(label)?'english':/创作|写作/.test(label)?'create':/情感/.test(label)?'emotion':/娱乐|游戏/.test(label)?'fun':'travel')
}
export async function readCalendars(files,{from,until,notes=false,categories=[]}){
 if(!validDay(from)||!validDay(until)||until<from)throw Error('请检查日期范围')
 const out=[],warnings=[],counts={failed:0,ignored:0,short:0}
 let calls=0
 function add(title,start,end,label,key,allDay=false,note=''){
  if(!validStamp(start)||end&&!validStamp(end))throw Error('时间格式无效')
  if(!end||end===start){end=plus(start,allDay?1440:5);if(!allDay)counts.short++}
  if(end<=start||diff(end,start)>366*1440)throw Error('起止时间异常')
  if(start.slice(0,10)>until||end<=from+'T00:00'){counts.ignored++;return}
  if(out.length>=10000)throw RangeError('一次最多导入一万条，请缩小日期范围后分批导入')
  out.push({kind:'event',label,title:String(title||'无标题').trim().slice(0,500)||'无标题',cat:guess(label,categories),start,end,day:start.slice(0,10),allDay,private:true,note:notes?String(note||'').slice(0,30000):'',key:key||JSON.stringify([label,start,end,title])})
 }
 function fail(e){
  if(e instanceof RangeError&&e.message.includes('导入'))throw e
  counts.failed++
  if(warnings.length<3)warnings.push(e instanceof RangeError?'无法识别时区，已跳过':String(e.message).slice(0,60))
 }
 for(const {name,raw} of files){
  const src=raw.replace(/^\uFEFF/,'').trim(),fallback=name.replace(/\.(ics|txt)$/i,'')||'日历'
  if(!src.includes('BEGIN:VCALENDAR')){
   for(const line of src.split(/\r?\n/g).filter(Boolean)){
    const [a,b,l,...value]=line.split(/[|｜]/).map(x=>x.trim())
    try{
     if(!value.length)throw Error('需要四列，用竖线分隔')
     add(value.join('|'),a.replace(' ','T'),b.replace(' ','T'),l||fallback)
    }catch(e){fail(e)}
   }
   continue
  }
  let parsed
  try{parsed=ICAL.parse(src)}catch{fail(Error('无法读取日历文件'));continue}
  for(const book of typeof parsed[0]==='string'?[parsed]:parsed){
   const cal=new ICAL.Component(book)
   if(cal.name!=='vcalendar'||cal.getFirstPropertyValue('method')==='CANCEL')continue
   const label=String(cal.getFirstPropertyValue('x-wr-calname')||fallback).slice(0,160)
   const byUID=new Map()
   for(const v of cal.getAllSubcomponents('vevent')){
    const uid=v.getFirstPropertyValue('uid')||Symbol()
    if(!byUID.has(uid))byUID.set(uid,[])
    byUID.get(uid).push(v)
   }
   for(const [uid,list] of byUID){
    const exceptions=list.filter(v=>v.hasProperty('recurrence-id')),masters=list.filter(v=>!exceptions.includes(v))
    for(const v of masters.length?masters:exceptions){
     if(v.getFirstPropertyValue('status')==='CANCELLED'||!v.hasProperty('dtstart')){counts.ignored++;continue}
     try{
      const skip=new Set(exceptions.filter(e=>e.getFirstPropertyValue('status')==='CANCELLED').map(e=>e.getFirstPropertyValue('recurrence-id').toString()))
      const event=new ICAL.Event(v,{exceptions:masters.length?exceptions.filter(e=>e.hasProperty('dtstart')&&e.getFirstPropertyValue('status')!=='CANCELLED'):[]})
      const recurring=event.isRecurring(),iterator=recurring?event.iterator():null
      do{
       if(++calls>200000)throw RangeError('重复次数过多，请先按年份导出再导入')
       const occ=recurring?iterator.next():event.startDate
       if(!occ)break
       if(recurring&&occ.toString().slice(0,10)>shift(until,2))break
       if(skip.has(occ.toString()))continue
       const detail=recurring?event.getOccurrenceDetails(occ):{item:event,startDate:event.startDate,endDate:event.endDate}
       const c=detail.item.component
       if(c.getFirstPropertyValue('status')==='CANCELLED')continue
       const zone=c.getFirstProperty('dtstart')?.getParameter('tzid')
       const key=typeof uid==='string'?uid+'|'+(recurring?occ.toString():v.getFirstPropertyValue('recurrence-id')?.toString()||''):''
       const missing=!c.hasProperty('dtend')&&!c.hasProperty('duration')
       add(detail.item.summary||event.summary,convert(detail.startDate,zone),missing?null:convert(detail.endDate,c.getFirstProperty('dtend')?.getParameter('tzid')||zone),label,key,detail.startDate.isDate,detail.item.description)
      }while(recurring)
     }catch(e){fail(e)}
    }
   }
  }
 }
 for(let i=0;i<out.length;i+=128)await Promise.all(out.slice(i,i+128).map(async r=>{r.importRef=await sha(r.key);delete r.key}))
 return {rows:out.sort((a,b)=>a.start.localeCompare(b.start)),counts,warnings}
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=async({data})=>{
 try{postMessage(await readCalendars(data.files,data.options))}catch(e){postMessage({error:e.message})}
}
