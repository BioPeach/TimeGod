import {defaultPlans,focusTime,focusSegments,focusMatch,classify,priorities,spans} from './public/projects.mjs'
import {coachDefaults,activities} from './public/fitness.mjs'
import {DatabaseSync} from 'node:sqlite'
import path from 'node:path'
import fs from 'node:fs'
import {randomUUID,createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {validDay,validTime,validStamp,defaults,stamp,today,diff,joys,plus} from './public/core.mjs'
export const base=import.meta.dirname,dir=process.env.TG_DATA||path.join(base,'data')
fs.mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(path.join(dir,'time.sqlite'))
db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL); CREATE TABLE IF NOT EXISTS receipts(k TEXT PRIMARY KEY,body TEXT NOT NULL)')
export const get=(k,def=null)=>{const v=db.prepare('SELECT v FROM meta WHERE k=?').get(k);return v?JSON.parse(v.v):def}
export const set=(k,v)=>db.prepare('INSERT OR REPLACE INTO meta VALUES(?,?)').run(k,JSON.stringify(v))
export const rev=()=>get('revision',0)
if(!get('coachSince'))set('coachSince',today())
function upgrade(c){
 const categories=[...c.categories,...defaults.categories.filter(v=>!c.categories.some(x=>x.id===v.id))]
 return {...c,categories,plans:c.plans??structuredClone(defaultPlans),
  exercise:{...coachDefaults,since:get('coachSince'),...c.exercise}}
}
export function state(){
 const {rows,config,revision}=db.prepare("SELECT (SELECT json_group_array(json(body)) FROM records) rows,(SELECT v FROM meta WHERE k='rules') config,(SELECT v FROM meta WHERE k='revision') revision").get()
 const list=JSON.parse(rows),settings=config?JSON.parse(config):structuredClone(defaults)
 // Early installations could contain a legacy category without a saved configuration.
 if(list.some(x=>x.cat==='life')&&!settings.categories.some(x=>x.id==='life'))settings.categories.push({id:'life',name:'生活',color:'#F28B56',cost:0})
 return {rev:Number(revision||0),config:upgrade(settings),rows:list}
}
export function need(ok,msg='请检查输入'){if(!ok)throw Error(msg)}
function str(x,n=120){need(x==null||typeof x==='string','请输入文本');need(!x||x.length<=n,'最多 '+n+' 字');return (x||'').trim()}
function number(x,max,min=0,int=false){need(Number.isFinite(x)&&x>=min&&x<=max&&(!int||Number.isInteger(x)),'数值范围为 '+min+' 至 '+max);return x}
function key(k){need(typeof k==='string'&&/^[a-zA-Z][\w-]{0,60}$/.test(k)&&!Object.hasOwn(Object.prototype,k)&&k!=='hidden','编号无效');return k}
export function rules(c){
 c=upgrade(c)
 const f=c.exercise
 need(validDay(f.since)&&(f.at==='24:00'||validTime(f.at)),'请核对运动提醒日期和时间')
 const out={san:{},exercise:{since:f.since,at:f.at,kg:f.kg==null?null:number(f.kg,600,1),days:number(f.days,365,1,true),cost:number(f.cost,1000),step:number(f.step,1000),bonus:number(f.bonus,1000),notify:!!f.notify}}
 // Legacy ceiling is retained in backups but no longer limits starting or actual scores.
 for(const k in defaults.san)out.san[k]=number(c.san[k]??defaults.san[k],10000,k==='start'?-10000:0)
 for(const k of ['categories','habits']){
  // Allow room for new built-in categories when upgrading a full list.
  const limit=k==='categories'?50:40
  need(Array.isArray(c[k])&&c[k].length<=limit,'最多 '+limit+' 项')
  const seen=new Set()
  out[k]=c[k].map(x=>{
   const id=key(x.id),name=str(x.name,22)
   need(name&&/^#[0-9a-fA-F]{6}$/.test(x.color)&&!seen.has(id),'请检查名称、颜色和编号')
   seen.add(id)
   return {id,name,color:x.color,...(k==='categories'?{cost:number(x.cost,1000,-1000)}:{cycle:x.cycle==="month"?"month":"week",target:number(x.target,x.cycle==="month"?31:7,1,true),archived:!!x.archived})}
  })
  if(k==='categories')need(defaults.categories.every(o=>seen.has(o.id)),'需保留基础分类')
 }
 if(c.taskOrder!=null){
  need(Array.isArray(c.taskOrder),'待办顺序无效')
  out.taskOrder=c.taskOrder.map(key)
  need(new Set(out.taskOrder).size===out.taskOrder.length,'待办顺序有重复')
  if(c.taskFlat===true)out.taskFlat=true
 }
 need(Array.isArray(c.plans)&&c.plans.length<=100,'最多 100 个专注项目')
 const names=new Set()
 out.plans=c.plans.map(p=>{
  const name=str(p.name,60),cat=key(p.cat),color=str(p.color,7)
  need(name&&!names.has(name)&&out.categories.some(x=>x.id===cat)&&/^#[0-9a-f]{6}$/i.test(color),'请检查项目名称、颜色与日历分类，项目不能重名')
  names.add(name)
  need(Array.isArray(p.lines)&&p.lines.length<=100,'每个项目最多 100 个小项目')
  const lines=p.lines.map(([l,w])=>[str(l,60),str(w,500)])
  need(lines.every(([n])=>n)&&new Set(lines.map(([n])=>n)).size===lines.length,'小项目需有名称且不能重复')
  return {name,cat,color,match:str(p.match,500),lines}
 })
 return out
}
export function clean(x,c,old,now=stamp()){
 const kind=x.kind
 need(['event','task','memo','birthday','count','habit','rest','joy','review'].includes(kind),'记录类型无效')
 need(!old||old.kind===kind,'请新建另一种类型的记录')
 const r={id:old?.id||'r'+randomUUID(),kind,title:str(x.title,500),note:str(x.note,30000),project:str(x.project),private:!!x.private}
 if(!['habit','rest','review'].includes(kind))need(r.title,'请填写名称或内容')
 if(['event','memo','task'].includes(kind))r.line=str(x.line)
 if(kind==='event'){
  if(['work','break'].includes(x.shiftMode))r.shiftMode=x.shiftMode
  need(validStamp(x.start),'开始日期或时间不正确')
  if(x.excludeFocus)r.excludeFocus=true
  if(x.focusId||old?.focusId){
   r.focusId=key(old?.focusId||x.focusId)
   r.focusMs=number(old?.focusMs??x.focusMs,366*86400000,1,true)
   if(old?.focusLink||x.focusLink)r.focusLink=key(old?.focusLink||x.focusLink)
   r.private=true
  }
  r.cat=c.categories.find(o=>o.id===x.cat)?.id||'study'
  r.start=x.start;r.running=!!x.running;r.allDay=!!x.allDay;r.win=!!x.win
  if(r.running){
   need(!r.allDay&&x.start<=now,'计时须从现在或过去开始')
   r.end=null
  }else{
   need(validStamp(x.end)&&x.end>r.start,'结束时间需要晚于开始时间')
   need(diff(x.end,r.start)<=1440*366,'一次活动最多记录 366 天')
   r.end=x.end
  }
  r.day=x.start.slice(0,10)
  if(x.training||old?.training){
   const t=x.training||old.training
   need(Object.hasOwn(activities,t.type)&&!r.allDay&&!r.running&&r.end<=now&&diff(r.end,r.start)<=1440,'请选择运动类型，结束时间不能晚于现在，时长最多 24 小时')
   r.training={type:t.type,kg:t.kg==null?null:number(t.kg,600,1),met:number(t.met,30,1)}
   r.private=true;r.cat='sport';r.win=false
  }
  if(x.importRef||old?.importRef){
   r.private=true;r.importRef=str(x.importRef||old.importRef,64);need(/^[a-f0-9]{64}$/.test(r.importRef))
  }
  if(x.taskId)r.taskId=key(x.taskId)
 }else if(kind==='birthday'){
  r.month=number(x.month,12,1,true);r.num=number(x.num,x.lunar?30:31,1,true)
  r.lunar=!!x.lunar;r.leap=r.lunar&&!!x.leap
  need(x.lunar||validDay('2000-'+String(x.month).padStart(2,0)+'-'+String(x.num).padStart(2,0)),'请检查生日月份和日期')
  r.private=true
 }else{
  r.day=x.day||''
  need((kind==='task'&&!r.day)||validDay(r.day),'请设置日期')
  if(kind==='task'){
   r.priority=Object.hasOwn(priorities,x.priority)?x.priority:'normal'
   r.span=Object.hasOwn(spans,x.span)?x.span:'single'
   r.active=!!x.active;r.done=x.done===true?(old?.done||today()):x.done||''
   need(!r.done||validDay(r.done),'完成日期不正确')
  }else if(kind==='joy'){
   need(Object.hasOwn(joys,x.tag),'请选择快乐类型');r.tag=x.tag;r.mult=number(x.mult??1,100)
   need(validTime(x.at),'请填写时间')
  }else if(kind==='rest'){
   need(r.day<=today(),'请勿提前打卡');r.private=true
  }else if(kind==='habit'){
   need(r.day<=today(),'请勿提前打卡')
   need(c.habits.some(h=>h.id===x.habit),'未找到习惯');r.habit=x.habit
  }else if(kind==='review'){need(['day','week','month','year'].includes(x.view));r.view=x.view;r.private=true}
 }
 if(x.at){need(validTime(x.at));r.at=x.at}
 if(['task','count','birthday','event'].includes(kind)){
  r.remind=!!x.remind
  need(!r.remind||r.day||kind==='birthday','提醒需要日期')
  r.lead=number(x.lead??0,525600,0,true)
 }
 return r
}
function verify(rows,c){
 need(new Set(rows.map(x=>x.id)).size===rows.length,'重复编号')
 need(rows.filter(x=>x.running).length<=1,'已有计时，请先暂停或结束')
 const sessions=rows.filter(x=>x.training).sort((a,b)=>a.start.localeCompare(b.start))
 for(let i=1;i<sessions.length;i++)need(sessions[i].start>=sessions[i-1].end,'这段时间已有运动记录，请调整起止时间')
 const ticks=new Set()
 for(const x of rows){
  need(c.categories.some(k=>k.id===x.cat)||x.kind!=='event','请保留已用的分类')
  if(x.kind==='habit'||x.kind==='rest'||x.kind==='review'){
   const k=x.kind+':'+(x.habit||x.view||'')+':'+x.day
   need(!ticks.has(k),'这一天已有同一条记录');ticks.add(k)
   if(x.habit)need(c.habits.some(k=>k.id===x.habit),'仍有习惯记录')
  }
 }
}
export const fingerprint=r=>JSON.stringify(r.kind==='event'?[r.kind,r.start,r.end,r.title]:[r.kind,r.day,r.title,r.at,r.project,r.line,r.tag,r.habit,r.view,r.month,r.num])
function tx(fn){
 db.exec('BEGIN IMMEDIATE')
 try{const v=fn();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}
}
export function backup(s=state(),prefix='手动'){
 const folder=path.join(dir,'backups')
 fs.mkdirSync(folder,{recursive:true})
 const file=prefix+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json'
 fs.writeFileSync(path.join(folder,file),JSON.stringify(s,null,2),{flag:'wx'})
 return file
}
function save(s,changed,deleted,c,origin){
 const old=new Map(s.rows.map(x=>[x.id,x])),a=new Map(old)
 for(const id of deleted){need(a.has(id),'记录已不存在');a.delete(id)}
 for(const r of changed)a.set(r.id,r)
 if(c.taskOrder)c={...c,taskOrder:c.taskOrder.filter(id=>a.get(id)?.kind==='task')}
 const activeFocus=get('focusSession')
 if(activeFocus)need(c.categories.some(x=>x.id===activeFocus.cat),'请先结束这个分类下的专注')
 verify([...a.values()],c)
 const ids=new Set([...deleted,...changed.map(x=>x.id)])
 set('undo',{prev:[...ids].flatMap(id=>old.has(id)?[old.get(id)]:[]),add:[...ids].filter(id=>!old.has(id)),config:s.config,origin})
 const put=db.prepare('INSERT OR REPLACE INTO records VALUES(?,?)')
 for(const id of deleted)db.prepare('DELETE FROM records WHERE id=?').run(id)
 for(const r of changed)put.run(r.id,JSON.stringify(r))
 set('rules',c);set('revision',s.rev+1)
 return {rev:s.rev+1,ids:changed.map(x=>x.id),removed:deleted.length}
}
export function commit(input,origin='本机',before){
 return tx(()=>{
  const req=input.requestId?str(input.requestId,120):null
  const hash=createHash('sha256').update(JSON.stringify(input)).digest('hex')
  if(req){
   const hit=db.prepare('SELECT body FROM receipts WHERE k=?').get(req)
   if(hit){const p=JSON.parse(hit.body);need(p.hash===hash,'同一请求编号已被使用');return p.result}
  }
  const s=state()
  if(input.rev!==s.rev)throw Object.assign(Error('另一处刚修改了记录，请核对最新数据后重试'),{code:'REVISION_CONFLICT'})
  if(before)before(s)
  if(input.undo){
   const u=get('undo');need(u,'暂无可撤销的操作')
   const res=save(s,u.prev,u.add,upgrade(u.config),origin)
   set('undo',null)
   return res
  }
  const c=input.config?rules(input.config):s.config
  const changed=[],deleted=input.remove||[],items=input.items||[],keys=new Set(s.rows.map(fingerprint))
  const references=new Set(s.rows.map(x=>x.importRef).filter(Boolean))
  need(Array.isArray(items)&&Array.isArray(deleted)&&items.length<=10000&&deleted.length<=10000,'单次最多 10000 条')
  let skipped=0
  for(const item of items){
   const old=item.id?s.rows.find(r=>r.id===item.id):null
   need(!item.id||old,'找不到原记录')
   const smart=!old&&!item.line&&!(item.kind==='event'&&!item.project&&focusMatch(item,c.plans))&&item.autoLine!==false&&['event','task','memo'].includes(item.kind)&&!item.training&&!item.importRef&&!item.shiftMode&&!item.allDay&&(!item.cat||['study','work'].includes(item.cat))
   const r=clean(smart?{...item,...classify(item,s.rows)}:item,c,old)
   if(input.dedupe&&!old&&(keys.has(fingerprint(r))||r.importRef&&references.has(r.importRef))){skipped++;continue}
   if(r.importRef)references.add(r.importRef)
   keys.add(fingerprint(r))
   r.updated=Date.now();r.source=origin
   changed.push(r)
  }
  need(changed.length||deleted.length||input.config||skipped,'没有要保存的内容')
  need(new Set([...changed.map(x=>x.id),...deleted]).size===changed.length+deleted.length,'重复修改同一记录')
  const result={...save(s,changed,deleted,c,origin),skipped}
  if(req)db.prepare('INSERT INTO receipts VALUES(?,?)').run(req,JSON.stringify({hash,result}))
  return result
 })
}
export function replaceSnapshot(incoming,expected,why){
 return tx(()=>{
  const s=state()
  need(s.rev===expected,'期间发生了修改，请重试')
  const c=rules(incoming.config)
  const rows=incoming.rows.map(x=>{
   key(x.id)
   return {...clean(x,c,x),source:str(x.source),updated:Number(x.updated)||0}
  })
  verify(rows,c)
  backup(s,why)
  return save(s,rows.filter(x=>!equal(s.rows.find(y=>y.id===x.id),x)),s.rows.filter(x=>!rows.some(y=>y.id===x.id)).map(x=>x.id),c,why)
 })
}
export function timerPlan(s,op,data={},at=stamp()){
 const current=s.rows.find(r=>r.running),items=[]
 need(validStamp(at)&&at<=stamp(),'请使用北京时间的有效时间')
 if(op==='pause'||op==='stop'||(op==='start'&&current)){
  need(current,'当前没有计时')
  need(at>current.start,'不足一分钟，可稍后结束或直接编辑时间')
  items.push({...current,end:at,running:false,win:!!data.win&&op==='stop'})
 }
 if(op==='start'||op==='resume'){
  const previous=op==='resume'?s.rows.find(x=>x.id===data.id&&x.kind==='event'):data
  need(previous&&!previous.running&&!previous.training,'请选择要继续的记录')
  need(op!=='resume'||!current,'请先结束当前计时')
  items.push({kind:'event',title:previous.title,project:previous.project,line:previous.line,autoLine:previous.autoLine,note:previous.note,private:previous.private,cat:previous.cat,start:at,taskId:previous.taskId,running:true})
 }
 need(items.length,'计时操作无效')
 return {items,rev:s.rev}
}
// Only the local, paired UI can operate this clock. A sequence number guards stale tabs.
export const focusStatus=()=>({focus:get('focusSession'),focusSeq:get('focusSeq',0),clock:Date.now()})
export function focusAction(v,now=Date.now()){
 return tx(()=>{
  let {focus:f,focusSeq:seq}=focusStatus()
  need(v.seq===seq,'专注状态已变化，请刷新')
  const op=v.op
  if(op==='start'){
   need(!f,'已有一段专注')
   const s=state(),cat=key(v.cat),project=str(v.project),line=str(v.line),link=v.link?key(v.link):''
   need(project&&s.config.categories.some(x=>x.id===cat),'请选择项目与日历分类')
   if(link)need(s.rows.some(x=>x.id===link&&x.kind==='event'&&!x.allDay&&!x.focusId),'原时段已改变，请刷新')
   f={id:'f'+randomUUID(),cat,project,line,link,follow:!!v.follow,title:str(v.title,500)||line||project,
    target:number(v.minutes,1440,0,true)*60000,parts:[],live:now}
  }else{
   need(f,'没有进行中的专注')
   const {due}=focusTime(f,now)
   if(op==='stop'||due!=null&&due<=now){
    const s=state()
    const records=focusSegments(f,now,s.rows,s.config.plans).map(x=>({...clean({...x,kind:'event',focusId:f.id,private:true},s.config),updated:now,source:'专注计时'}))
    if(records.length)save(s,records,[],s.config,'专注计时')
    f=null
   }else if(op==='pause'){
    need(f.live!=null,'已经暂停')
    if(now>f.live)f.parts.push([f.live,now])
    f.live=null
   }else if(op==='resume'){need(f.live==null,'专注正在进行');f.live=now}
   else if(op==='cancel')f=null
   else throw Error('专注操作无效')
  }
  set('focusSession',f);set('focusSeq',seq+1)
  return focusStatus()
 })
}
export function finishDue(now=Date.now()){
 const f=get('focusSession')
 if(!f?.target||f.live==null||focusTime(f,now).due>now)return false
 focusAction({op:'stop',seq:get('focusSeq',0)},now)
 return true
}
