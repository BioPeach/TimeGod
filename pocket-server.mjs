import {createHash,createHmac,randomBytes} from 'node:crypto'
import {createRequire} from 'node:module'
import {state,commit,need,get,set,focusStatus,clean,fingerprint} from './store.mjs'
import {stamp,today} from './public/core.mjs'
import {trimmed,choices} from './public/pocket.mjs'
import {holidayData} from './holiday-update.mjs'
import {version,phoneVersion} from './update.mjs'
const nacl=createRequire(import.meta.url)('./public/lib/nacl-fast.min.js')
const token=()=>randomBytes(32).toString('base64url')
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('base64url').slice(0,24)
const mark=r=>r?{...r,_v:digest(r)}:null
function stored(name){
 const old=get(name)
 if(old)return old
 const value=token();set(name,value);return value
}
export const serverId=()=>stored('phoneLibrary')
export const validDays=n=>Number.isInteger(n)&&n>=1&&n<=3650
function project(s,n,date){
 return trimmed({rows:s.rows,config:s.config},n,date)
}
function estimates(s,n,date){
 return [...new Set([...choices,n])].sort((a,b)=>a-b).map(days=>{
  const data=project(s,days,date)
  return {days,count:data.rows.length,bytes:Buffer.byteLength(JSON.stringify(data))}
 })
}
export function mobileStats(n=14){
 need(validDays(n),'保存天数应为 1 至 3650 的整数')
 const s=state();s.rows=s.rows.map(mark)
 return estimates(s,n,today())
}
function same(r,other,config){
 if(!r||!other)return !r&&!other
 if(r.kind!==other.kind||r.running)return false
 try{return JSON.stringify(clean(r,config,r))===JSON.stringify(clean(other,config,r))}
 catch{return false}
}
export function reconcile(v){
 const server=serverId(),date=today(),{days,changes=[]}=v
 need(validDays(days),'保存天数应为 1 至 3650 的整数')
 need(Array.isArray(changes)&&changes.length<=500&&new Set(changes.map(x=>x.id)).size===changes.length,'请分批同步')
 need(v.server===server||!v.server&&!changes.length,'配对的电脑不一致，请连接原来的电脑。')
 let s=state()
 const map=new Map(s.rows.map(r=>[r.id,r])),items=[],remove=[],insert=new Set(),conflicts=[]
 const touched=new Set(changes.map(r=>r.id))
 for(const {id,base,row,dedupe} of changes){
  need(typeof id==='string'&&/^[a-zA-Z][\w-]{0,60}$/.test(id)&&typeof base==='string'&&(row===null||row?.id===id),'待同步记录格式不正确')
  const old=map.get(id)
  if(same(old,row,s.config))continue
  if(!old&&row&&!base){
   const unique=['habit','rest','review'].includes(row.kind)
   const other=s.rows.find(x=>x.kind===row.kind&&!touched.has(x.id)&&(
    unique&&x.day===row.day&&x.habit===row.habit&&x.view===row.view||
    row.importRef&&row.importRef===x.importRef||dedupe&&fingerprint(x)===fingerprint(row)))
   if(other){
    if(!same(other,row,s.config))conflicts.push({id,row:mark(other),running:!!other.running})
    continue
   }
  }
  if(base!==(old?digest(old):'')||old?.running){
   conflicts.push({id,row:mark(old),running:!!old?.running})
   continue
  }
  if(!row){if(old)remove.push(id);continue}
  need(!row.running&&(!row.focusId||row.focusId===old?.focusId),'实时计时或专注记录需要连接电脑后操作')
  if(!old)insert.add(id)
  items.push(row)
 }
 if(items.length||remove.length){
  // The revision is checked again inside SQLite's write transaction. A phone can
  // submit explicit creates/changes/deletes only, never replace a whole snapshot.
  commit({rev:s.rev,items,remove},'手机同步',undefined,insert)
  s=state()
 }
 s.rows=s.rows.map(mark)
 return {...project(s,days,date),...holidayData(),server,rev:s.rev,version,now:stamp(),conflicts,estimates:estimates(s,days,date),...focusStatus()}
}

// A dedicated one-use QR key authenticates the iOS channel even with a local
// self-signed HTTPS endpoint. No URL ever carries the permanent device secret.
const used=new Map()
const derive=id=>createHmac('sha256',Buffer.from(stored('phoneBoxRoot'),'base64url')).update(id).digest()
const encode=b=>Buffer.from(b).toString('base64url')
export function iosMessage(envelope,pair,consume,run,hosts=[],autoHost=hosts.length>1){
 const {id,nonce,cipher}=envelope,now=Date.now()
 need(typeof id==='string'&&typeof nonce==='string'&&typeof cipher==='string'&&/^[\w-]{32}$/.test(nonce),'同步消息格式错误')
 const linking=id==='link'
 if(linking)need(pair?.ios&&pair.expires>now,'请重新扫码')
 else need(id.startsWith('ios-')&&get('phones',[]).includes(id),'手机未配对')
 const key=linking?Buffer.from(pair.ios,'base64url'):derive(id)
 const raw=nacl.secretbox.open(Buffer.from(cipher,'base64url'),Buffer.from(nonce,'base64url'),key)
 need(raw,'无法验证手机')
 const {op,ts,data}=JSON.parse(Buffer.from(raw).toString())
 need(Number.isFinite(ts)&&Math.abs(now-ts)<180000,'请将两端时间设为自动')
 for(const [k,until] of used)if(until<=now)used.delete(k)
 need(!used.has(nonce),'请重新发起同步')
 used.set(nonce,now+360000)
 let reply
 try{
  // A phone can race authenticated probes on two routes. Only the later,
  // single link request may consume a ticket or register the device.
  if(op==='probe')reply={server:serverId(),hosts,autoHost}
  else if(linking){
   need(op==='link'&&(!data.server||data.server===serverId()),'这不是原来配对的电脑')
   const device='ios-'+token()
   set('phones',[...get('phones',[]).slice(-11),device])
   consume()
   reply={device,key:encode(derive(device)),server:serverId(),hosts,autoHost}
  }else{
   reply=run(op,data,id)
   // Existing Scriptable clients read version on both paths to decide
   // whether to offer the signed script. Leave browser sync unchanged.
   if((op==='poll'||op==='pocket')&&reply?.version===version)
    reply={...reply,version:phoneVersion,desktopVersion:version,hosts,autoHost}
  }
 }catch(e){reply={error:e.message}}
 const n=randomBytes(24)
 return {nonce:encode(n),cipher:encode(nacl.secretbox(Buffer.from(JSON.stringify({nonce,reply})),n,key))}
}
