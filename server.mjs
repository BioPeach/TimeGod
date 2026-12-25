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
import {alerts,stamp,today} from './public/core.mjs'
import {sync,syncInfo,startSync} from './sync.mjs'
import {assistant,modelDraft,saveModel} from './api.mjs'
import {stage,version} from './update.mjs'
const {Lunar}=createRequire(import.meta.url)('./public/lib/lunar.js')
const port=Number(process.env.TG_PORT||17895),local='127.0.0.1:'+port
const token=()=>randomBytes(32).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('hex')
const desktop=token(),ticketPath=path.join(dir,'launch.key')
let ticket=token(),pair=null,mobileServer=null,connected='',certHash='',updateBusy=false,mobileError=''
function rotate(){ticket=token();fs.writeFileSync(ticketPath,ticket)}
function addresses(){
 if(process.env.TG_TEST==='loopback')return ['127.0.0.1']
 return Object.values(os.networkInterfaces()).flat().filter(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(x.address)).map(x=>x.address)
}
function info(){
 const m=get('model')||{}
 return {version,path:base,data:dir,exe:path.join(base,'runtime','node.exe'),bridge:path.join(base,'assistant.mjs'),sync:syncInfo(),model:{url:m.url,model:m.model,key:!!m.key},addresses:addresses(),mobile:connected,certHash,mobileError,paired:get('phones',[]).length,api:get('api',[]).map(({id,name})=>({id,name})),mcp:get('mcp',false),updates:get('updates',{on:true,address:''}),url:'http://'+local+'/api/v1/'}
}
function notify(msg){process.stdout.write(JSON.stringify(msg)+'\n')}
function shutMobile(){
 if(mobileServer){mobileServer.close();mobileServer.closeAllConnections()}
 mobileServer=null;pair=null;connected='';certHash='';mobileError=''
}
async function openMobile(address){
 need(addresses().includes(address),'请连接可信任的局域网并选择本机地址')
 if(connected===address)return
 shutMobile()
 const output=path.join(dir,'tls-'+address)
 if(!fs.existsSync(output+'.pfx')){
  const child=spawnSync(path.join(base,'掌控时间的神.exe'),['--cert',address,output],{windowsHide:true,timeout:18000})
  need(child.status===0,'无法生成本机 HTTPS 证书，请检查 Windows 运行环境')
 }
 const cert=new X509Certificate(fs.readFileSync(output+'.cer'))
 if(Date.parse(cert.validTo)<=Date.now()){
  const child=spawnSync(path.join(base,'掌控时间的神.exe'),['--cert',address,output],{windowsHide:true,timeout:18000})
  need(child.status===0,'请重新生成 HTTPS 证书')
 }
 certHash=new X509Certificate(fs.readFileSync(output+'.cer')).fingerprint256
 const server=https.createServer({pfx:fs.readFileSync(output+'.pfx'),minVersion:'TLSv1.2'},handler(true,address+':'+(port+1)))
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port+1,address,resolve)})
 connected=address;mobileServer=server
 set('mobile',address)
}
async function checkUpdate(x){
 need(!updateBusy,'正在检查版本')
 const cfg=get('updates',{on:true,address:''})
 if(x){cfg.address=String(x.address||'').trim();cfg.on=!!x.on;set('updates',cfg)}
 updateBusy=true
 try{cfg.message=await stage(cfg.address);return cfg.message}
 catch(e){cfg.message=e.message;throw e}
 finally{updateBusy=false;set('updates',cfg)}
}
function desktopCommands(op,v){
 if(op==='info')return info()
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
 if(op==='phoneOff'){shutMobile();set('phones',[]);set('mobile','');return info()}
 if(op==='pair')return openMobile(v.address).then(()=>{
  pair={code:String(randomInt(10000000,100000000)),expires:Date.now()+300000,remaining:6}
  return {url:'https://'+connected+':'+(port+1)+'/',code:pair.code,certHash}
 })
 throw Error('操作无效')
}
async function jsonBody(req){
 need(req.headers['content-type']?.split(';')[0]==='application/json','需要 JSON')
 let n=0,b=[]
 for await(const x of req){n+=x.length;need(n<=16000000,'文件过大');b.push(x)}
 return JSON.parse(Buffer.concat(b).toString()||'{}')
}
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.mjs':'text/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png'}
function handler(phone,host){
 return async function(req,res){
  const send=(value,code=200,mime='application/json')=>{
   res.writeHead(code,{'Content-Type':mime+(mime==='image/png'?'':'; charset=utf-8')})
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
    const file=route==='/'?'index.html':route.slice(1),type=types[path.extname(file)]
    if(!type||!/^(lib\/)?[a-z0-9_-]+\.[a-z]+$/i.test(file)||!fs.existsSync(path.join(base,'public',file)))return send({},404)
    return send(fs.readFileSync(path.join(base,'public',file)),200,type)
   }
   if(req.method!=='POST')return send({},405)
   const key=(req.headers.authorization||'').replace(/^Bearer /,'')
   if(!phone&&route==='/desktop'&&key===ticket){rotate();return send({key:desktop})}
   if(phone&&route==='/pair'){
    const v=await jsonBody(req)
    if(!pair||pair.expires<Date.now()||pair.remaining--<=0||pair.code!==v.code)return send({error:'配对码无效或已过期，请在电脑端刷新'},401)
    const key=token();pair=null
    set('phones',[...get('phones',[]).slice(-11),hash(key)])
    return send({key})
   }
   if(route.startsWith('/api/v1/')&&!phone){
    if(!get('api',[]).some(a=>a.hash===hash(key)))return send({error:'助手未授权'},401)
    const op=route.split('/').pop()
    return send(assistant('time_'+op,await jsonBody(req),'本机 API'))
   }
   if(phone?!get('phones',[]).includes(hash(key)):key!==desktop)return send({error:'请重新连接'},401)
   const v=await jsonBody(req),op=route.slice(1)
   if(op==='poll')return send({rev:rev(),focusSeq:get('focusSeq',0),now:stamp(),version})
   if(op==='state')return send({...state(),...focusStatus(),phone,now:stamp(),version})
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
 const checkFocus=()=>{try{if(finishDue())notify({type:'focused'})}catch(e){process.stderr.write('专注保存失败 '+e.message+'\n')}}
 checkFocus();setInterval(checkFocus,1000).unref()
 rotate();notify({type:'ready'})
 if(process.env.TG_TEST)return
 startSync()
 schedule();setInterval(schedule,15000).unref()
 const update=()=>{if(get('updates',{on:true}).on)checkUpdate().catch(()=>{})}
 setInterval(update,21600000).unref();setTimeout(update,4000).unref()
 if(get('mobile'))try{await openMobile(get('mobile'))}catch(e){mobileError=e.message}
})
if(process.argv.includes('--tray')){
 process.stdin.resume()
 process.stdin.on('end',()=>process.exit(0))
 process.stdin.on('data',buf=>{if(String(buf).trim()==='quit')process.exit(0)})
}
