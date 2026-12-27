import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {today,shift} from '../public/core.mjs'
import {accept,pullRequest,newCache,edit} from '../public/pocket.mjs'
process.env.TG_DATA=fs.mkdtempSync(path.join(os.tmpdir(),'tg-ios-'))
const {iosMessage,reconcile}=await import('../pocket-server.mjs')
const {get,set,state}=await import('../store.mjs')
const source=fs.readFileSync(path.join(import.meta.dirname,'../iPhone/TimeGod.js'),'utf8')
const AsyncFunction=(async()=>{}).constructor
const fm={
 joinPath:path.join,libraryDirectory:()=>process.env.TG_DATA,fileExists:fs.existsSync,
 createDirectory:dir=>fs.mkdirSync(dir),writeString:fs.writeFileSync,readString:p=>fs.readFileSync(p,'utf8'),move:fs.renameSync,remove:fs.unlinkSync
}
const data=b=>({toRawString:()=>b.toString(),getBytes:()=>Array.from(b),toBase64String:()=>b.toString('base64')})
const Data={fromBase64String:s=>data(Buffer.from(s,'base64')),fromBytes:b=>data(Buffer.from(b)),fromString:s=>data(Buffer.from(s))}
let pair={ios:randomBytes(32).toString('base64url'),expires:Date.now()+15000}
const demoHost=[10,0,0,1].join('.')
const login={device:'link',host:demoHost+':17896',key:pair.ios}
const endpoint=env=>iosMessage(env,pair,()=>pair=null,(op,d)=>{assert.equal(op,'pocket');return reconcile(d)})
let sent,corrupt=false
class Request{
 constructor(url){assert.equal(url,'https://'+login.host+'/pocket-box')}
 async loadJSON(){
  assert.equal(this.onRedirect(),null)
  assert.equal(this.method,'POST')
  assert.ok(!this.body.includes('测试')&&!this.body.includes(login.key))
  sent=JSON.parse(this.body)
  const msg=endpoint(sent)
  if(corrupt)msg.cipher='ZZZZ'+msg.cipher.slice(4)
  return msg
 }
}
const pending=new Map([['other',{identifier:'other'}]])
class Notification{
 static allPending(){return [...pending.values()]}
 static removePending(ids){for(const id of ids)pending.delete(id)}
 setTriggerDate(t){this.at=t}
 schedule(){pending.set(this.identifier,this)}
}
class Stack{
 addText(t){this.title=t;return {}}
 addImage(){return {}}
 addStack(){return new Stack()}
 layoutVertically(){}layoutHorizontally(){}centerAlignContent(){}addSpacer(){}
 setPadding(){}
}
const config={},args={},mocks={FileManager:{local:()=>fm},UUID:{string:randomUUID},Data,Request,Notification,config,args,ListWidget:Stack,Color:class{},Font:{boldSystemFont:()=>1,systemFont:()=>2},Image:{fromData:()=>1},Size:class{}}
const credential='TimeGod.community.device.v1',keyring=new Map()
mocks.Keychain={contains:k=>keyring.has(k),get:k=>keyring.get(k),set:(k,v)=>keyring.set(k,v),remove:k=>keyring.delete(k)}
let rendered=[]
mocks.Color=class{constructor(hex,alpha=1){assert.match(hex,/^#[a-f0-9]{6}$/i);assert.ok(alpha>=0&&alpha<=1)}static clear(){return new this('#ffffff',0)}}
mocks.DrawContext=class{
 setTextColor(){}setFont(){}setTextAlignedLeft(){}setTextAlignedCenter(){}setTextAlignedRight(){}
 drawTextInRect(t){rendered.push(t)}fillRect(){}setFillColor(){}addPath(){}fillPath(){}drawImageInRect(){}getImage(){return 'image'}
}
mocks.Path=class{addRoundedRect(){}}
mocks.Rect=class{constructor(x,y,w,h){for(const n of [x,y,w,h])assert.ok(Number.isFinite(n));assert.ok(w>=0&&h>=0&&x+w>=0&&y+h>=0)}}
const cut=source.lastIndexOf('try{\n if(config.runsInWidget)')
assert.ok(cut>0)
const lib=await new AsyncFunction(...Object.keys(mocks),source.slice(0,cut)+'\nreturn {request,act,widget,privateHost} ')(...Object.values(mocks))
for(const host of ['127.0.0.1:17896',login.host+'@example.invalid',[192,0,2,1].join('.')+':17896',demoHost+':80'])assert.equal(lib.privateHost(host),false)
const user=await lib.request('link',{server:''},login)
const auth={...user,host:login.host}
keyring.set(credential,JSON.stringify(auth))
assert.ok(get('phones').includes(user.device))
assert.throws(()=>endpoint(sent))
let c=accept(newCache(),await lib.request('pocket',pullRequest(newCache()),auth))
assert.throws(()=>endpoint(sent))
const day=today()
c=edit(c,{rev:c.rev,items:[{kind:'event',title:'测试🎁',start:day+'T01:00',end:day+'T02:00',cat:'work'}]}).cache
c=accept(c,await lib.request('pocket',pullRequest(c),auth))
assert.equal(state().rows[0].title,'测试🎁')
corrupt=true
await assert.rejects(lib.request('pocket',pullRequest(c),auth),/验证/)
set('phones',[])
await assert.rejects(lib.request('pocket',pullRequest(c),auth))
const alarms=[{id:'e1',at:Date.now()+60000}]
const dataToSave={...c,stampId:'new'}
await lib.act('store',{cache:dataToSave,reminders:alarms})
assert.equal(pending.size,2)
assert.equal((await lib.act('load')).stampId,'new')
await assert.rejects(lib.act('store',{cache:c,reminders:[]}))
for(const family of ['small','medium','large'])for(const mode of ['cat','today','tasks','agenda','month','schedule','days']){
 config.widgetFamily=family;args.widgetParameter=mode
 rendered=[]
 const w=lib.widget()
 assert.ok(w.url.endsWith('TimeGod'))
 assert.equal(w.backgroundImage,'image')
 assert.ok(rendered.length>0)
 if(mode==='schedule')assert.ok(rendered.some(t=>t.includes('月')&&!t.includes('日')))
}
await lib.act('store',{cache:{...c,stampId:'newer'},reminders:[],expected:'new'})
assert.deepEqual([...pending.keys()],['other'])
assert.ok(source.includes('TimeGodWidget'))
console.log('PASS · 运行打包脚本与真实本机同步模块，对接模拟 iOS 接口。扫码密钥、重放与篡改拒绝、撤销、中文、存储、通知更新和 21 种组件组合')

// Deliberately withhold WebKit and browser-only APIs from the standalone
// Scriptable home. Use real pairing, the original v1 cache and sync logic.
set('phones',[user.device])
let views=0,actions=[],forms=[],offline=false,lists=[],errors=[]
class NativeRow{
 addText(title,detail){this.name??=title;this.detail??=detail;return {rightAligned(){}}}
 addImage(){return {centerAligned(){}}}
 addButton(title){this.buttons??=[];const b={title,centerAligned(){}};this.buttons.push(b);return b}
}
class NativeTable{
 rows=[]
 addRow(row){this.rows.push(row)}
 removeAllRows(){this.rows=[]}
 reload(){}
 async present(){
  await new Promise(r=>setTimeout(r,35))
  const choices=this.rows.map(r=>r.name)
  lists.push(choices)
  let name=actions.shift()
  while(name?.startsWith('tap/')){
   const b=this.rows.flatMap(r=>r.buttons||[]).find(b=>b.title===name.slice(4))
   assert.equal(b.dismissOnTap,false)
   b.onTap()
   name=actions.shift()
  }
  if(!name)return
  const row=this.rows.find(r=>r.name===name)
  assert.ok(row?.dismissOnSelect&&row.onSelect,name+' missing from '+choices.join(' / '))
  row.onSelect()
 }
}
class NativeAlert{
 labels=[]
 addAction(label){this.labels.push(label)}
 addCancelAction(){}
 addTextField(){}
 async presentAlert(){
  if(this.labels[0]==='知道了'){errors.push(this.message);return 0}
  const [answer,vals=[]]=forms.shift()||[]
  this.vals=vals
  const i=this.labels.indexOf(answer)
  assert.ok(i>=0,'form choice missing '+answer+' from '+this.labels)
  return i
 }
 textFieldValue(i){return this.vals[i]}
}
let photoSaved='',clip='',notices=[]
const fns={...mocks,crypto:undefined,TextEncoder:undefined,structuredClone:undefined,
 Image:{fromData:x=>x},Photos:{save:x=>{photoSaved=x.toBase64String()}},Pasteboard:{copyString:x=>{clip=x}},
 Script:{complete(){},name:()=>'TimeGod'},Alert:NativeAlert,UITable:NativeTable,UITableRow:NativeRow,
 WebView:class{constructor(){views++;throw Error('WebKit disabled')}},
 Timer:{schedule:(n,loop,callback)=>{const h=setTimeout(callback,loop?18000:1);return {invalidate:()=>clearTimeout(h)}}},
 Request:class extends Request{async loadJSON(){
  if(offline)throw Error('network unavailable')
  return iosMessage(JSON.parse(this.body),pair,()=>pair=null,(op,v)=>op==='widgetReceive'&&v.code==='98765432'
   ?{size:'medium',mode:'days',style:{target:'manual',day:'2026-12-30',align:'right',weight:'normal',titles:true,label:'新年'}}
   :op==='poll'?{rev:state().rev,focusSeq:0,coverSync:true,version:source.match(/^const phoneBuild='([\d.]+)'/m)[1]}:reconcile(v))
 }}
}
const mobile=new AsyncFunction(...Object.keys(fns),source)
async function useHome(select=[],input=[]){
 actions=select;forms=input;lists=[]
 await mobile(...Object.values(fns))
 assert.equal(views,0)
 assert.deepEqual(errors,[])
 assert.deepEqual(actions,[])
 assert.deepEqual(forms,[])
 assert.ok(lists.at(-1).includes('新建记录')||lists.at(-1).includes('＋  新建记录'))
 return lib.act('load')
}
offline=true
let saved=await useHome(['＋  新建记录','快速设置'],[
 ['待办'],['下一步',['离线新待办',day,'20:00']],['保存并在 20:00 提醒'],
 ['大号 · 日历清单'],['日历清单'],['跟随主题色'],['自动对比',['42']]
])
assert.equal(saved.pending.length,1)
assert.ok(saved.rows.find(r=>r.title==='离线新待办').remind)
assert.equal(saved.prefs.widgets.styles.large.background,'theme')
assert.equal(saved.prefs.widgets.styles.large.opacity,58)
assert.equal(saved.server,auth.server)
assert.equal(lists[0].includes('打开完整日历'),true)
assert.ok(lists[0].includes('选猫神图标'))
assert.ok(lists[0].includes('预览大号日历清单'))
rendered=[]
await useHome(['预览大号日历清单'])
assert.ok(lists.some(rows=>rows.includes('这里有，桌面还没有')))
assert.ok(rendered.some(s=>s.includes('20:00')||s.includes('8:00')))
saved=await useHome(['主屏幕组件','tap/小号','只显示猫神　关','保存小号 · SAN 猫神'])
assert.equal(saved.prefs.widgets.styles.small.hideScore,true)
assert.equal(saved.prefs.widgets.styles.large.opacity,58)
saved=await useHome(['主屏幕组件','tap/日程','显示农历　开','保存大号 · 日历清单'])
assert.equal(saved.prefs.widgets.styles.large.feed,'events')
assert.equal(saved.prefs.widgets.styles.large.lunar,false)
assert.equal(saved.pending.length,1)
offline=false
const oldPresent=NativeAlert.prototype.presentAlert
NativeAlert.prototype.presentAlert=async function(){
 if(this.labels[0]==='知道了'&&['已保存猫神并复制地址','主屏幕组件'].includes(this.title)){notices.push(this.title);return 0}
 return oldPresent.call(this)
}
await useHome(['选猫神图标','初代猫神 · 默认'],[['保存图片并复制地址']])
assert.equal(photoSaved,fs.readFileSync(path.join(import.meta.dirname,'../public/apple-touch-icon.png'),'base64'))
assert.equal(clip,'scriptable:///run/TimeGod')
args.queryParameters={widget:'98765432'}
saved=await useHome(['放弃本次修改'])
assert.equal(saved.prefs.widgets.medium,'agenda')
saved=await useHome(['保存中号 · 纪念日 · 正倒计时'])
args.queryParameters={}
assert.equal(saved.prefs.widgets.medium,'days')
assert.equal(saved.prefs.widgets.styles.medium.align,'right')
assert.equal(saved.prefs.widgets.styles.large.lunar,false)
assert.equal(saved.prefs.widgets.styles.small.hideScore,true)
assert.deepEqual(notices,['已保存猫神并复制地址','主屏幕组件'])
console.log('PASS · 初代图标与运行地址、离线预览、接收前确认、单尺寸保存')
saved=await useHome(['○  离线新待办'],[['标记完成']])
assert.equal(saved.pending.length,0)
assert.equal(state().rows.filter(x=>x.title==='离线新待办'&&x.done===day).length,1)
saved=await useHome(['＋  新建记录','＋  新建记录'],[
 ['日历事件'],['下一步',['跨天日程',day,'23:30','00:30']],['学习'],['保存'],
 ['日志'],['下一步',['测试工作日志',day,'详情']],['保存']
])
assert.equal(saved.pending.length,0)
assert.equal(state().rows.find(r=>r.title==='跨天日程').end,shift(day,1)+'T00:30')
assert.ok(state().rows.some(r=>r.title==='测试工作日志'))
saved=await useHome(['＋  新建记录'],[['糟心事'],['下一步',['错过末班车',day,'12.5']],['保存']])
assert.equal(saved.pending.length,0)
assert.ok(state().rows.some(r=>r.kind==='joy'&&r.tag==='bad'&&r.title==='错过末班车'&&r.deduct===12.5))
// Concurrent edits should pause the native queue until a human picks one.
const logged=saved.rows.find(r=>r.title==='测试工作日志')
const dirty=edit(saved,{rev:saved.rev,items:[{id:logged.id,note:'手机编辑'}]}).cache
await lib.act('store',{cache:{...dirty,stampId:'edited'},expected:saved.stampId,reminders:[]})
const {commit}=await import('../store.mjs')
commit({rev:state().rev,items:[{...logged,note:'电脑编辑'}]})
saved=await useHome()
assert.equal(saved.conflicts.length,1)
assert.equal(saved.pending.length,1)
assert.equal(state().rows.find(r=>r.id===logged.id).note,'电脑编辑')
saved=await useHome(['有 1 条冲突'],[['保留手机']])
assert.equal(saved.pending.length,0)
assert.equal(state().rows.find(r=>r.id===logged.id).note,'手机编辑')
// Exercise the actual bundled script with two Scriptable instances of family "small".
commit({rev:state().rev,items:[{kind:'birthday',title:'演示生日',month:3,num:2,birthYear:1999},{kind:'count',day:shift(day,-55),title:'旅行'}]})
saved=await useHome()
saved=await useHome(['生日与纪念日','演示生日','保存小号 · 纪念日 · 正倒计时'],[['选作倒计时组件']])
assert.equal(saved.prefs.widgets.small,'days')
assert.equal(saved.prefs.widgets.styles.small.background,'record')
assert.equal(saved.prefs.widgets.variants.small.cat.hideScore,true)
saved=await useHome(['主屏幕组件','tap/小号','展示内容','SAN 猫神','只显示猫神　开','保存小号 · SAN 猫神'])
assert.equal(saved.prefs.widgets.small,'cat')
assert.equal(saved.prefs.widgets.variants.small.days.target,saved.rows.find(r=>r.title==='演示生日').id)
saved=await useHome(['生日与纪念日','演示生日','星海远行'],[['更换纪念日封面']])
assert.equal(state().rows.find(r=>r.title==='演示生日').cover,'tide')
assert.ok(lists.at(-1).includes('版本与更新'))
assert.equal(saved.prefs.widgets.small,'cat')
assert.equal(saved.pending.length,0)
config.widgetFamily='small'
for(const mode of ['cat','days','cat',' days ']){
 args.widgetParameter=mode
 rendered=[];lib.widget()
 assert.equal(rendered.some(t=>t.startsWith('SAN ')),mode==='cat')
 assert.equal(rendered.includes('1999.03.02'),mode.trim()==='days')
 assert.ok(!rendered.includes('演示生日'))
}
console.log('PASS · 打包版 TimeGod 台历与日期封面、两块同尺寸小组件、先生日后猫神、重新运行与改图同步')
// Simulate a prior, update-capable phone retrieving the actual signed release.
const version=source.match(/^const phoneBuild='([\d.]+)'/m)[1],oldVersion='1.3.0'
const previous=source.replace('手机 '+version,'手机 '+oldVersion).replace("const phoneBuild='"+version+"'","const phoneBuild='"+oldVersion+"'")
const dir=process.env.TG_DATA,localDir=path.join(dir,'app'),cloudDir=path.join(dir,'cloud')
fs.mkdirSync(localDir);fs.mkdirSync(cloudDir)
const script=path.join(localDir,'TimeGod.js'),cloud=path.join(cloudDir,'TimeGod.js')
fs.writeFileSync(script,previous)
const authPrior=keyring.get('TimeGod.community.device.v1')
let download=source,loads=0,cloudRead=0,latest=version
const disk={...fm,documentsDirectory:()=>localDir,downloadFileFromiCloud:async()=>{}}
const drive={...fm,documentsDirectory:()=>cloudDir,downloadFileFromiCloud:async()=>{cloudRead++}}
class UpgradeRequest{
 constructor(url){this.url=url}
 async loadString(){
  assert.equal(this.url,'https://'+auth.host+'/TimeGod.js?build='+latest)
  assert.equal(this.onRedirect(),null)
  this.response={statusCode:200};loads++
  return download
 }
 async loadJSON(){
  assert.equal(this.url,'https://'+auth.host+'/pocket-box')
  return iosMessage(JSON.parse(this.body),null,()=>assert.fail(),(op,v)=>{
   if(op==='poll')return {rev:saved.rev,focusSeq:saved.focusSeq,holidayRev:saved.holidayRev,version:latest}
   assert.equal(op,'pocket');return reconcile(v)
  })
 }
}
const env={...fns,FileManager:{local:()=>disk,iCloud:()=>drive},Request:UpgradeRequest,module:{filename:script},
 config:{runsInApp:true},Alert:class extends NativeAlert{
  async presentAlert(){if(this.labels[0]==='知道了'){notices.push(this.title);return 0}return super.presentAlert()}
 }}
const oldApp=new AsyncFunction(...Object.keys(env),previous)
const ops=await new AsyncFunction(...Object.keys(env),previous.slice(0,previous.lastIndexOf('try{\n if(config.runsInWidget)'))+'\nreturn {phoneUpgrade,newerPhone,checkPhoneRelease,ownScript} ')(...Object.values(env))
assert.equal(ops.newerPhone('1.3.10'),true)
assert.equal(ops.newerPhone('1.2.12'),false)
assert.throws(()=>ops.checkPhoneRelease(source,oldVersion))
assert.throws(()=>ops.checkPhoneRelease(source.slice(0,-100),version),/不完整/)
assert.throws(()=>ops.checkPhoneRelease(source,version+'1'),/不完整/)
assert.throws(()=>ops.checkPhoneRelease(source+'ignored',version))
download=source.replace('日程清单','改动内容')
await assert.rejects(ops.phoneUpgrade(saved,true),/签名/)
assert.equal(fs.readFileSync(script,'utf8'),previous)
assert.equal(loads,1)
download=source
latest=oldVersion
assert.equal(await ops.phoneUpgrade(saved,false),false)
assert.equal(loads,1)
latest=version
const held={...saved,pending:[{id:'offline-test'}]}
const cachePath=path.join(dir,'TimeGod-Community-v1','cache.json'),copy=fs.readFileSync(cachePath)
fs.writeFileSync(cachePath,JSON.stringify(held))
await assert.rejects(ops.phoneUpgrade(held,true),/待同步/)
fs.writeFileSync(cachePath,copy)
assert.equal(loads,1)
disk.move=()=>{throw Error('Cannot replace an open script by moving it')}
disk.writeString=(p,text)=>fs.writeFileSync(p,p===script&&text===source?'truncated':text)
await assert.rejects(ops.phoneUpgrade(saved,true),/复核新版失败，已保留旧版/)
assert.equal(fs.readFileSync(script,'utf8'),previous)
disk.writeString=(p,text)=>{if(p===script)throw Error('Busy');fs.writeFileSync(p,text)}
await assert.rejects(ops.phoneUpgrade(saved,true),/写入脚本失败，已保留旧版/)
assert.equal(fs.readFileSync(script,'utf8'),previous)
disk.writeString=fs.writeFileSync
let lag=0
const originalRead=disk.readString
disk.readString=p=>{
 const actual=originalRead(p)
 if(p===script&&actual===source&&lag++<2)return previous
 return actual
}
actions=['一键更新'];forms=[];lists=[]
await oldApp(...Object.values(env))
assert.deepEqual(actions,[])
assert.ok(lists[0].includes('一键更新'))
assert.equal(notices.at(-1),'已安装 TimeGod '+version)
assert.equal(fs.readFileSync(script,'utf8'),source)
assert.equal(lag,3)
disk.readString=originalRead
assert.equal(fs.readFileSync(path.join(dir,'TimeGod-Community-v1','TimeGod.previous.bak'),'utf8'),previous)
assert.equal(keyring.get('TimeGod.community.device.v1'),authPrior)
assert.deepEqual(JSON.parse(fs.readFileSync(cachePath)).prefs,saved.prefs)
fs.writeFileSync(cloud,previous)
env.module.filename=cloud
forms=[['一键更新']]
assert.equal(await ops.phoneUpgrade(saved,false),true)
assert.equal(cloudRead,1)
assert.equal(fs.readFileSync(cloud,'utf8'),source)
assert.deepEqual(fs.readdirSync(cloudDir),['TimeGod.js'])
env.module.filename=path.join(localDir,'Other.js')
await assert.rejects(ops.ownScript(),/找不到/)
console.log('PASS · 一键更新、手动检查、本地与 iCloud 模拟文件、签名与版本校验、写入失败恢复、拒绝错误路径、保留配对与组件')
// Render an old snapshot, save two reminders from the full calendar, and
// rerun the actual Scriptable entry point without talking to the desktop.
{
 const date='2026-03-16',now=Date.parse(date+'T20:09:00+08:00')
 const task=(offset,at,title)=>({kind:'task',id:'r'+offset+at.replace(':',''),day:shift(date,offset),title,at,remind:true})
 const rows=[
  {kind:'event',id:'meeting',title:'整理画室',day:date,start:date+'T18:00',end:date+'T20:35',cat:'work'},
  task(1,'','明天的待办'),task(3,'13:00','借书'),task(8,'15:00','读书会'),task(28,'','远期事项')
 ]
 const snapshot={...saved,rows,stampId:'snapshot',prefs:{...saved.prefs,widgets:{large:'schedule',titles:true,styles:{large:{clock24:true}}}}}
 const before=fs.readFileSync(cachePath)
 const buttons=[]
 let widget,versionOS='17.0',renders=0
 class Interactive extends Stack{
  addStack(){return new Interactive()}
  addRefreshButton(label){buttons.push(label)}
 }
 const sandbox={...fns,Date:class extends Date{static now(){return now}},ListWidget:Interactive,
  args:{widgetParameter:'schedule'},config:{runsInWidget:true,widgetFamily:'large'},
  Script:{setWidget(w){widget=w;renders++},complete(){}},Device:{systemVersion:()=>versionOS},
  Request:class{constructor(){assert.fail('Unexpected widget request')}}}
 const show=new AsyncFunction(...Object.keys(sandbox),source)
 async function render(){
  rendered=[];buttons.length=0;widget=null
  await show(...Object.values(sandbox))
  assert.equal(widget.backgroundImage,'image')
  assert.equal(+widget.refreshAfterDate,now+5*60000)
 }
 try{
  fs.writeFileSync(cachePath,JSON.stringify(snapshot))
  await render()
  assert.ok(rendered.includes('远期事项')&&!rendered.includes('取书'))
  assert.deepEqual(buttons,['刷新'])
  const updated={...snapshot,rows:[...rows,task(0,'22:00','取书'),task(4,'16:00','交稿')],stampId:'after'}
  await lib.act('store',{cache:updated,expected:'snapshot',reminders:[]})
  await render()
  assert.deepEqual(buttons,['刷新'])
  for(const v of ['取书','22:00','交稿','16:00','20:09'])assert.ok(rendered.some(t=>t.includes(v)),v)
  assert.ok(rendered.indexOf('取书')<rendered.indexOf('明天的待办'))
  assert.ok(!rendered.includes('远期事项'))
  versionOS='16.7'
  await render()
  assert.deepEqual(buttons,[])
  assert.ok(rendered.includes('读取 20:09')&&rendered.includes('取书'))
  versionOS='18.0';sandbox.ListWidget=Stack
  await render()
  assert.ok(rendered.includes('交稿')&&rendered.includes('读取 20:09'))
  assert.equal(renders,4)
  assert.deepEqual(JSON.parse(fs.readFileSync(cachePath)),JSON.parse(JSON.stringify(updated)))
 }finally{fs.writeFileSync(cachePath,before)}
 console.log('PASS · 离线新增两条提醒 → 重新渲染优先显示近期待办，刷新按钮及旧版回退，缓存不被组件改写')
}
// A brand-new install also starts in the native view and reuses the same key.
process.env.TG_DATA=fs.mkdtempSync(path.join(os.tmpdir(),'tg-ios-first-'))
const fresh={...fns,FileManager:{local:()=>({...fm,libraryDirectory:()=>process.env.TG_DATA})}}
lists=[]
await mobile(...Object.values(fresh))
assert.ok(lists[0].includes('打开完整日历'))
assert.deepEqual(errors,[])
assert.equal(views,0)
console.log('PASS · 无 WebView、无电脑时可读写清单及组件，联网同步待办与完成状态、跨夜日程及日志，支持已有及全新缓存')
// Two synthetic interfaces to the same library. Only probes may be raced.
{
 const {version:desktopVersion}=await import('../update.mjs')
 const lan=login.host,vpn=[100,79,1,2].join('.')+':17896',changed=lan.replace('.1:', '.11:')
 const calls=[],effects=[],files=[],fail=new Map()
 let hosts=[lan,vpn],auto=true,ticket=null,claims=0,drop=false,hold
 const getAuth=()=>JSON.parse(keyring.get(credential))
 const useAuth=auth=>keyring.set(credential,JSON.stringify(auth))
 class RoutedRequest {
  constructor(url){this.url=new URL(url)}
  async loadString(){
   assert.equal(this.onRedirect(),null)
   assert.equal(this.url.pathname,'/TimeGod.js')
   files.push(this.url.host);this.response={statusCode:200}
   return source
  }
  async loadJSON(){
   const host=this.url.host
   calls.push(host)
   assert.equal(this.url.pathname,'/pocket-box')
   assert.equal(this.onRedirect(),null)
   const mode=fail.get(host)
   if(mode==='offline')throw Error('offline')
   if(mode==='denied')return {error:'手机未配对'}
   let actual=''
   const reply=iosMessage(JSON.parse(this.body),ticket,()=>{claims++;ticket=null},(op,x)=>{
    actual=op;effects.push([host,op])
    return {version:desktopVersion,server:auth.server}
   },hosts,auto)
   if(mode==='corrupt')reply.cipher=(reply.cipher[0]==='x'?'y':'x')+reply.cipher.slice(1)
   if(actual&&drop)throw Error('lost response after processing')
   if(actual&&hold){
    const paused=hold;hold=null;paused.ready()
    await paused.resume
   }
   return reply
  }
 }
 const context={...fresh,Request:RoutedRequest,args:{}}
 const scriptAtBoot=new AsyncFunction(...Object.keys(context),previous.slice(0,previous.lastIndexOf('try{\n if(config.runsInWidget)'))+
  '\nnativeHome=async()=>{}; return {request,run,loadRelease}')
 let dual=await scriptAtBoot(...Object.values(context))
 // Upgrade a legacy single-address keychain without scanning or resending.
 const legacy={device:auth.device,key:auth.key,host:lan,server:auth.server}
 useAuth(legacy)
 const poll=await dual.request('poll',{})
 assert.deepEqual(calls,[lan])
 assert.deepEqual(getAuth(),{...legacy,hosts})
 assert.ok(!('hosts' in poll)&&!('autoHost' in poll))
 fail.set(lan,'corrupt')
 calls.length=0
 await dual.request('pocket',{})
 assert.deepEqual(calls,[lan,vpn,vpn])
 assert.deepEqual(effects.at(-1),[vpn,'pocket'])
 assert.equal(getAuth().host,vpn)
 await dual.loadRelease(getAuth(),version)
 assert.deepEqual(files,[vpn])
 fail.clear();fail.set(vpn,'denied')
 await dual.request('poll',{})
 assert.equal(getAuth().host,lan)
 fail.clear();drop=true
 const count=effects.length
 await assert.rejects(dual.request('save',{}),/未连接/)
 assert.equal(effects.length,count+1)
 drop=false
 const valid=getAuth()
 useAuth({...valid,server:'unrelated'})
 await assert.rejects(dual.request('save',{}),/原来配对/)
 assert.equal(effects.length,count+1)
 useAuth(valid)
 fail.set(lan,'denied');fail.set(vpn,'offline')
 await assert.rejects(dual.request('save',{}),e=>e.status!==401)
 assert.equal(effects.length,count+1)
 fail.set(lan,'offline')
 for(let i=0;i<10;i++)await assert.rejects(dual.request('poll',{}),/未连接/)
 assert.deepEqual(getAuth(),valid)
 dual=await scriptAtBoot(...Object.values(context))
 fail.delete(vpn)
 await dual.request('poll',{})
 assert.equal(getAuth().host,vpn)
 fail.clear()
 // Transient adapter loss retains a fallback. Manual mode discards it.
 hosts=[vpn];fail.set(lan,'offline')
 await dual.request('poll',{})
 assert.deepEqual(getAuth().hosts,[vpn,lan])
 fail.clear();hosts=[changed,vpn]
 await dual.request('poll',{})
 assert.deepEqual(getAuth().hosts,[vpn,changed])
 auto=false;hosts=[vpn]
 await dual.request('poll',{})
 assert.deepEqual(getAuth().hosts,[vpn])
 auto=true;hosts=[lan,vpn];fail.set(lan,'offline')
 ticket={ios:randomBytes(32).toString('base64url'),expires:Date.now()+15000}
 context.args.queryParameters={ticket:ticket.ios,host:lan,alt:vpn}
 calls.length=0
 await dual.run()
 assert.equal(claims,1)
 assert.deepEqual(calls,[lan,vpn,vpn,vpn]) // two probes, one link, old logout
 assert.deepEqual(getAuth().hosts,[vpn,lan])
 const active=getAuth()
 fail.clear();useAuth({...active,hosts:[vpn,[8,8,8,8].join('.')+':17896']})
 calls.length=0
 await dual.request('poll',{})
 assert.deepEqual(calls,[vpn])
 // An in-flight reply cannot restore a revoked pairing or overwrite a
 // more recent successful poll.
 function pause(){
  const {promise:ready,resolve:signal}=Promise.withResolvers()
  const {promise:resume,resolve:release}=Promise.withResolvers()
  hold={ready:signal,resume}
  return {ready,release}
 }
 let gate=pause()
 const stale=dual.request('poll',{})
 await gate.ready
 hosts=[changed,vpn]
 await dual.request('poll',{})
 gate.release();await stale
 assert.deepEqual(getAuth().hosts,[vpn,changed])
 gate=pause()
 const late=dual.request('poll',{})
 await gate.ready
 keyring.delete(credential)
 gate.release();await assert.rejects(late,/配对已变化/)
 assert.equal(keyring.has(credential),false)
 console.log('PASS · 双地址自动学习与切换、扫码只消费一次、更新下载、断网不重发写入、过期响应不覆盖新配对')
}
