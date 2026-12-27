// Variables used by Scriptable.
// icon-color: deep-purple; icon-glyph: calendar-alt;
// 掌控时间的神 · 手机 1.3.9  |  原生日程清单  |  将此脚本命名为 TimeGod
// Offline by default. No network requests from widgets. The only transport
// is a paired private IP with authenticated encryption inside local HTTPS.
const fm=FileManager.local()
const root=fm.joinPath(fm.libraryDirectory(),'TimeGod-Community-v1')
if(!fm.fileExists(root))fm.createDirectory(root,true)
const file=name=>fm.joinPath(root,name+'.json')
const credential='TimeGod.community.device.v1'
const current=()=>Keychain.contains(credential)?JSON.parse(Keychain.get(credential)):null
const runURL='scriptable:///run/TimeGod'
const cats=__CATS__
const remove=name=>{if(fm.fileExists(file(name)))fm.remove(file(name))}
function read(name){
 for(const k of [name,name+'.old']){
  if(fm.fileExists(file(k)))return JSON.parse(fm.readString(file(k)))
 }
 return null
}
function write(name,value){
 const temp=name+'.new',old=name+'.old'
 fm.writeString(file(temp),JSON.stringify(value))
 if(JSON.parse(fm.readString(file(temp)))==null)throw Error('手机存储失败')
 if(fm.fileExists(file(name))){remove(old);fm.move(file(name),file(old))}
 try{fm.move(file(temp),file(name))}
 catch(e){if(fm.fileExists(file(old)))fm.move(file(old),file(name));throw e}
 remove(old)
}
function bytes(s){
 return new Uint8Array(Data.fromBase64String(s.replace(/_/g,'/').replace(/-/g,'+')+'='.repeat((4-s.length%4)%4)).getBytes())
}
function b64(b){return Data.fromBytes(Array.from(b)).toBase64String().replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function randomNonce(){
 const u=(UUID.string()+UUID.string()).replace(/-/g,'')
 return new Uint8Array(u.slice(0,48).match(/../g).map(x=>parseInt(x,16)))
}
function privateHost(host){
 if(typeof host!=='string')return false
 const m=/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}):17896$/.exec(host)
 if(!m||m.slice(1).some(s=>+s>255||String(+s)!==s))return false
 const [a,b]=m.slice(1).map(Number)
 return a===10||a===192&&b===168||a===172&&b>=16&&b<=31||a===100&&b>=64&&b<=127
}
let cryptoBox,verifyRelease
function getBox(){
 if(!cryptoBox){
  const module={exports:{}},require=undefined
  /* TweetNaCl.js 1.0.3 · public domain, see licenses/tweetnacl.txt */
  __NACL__
  cryptoBox=module.exports.secretbox
  verifyRelease=module.exports.sign.detached.verify
 }
 return cryptoBox
}
async function exchangeAt(host,op,data,auth){
 const key=bytes(auth.key),box=getBox(),n=randomNonce(),nonce=b64(n)
 const payload=new Uint8Array(Data.fromString(JSON.stringify({op,data,ts:Date.now()})).getBytes())
 const req=new Request('https://'+host+'/pocket-box')
 req.method='POST'
 req.allowInsecureRequest=true
 req.onRedirect=()=>null
 req.timeoutInterval=6
 req.headers={'Content-Type':'application/json'}
 req.body=JSON.stringify({id:auth.device,nonce,cipher:b64(box(payload,n,key))})
 let result
 try{result=await req.loadJSON()}catch{throw Error('未连接电脑。记录保存在手机上，请检查两端网络。')}
 if(!result?.cipher||!result.nonce){
  const why=result?.error==='请将两端时间设为自动'?'请将电脑和 iPhone 的日期与时间设为自动。'
   :auth.device==='link'?'二维码可能已用过或过期。已配对可直接点 TimeGod。首次配对请在电脑点「换新码」再扫一次。'
   :'配对已失效，请在电脑打开「手机与同步 → iPhone 配对」并扫描新码。'
  throw Object.assign(Error(why),{status:401})
 }
 const value=box.open(bytes(result.cipher),bytes(result.nonce),key)
 if(!value)throw Error('电脑响应未通过验证')
 const msg=JSON.parse(Data.fromBytes(Array.from(value)).toRawString())
 if(msg.nonce!==nonce)throw Error('同步响应不匹配')
 if(msg.reply?.error)throw Error(msg.reply.error)
 return msg.reply
}
// Race authenticated, read-only probes. Even a one-use QR or a write with
// a lost reply is submitted exactly once, to a single verified endpoint.
function hostList(host,others){
 const alt=Array.isArray(others)&&others.find(h=>h!==host&&privateHost(h))
 return alt?[host,alt]:[host]
}
async function selectHost(auth){
 if(!auth||!privateHost(auth.host)||typeof auth.key!=='string'||!/^[\w-]{43}$/.test(auth.key))throw Error('请重新扫描电脑上的 iPhone 配对码。')
 const hosts=hostList(auth.host,auth.hosts)
 if(hosts.length===1)return auth.host
 try{
  return await Promise.any(hosts.map(async host=>{
   const probe=await exchangeAt(host,'probe',{},auth)
   if(!probe?.server||auth.server&&probe.server!==auth.server)throw Error('请连接原来配对的电脑。')
   return host
  }))
 }catch(e){
  // A stale LAN address must not pause sync if the VPN is merely offline.
  throw e.errors?.find(x=>x.status!==401)||e.errors?.[0]||e
 }
}
function learnedHosts(auth,host,reply){
 const hosts=hostList(host,reply.hosts)
 if(reply.autoHost&&hosts.length===1){
  // A temporarily disconnected adapter can be the only route next time.
  const other=hostList(auth.host,auth.hosts).find(h=>h.startsWith('100.')!==host.startsWith('100.'))
  if(other)hosts.push(other)
 }
 return hosts
}
const sameDevice=(a,b)=>a?.device===b?.device&&a?.key===b?.key&&a?.server===b?.server
let routeSerial=0,lastRoute=0
async function request(op,data,auth=current()){
 const serial=++routeSerial
 const host=await selectHost(auth)
 const linked=auth.device!=='link'&&op!=='logout'
 if(linked&&!sameDevice(auth,current()))throw Error('配对已变化，请重新打开 TimeGod。')
 const reply=await exchangeAt(host,op,data,auth)
 if(op==='link'){
  const {device,key,server}=reply
  if(!server||!device?.startsWith('ios-')||!/^[\w-]{43}$/.test(key))throw Error('配对响应不完整，请在电脑上换新码。')
  return {device,key,server,host,hosts:learnedHosts(auth,host,reply)}
 }
 if(linked&&!sameDevice(auth,current()))throw Error('配对已变化，请重新打开 TimeGod。')
 if(op==='poll'||op==='pocket'){
  if(reply.server&&reply.server!==auth.server)throw Error('请连接原来配对的电脑。')
  // Only encrypted replies can update the keychain. Do not put local
  // addresses into calendar snapshots, or restore an older pairing.
  if(serial>lastRoute&&Array.isArray(reply.hosts)&&reply.hosts.length){
   lastRoute=serial
   const next={...auth,host,hosts:learnedHosts(auth,host,reply)}
   const prev=JSON.stringify(auth)
   if(JSON.stringify(next)!==prev&&JSON.stringify(current())===prev)Keychain.set(credential,JSON.stringify(next))
  }
  delete reply.hosts
  delete reply.autoHost
 }
 return reply
}
async function alarms(reminders){
 const upcoming=reminders.filter(r=>r.at>Date.now()+500).slice(0,48)
 const plan=new Map(upcoming.map(r=>['timegod:'+r.id+':'+r.at,r]))
 const existing=(await Notification.allPending()).filter(n=>String(n.identifier).startsWith('timegod:'))
 const stale=existing.filter(n=>!plan.has(n.identifier)).map(n=>n.identifier)
 if(stale.length)await Notification.removePending(stale)
 for(const n of existing)plan.delete(n.identifier)
 for(const [id,r] of plan){
  const n=new Notification()
  n.identifier=id;n.title='掌控时间的神';n.body='有事项到提醒时间了，轻点查看。'
  n.sound='default';n.openURL=runURL
  n.setTriggerDate(new Date(r.at));await n.schedule()
 }
 return '已安排 '+upcoming.length+' 条本地通知。'+(reminders.length>48?'每次打开补排最近 48 条。':'请在系统设置中允许 Scriptable 横幅。')
}
function putCache(next,expected){
 if((read('cache')?.stampId||'')!==(expected||''))throw Error('手机上已有新修改，请关闭后重新打开。')
 write('cache',next)
}
async function act(op,x){
 if(op==='load')return read('cache')
 if(op==='prefs'){write('prefs',x);return true}
 if(op==='request')return request(x.op,x.data)
 if(op==='store'){
  putCache(x.cache,x.expected)
  let status
  try{status=await alarms(x.reminders)}
  catch{status='数据已保存，未能更新通知。请检查 Scriptable 通知权限。'}
  return {status}
 }
 if(op==='clear'){
  await alarms([])
  for(const k of ['cache','prefs'])for(const s of ['','.new','.old'])remove(k+s)
  if(Keychain.contains(credential))Keychain.remove(credential)
  return true
 }
 throw Error('不支持的操作')
}
function textIn(s,text,size,color,bold=false){
 const t=s.addText(String(text))
 t.font=bold?Font.boldSystemFont(size):Font.systemFont(size)
 t.textColor=new Color(color);t.lineLimit=1;t.minimumScaleFactor=0.75
 return t
}
function catIn(s,index,size){
 const i=s.addImage(Image.fromData(Data.fromBase64String(cats[index])))
 i.imageSize=new Size(size,size);i.cornerRadius=Math.round(size/4)
 return i
}
let lunarModule
function calendarLibrary(){
 if(lunarModule)return lunarModule
 const module={exports:{}},exports=module.exports;
 __LUNAR__
 return lunarModule=module.exports
}
// The button requests a normal render. Never exchange data or reschedule
// notifications in a widget extension, even when the phone has pending edits.
function addScheduleRefresh(w){
 try{
  if(typeof Device==='undefined'||parseInt(Device.systemVersion(),10)<17||
     typeof w?.addRefreshButton!=='function')return false
  const row=w.addStack()
  if(typeof row.addRefreshButton!=='function')return false
  row.layoutHorizontally()
  row.setPadding(3,0,0,12)
  row.addSpacer()
  row.addRefreshButton('刷新')
  w.addSpacer()
  return true
 }catch{return false}
}
function scheduleHeader(w){
 return {at:TimeGodWidget.stamp().slice(11,16),interactive:addScheduleRefresh(w)}
}
function widget(){
 const w=new ListWidget()
 w.url=runURL;w.backgroundColor=Color.clear()
 w.setPadding(0,0,0,0)
 w.refreshAfterDate=new Date(Date.now()+15*60*1000)
 const c=read('cache')
 if(!c){
  w.setPadding(11,13,11,13);w.backgroundColor=new Color('#ffffff')
  catIn(w,6,68);w.addSpacer(6);textIn(w,'点此打开并配对',13,'#7048da',true);return w
 }
 const family=Object.hasOwn(TimeGodWidget.sizes,config.widgetFamily)?config.widgetFamily:'small'
 const prefs=TimeGodWidget.widgetPrefs(c.prefs.widgets,family,args.widgetParameter,c.rows)
 const mode=prefs[family]
 if(['schedule','agenda','tasks','today'].includes(mode))
  w.refreshAfterDate=new Date(Date.now()+5*60*1000)
 const header=mode==='schedule'&&family!=='small'?scheduleHeader(w):undefined
 w.backgroundImage=widgetPicture(c,family,mode,prefs,undefined,header)
 return w
}
function widgetPicture(c,family,mode,prefs,data,header){
 TimeGodWidget.installNotices(c.holidays)
 prefs={...prefs,theme:appearance()}
 const v=data?{...data,widgets:prefs}:TimeGodWidget.widgetData(c.rows,c.config,prefs,undefined,calendarLibrary())
 const {w:width,h:height,elements,photo}=TimeGodWidget.widgetArt(v,family,mode,header)
 const ctx=new DrawContext()
 ctx.size=new Size(width,height);ctx.opaque=false;ctx.respectScreenScale=true
 for(const el of elements){
  const rect=new Rect(el.x,el.y,el.width,el.height)
  if(el.kind==='text'){
   ctx.setTextColor(new Color(el.color));ctx.setFont(el.bold?Font.boldSystemFont(el.font):Font.systemFont(el.font))
   if(el.align==='right')ctx.setTextAlignedRight()
   else if(el.align==='center')ctx.setTextAlignedCenter()
   else ctx.setTextAlignedLeft()
   ctx.drawTextInRect(el.text,rect)
  }else if(el.kind==='box'){
   ctx.setFillColor(new Color(el.color,el.a))
   if(!el.r)ctx.fillRect(rect)
   else{
    const path=new Path()
    path.addRoundedRect(rect,el.r,el.r);ctx.addPath(path);ctx.fillPath()
   }
  }else{
   const data=el.kind==='cat'?cats[el.tier]:photo.split(',')[1]
   const image=Image.fromData(Data.fromBase64String(data))
   if(image)ctx.drawImageInRect(image,rect)
  }
 }
 return ctx.getImage()
}
async function run(){
 const q=args.queryParameters||{}
 let scanned=false
 if(q.ticket&&q.host){
  const old=current()
  const prior=read('cache')?.server||old?.server||''
  const auth={host:q.host,hosts:[q.alt],key:q.ticket,device:'link',server:prior}
  // Don't send anything from the local cache to an unverified QR destination.
  const reply=await request('link',{},auth)
  if(prior&&reply.server!==prior||!sameDevice(old,current())){
   try{await request('logout',{},{...reply,hosts:[]})}catch{}
   throw Error('请连接原来的电脑，手机修改已保留。')
  }
  Keychain.set(credential,JSON.stringify(reply));scanned=true
  if(old&&old.server===reply.server){
   try{await request('logout',{},{...old,host:reply.host,hosts:[]})}catch{}
  }
 }
 if(!scanned&&q.widget){
  try{await receiveWidget(read('cache'),q.widget)}
  catch(e){await explain('接收组件',e.message)}
 }
 await nativeHome(scanned)
}
const phoneReleaseKey='__PUBLIC_KEY__'
__UPDATER__
__HOME__
__STUDIO__
__READER__
__WIDGET__
try{
 if(config.runsInWidget)Script.setWidget(widget())
 else await run()
}catch(e){
 if(!config.runsInWidget){
  const a=new Alert()
  a.title='掌控时间的神';a.message=e.message||String(e);a.addAction('知道了');await a.presentAlert()
 }
}
Script.complete()
