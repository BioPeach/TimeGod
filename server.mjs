import {holidayData,holidayStatus,checkHolidays} from './holiday-update.mjs'
import {fitnessReminder} from './public/fitness.mjs'
import fs from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import path from 'node:path'
import os from 'node:os'
import {randomBytes,randomInt,createHash,X509Certificate} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {base,dir,get,set,rev,state,focusStatus,focusAction,finishDue,commit,timerPlan,backup,need,replaceSnapshot} from './store.mjs'
import {alerts,stamp,today,san,sanTier} from './public/core.mjs'
import {sync,syncInfo,startSync} from './sync.mjs'
import {assistant,modelDraft,saveModel} from './api.mjs'
import {stage,version,pauseInstall} from './update.mjs'
import {mobileStats,reconcile,iosMessage,serverId} from './pocket-server.mjs'
import {widgetSettings,updateWidgets,refreshWidgets,updateWidgetTheme} from './widgets.mjs'
import {widgetPacket} from './public/pocket.mjs'
const {Lunar}=createRequire(import.meta.url)('./public/lib/lunar.js')
const port=Number(process.env.TG_PORT||17895),local='127.0.0.1:'+port
const token=()=>randomBytes(32).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('hex')
const desktop=token(),ticketPath=path.join(dir,'launch.key')
let ticket=token(),pair=null,updateBusy=false,mobileError='',mobileMode='auto',mobileAddresses=[]
const mobileServers=new Map()
const mobileHosts=()=>mobileAddresses.map(a=>a+':'+(port+1))
function rotate(){ticket=token();fs.writeFileSync(ticketPath,ticket)}
// Keep manual private addresses available, but never infer a trusted VPN
// from a CGNAT prefix alone, or enable every virtual machine interface.
function mobileNetworks(){
 if(process.env.TG_TEST==='loopback')return [{name:'WLAN',kind:'lan',address:'127.0.0.1'},{name:'Tailscale',kind:'tail',address:'127.0.0.2'}]
 const out=[]
 for(const [name,entries] of Object.entries(os.networkInterfaces())){
  for(const {address,family,internal} of entries){
   if(family!=='IPv4'||internal||out.some(x=>x.address===address))continue
   const lan=/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address)
   const tail=/^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(address)
   if(!lan&&!tail)continue
   const physical=/^(WLAN|Wi-?Fi|Ethernet|Wireless Network Connection|无线网络连接|无线局域网|以太网|本地连接|en\d+|eth\d+|wlan\d+)( \d+)?$/i.test(name)
   const kind=lan&&physical?'lan':tail&&/^Tailscale( \d+)?$/i.test(name)?'tail':''
   out.push({name,address,kind})
  }
 }
 return out
}
function automaticNetworks(nets,prefs,preferred){
 return ['lan','tail'].map(kind=>{
  const choices=nets.filter(n=>n.kind===kind&&(!prefs[kind]||n.name===prefs[kind]))
  return choices.find(n=>n.address===preferred)||choices[0]
 }).filter(Boolean)
}
function info(){
 const m=get('model')||{},nets=mobileNetworks(),mobile=mobileAddresses[0]||''
 const autoAddresses=automaticNetworks(nets,get('mobileRoute')||{},mobile).map(n=>n.address)
 return {version,path:base,data:dir,exe:path.join(base,'runtime','node.exe'),bridge:path.join(base,'assistant.mjs'),sync:syncInfo(),model:{url:m.url,model:m.model,key:!!m.key},
  addresses:nets.map(n=>n.address),autoAddresses,mobile,mobileMode,mobileAddresses,certHash:mobileServers.get(mobile)?.certHash||'',mobileError,paired:get('phones',[]).length,
  api:get('api',[]).map(({id,name})=>({id,name})),mcp:get('mcp',false),updates:get('updates',{on:true,address:''}),url:'http://'+local+'/api/v1/'}
}
function notify(msg){process.stdout.write(JSON.stringify(msg)+'\n')}
function stopMobile(address){
 const {server}=mobileServers.get(address)
 mobileServers.delete(address)
 server.close()
 server.closeAllConnections()
}
async function listenMobile(address){
 const existing=mobileServers.get(address)
 if(existing?.server.listening&&existing.expires>Date.now())return
 if(existing)stopMobile(address)
 const output=path.join(dir,'tls-'+address)
 if(!fs.existsSync(output+'.pfx')||!fs.existsSync(output+'.cer')||Date.parse(new X509Certificate(fs.readFileSync(output+'.cer')).validTo)<=Date.now()){
  const child=spawnSync(path.join(base,'掌控时间的神.exe'),['--cert',address,output],{windowsHide:true,timeout:18000})
  need(child.status===0,'无法生成本机 HTTPS 证书，请检查 Windows 运行环境')
 }
 const cert=new X509Certificate(fs.readFileSync(output+'.cer'))
 const server=https.createServer({pfx:fs.readFileSync(output+'.pfx'),minVersion:'TLSv1.2'},handler(true,address+':'+(port+1)))
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port+1,address,resolve)})
 mobileServers.set(address,{server,certHash:cert.fingerprint256,expires:Date.parse(cert.validTo)})
}
// Serialize open, renew and revoke. An old listen callback must not bring an
// endpoint back after the desktop has closed mobile access.
let mobileWork=Promise.resolve()
function mobileAction(fn){
 const pending=mobileWork.then(fn)
 mobileWork=pending.catch(()=>{})
 return pending
}
async function openMobile(requested,refresh=false){
 const prior=get('mobile',''),saved=get('mobileRoute')
 if(refresh&&!prior)return
 const nets=mobileNetworks()
 // Old versions persisted just an IP. Upgrade active paired installations
 // only when that IP belongs to a recognised adapter. Explicit choices stick.
 const migrate=!saved&&get('phones',[]).length&&nets.some(n=>n.address===prior&&n.kind)
 const mode=refresh?(saved?.mode||(migrate?'auto':prior)):requested
 const prefs=mode==='auto'&&saved?.mode==='auto'?{...saved}:{mode}
 const wanted=mode==='auto'?automaticNetworks(nets,prefs,prior):nets.filter(n=>n.address===mode)
 const active=[],errors=[]
 for(const {address,name,kind} of wanted){
  try{
   await listenMobile(address)
   active.push(address)
   if(mode==='auto')prefs[kind]=name
  }catch{errors.push(address+' 暂时无法连接，请检查网络、证书或端口占用。')}
 }
 const error=wanted.length?errors.join(' '):'未找到可用的私网地址，请连接可信的局域网或 Tailscale。'
 if(!refresh)need(active.length,error)
 if(mobileMode!==mode||!active.length)pair=null
 for(const address of mobileServers.keys())if(!active.includes(address))stopMobile(address)
 mobileMode=mode;mobileAddresses=active;mobileError=error
 if(active.length){
  if(JSON.stringify(prefs)!==JSON.stringify(saved))set('mobileRoute',prefs)
  // Retain a usable primary IP for older desktop versions.
  if(prior!==active[0])set('mobile',active[0])
 }
}
async function mobileCommand(op,address){
 if(op==='phoneOff'){
  for(const code of offers.keys())forgetWidget(code)
  for(const ip of mobileServers.keys())stopMobile(ip)
  pair=null;mobileAddresses=[];mobileMode='auto';mobileError=''
  set('phones',[]);set('mobile','');set('mobileRoute',null)
  return info()
 }
 await openMobile(address)
 if(op==='mobileMode')return info()
 const hosts=mobileHosts()
 const endpoints=hosts.map((host,i)=>({
  url:'https://'+host+'/'+(op==='installer'?'iphone.html':''),
  certHash:mobileServers.get(mobileAddresses[i]).certHash
 }))
 const result=address==='auto'?{...endpoints[0],endpoints}:endpoints[0]
 if(op==='installer')return result
 serverId()
 pair={code:String(randomInt(10000000,100000000)),ios:token(),expires:Date.now()+300000,remaining:6}
 const ios='scriptable:///run/TimeGod?host='+hosts[0]+'&ticket='+pair.ios+(hosts[1]?'&alt='+hosts[1]:'')
 return {...result,ios,code:pair.code}
}
async function checkUpdate(x){
 need(!updateBusy,'正在检查版本')
 const cfg=get('updates',{on:true,address:''})
 if(x){
  cfg.address=String(x.address||'').trim()
  cfg.on=!!x.on
  const paused=!cfg.on&&pauseInstall()
  cfg.message=cfg.on?'已开启自动更新。':paused?'已关闭自动更新，已暂停下次启动安装。':'已关闭自动更新。'
  set('updates',cfg)
  if(x.saveOnly)return cfg.message
 }
 updateBusy=true
 try{cfg.message=await stage(cfg.address,cfg.on);return cfg.message}
 catch(e){cfg.message=e.message;throw e}
 finally{updateBusy=false;set('updates',cfg)}
}
// Only existing paired Scriptable clients may redeem a short-lived design.
// Keep photos in memory, out of the sync database, QR code and backups.
const offers=new Map()
function forgetWidget(code){
 clearTimeout(offers.get(code)?.timer)
 offers.delete(code)
}
function offerWidget(v,sender){
 const recipients=get('phones',[]).filter(k=>k.startsWith('ios-'))
 need(mobileAddresses.length&&recipients.length,'请先在「手机与同步」中配对 iPhone 的 TimeGod。')
 const packet=widgetPacket(v)
 for(const [k,p] of offers)if(p.sender===sender)forgetWidget(k)
 let code
 do{code=String(randomInt(10000000,100000000))}while(offers.has(code))
 const timer=setTimeout(()=>forgetWidget(code),600000)
 timer.unref()
 offers.set(code,{packet,sender,recipients,timer,until:Date.now()+600000})
 return {code}
}
function desktopCommands(op,v){
 if(op==='widgetOffer')return offerWidget(v,'desktop')
 if(op==='holidayCheck')return checkHolidays(true)
 if(op==='info')return {...info(),widgets:widgetSettings(),estimate:mobileStats()}
 if(op==='widgets')return updateWidgets(v)
 if(op==='widgetTheme')return updateWidgetTheme(v)
 if(op==='estimate')return mobileStats(v.days)
 if(op==='backup')return {file:backup()}
 if(op==='restore')return replaceSnapshot(v.snapshot,v.rev,'恢复前')
 if(op==='install'){
  const user=path.join(os.homedir(),'.codex'),file=path.join(user,'config.toml')
  need(fs.existsSync(file)&&!fs.lstatSync(file).isSymbolicLink(),'未找到常规用户配置，请复制 JSON 或 TOML 手动接入')
  const cfg=fs.readFileSync(file,'utf8'),x=info()
  const block='[mcp_servers.time_god_community]\ncommand = '+JSON.stringify(x.exe)+'\nargs = ["--no-warnings", '+JSON.stringify(x.bridge)+']'
  if(!cfg.replaceAll('\r\n','\n').includes(block)){
   need(!/^\s*\[\s*mcp_servers\s*\.\s*["']?time_god_community\b/m.test(cfg),'已有同名连接，未修改，请人工核对')
   fs.copyFileSync(file,path.join(user,'time-god-backup-'+Date.now()+'.toml'),fs.constants.COPYFILE_EXCL)
   need(fs.readFileSync(file,'utf8')===cfg,'配置刚刚有变动，请重试')
   fs.appendFileSync(file,'\n'+block+'\n')
  }
  set('mcp',true);return info()
 }
 if(op==='mcp'){set('mcp',!!v.on);return info()}
 if(op==='model'){saveModel(v);return info()}
 if(op==='ai')return modelDraft(v.text,v.anchor)
 if(op==='sync')return sync(v)
 if(op==='update')return checkUpdate(v)
 if(op==='apiAdd'){
  const names=get('api',[]),secret=token(),id=token().slice(0,10)
  need(names.length<30&&typeof v.name==='string'&&v.name.trim(),'请填写助手名称，最多 30 个连接')
  set('api',[...names,{name:v.name.trim().slice(0,35),id,hash:hash(secret)}])
  return {secret}
 }
 if(op==='apiDel'){set('api',get('api',[]).filter(k=>k.id!==v.id));return info()}
 if(['phoneOff','mobileMode','installer','pair'].includes(op))return mobileAction(()=>mobileCommand(op,v.address))
 throw Error('操作无效')
}
async function jsonBody(req){
 need(req.headers['content-type']?.split(';')[0]==='application/json','需要 JSON')
 let n=0,b=[]
 for await(const x of req){n+=x.length;need(n<=16000000,'文件过大');b.push(x)}
 return JSON.parse(Buffer.concat(b).toString()||'{}')
}
function mobileOp(op,v,id){
 if(op==='widgetReceive'){
  const item=offers.get(v?.code)
  need(item&&item.until>Date.now()&&item.recipients.includes(id)&&(item.sender==='desktop'||get('phones',[]).includes(item.sender)),'组件码无效或已过期，请重新发送。')
  forgetWidget(v.code)
  return item.packet
 }
 if(op==='pocket')return reconcile(v)
 if(op==='estimate')return mobileStats(v.days)
 if(op==='poll')return {...holidayStatus(),rev:rev(),focusSeq:get('focusSeq',0),now:stamp(),version}
 if(op==='logout'){set('phones',get('phones',[]).filter(k=>k!==id));return true}
 if(op==='timer'){
  const s=state()
  need(v.rev===s.rev,'数据已更新，请刷新')
  return commit(timerPlan(s,v.op,v.data,v.at),'移动端计时')
 }
 if(op==='focus')return focusAction(v)
 if(op==='save'&&!v.config){
  const {items,rev,remove,dedupe,requestId}=v
  return commit({items,rev,remove,dedupe,requestId},'移动端')
 }
 if(op==='save'&&v.config){
  const config={...v.config},prior=state().config.taskOrder||[],next=[...config.taskOrder||[]]
  const visible=new Set(next)
  let index=0
  config.taskOrder=[...prior.map(k=>visible.has(k)?next[index++]:k),...next.slice(index)]
  return commit({config,items:v.items,rev:v.rev,remove:v.remove,dedupe:v.dedupe,requestId:v.requestId},'移动端设置')
 }
 throw Error('不支持这个手机操作')
}
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.mjs':'text/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png'}
// Keep the full-body large frames for widgets. Browser app windows must
// use the compact keylined frames even if Edge asks for the largest icon.
function taskIcon(tier){
 const ico=fs.readFileSync(path.join(base,'moods','cat-'+tier+'.ico'))
 const total=ico.readUInt16LE(4)
 for(let i=0;i<total;i++){
  const offset=6+16*i
  if((ico[offset]||256)>96&&i){
   ico.writeUInt16LE(i,4)
   return ico.subarray(0,ico.readUInt32LE(offset+12))
  }
 }
 return ico
}
function handler(phone,host){
 return async function(req,res){
  const send=(value,code=200,mime='application/json')=>{
   res.writeHead(code,{'Content-Type':mime+(mime.startsWith('image/')?'':'; charset=utf-8')})
   res.end(Buffer.isBuffer(value)?value:JSON.stringify(value))
  }
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  try{
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==(phone?'https://':'http://')+host)return send({},403)
   const route=req.url.split('?')[0]
   if(req.method==='GET'){
    if(route==='/ping'&&!phone)return send({app:'TimeGod',version})
    const icon=!phone&&/^\/taskbar-([0-9])\.ico$/.exec(route)
    if(icon)return send(taskIcon(icon[1]),200,'image/x-icon')
    if(route==='/TimeGod.js'&&phone){
     res.setHeader('Content-Disposition','attachment; filename="TimeGod.js"')
     return send(fs.readFileSync(path.join(base,'iPhone','TimeGod.js')),200,'application/octet-stream')
    }
    const file=route==='/'?'index.html':route.slice(1),type=types[path.extname(file)]
    if(!type||!/^(lib\/)?[a-z0-9_-]+\.[a-z]+$/i.test(file)||!fs.existsSync(path.join(base,'public',file)))return send({},404)
    const content=fs.readFileSync(path.join(base,'public',file))
    if(!phone&&file==='index.html'){
     const html=content.toString().replace('href="/icon.png?v=cat12" type="image/png"','href="/taskbar-7.ico?v=134" type="image/x-icon"')
     return send(Buffer.from(html),200,type)
    }
    return send(content,200,type)
   }
   if(req.method!=='POST')return send({},405)
   const key=(req.headers.authorization||'').replace(/^Bearer /,'')
   if(phone&&route==='/pocket-box'){
    const envelope=await jsonBody(req)
    return send(iosMessage(envelope,pair,()=>{pair=null},mobileOp,mobileHosts(),mobileMode==='auto'))
   }
   if(!phone&&route==='/desktop'&&key===ticket){rotate();return send({key:desktop})}
   if(phone&&route==='/pair'){
    const v=await jsonBody(req)
    if(!pair||pair.expires<Date.now()||pair.remaining--<=0||pair.code!==v.code)return send({error:'配对码无效或已过期，请在电脑端刷新'},401)
    const key=token();pair=null
    set('phones',[...get('phones',[]).slice(-11),hash(key)])
    return send({key,server:serverId()})
   }
   if(route.startsWith('/api/v1/')&&!phone){
    if(!get('api',[]).some(a=>a.hash===hash(key)))return send({error:'助手未授权'},401)
    const op=route.split('/').pop()
    return send(assistant('time_'+op,await jsonBody(req),'本机 API'))
   }
   if(phone?!get('phones',[]).includes(hash(key)):key!==desktop)return send({error:'请重新连接'},401)
   const v=await jsonBody(req),op=route.slice(1)
   if(phone&&op==='widgetOffer')return send(offerWidget(v,hash(key)))
   if(phone&&(['pocket','estimate'].includes(op)||op==='save'&&v.config))return send(mobileOp(op,v,hash(key)))
   if(op==='poll')return send({...holidayStatus(),rev:rev(),focusSeq:get('focusSeq',0),now:stamp(),version})
   if(op==='state')return send({...state(),...holidayData(),...focusStatus(),phone,now:stamp(),version})
   if(op==='focus')return send(focusAction(v))
   if(op==='save'){
    const {items,config,rev,remove,undo,dedupe,requestId}=v
    return send(commit({items,config,rev,remove,undo,dedupe,requestId},phone?'移动端':'本机'))
   }
   if(op==='timer'){
    const s=state()
    need(v.rev===s.rev,'数据已更新，请刷新')
    return send(commit(timerPlan(s,v.op,v.data,v.at),phone?'移动端计时':'计时'))
   }
   if(op==='logout'&&phone){set('phones',get('phones',[]).filter(k=>k!==hash(key)));return send(true)}
   if(phone)return send({},403)
   return send(await desktopCommands(op,v))
  }catch(e){send({error:e.message||'操作未完成'},e.code==='REVISION_CONFLICT'?409:400)}
 }
}
function schedule(){
 const seen=get('seen',{})
 let changed=false
 const s=state(),now=stamp(),date=now.slice(0,10)
 const f=fitnessReminder(s.rows,s.config,now)
 if(f.rules.notify&&f.overdue&&seen.coach!==date){
  seen.coach=date;changed=true;notify({type:'coach'})
 }
 for(const a of alerts(s.rows,now,Lunar)){
  if(seen[a.key])continue
  seen[a.key]=today();changed=true
  notify({type:'remind',time:a.when.slice(11),id:a.id})
 }
 if(changed)set('seen',Object.fromEntries(Object.entries(seen).filter(([,v])=>v===today())))
}
const server=http.createServer(handler(false,local))
server.on('error',e=>{process.stderr.write(e.code||'启动失败');process.exit(1)})
server.listen(port,'127.0.0.1',async()=>{
 // Migrate the previous official channel only. Keep opt-outs and custom feeds.
 const updates=get('updates')
 if(updates?.address==='https://github.com/BioPeach/TimeGod/releases/latest/download/TimeGod.tgu'){
  set('updates',{...updates,address:'https://github.com/BioPeach/TimeGod/releases/latest/download/TimeGod-v2.tgu'})
 }
 const checkFocus=()=>{try{if(finishDue())notify({type:'focused'})}catch(e){process.stderr.write('专注保存失败 '+e.message+'\n')}}
 checkFocus();setInterval(checkFocus,1000).unref()
 const renewMobile=()=>mobileAction(()=>openMobile(null,true)).catch(()=>{mobileError='无法刷新手机连接，请检查私网设置。'})
 if(!process.env.TG_TEST||process.env.TG_TEST==='loopback'){
  await renewMobile()
  setInterval(renewMobile,15000).unref()
 }
 rotate();notify({type:'ready'})
 if(process.env.TG_TEST)return
 holidayData()
 const calendarUpdate=()=>checkHolidays().catch(()=>{})
 setTimeout(calendarUpdate,6000).unref();setInterval(calendarUpdate,21600000).unref()
 let lastTier=-2,lastCheck=''
 const redraw=()=>{try{
  refreshWidgets()
  const cfg=widgetSettings(),key=rev()+'@'+stamp()+'@'+cfg.dynamic
  if(key===lastCheck)return
  const s=state(),tier=cfg.dynamic?sanTier(san(s.rows,s.config,today()).value):-1
  if(tier!==lastTier){notify({type:'mood',tier});lastTier=tier}
  lastCheck=key
 }catch{process.stderr.write('桌面组件刷新失败\n')}}
 redraw();setInterval(redraw,5000).unref()
 startSync()
 schedule();setInterval(schedule,15000).unref()
 const update=()=>{if(get('updates',{on:true}).on)checkUpdate().catch(()=>{})}
 setInterval(update,21600000).unref();setTimeout(update,4000).unref()
})
if(process.argv.includes('--tray')){
 process.stdin.resume()
 process.stdin.on('end',()=>process.exit(0))
 process.stdin.on('data',buf=>{if(String(buf).trim()==='quit')process.exit(0)})
}
