import fs from 'node:fs'
import path from 'node:path'
import https from 'node:https'
import net from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
const cwd=path.join(import.meta.dirname,'..')
fs.mkdirSync(path.join(cwd,'tmp'),{recursive:true})
const temp=fs.mkdtempSync(path.join(cwd,'tmp','remote-'))
// Exercise an existing installation which opted out of automatic updates.
const feed='https://github.com/BioPeach/TimeGod/releases/latest/download/'
const prior=new DatabaseSync(path.join(temp,'time.sqlite'))
prior.exec('CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)')
prior.prepare('INSERT INTO meta VALUES(?,?)').run('updates',JSON.stringify({on:false,address:feed+'TimeGod.tgu'}))
prior.close()
const port=18584
let server,key
async function boot(){
 server=spawn(process.execPath,['--no-warnings','server.mjs'],{cwd,env:{...process.env,TG_DATA:temp,TG_PORT:String(port),TG_TEST:'loopback'},windowsHide:true})
 server.stderr.on('data',x=>console.error(String(x)))
 const [ready]=await Promise.race([once(server.stdout,'data'),once(server,'exit')])
 assert.match(String(ready),/"ready"/)
 key=fs.readFileSync(path.join(temp,'launch.key'),'utf8')
}
async function halt(){
 if(!server||server.exitCode!=null||server.signalCode!=null)return
 const done=once(server,'exit')
 server.kill()
 await done
}
try{
 await boot()
 const desk=async(op,obj={},secret=key)=>{
  const r=await fetch('http://127.0.0.1:'+port+'/'+op,{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify(obj)})
  const out=await r.json();if(!r.ok)throw Error(out.error||String(r.status));return out
 }
 key=(await desk('desktop')).key
 assert.deepEqual((await desk('info')).updates,{on:false,address:feed+'TimeGod-v2.tgu'})
 assert.equal((await desk('state')).rows.length,0)
 const plain='http://127.0.0.1:'+port
 assert.match(await (await fetch(plain+'/')).text(),/taskbar-7\.ico/)
 for(let i=0;i<10;i++){
  const response=await fetch(plain+'/taskbar-'+i+'.ico?v=134')
  assert.equal(response.headers.get('content-type'),'image/x-icon')
  const ico=Buffer.from(await response.arrayBuffer())
  const count=ico.readUInt16LE(4)
  const sizes=[]
  for(let j=0;j<count;j++){
   const start=6+j*16,offset=ico.readUInt32LE(start+12),bytes=ico.readUInt32LE(start+8)
   assert.ok(offset>=6+count*16&&offset+bytes<=ico.length)
   assert.equal(ico[start],ico[start+1])
   sizes.push(ico[start])
   if(ico[start]<=64){
    assert.equal(ico.readUInt32LE(offset),40)
    assert.equal(ico.readUInt32LE(offset+4),ico[start])
   }else assert.equal(ico.readUInt32BE(offset),0x89504e47)
  }
  for(const n of [16,20,24,30,36,42,48,60,72,96])assert.ok(sizes.includes(n))
  assert.equal(Math.max(...sizes),96)
 }
 assert.equal((await fetch(plain+'/taskbar-11.ico')).status,404)
 console.log('PASS · 十档任务栏图标与各尺寸图层')
 const primary='127.0.0.1',secondary='127.0.0.2',both=[primary,secondary]
 const initial=await desk('info')
 assert.deepEqual(initial.mobileAddresses,[])
 assert.equal(initial.mobileMode,'auto')
 assert.deepEqual(initial.autoAddresses,both)
 for(const address of [[0,0,0,0],[192,0,2,3],[10,0,0,9],[127,0,0,3]].map(octets=>octets.join('.')))await assert.rejects(desk('pair',{address}))
 const {code,url}=await desk('pair',{address:'127.0.0.1'})
 const installer=await desk('installer',{address:'127.0.0.1'})
 assert.deepEqual(Object.keys(installer).sort(),['certHash','url'])
 assert.equal(installer.url,url+'iphone.html')
 let auth=''
 function phone(op,input={},target=url){
  const ca=fs.readFileSync(path.join(temp,'tls-'+new URL(target).hostname+'.cer')).toString('base64')
  return new Promise((resolve,reject)=>{
   const req=https.request(target+op,{ca:'-----BEGIN CERTIFICATE-----\n'+ca+'\n-----END CERTIFICATE-----',method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'}},res=>{
    let s='';res.on('data',v=>s+=v);res.on('end',()=>{const value=JSON.parse(s);if(res.statusCode>=400)reject(Error(String(res.statusCode)));else resolve(value)})
   })
   req.on('error',reject);req.end(JSON.stringify(input))
  })
 }
 await assert.rejects(phone('state'),/401/)
 auth=(await phone('pair',{code})).key
 await assert.rejects(phone('pair',{code}),/401/)
 await assert.rejects(phone('info'),/403/)
 await assert.rejects(phone('installer'),/403/)
 await assert.rejects(phone('widgetTheme'),/403/)
 await assert.rejects(phone('inbox'),/403/)
 // An offer only carries the design, and only previously paired iPhones can claim it.
 const draft={size:'small',mode:'cat',style:{hideScore:true,background:'solid',color:'#253875',label:'private-label',day:'2026-12-28'},rows:[{title:'private-detail'}]}
 await assert.rejects(desk('widgetOffer',draft),/配对/)
 await assert.rejects(phone('widgetReceive',{code:'00000000'}),/403/)
 const block=net.createServer()
 block.listen(port+1,secondary)
 await once(block,'listening')
 try{
  const partial=await desk('mobileMode',{address:'auto'})
  assert.deepEqual(partial.mobileAddresses,[primary])
  assert.ok(partial.mobileError)
  assert.equal((await phone('state')).rev,0)
 }finally{await new Promise(resolve=>block.close(resolve))}
 const iosPair=await desk('pair',{address:'auto'})
 const routes=await desk('installer',{address:'auto'})
 const alt='https://'+secondary+':'+(port+1)+'/'
 assert.deepEqual(iosPair.endpoints.map(x=>x.url),[url,alt])
 assert.deepEqual(routes.endpoints,iosPair.endpoints.map(x=>({...x,url:x.url+'iphone.html'})))
 assert.notEqual(routes.certHash,routes.endpoints[1].certHash)
 const qr=new URL(iosPair.ios).searchParams
 const hosts=both.map(addr=>addr+':'+(port+1))
 assert.equal(qr.get('host'),hosts[0])
 assert.equal(qr.get('alt'),hosts[1])
 const {createRequire}=await import('node:module')
 const nacl=createRequire(import.meta.url)('../public/lib/nacl-fast.min.js')
 const {randomBytes}=await import('node:crypto')
 const iosCall=async(auth,op,data,target=url)=>{
  const n=randomBytes(24),nonce=n.toString('base64url'),secret=Buffer.from(auth.key,'base64url')
  const plain=Buffer.from(JSON.stringify({op,data,ts:Date.now()}))
  const cipher=Buffer.from(nacl.secretbox(plain,n,secret)).toString('base64url')
  const result=await phone('pocket-box',{id:auth.device,nonce,cipher},target)
  const msg=JSON.parse(Buffer.from(nacl.secretbox.open(Buffer.from(result.cipher,'base64url'),Buffer.from(result.nonce,'base64url'),secret)).toString())
  assert.equal(msg.nonce,nonce)
  return msg.reply
 }
 const ticket={key:qr.get('ticket'),device:'link'}
 const probes=await Promise.all([url,alt].map(u=>iosCall(ticket,'probe',{},u)))
 assert.deepEqual(probes[0],probes[1])
 assert.deepEqual(probes[0],{server:probes[0].server,hosts,autoHost:true})
 assert.equal((await desk('info')).paired,1)
 const paired=await iosCall(ticket,'link',{},alt)
 assert.equal(paired.server,probes[0].server)
 assert.deepEqual(paired.hosts,hosts)
 await assert.rejects(iosCall(ticket,'link',{}),/400/)
 assert.deepEqual(await iosCall(paired,'probe',{}),probes[0])
 assert.equal((await desk('info')).paired,2)
 assert.equal((await phone('state',{},alt)).rev,0)
 const installed=fs.readFileSync(path.join(cwd,'iPhone/TimeGod.js'),'utf8').match(/^const phoneBuild='([\d.]+)'/m)[1]
 const desktop=(await desk('poll')).version
 for(const [op,v] of [['poll',{}],['pocket',{days:14,changes:[],server:paired.server}]]){
  const result=await iosCall(paired,op,v)
  assert.equal(result.version,installed)
  assert.equal(result.desktopVersion,desktop)
  assert.deepEqual(result.hosts,hosts)
  assert.equal(result.autoHost,true)
 }
 const manual=await desk('mobileMode',{address:primary})
 assert.deepEqual(manual.mobileAddresses,[primary])
 assert.equal(manual.mobileMode,primary)
 await assert.rejects(phone('state',{},alt))
 assert.deepEqual(await iosCall(paired,'probe',{}),{server:paired.server,hosts:hosts.slice(0,1),autoHost:false})
 await halt();await boot();key=(await desk('desktop')).key
 assert.deepEqual((await desk('info')).mobileAddresses,[primary])
 // Recreate a paired, legacy single-address install in this isolated database.
 await halt()
 const db=new DatabaseSync(path.join(temp,'time.sqlite'))
 try{db.exec("DELETE FROM meta WHERE k='mobileRoute'")}finally{db.close()}
 await boot();key=(await desk('desktop')).key
 const migrated=await desk('info')
 assert.equal(migrated.mobileMode,'auto')
 assert.deepEqual(migrated.mobileAddresses,both)
 assert.deepEqual(await iosCall(paired,'probe',{},alt),probes[0])
 console.log('PASS · 双地址、单路不可用、同一配对票并发探测、跨地址单次配对、手动选择保留、旧配对迁移')
 const receive=p=>iosCall(paired,'widgetReceive',p)
 const offer1=await desk('widgetOffer',draft)
 assert.deepEqual(Object.keys(offer1),['code'])
 const offer2=await desk('widgetOffer',draft)
 assert.ok((await receive(offer1)).error)
 const offered=await receive(offer2)
 assert.equal(offered.style.color,draft.style.color)
 assert.ok(offered.style.hideScore)
 assert.doesNotMatch(JSON.stringify(offered),/private-|2026-12-28/)
 assert.ok((await receive(offer2)).error)
 assert.equal((await receive(await phone('widgetOffer',draft))).mode,'cat')
 assert.deepEqual((await desk('info')).widgets.enabled,[])
 console.log('PASS · 双端发送组件、已配对手机一次性接收、最小字段、重复领取拒绝、电脑设置未变')
 await phone('save',{items:[{kind:'memo',day:'2026-12-01',title:'phone input'}],rev:0})
 assert.equal((await desk('state')).rows[0].title,'phone input')
 await desk('save',{items:[{kind:'task',title:'电脑更新',private:true}],rev:1})
 assert.equal((await phone('state')).rows.length,2)
 await assert.rejects(phone('save',{items:[{kind:'task',title:'过期写入'}],rev:1}),/409/)
 assert.equal((await desk('state')).rev,2)
 const {secret}=await desk('apiAdd',{name:'test'})
 const seen=await desk('api/v1/read',{from:'2026-12-01'},secret)
 assert.equal(seen.rows.length,1)
 await desk('api/v1/write',{items:[{kind:'task',title:'API input'}],rev:2},secret)
 assert.equal((await phone('state')).rows.length,3)
 const focus=await desk('focus',{op:'start',seq:0,minutes:10,cat:'study',project:'学习',line:'课程'})
 assert.equal((await phone('state')).focus.id,focus.focus.id)
 await phone('focus',{op:'pause',seq:1})
 assert.equal((await desk('state')).focus.live,null)
 await assert.rejects(phone('focus',{op:'resume',seq:1}),/400/)
 await desk('focus',{op:'cancel',seq:2})
 assert.equal((await phone('poll')).focusSeq,3)
 assert.equal((await phone('state')).focus,null)
 const stopped=await desk('phoneOff')
 assert.equal(stopped.paired,0)
 assert.deepEqual(stopped.mobileAddresses,[])
 await assert.rejects(phone('state'))
 await assert.rejects(phone('state',{},alt))
 await halt();await boot();key=(await desk('desktop')).key
 assert.deepEqual((await desk('info')).mobileAddresses,[])
 const {set,state,commit}=await (async()=>{process.env.TG_DATA=fs.mkdtempSync(path.join(cwd,'tmp','dav-'));return import('../store.mjs')})()
 const {sync,open,seal}=await import('../sync.mjs')
 let remote=null
 globalThis.fetch=async(url,{method,headers,body})=>{
  assert.equal(new URL(url).pathname,'/webdav/TimeGod-Community-v1.bin')
  if(method==='GET')return new Response(remote,{status:remote?200:404,headers:{etag:'"123"'}})
  assert.equal(method,'PUT')
  if(!remote)assert.equal(headers['If-None-Match'],'*')
  else assert.equal(headers['If-Match'],'"123"')
  remote=body;return new Response(null,{status:201})
 }
 const pass='intended test pass'
 await sync({setup:true,pass,password:'test',url:'https://test.invalid/webdav',user:'local'})
 commit({items:[{kind:'task',title:'A'}],rev:0})
 await sync()
 const saved=open(remote,pass);assert(saved.rows[0].title==='A')
 saved.rows.push({...saved.rows[0],id:'rB',title:'B'})
 remote=seal(saved,pass)
 commit({items:[{kind:'task',title:'C'}],rev:1})
 await sync()
 assert.equal(state().rows.length,3)
 assert.equal(open(remote,pass).rows.length,3)
 console.log('PASS · 本机限定 HTTPS 配对、重复码拒绝、手机与 PC 双向刷新、私密隔离、API、撤销及模拟 WebDAV 往返')
}finally{await halt()}
