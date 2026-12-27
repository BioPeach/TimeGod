import {defaultPlans,focusTime,focusSegments,focusMatch,classify} from './public/projects.mjs'
import {coachDefaults} from './public/fitness.mjs'
import {DatabaseSync} from 'node:sqlite'
import path from 'node:path'
import fs from 'node:fs'
import {randomUUID,createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {validDay,validTime,validStamp,defaults,stamp,today,diff,plus} from './public/core.mjs'
export const base=import.meta.dirname,dir=process.env.TG_DATA||path.join(base,'data')
const databaseFile=path.join(dir,'time.sqlite')
let writer
// Discovery and read-only MCP calls must not create a database or initialize settings.
function writable(){
 if(writer)return writer
 fs.mkdirSync(dir,{recursive:true})
 const db=new DatabaseSync(databaseFile)
 try{
  db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL); CREATE TABLE IF NOT EXISTS receipts(k TEXT PRIMARY KEY,body TEXT NOT NULL)')
  if(!get('coachSince',null,db))db.prepare("INSERT OR IGNORE INTO meta VALUES('coachSince',?)").run(JSON.stringify(today()))
  writer=db
  return db
 }catch(e){db.close();throw e}
}
export const get=(k,def=null,db=writable())=>{const v=db.prepare('SELECT v FROM meta WHERE k=?').get(k);return v?JSON.parse(v.v):def}
export const set=(k,v)=>writable().prepare('INSERT OR REPLACE INTO meta VALUES(?,?)').run(k,JSON.stringify(v))
export const rev=()=>get('revision',0)
function upgrade(c,db){
 if(c.sam&&!c.san){c.san=c.sam;delete c.sam}
 const old=c.categories
 if(!c.iosNine){
  c={...c,iosNine:true,categories:defaults.categories.map(v=>(old.find(x=>x.id===v.id)??v))
   .concat(old.filter(v=>v.id!=='life'&&!defaults.categories.some(x=>x.id===v.id)))}
 }
 return {...c,plans:c.plans??structuredClone(defaultPlans),
  exercise:{...coachDefaults,since:get('coachSince',null,db),...c.exercise}}
}
export function state(db=writable()){
 const {rows,config,revision}=db.prepare("SELECT (SELECT json_group_array(json(body)) FROM records) rows,(SELECT v FROM meta WHERE k='rules') config,(SELECT v FROM meta WHERE k='revision') revision").get()
 return {rev:Number(revision||0),config:upgrade(config?JSON.parse(config):structuredClone(defaults),db),rows:JSON.parse(rows).map(legacy)}
}
import {need,str,number,key,legacy,clean,verify,fingerprint} from './public/records.mjs'
export {need,clean,fingerprint}
export function rules(c){
 c=upgrade(c)
 const f=c.exercise
 need(validDay(f.since)&&(f.at==='24:00'||validTime(f.at)),'请核对运动提醒日期和时间')
 const out={san:{},exercise:{since:f.since,at:f.at,kg:f.kg==null?null:number(f.kg,600,1),days:number(f.days,365,1,true),cost:number(f.cost,1000),step:number(f.step,1000),bonus:number(f.bonus,1000),notify:!!f.notify}}
 // Legacy ceiling is retained in backups but no longer limits starting or actual scores.
 for(const k in defaults.san)out.san[k]=number(c.san[k]??defaults.san[k],10000,k==='start'?-10000:0)
 for(const k of ['categories','habits']){
  need(Array.isArray(c[k])&&c[k].length<=40,'最多 40 项')
  const seen=new Set()
  out[k]=c[k].map(x=>{
   const id=key(x.id),name=str(x.name,22)
   need(name&&/^#[0-9a-fA-F]{6}$/.test(x.color)&&!seen.has(id),'请检查名称、颜色和编号')
   seen.add(id)
   return {id,name,color:x.color,...(k==='categories'?{cost:number(x.cost,1000,-1000)}:{cycle:x.cycle==="month"?"month":"week",target:number(x.target,x.cycle==="month"?31:7,1,true),archived:!!x.archived})}
  })
  if(k==='categories')need(defaults.categories.every(o=>seen.has(o.id)),'需保留基础分类')
 }
 out.iosNine=true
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
function tx(fn){
 const db=writable()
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
 const db=writable()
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
export function commit(input,origin='本机',before,insertIds=new Set()){
 return tx(()=>{
  const db=writable()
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
   const res=save(s,u.prev.map(legacy),u.add,upgrade(u.config),origin)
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
   need(!item.id||old||insertIds.has(item.id),'找不到原记录')
   const smart=!old&&!item.line&&!(item.kind==='event'&&!item.project&&focusMatch(item,c.plans))&&item.autoLine!==false&&['event','task','memo'].includes(item.kind)&&!item.training&&!item.importRef&&!item.shiftMode&&!item.allDay&&(!item.cat||['study','work'].includes(item.cat))
   const r=clean(smart&&!insertIds.has(item.id)?{...item,...classify(item,s.rows)}:item,c,old)
   if(!old&&insertIds.has(item.id))r.id=key(item.id)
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

// Try SQLite's normal read-only transaction first. A restricted Windows process can
// read all three files yet cannot map the WAL index with the flags SQLite requests.
export function openAssistantReader(){
 let db
 try{
  db=new DatabaseSync(databaseFile,{readOnly:true,timeout:1200})
  db.exec('PRAGMA query_only=ON; PRAGMA temp_store=MEMORY; BEGIN')
  db.prepare('SELECT 1 FROM meta LIMIT 1').get()
  return db
 }catch(e){
  db?.close()
  if(e.code!=='ERR_SQLITE_ERROR'||![8,14].includes(e.errcode&255)||process.platform!=='win32')throw e
  return readCommittedImage()
 }
}

// Windows x64 only. Never read unlocked bytes as an independent SQLite database:
// check both index headers, the entire committed WAL prefix and its final checksum.
// https://sqlite.org/walformat.html and https://sqlite.org/fileformat2.html#walformat
const unstable='数据库正在切换或校验未通过。请打开开源版后重试。'
function prefix(file,length,optional=false){
 let fd
 try{
  fd=fs.openSync(file,'r')
  const size=fs.fstatSync(fd).size
  if(optional&&!size)return Buffer.alloc(0)
  const n=length??size
  need(n<=128*1024*1024&&n<=size,unstable)
  const bytes=Buffer.alloc(n)
  for(let pos=0;pos<n;){
   const taken=fs.readSync(fd,bytes,pos,n-pos,pos)
   need(taken>0,unstable)
   pos+=taken
  }
  return bytes
 }catch(e){
  if(optional&&e.code==='ENOENT')return Buffer.alloc(0)
  throw e
 }finally{if(fd!==undefined)fs.closeSync(fd)}
}
function walChecksum(b,start,end,big=false,a=0,c=0){
 const read=big?b.readUInt32BE.bind(b):b.readUInt32LE.bind(b)
 for(let i=start;i<end;i+=8){
  a=(a+read(i)+c)>>>0
  c=(c+read(i+4)+a)>>>0
 }
 return [a,c]
}
function indexHeader(){
 const h=prefix(databaseFile+'-shm',96,true)
 if(h.length){
  need(h.subarray(0,48).equals(h.subarray(48))&&h.readUInt32LE(0)===3007000&&h[12]===1,unstable)
  const [a,b]=walChecksum(h,0,40)
  need(a===h.readUInt32LE(40)&&b===h.readUInt32LE(44),unstable)
 }
 return h
}
function applyCommittedFrames(main,h){
 const frames=h.length?h.readUInt32LE(16):0
 if(!frames){
  need(!fs.statSync(databaseFile+'-wal',{throwIfNoEntry:false})?.size,unstable)
  return main
 }
 const page=h.readUInt16LE(14)===1?65536:h.readUInt16LE(14)
 const count=h.readUInt32LE(20)
 need(page>=512&&page<=65536&&(page&(page-1))===0&&count>0&&page*count<=128*1024*1024,unstable)
 const wal=prefix(databaseFile+'-wal',32+frames*(24+page))
 const magic=wal.readUInt32BE(0),big=magic===0x377f0683
 need((big||magic===0x377f0682)&&wal.readUInt32BE(4)===3007000&&wal.readUInt32BE(8)===page,unstable)
 const salt=h.subarray(32,40)
 need(salt.equals(wal.subarray(16,24)),unstable)
 let [a,b]=walChecksum(wal,0,24,big)
 need(a===wal.readUInt32BE(24)&&b===wal.readUInt32BE(28),unstable)
 const image=Buffer.alloc(count*page)
 main.copy(image)
 for(let offset=32;offset<wal.length;offset+=24+page){
  const pg=wal.readUInt32BE(offset),end=offset+24+page
  need(pg>0&&salt.equals(wal.subarray(offset+8,offset+16)),unstable)
  const head=walChecksum(wal,offset,offset+8,big,a,b)
  const checksum=walChecksum(wal,offset+24,end,big,...head)
  a=checksum[0];b=checksum[1]
  need(a===wal.readUInt32BE(offset+16)&&b===wal.readUInt32BE(offset+20),unstable)
  if(end===wal.length)need(wal.readUInt32BE(offset+4)===count,unstable)
  if(pg<=count)wal.copy(image,(pg-1)*page,offset+24,end)
 }
 need(a===h.readUInt32LE(24)&&b===h.readUInt32LE(28),unstable)
 return image
}
export function readCommittedImage(){
 const h=indexHeader()
 const main=prefix(databaseFile)
 need(main.length>=100&&main.toString('ascii',0,16)==='SQLite format 3\0'&&main[18]===2&&main[19]===2,unstable)
 const image=applyCommittedFrames(main,h)
 need(h.equals(indexHeader())&&main.equals(prefix(databaseFile))&&h.equals(indexHeader()),unstable)
 // sqlite3_deserialize requires rollback format in the private in-memory image.
 image[18]=image[19]=1
 const db=new DatabaseSync(':memory:')
 try{
  db.deserialize(image)
  db.exec('PRAGMA query_only=ON; PRAGMA temp_store=MEMORY; PRAGMA trusted_schema=OFF')
  need(db.prepare('PRAGMA quick_check(1)').get().quick_check==='ok',unstable)
  return db
 }catch(e){db.close();throw e}
}
