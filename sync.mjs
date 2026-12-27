import {randomBytes,scryptSync,createCipheriv,createDecipheriv} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {isDeepStrictEqual as equal} from 'node:util'
import {get,set,state,replaceSnapshot,need,rev} from './store.mjs'
import {defaults} from './public/core.mjs'
export function protect(value,open=false){
 if(!value)return ''
 const script='Add-Type -AssemblyName System.Security; $x=[Convert]::FromBase64String([Console]::ReadLine()); [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::'+(open?'Unprotect':'Protect')+'($x,$null,"CurrentUser"))'
 const ps=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,input:(open?value:Buffer.from(value).toString('base64'))+'\n',encoding:'utf8'})
 need(!ps.status&&ps.stdout?.trim(),'Windows 账户无法读取密钥，请在本机重新设置')
 return open?Buffer.from(ps.stdout.trim(),'base64').toString():ps.stdout.trim()
}
function derive(pass,salt){return scryptSync(pass,salt,32,{N:32768,r:8,p:1,maxmem:67108864})}
export function seal(snapshot,pass){
 const salt=randomBytes(16),nonce=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',derive(pass,salt),nonce)
 const bytes=Buffer.concat([cipher.update(JSON.stringify(snapshot)),cipher.final()])
 return Buffer.concat([Buffer.from('TGS1'),salt,nonce,cipher.getAuthTag(),bytes])
}
export function open(bytes,pass){
 try{
  need(bytes.subarray(0,4).toString()==='TGS1')
  const cipher=createDecipheriv('aes-256-gcm',derive(pass,bytes.subarray(4,20)),bytes.subarray(20,32))
  cipher.setAuthTag(bytes.subarray(32,48))
  const obj=JSON.parse(Buffer.concat([cipher.update(bytes.subarray(48)),cipher.final()]))
  if(obj.config?.sam&&!obj.config.san){obj.config.san=obj.config.sam;delete obj.config.sam}
  need(obj.config?.san&&Array.isArray(obj.rows));return obj
 }catch{throw Error('远端数据或同步口令不正确，已停止同步')}
}
export function merge(base,left,right){
 const select=(a,b,c)=>{
  if(equal(b,c)||equal(a,c))return b
  if(equal(a,b))return c
  throw Error('两台设备改动了同一项，已保留两端原件。请检查备份，再选择保留哪一端。')
 }
 const all=[base,left,right].map(o=>new Map(o.rows.map(r=>[r.id,r])))
 const rows=[]
 for(const id of new Set(all.flatMap(m=>[...m.keys()]))){
  const r=select(...all.map(m=>m.get(id)))
  if(r)rows.push(r)
 }
 return {rows,config:select(base.config,left.config,right.config)}
}
function destination(s){
 const url=new URL(s.url)
 need(url.protocol==='https:'&&!url.username&&!url.password&&!url.hash&&!url.search,'请使用 HTTPS WebDAV 文件夹地址')
 url.pathname=url.pathname.replace(/\/+$/,'')+'/TimeGod-Community-v1.bin'
 return url
}
async function request(s,method,headers={},body){
 const r=await fetch(destination(s),{method,signal:AbortSignal.timeout(30000),redirect:'error',headers:{Authorization:'Basic '+Buffer.from(s.user+':'+s.password).toString('base64'),...headers},body})
 need(r.status!==412,'远端刚刚变动，请重新同步')
 need(r.ok||method==='GET'&&r.status===404,'WebDAV 返回 '+r.status)
 return r
}
export function syncInfo(){
 const {url,user,on,last,message,conflict}=get('webdav',{})
 return {url,user,on,last,message,conflict}
}
let busy=false
export async function sync(x={}){
 need(!busy,'正在同步');busy=true
 let cfg=get('webdav',{})
 try{
  if(x.disable){set('webdav',{});set('baseline',null);return '已断开 WebDAV'}
  if(x.setup){
   need(x.pass?.length>=10&&x.user&&x.password,'需要用户名、应用密码和至少 10 位独立同步口令')
   destination(x)
   const check=await request(x,'GET')
   if(check.ok)open(Buffer.from(await check.arrayBuffer()),x.pass)
   if(cfg.url!==x.url||cfg.user!==x.user)set('baseline',null)
   cfg={url:x.url,user:x.user,secret:protect(JSON.stringify({password:x.password,pass:x.pass})),on:!!x.on,message:'已连接，尚未传输本机记录'}
   set('webdav',cfg);return cfg.message
  }
  need(cfg.secret,'请先连接 WebDAV')
  const s={...cfg,...JSON.parse(protect(cfg.secret,true))}
  const base=get('baseline'),r=await request(s,'GET')
  const etag=r.headers.get('etag')
  need(r.status===404||etag&&/^".+"$/.test(etag),'服务未提供强 ETag，已停止写入')
  const remote=r.status===404?null:open(Buffer.from(await r.arrayBuffer()),s.pass)
  const {rev:version,...local}=state()
  need(!base||remote,'远端快照已移除，请重新配置后再传输')
  let out
  if(x.resolve){
   need(cfg.conflict&&remote&&x.rev===version&&cfg.etag===etag,'请重新检查差异')
   out=x.resolve==='local'?local:remote
   if(x.resolve==='local'){
    const {backup}=await import('./store.mjs')
    backup(remote,'冲突远端')
   }
  }else{
   try{out=remote?merge(base||{rows:[],config:defaults},local,remote):local}
   catch(e){cfg.conflict=true;cfg.etag=etag;cfg.on=false;throw e}
  }
  if(!equal(local,out))replaceSnapshot(out,version,'同步前')
  if(!equal(remote,out)){
   const bytes=seal(out,s.pass)
   const res=await request(s,'PUT',remote?{'If-Match':etag}:{'If-None-Match':'*'},bytes)
   need(res.ok,'未完成上传')
  }
  set('baseline',out)
  cfg.last=Date.now();cfg.message='同步完成 · '+out.rows.length+' 条';cfg.conflict=false
  set('webdav',cfg);return cfg.message
 }catch(e){cfg.message=e.message;set('webdav',cfg);throw e}
 finally{busy=false}
}
export function startSync(){
 setInterval(()=>{if(get('webdav')?.on&&!busy)sync().catch(()=>{})},120000).unref()
}
