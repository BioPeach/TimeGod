import {fitness,isFit} from './fitness.mjs'
// All persisted dates are Beijing civil dates, at minute precision.
export const pad = n=>String(n).padStart(2,'0')
export const stamp = (time=Date.now())=>new Date(time+28800000).toISOString().slice(0,16)
export const today = ()=>stamp().slice(0,10)
export const hm = n=>pad(Math.floor(n/60))+':'+pad(n%60)
export const min = t=>Number(t.slice(0,2))*60+Number(t.slice(3,5))
export const diff = (end,start)=>(Date.parse(end+'Z')-Date.parse(start+'Z'))/60000
export const plus = (s,n)=>new Date(Date.parse(s+'Z')+n*60000).toISOString().slice(0,16)
export const shift = (d,n)=>plus(d+'T00:00',n*1440).slice(0,10)
export const weekday = d=>(new Date(d+'T00:00Z').getUTCDay()+6)%7
export const monday = d=>shift(d,-weekday(d))
export const week = ['一','二','三','四','五','六','日']
export const short = d=>d.slice(5).replace('-','/')
export const len = (a,b)=>Math.round(diff(b+'T00:00',a+'T00:00')/1440)
export const mday = d=>+d.slice(5,7)+'月'+ +d.slice(8)+'日'
export const dur = m=>m>=60?Math.floor(m/60)+'小时'+(m%60?m%60+'分':''):m+'分钟'
export const days = (a,b)=>Array.from({length:len(a,b)},(_,i)=>shift(a,i))
export function moveMonth(d,n){
 const date=new Date(d.slice(0,7)+'-01T00:00Z')
 date.setUTCMonth(date.getUTCMonth()+n)
 const base=date.toISOString().slice(0,10)
 date.setUTCMonth(date.getUTCMonth()+1,0)
 return base.slice(0,8)+pad(Math.min(+d.slice(8),date.getUTCDate()))
}

// Optional offline hand-off. Include the next instance of each alert, with no user text.
export function reminderCalendar(rows,now=stamp(),lunar=globalThis.Lunar){
 const list=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TimeGod//Reminder//ZH','CALSCALE:GREGORIAN']
 const utc=v=>plus(v,-480).replace(/[-:]/g,'')+'00Z'
 const today=now.slice(0,10)
 let count=0
 for(const r of rows){
  if(!r.remind||r.done)continue
  for(const day of occasions(r,today,shift(today,366*3),lunar)){
   const when=day+'T'+(r.kind==='event'&&!r.allDay?r.start.slice(11):r.at||'09:00')
   const fire=plus(when,-r.lead)
   if(fire<=now)continue
   const name=({task:'待办提醒',birthday:'生日提醒',count:'重要日提醒',event:'日程提醒'})[r.kind]
   if(!name)continue
   list.push('BEGIN:VEVENT','UID:'+r.id+'-'+day+'@timegod.local','DTSTAMP:'+utc(now),'DTSTART:'+utc(when),'DTEND:'+utc(plus(when,5)),'SUMMARY:'+name,'CLASS:PRIVATE','TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+name,'TRIGGER:'+(r.lead?'-PT'+r.lead+'M':'PT0S'),'END:VALARM','END:VEVENT')
   count++;break
  }
 }
 return {count,text:[...list,'END:VCALENDAR',''].join('\r\n')}
}
export function range(d,view){
 const a=view==='week'?monday(d):view==='month'?d.slice(0,7)+'-01':view==='year'?d.slice(0,4)+'-01-01':d
 return [a,view==='month'?moveMonth(a,1):view==='year'?moveMonth(a,12):shift(a,view==='week'?7:1)]
}
export const defaults = {
 categories:[
  {id:'study',name:'学习',color:'#B141ED',cost:3},
  {id:'create',name:'创作',color:'#F78B52',cost:0},
  {id:'work',name:'工作',color:'#9BD361',cost:3},
  {id:'fun',name:'娱乐',color:'#16C6F5',cost:-10},
  {id:'sleep',name:'睡眠',color:'#4386F6',cost:0},
  {id:'travel',name:'通勤',color:'#858585',cost:0},
  {id:'sport',name:'运动',color:'#5831E2',cost:0},
  {id:'english',name:'语言',color:'#DA4377',cost:0},
  {id:'emotion',name:'社交',color:'#FBB54B',cost:0}
 ],
 san:{start:80,ceiling:100,food:5,view:6,joy:5,win:10,task:2},
 habits:[{id:'fitness',name:'健身',target:3,color:'#805DE8'},{id:'read',name:'阅读',target:5,color:'#299AD7'}]
}
export const joys={food:'吃到美食',view:'遇见美景',win:'工作成果',joy:'小确幸',bad:'糟心事'}
export const validDeduction=n=>Number.isFinite(n)&&n>=0.1&&n<=10000&&Number.isInteger(n*10)
export function joyDelta(r,config){
 if(r.tag==='bad')return validDeduction(r.deduct)?-r.deduct:null
 return config.san[r.tag]*r.mult
}
export const validDay = d=>typeof d==='string'&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
export const validTime = t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
export const validStamp = s=>typeof s==='string'&&s.length===16&&s[10]==='T'&&validDay(s.slice(0,10))&&validTime(s.slice(11))
export function spanEvent(r,now=stamp()){
 return r.running?(now>r.start?now:r.start):r.end
}
// Cut at midnight. Each minute has one owner, including partial overlaps.
// Prefer the later starting activity, then the more recently edited one.
export function timeline(rows,a,b,now=stamp(),elapsed=false){
 const slices=[], byDay=new Map()
 for(const r of rows){
  if(r.kind!=='event'||r.allDay)continue
  let t=r.start,end=spanEvent(r,now)
  if(elapsed&&end>now)end=now
  if(t>=b+'T00:00'||end<=a+'T00:00')continue
  if(t<a+'T00:00')t=a+'T00:00'
  while(t<end&&t<b+'T00:00'){
   const day=t.slice(0,10),next=shift(day,1)+'T00:00',stop=end<next?end:next
   const start=min(t.slice(11)),to=start+diff(stop,t)
   if(!byDay.has(day))byDay.set(day,[])
   byDay.get(day).push({day,start,to,r})
   t=stop
  }
 }
 for(const [day,list] of byDay){
  const points=[...new Set(list.flatMap(i=>[i.start,i.to]))].sort((a,b)=>a-b)
  list.sort((a,b)=>Number(!!b.r.focusId)-Number(!!a.r.focusId)||b.r.start.localeCompare(a.r.start)||(b.r.updated||0)-(a.r.updated||0))
  for(let i=1;i<points.length;i++){
   const start=points[i-1],to=points[i],owner=list.find(x=>x.start<=start&&x.to>=to)
   if(!owner)continue
   const prev=slices.at(-1)
   if(prev?.day===day&&prev.r===owner.r&&prev.to===start){prev.to=to;prev.m+=to-start}
   else slices.push({day,start,to,m:to-start,r:owner.r})
  }
 }
 return slices.sort((a,b)=>a.day.localeCompare(b.day)||a.start-b.start)
}
export function summary(rows,a,b,now=stamp()){
 const slices=timeline(rows,a,b,now,true),cats={},daily={},projects=new Map()
 let total=0
 for(const x of slices){
  const {day,m,r}=x,c=r.cat
  total+=m
  cats[c]=(cats[c]||0)+m
  daily[day]??={}
  daily[day][c]=(daily[day][c]||0)+m
  const p=r.project||'未分项目'
  projects.set(p,(projects.get(p)||0)+m)
 }
 const inRange=d=>d>=a&&d<b
 return {slices,cats,daily,projects:[...projects].sort((x,y)=>y[1]-x[1]),total,
  done:rows.filter(r=>r.kind==='task'&&inRange(r.done)).length,
  moments:rows.filter(r=>r.kind==='joy'&&r.tag!=='bad'&&inRange(r.day)&&r.day+'T'+r.at<=now).length}
}
const confidential=row=>row.private||row.importRef||row.focusId||row.training
const reasonFor=(row,group)=>confidential(row)?'私人记录':group
export const sanTier=value=>Math.min(9,Math.max(0,Math.floor((value+40)/20)))
export function san(rows,config,d,now=stamp(),exercise=null){
 const {start,task}=config.san
 const items=[]
 const work=timeline(rows,d,shift(d,1),now,true)
 for(const {start:at,to,r,m} of work){
  // Stored positive costs remain deductions. A negative cost is a gain.
  const rate=-(config.categories.find(c=>c.id===r.cat)?.cost||0)
  const category=defaults.categories.find(c=>c.id===r.cat)?.name||'其他活动'
  if(rate)items.push({id:r.id,title:r.title,at:hm(at),detail:hm(at)+'–'+hm(to)+' · '+dur(m)+' × '+(rate>0?'+':'')+rate+' 分/时',delta:rate*m/60,reason:reasonFor(r,category)})
 }
 for(const r of rows){
  if(r.kind==='joy'&&r.day===d&&d+'T'+r.at<=now){
   const bad=r.tag==='bad',delta=joyDelta(r,config)
   if(delta!==null)items.push({id:r.id,title:r.title,at:r.at,reason:reasonFor(r,bad?joys.bad:'快乐记录'),
    detail:joys[r.tag]+' · '+(bad?'扣 '+r.deduct+' 分':r.mult+' 倍'),delta})
  }
  if(r.kind==='task'&&r.done===d&&task)items.push({id:r.id,title:r.title,at:'',reason:reasonFor(r,'完成待办'),detail:'完成待办',delta:task})
  if(r.kind==='event'&&r.win&&!r.running&&r.end<=now&&r.end.slice(0,10)===d)items.push({id:r.id,title:r.title,at:r.end.slice(11),reason:reasonFor(r,'工作成果'),detail:'工作成果',delta:config.san.win})
 }
 const f=exercise||fitness(rows,config,d,now)
 if(f.delta)items.push({id:'fitness',reason:f.first?reasonFor(f.first,'运动奖励'):'运动间隔',title:f.first?'运动打卡':'连续未健身',at:f.first?.end?.slice(11)||f.rules.at,detail:f.first?'当天运动奖励 · 每天一次':'连续 '+f.idle+' 天未健身 · 补记或休息后重算',delta:f.delta})
 const sum=arr=>arr.reduce((v,x)=>v+x.delta,0),raw=start+sum(items)
 const recorded=!!(items.length||work.length||f.first||f.rest)
 return {value:Math.round(raw*10)/10||0,recorded,raw,start,plus:sum(items.filter(x=>x.delta>0)),minus:-sum(items.filter(x=>x.delta<0)),items:items.sort((a,b)=>b.at.localeCompare(a.at))}
}
// Keep the seven-day tooltips free of original titles, notes and custom labels.
export function sanSeries(rows,config,from,now=stamp()){
 return days(from,shift(from,7)).map(day=>{
  const empty={day,value:null,causes:[]}
  if(day>now.slice(0,10))return empty
  const score=san(rows,config,day,now)
  if(!score.recorded)return empty
  const groups=new Map()
  for(const {reason,delta} of score.items){
   const key=reason+(delta<0?'-':'+')
   if(!groups.has(key))groups.set(key,{reason,delta:0})
   groups.get(key).delta+=delta
  }
  const causes=[...groups.values()].map(({reason,delta})=>({reason,delta:Math.round(delta*10)/10})).filter(x=>x.delta)
    .sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))
  return {day,value:score.value,causes}
 })
}
// Each date contributes once. A year uses daily values for its mean and monthly values for the line.
export function sanOverview(rows,config,a,b,now=stamp(),slices=timeline(rows,a,b,now,true)){
 const index=new Map(),motion=[]
 function include(day,r){
  if(!day||day<a||day>=b)return
  if(!index.has(day))index.set(day,new Map())
  index.get(day).set(r.id||r,r)
 }
 for(const r of rows){
  if(r.kind==='rest'||isFit(r,now))motion.push(r)
  if(r.kind==='task')include(r.done,r)
  if(r.kind==='joy')include(r.day,r)
  if(r.kind==='event'&&r.win)include(r.end?.slice(0,10),r)
 }
 for(const {day,r} of slices)include(day,r)
 const dates=days(a,b),daily=dates.map(day=>{
  if(day>now.slice(0,10))return {day,value:null}
  const group=[...(index.get(day)?.values()||[])]
  const score=san(group,config,day,now,fitness(motion,config,day,now))
  return {day,value:score.recorded?score.value:null}
 })
 const entries=daily.filter(x=>x.value!=null)
 const mean=list=>list.length?Math.round(10*list.reduce((n,x)=>n+x.value,0)/list.length)/10||0:null
 const points=dates.length<=31?daily:dates.filter(day=>day.endsWith('-01')).map(day=>{
  const month=entries.filter(p=>p.day.slice(0,7)===day.slice(0,7))
  return {day,value:mean(month),count:month.length}
 })
 return {points,avg:mean(entries),count:entries.length,high:entries.length?Math.max(...entries.map(p=>p.value)):null,low:entries.length?Math.min(...entries.map(p=>p.value)):null}
}
export function birthday(r,year,lunar=globalThis.Lunar){
 if(r.birthYear&&year<r.birthYear)return null
 if(!r.lunar){
  const day=year+'-'+pad(r.month)+'-'+pad(r.num)
  return validDay(day)?day:null
 }
 try{return lunar.fromYmd(year,r.leap?-r.month:r.month,r.num).getSolar().toYmd()}catch{return null}
}
export function occasions(r,a,b,lunar=globalThis.Lunar){
 if(r.kind==='birthday'){
  const times=[]
  for(let y=+a.slice(0,4)-1;y<= +b.slice(0,4);y++){
   const d=birthday(r,y,lunar)
   if(d&&d>=a&&d<b)times.push(d)
  }
  return times.sort()
 }
 const d=r.kind==='event'?r.start.slice(0,10):r.day
 return d>=a&&d<b?[d]:[]
}
export function alerts(rows,now=stamp(),lunar=globalThis.Lunar){
 const d=now.slice(0,10),out=[]
 for(const r of rows){
  if(!r.remind||r.done)continue
  const first=plus(d+'T00:00',r.lead).slice(0,10)
  for(const day of occasions(r,first,shift(first,2),lunar)){
   const when=plus(day+'T'+(r.kind==='event'&&!r.allDay?r.start.slice(11):r.at||'09:00'),-r.lead)
   if(when.slice(0,10)===d&&when<=now)out.push({id:r.id,when,title:r.title,key:r.id+'@'+when})
  }
 }
 return out
}
