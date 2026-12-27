import {today,stamp,alerts,plus} from './core.mjs'
import {needsCoverSupport,checkCoverSupport,newCache,trimmed,pullRequest,accept,edit,resolveOne,notices,bytes,uid} from './pocket.mjs'
const ios=globalThis.tgIOS
let database
async function localStore(value,expected){
 if(!database)database=await new Promise((resolve,reject)=>{
  const open=indexedDB.open('timegod-phone',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('offline')
  open.onsuccess=()=>resolve(open.result)
  open.onerror=()=>reject(open.error)
 })
 return new Promise((resolve,reject)=>{
  const tx=database.transaction('offline',value===undefined?'readonly':'readwrite')
  const store=tx.objectStore('offline'),old=store.get('current')
  old.onsuccess=()=>{
   if(value===undefined)return
   if(old.result?.stampId!==expected){tx.abort();return}
   if(value===null)store.delete('current')
   else store.put(value,'current')
  }
  tx.oncomplete=()=>resolve(old.result)
  tx.onabort=()=>reject(Error(tx.error?.name==='QuotaExceededError'?'手机存储不足，请先同步并减少保留天数。':'本机有另一页在编辑，请刷新后重新核对。'))
 })
}
export class Phone{
 constructor(call){
  this.call=call;this.cache=newCache();this.online=false;this.problem='';this.paused=false
  this.queue=Promise.resolve();this.seen=new Set();this.lastCheck=0
 }
 get native(){return !!ios}
 get dirty(){return this.cache.pending.length}
 get badge(){return this.cache.conflicts.length?'待处理冲突 '+this.cache.conflicts.length:this.dirty?'手机待同步 '+this.dirty:this.online?'已与电脑连接':this.cache.prefs.auto?'离线可记录':'手动同步'}
 exclusive(fn){
  const result=this.queue.then(fn)
  this.queue=result.catch(()=>{})
  return result
 }
 async persist(next){
  next={...next,stampId:uid()}
  if(ios){
   const reminders=next.prefs.banners?notices(next.rows):[]
   const res=await ios('store',{cache:next,reminders,expected:this.cache.stampId})
   this.notificationStatus=res.status
  }else await localStore(next,this.cache.stampId)
  this.cache=next
 }
 async clear(){
  if(this.dirty)throw Error('还有未上传的修改，请先同步。')
  if(ios)await ios('clear',{})
  else await localStore(null,this.cache.stampId)
  this.cache=newCache()
 }
 async open(){
  const data=ios?await ios('load',{}):await localStore()
  if(data)this.cache=data
  if(!this.cache.server)await this.sync(true)
  else if(ios){
   this.cache=trimmed(this.cache,this.cache.prefs.days)
   // First paint uses the local copy. Serialize notification scheduling
   // with subsequent edits, without blocking the calendar on iOS permissions.
   this.exclusive(()=>this.persist(this.cache)).catch(e=>{this.problem=e.message})
  }else if(this.cache.date!==today())await this.persist(trimmed(this.cache,this.cache.prefs.days))
  if(!ios&&navigator.serviceWorker&&window.isSecureContext){
   navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{this.offlineShell=true}).catch(()=>{this.offlineShell=false})
  }
  return this.view()
 }
 view(){
  const {rev,rows,config,focus,focusSeq,version}=this.cache
  return {holidays:this.cache.holidays,holidayRev:this.cache.holidayRev,holidayChecked:this.cache.holidayChecked,rev,rows:structuredClone(rows),config:structuredClone(config),focus,focusSeq,version,now:stamp(),phone:true}
 }
 async request(op,data){
  try{
   const r=await this.call(op,data)
   this.online=true;this.problem='';this.lastCheck=Date.now()
   return r
  }catch(e){
   this.problem=e.message;this.online=false;this.lastCheck=Date.now()
   if(e.status===401)this.paused=true
   throw e
  }
 }
 async exchange(c){
  if(c.pending.length&&needsCoverSupport(c))checkCoverSupport(await this.request('poll',{}))
  const response=await this.request('pocket',pullRequest(c))
  const next=accept(c,response)
  await this.persist(next)
  return next
 }
 sync(force=false){
  return this.exclusive(async()=>{
   let c=this.cache
   if(c.date!==today()){await this.persist(trimmed(c,c.prefs.days));c=this.cache;this.lastCheck=0}
   if(!force&&(!c.prefs.auto||this.paused||c.conflicts.length||!this.online&&Date.now()-this.lastCheck<14500))return false
   if(!force&&!c.pending.length&&c.date===today()&&c.days===c.prefs.days){
    const a=await this.request('poll',{})
    if(a.rev===c.rev&&a.focusSeq===c.focusSeq&&a.version===c.version&&a.holidayRev===c.holidayRev&&c.last&&stamp(c.last).slice(0,10)===today())return false
   }
   await this.exchange(c)
   this.paused=false
   return true
  })
 }
 save(data){
  return this.exclusive(async()=>{
   if(data.undo)throw Error('请在手机上打开对应记录修改。')
   const current=this.cache
   if(data.config||data.items?.some(r=>r.running||r.id&&current.rows.some(x=>x.id===r.id&&x.running))){
    if(this.dirty)throw Error('请先同步手机上的修改，再更改全局设置或计时。')
    const result=await this.request('save',data)
    await this.exchange(current)
    return result
   }
   const {cache,result}=edit(current,data)
   await this.persist(cache)
   return result
  })
 }
 async live(op,data){
  return this.exclusive(async()=>{
   if(this.dirty)throw Error('请先同步手机上的修改。')
   const r=await this.request(op,data)
   await this.exchange(this.cache)
   return r
  })
 }
 setPrefs(prefs){
  return this.exclusive(async()=>{
   const c=this.cache
   const next=trimmed({...c,prefs},prefs.days)
   if(prefs.days!==c.prefs.days)next.days=0
   await this.persist(next)
  })
 }
 resolve(id,source){
  return this.exclusive(async()=>this.persist(resolveOne(this.cache,id,source)))
 }
 storage(){return bytes(this.cache)}
 due(){
  if(!this.cache.prefs.banners)return []
  const a=alerts(this.cache.rows).filter(r=>r.when>=plus(stamp(),ios?0:-10)&&!this.seen.has(r.key)&&!localStorage.getItem('banner:'+r.key))
  return a
 }
 markSeen(a){
  for(const r of a){this.seen.add(r.key);localStorage.setItem('banner:'+r.key,'1')}
  for(const k of Object.keys(ios?window.tgPreferences||{}:localStorage))if(k.startsWith('banner:')&&!k.endsWith(today()+k.slice(-6)))localStorage.removeItem(k)
 }
}
