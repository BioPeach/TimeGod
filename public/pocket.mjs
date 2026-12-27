import {coverOf,originLabel,firstBirthday,linkedStyle} from './covers.mjs'
import {shift,today,stamp,plus,occasions,san,sanTier,len,weekday,week,mday} from './core.mjs'
export {widgetArt,widgetStyle,widgetColor,widgetPhoto} from './widget-art.mjs'
import {widgetStyle} from './widget-art.mjs'
import {clean,verify,fingerprint} from './records.mjs'
import {activeDay,isFit} from './fitness.mjs'
export const choices=[1,3,7,14,30,60,90,180,365,730]
export const modes={schedule:'日历清单',days:'纪念日 · 正倒计时',today:'今日概览',agenda:'接下来',month:'月历',tasks:'待办',cat:'SAN 猫神'}
export const sizes={small:'小号',medium:'中号',large:'大号'}
export const initialWidgets=()=>({small:'cat',medium:'agenda',large:'schedule',titles:false,dynamic:true,styles:{}})
export const initialPrefs=()=>({days:14,auto:true,banners:true,widgets:initialWidgets()})
// A design describes a single widget. Never send a calendar, preview or device settings.
export function widgetPacket({size,mode,style}={}){
 if(typeof size!=='string'||!Object.hasOwn(sizes,size)||typeof mode!=='string'||!Object.hasOwn(modes,mode))throw Error('无效的组件尺寸或内容。')
 const s=widgetStyle(style)
 if(s.background==='photo'&&!s.photo)throw Error('请先选择背景照片。')
 if(mode!=='days')s.target=''
 if(s.target!=='manual'){s.label='';s.day=''}
 else if(!s.day)throw Error('请填写纪念日日期。')
 return {size,mode,style:s}
}
// Legacy size settings remain the default for empty Scriptable parameters.
// On a mode change, park the displaced design under its own size + content.
export function mergeWidget(w,packet){
 const {size,mode,style}=widgetPacket(packet)
 const prev={...initialWidgets(),...w},old=prev[size],saved={...prev.variants?.[size]}
 if(old!==mode&&prev.styles?.[size])saved[old]=widgetStyle(prev.styles[size])
 delete saved[mode]
 return {...prev,[size]:mode,styles:{...prev.styles,[size]:style},variants:{...prev.variants,[size]:saved}}
}
export function widgetDraft(w,k,mode,rows=[]){
 const m=mode||w[k]||initialWidgets()[k]
 const raw=m===w[k]?w.styles?.[k]:w.variants?.[k]?.[m]
 const style=widgetStyle(raw||(m==='days'?linkedStyle(firstBirthday(rows)):{}))
 return {size:k,mode:m,style}
}
export function widgetPrefs(w,k,param='',rows=[]){
 const prefs={...initialWidgets(),...w}
 const p=String(param||'').trim().toLowerCase()
 const {mode,style}=widgetDraft(prefs,k,Object.hasOwn(modes,p)?p:prefs[k],rows)
 prefs[k]=mode
 prefs.styles={...prefs.styles,[k]:style}
 prefs.titles=style.titles??prefs.titles
 return prefs
}
// All renderers use the same draft pool, so flipping tabs does not overwrite edits.
export function widgetDrafts(w,rows,selected){
 const pool=new Map()
 const pick=(k,m=w[k])=>{
  const id=k+'-'+m
  if(!pool.has(id))pool.set(id,widgetDraft(w,k,m,rows))
  return pool.get(id)
 }
 const current=Object.fromEntries(Object.keys(sizes).map(k=>[k,pick(k)]))
 if(selected){
  const {size,mode}=selected
  Object.assign(pick(size,mode),selected)
  current[size]=pick(size,mode)
 }
 return {current,pick}
}
export function desktopSlots(w,size,mode,add=false){
 const old=w.enabled||[],active=old.filter(key=>key===size||key.startsWith(size+'-'))
 const rest=old.filter(key=>!active.includes(key))
 if(!active.length||!add&&active.includes(size))return [...rest,size]
 const slots=active.map(key=>key===size?size+'-'+w[size]:key)
 return [...rest,...new Set([...slots,size+'-'+mode])]
}
export const bytes=o=>new TextEncoder().encode(JSON.stringify(o)).length
export const volume=b=>b>=1048576?(b/1048576).toFixed(2)+' MB':Math.max(1,Math.ceil(b/1024))+' KB'
export const uid=()=> 'r'+Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
export function keepRow(r,n,date=today(),first=shift(date,1-n)){
 if(r.running||r.kind==='birthday'||r.kind==='count')return true
 if(r.kind==='task'&&!r.day&&r.updated&&stamp(r.updated).slice(0,10)>=first)return true
 if(r.kind==='event'&&r.day<=date&&r.end>first+'T00:00')return true
 if([r.day,r.done].some(d=>d&&d>=first&&d<=date))return true
 return !!(r.remind&&!r.done&&(r.kind==='birthday'||r.day>date))
}
export function trimmed(cache,n,date=today()){
 const dirty=new Set(cache.pending?.map(x=>x.id))
 const first=shift(date,1-n)
 const rows=cache.rows.filter(r=>dirty.has(r.id)||keepRow(r,n,date,first))
 const config={...cache.config}
 // Carry only the reset date so trimming old workouts doesn't alter today's SAN.
 for(const r of cache.rows){
  if(r.kind!=='rest'&&!isFit(r))continue
  const d=activeDay(r)
  if(d<first&&d>(config.previousReset||''))config.previousReset=d
 }
 if(config.taskOrder){
  const ids=new Set(rows.map(r=>r.id))
  config.taskOrder=config.taskOrder.filter(id=>ids.has(id))
 }
 return {...cache,rows,config,days:n,date}
}
export function notices(rows,now=stamp(),lunar=globalThis.Lunar){
 const date=now.slice(0,10),out=[]
 for(const r of rows){
  if(!r.remind||r.done||!['birthday','count','task','event'].includes(r.kind))continue
  const days=r.kind==='birthday'?occasions(r,date,shift(date,366*4),lunar):[r.day]
  for(const day of days){
   if(!day)continue
   const when=plus(day+'T'+(r.kind==='event'&&!r.allDay?r.start.slice(11):r.at||'09:00'),-(r.lead||0))
   if(when<=now)continue
   out.push({id:r.id,when,at:Date.parse(when+':00+08:00')})
   break
  }
 }
 return out.sort((a,b)=>a.at-b.at)
}
export function widgetData(rows,config,prefs,date=today(),calendar=globalThis,now=stamp()){
 const colors=new Map(config.categories.map(c=>[c.id,c.color]))
 const safe=r=>prefs.titles&&!r.private&&!r.importRef?r.title.slice(0,90):({task:'待办事项',birthday:'生日',count:'纪念日'}[r.kind]||'日程')
 const tasks=rows.filter(r=>r.kind==='task'&&!r.done).sort((a,b)=>(a.day||'9999').localeCompare(b.day||'9999')||(a.at||'').localeCompare(b.at||''))
 const marks=new Set(),agenda=[],dates=[]
 const item=(r,day=r.day)=>({
  id:r.id,title:safe(r),kind:r.kind,day:day||'',time:r.at||'',end:'',
  color:colors.get(r.cat)||({birthday:'#83bd48',count:'#ad73db',task:r.priority==='high'?'#e05642':'#278ceb'}[r.kind]||'#7854d8')
 })
 const dayOfNow=now.slice(0,10)===date?now:date+'T00:00'
 const byDay=(a,b)=>a.day.localeCompare(b.day)||Number(!!b.allDay)-Number(!!a.allDay)||(a.time||'99').localeCompare(b.time||'99')
 for(const r of rows){
  if(!['event','task','count','birthday'].includes(r.kind)||r.done)continue
  const day=r.kind==='birthday'?occasions(r,date,shift(date,r.leap?366*24:366*8),calendar.Lunar)[0]:r.day
  if(!day)continue
  marks.add(day)
  if(r.kind==='event'){
   if(!r.running&&r.end<=dayOfNow)continue
   const start=day<date?date:day
   marks.add(start)
   agenda.push({...item(r,start),allDay:!!r.allDay,time:r.allDay?'全天':r.start.slice(11),continued:day<date,
    end:r.allDay?'':r.running?'进行中':(r.end.slice(0,10)>start?'次日 ':'')+r.end.slice(11)})
  }else{
   const entry=item(r,day)
   if(r.kind!=='task')dates.push({...entry,delta:len(date,day),cover:coverOf(r),origin:r.kind==='birthday'?originLabel(r):''})
   const allDay=r.kind==='birthday'||r.kind==='count'&&!r.at
   if(day>=date)agenda.push({...entry,allDay,time:allDay?'全天':entry.time})
  }
 }
 agenda.sort(byDay)
 dates.sort((a,b)=>Number(a.delta<0)-Number(b.delta<0)||Math.abs(a.delta)-Math.abs(b.delta))
 const groups=new Map([[date,[]]])
 for(const row of agenda.slice(0,32)){
  if(!groups.has(row.day))groups.set(row.day,[])
  groups.get(row.day).push(row)
 }
 const schedule=Array.from(groups).slice(0,7).map(([day,list])=>{
  let lunar=''
  try{
   const l=calendar.Solar.fromYmd(...day.split('-').map(Number)).getLunar()
   lunar=l.getMonthInChinese()+'月'+l.getDayInChinese()
  }catch{}
  const whole=list.filter(x=>x.allDay)
  if(whole.length>1)list=[{title:whole.length+' 个全天日程',allDay:true,color:'#c075d9',time:'全天',kind:'all'},...list.filter(x=>!x.allDay)]
  return {day,label:day===shift(date,1)?'明天':mday(day)+' 星期'+week[weekday(day)],lunar,list}
 })
 const score=san(rows,config,date).value
 return {date,agenda:agenda.slice(0,32),schedule,dates,tasks:tasks.slice(0,24).map(t=>item(t)),count:tasks.length,marks:[...marks],widgets:prefs,score,tier:sanTier(score)}
}
export function newCache(){
 return {rev:-1,rows:[],pending:[],conflicts:[],prefs:initialPrefs(),server:'',last:0}
}
export function edit(cache,{items=[],remove=[],rev,dedupe},makeID=uid){
 if(rev!==cache.rev)throw Object.assign(Error('手机上有更新，请重新打开这条记录。'),{status:409})
 const rows=new Map(cache.rows.map(r=>[r.id,r])),pending=new Map(cache.pending.map(p=>[p.id,p]))
 const ids=[]
 let skipped=0
 for(const id of remove){
  const row=rows.get(id)
  if(!row)continue
  if(!row._v)pending.delete(id)
  else pending.set(id,{id,base:row._v,deleted:true,title:row.title||'删除项目'})
  rows.delete(id)
 }
 for(const raw of items){
  const id=raw.id||makeID(),prev=rows.get(id)
  if(raw.id&&!prev)throw Error('手机中没有对应记录，请先同步。')
  const row={...clean({...prev,...raw},cache.config,prev||{id,kind:raw.kind}),_v:prev?._v||'',updated:Date.now()}
  if(dedupe&&!prev&&[...rows.values()].some(x=>fingerprint(x)===fingerprint(row)||row.importRef&&row.importRef===x.importRef)){skipped++;continue}
  rows.set(id,row);pending.set(id,{id,base:row._v,dedupe:!!dedupe});ids.push(id)
 }
 verify([...rows.values()],cache.config)
 const active=new Set(pending.keys())
 return {cache:{...cache,rows:[...rows.values()],pending:[...pending.values()],conflicts:cache.conflicts.filter(c=>active.has(c.id))},result:{ids,skipped}}
}
// Leave room for the authenticated envelope when a batch contains photos.
function batchCount(cache){
 let bytes=0
 const photos=new Map(cache.rows.filter(r=>r.cover).map(r=>[r.id,r.cover.length]))
 for(const [i,p] of cache.pending.slice(0,500).entries()){
  bytes+=photos.get(p.id)||0
  if(bytes>3500000)return i
 }
 return Math.min(cache.pending.length,500)
}
export function needsCoverSupport(c){
 const ids=new Set(c.pending.filter(p=>!p.deleted).map(p=>p.id))
 return c.rows.some(r=>ids.has(r.id)&&['count','birthday'].includes(r.kind))
}
export function checkCoverSupport(poll){
 if(!poll.coverSync)throw Error('请从电脑托盘退出并重开新版程序。纪念日修改已留在手机，重开后再同步。')
}
export function pullRequest(cache){
 const rows=new Map(cache.rows.map(r=>[r.id,r]))
 return {server:cache.server||'',days:cache.prefs.days,changes:cache.pending.slice(0,batchCount(cache)).map(p=>({
  id:p.id,base:p.base,row:p.deleted?null:rows.get(p.id),dedupe:p.dedupe
 }))}
}
export function accept(cache,res){
 if(!res.server||cache.server&&cache.server!==res.server)throw Error('这不是原来配对的电脑，未合并手机数据。')
 const held=new Set(res.conflicts.map(c=>c.id))
 const count=batchCount(cache)
 const pending=cache.pending.filter((p,i)=>i>=count||held.has(p.id))
 const dirty=new Set(pending.map(p=>p.id))
 const shadow=new Set(res.conflicts.map(c=>c.row?.id))
 const rows=[...res.rows.filter(r=>!dirty.has(r.id)&&!shadow.has(r.id)),...cache.rows.filter(r=>dirty.has(r.id))]
 return {...res,rows,pending,prefs:cache.prefs,last:Date.now()}
}
export function resolveOne(cache,id,source){
 const conflict=cache.conflicts.find(c=>c.id===id)
 if(!conflict||!['computer','phone'].includes(source))throw Error('请先选择要保留的版本。')
 const next={...cache,conflicts:cache.conflicts.filter(c=>c.id!==id)}
 if(source==='computer'){
  next.pending=cache.pending.filter(p=>p.id!==id)
  next.rows=cache.rows.filter(r=>r.id!==id&&r.id!==conflict.row?.id)
  if(conflict.row)next.rows.push(conflict.row)
 }else{
  const base=conflict.row?._v||''
  const keep=conflict.row?.id||id
  next.pending=cache.pending.map(p=>p.id===id?{...p,id:keep,base}:p)
  next.rows=cache.rows.map(r=>r.id===id?{...r,id:keep,_v:base}:r)
 }
 return trimmed(next,cache.prefs.days)
}
