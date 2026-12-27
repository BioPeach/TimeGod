// Only a tap in the native app can start an install. Widgets stay offline.
function releaseBytes(text){
 // Avoid bridging several million boxed numbers into JavaScript at once.
 const raw=Data.fromString(text).toBase64String()
 const length=raw.length*3/4-(raw.endsWith('==')?2:raw.endsWith('=')?1:0)
 const out=new Uint8Array(length)
 for(let i=0;i<raw.length;i+=65536)out.set(Data.fromBase64String(raw.slice(i,i+65536)).getBytes(),i*3/4)
 return out
}
function checkPhoneRelease(source,version){
 if(typeof source!=='string'||source.length>8000000||!newerPhone(version))throw Error('更新版本不匹配，已取消。')
 const value=source.trimEnd()
 const tail=/\n\/\/ TimeGod-Ed25519 ([\w-]{86})\nScript\.complete\(\)$/.exec(value)
 if(!tail||!value.slice(0,200).split('\n')[2]?.startsWith('// 掌控时间的神 · 手机 '+version+'  |')||
    !value.includes("const phoneBuild='"+version+"'"))throw Error('更新文件不完整或版本不符，已取消。')
 const plain=value.slice(0,tail.index)+'\nScript.complete()'
 getBox()
 if(!verifyRelease(releaseBytes(plain),bytes(tail[1]),bytes(phoneReleaseKey)))throw Error('新版未通过发布签名校验，已取消。')
}
async function loadRelease(auth,version){
 // This public static file carries no credentials. Never run the download
 // here. The installed release key authenticates its complete contents.
 const host=await selectHost(auth)
 const req=new Request('https://'+host+'/TimeGod.js?build='+encodeURIComponent(version))
 req.onRedirect=()=>null
 req.allowInsecureRequest=true
 req.timeoutInterval=30
 let source
 try{source=await req.loadString()}catch{throw Error('未能下载新版。请保持电脑运行，在同一网络下重试。')}
 if(req.response?.statusCode!==200)throw Error('电脑未能提供更新文件，请重试。')
 checkPhoneRelease(source,version)
 return source
}
async function ownScript(){
 const wrong='找不到正在运行的 TimeGod.js。请保留原名，从 Scriptable 的 TimeGod 卡片打开再试。'
 if(Script.name()!=='TimeGod')throw Error(wrong)
 const actual=typeof module!=='undefined'&&module?.filename
 const normalized=p=>p.replace(/^\/private\/var\//,'/var/')
 const candidates=[]
 const add=manager=>{
  const path=manager.joinPath(manager.documentsDirectory(),'TimeGod.js')
  if(actual&&normalized(actual)!==normalized(path))return
  if(manager.fileExists(path)&&!candidates.some(x=>normalized(x.path)===normalized(path)))candidates.push({manager,path})
 }
 try{add(fm)}catch{}
 try{add(FileManager.iCloud())}catch{}
 if(candidates.length!==1)throw Error(wrong)
 const {manager,path}=candidates[0]
 await manager.downloadFileFromiCloud(path)
 const before=manager.readString(path)
 if(!before?.slice(0,600).includes('// 掌控时间的神 · 手机 '+phoneBuild+'  |')||
    !before.includes("const phoneBuild='"+phoneBuild+"'"))throw Error('磁盘上的版本已变化，请关闭当前清单后再打开。')
 return {manager,path,before}
}
function ensureReady(c,auth){
 const latest=read('cache')
 if(!latest||latest.server!==auth.server||c.server!==auth.server||!sameDevice(current(),auth)||
    latest.stampId!==c.stampId)throw Error('配对或手机数据已变化，请重新打开 TimeGod 后再更新。')
 if(latest.pending.length||latest.conflicts.length)throw Error('请先处理冲突并点「立即同步」，待同步为 0 后再更新。')
}
async function replacePhoneScript(target,source){
 const {manager,path,before}=target
 const backup=fm.joinPath(root,'TimeGod.previous.bak')
 // Keep staging in the local library. Never move or remove the active iCloud document.
 const tmp=fm.joinPath(root,'staged-'+UUID.string()+'.tmp')
 let replacing=false,stage='准备更新'
 async function confirm(expected){
  for(const delay of [0,180,450,950]){
   if(delay)await waitMS(delay)
   try{
    if(manager.readString(path)===expected)return true
   }catch{}
  }
  return false
 }
 try{
  stage='暂存新版'
  fm.writeString(tmp,source)
  if(fm.readString(tmp)!==source)throw Error()
  stage='备份旧版'
  fm.writeString(backup,before)
  if(fm.readString(backup)!==before)throw Error()
  stage='核对原文件'
  if(manager.readString(path)!==before)throw Error()
  stage='写入脚本'
  replacing=true
  manager.writeString(path,source)
  stage='复核新版'
  if(!await confirm(source))throw Error()
 }catch{
  if(!replacing)throw Error(stage+'失败，原脚本未替换。请关闭编辑器并核对本机可用空间。')
  // Some storage providers report an error after committing the document.
  if(await confirm(source))return
  try{
   if(!await confirm(before)){
    const disk=manager.fileExists(path)?manager.readString(path):''
    if(disk===source)return
    if(disk&&disk!==before&&disk.includes('TimeGod-Ed25519 ')&&disk.trimEnd().endsWith('Script.complete()'))
     throw Error()
    manager.writeString(path,before)
    if(!await confirm(before))throw Error()
   }
  }catch{
   throw Error(stage+'失败，无法确认文件状态。请用电脑「更新手机脚本」恢复原名 TimeGod.js。手机日历和配对未清除。')
  }
  throw Error(stage+'失败，已保留旧版。请从电脑「更新手机脚本」下载 TimeGod.js，在原文件夹选「替换」，无需删除脚本。')
 }finally{
  try{if(fm.fileExists(tmp))fm.remove(tmp)}catch{}
 }
}
async function phoneUpgrade(c,fromBanner){
 if(!config.runsInApp||config.runsInWidget)throw Error('请从 Scriptable 打开 TimeGod 后更新。')
 const auth=current()
 if(!auth||!privateHost(auth.host))throw Error('请先在电脑「手机与同步」完成配对。')
 if(fromBanner)ensureReady(c,auth)
 const {version}=await request('poll',{},auth)
 if(!newerPhone(version)){
  await explain('版本与更新','手机 '+phoneBuild+'  ·  可用脚本 '+(version||'未识别')+'\n已配对的电脑暂时没有更高版本。')
  return false
 }
 if(!fromBanner||c.version!==version){
  const choice=await ask('手机 '+phoneBuild+' → '+version,'将校验新版并备份当前脚本。日历、配对和小组件设置保持不变。',['一键更新'])
  if(choice.index!==0)return false
 }
 ensureReady(c,auth)
 const target=await ownScript()
 ensureReady(c,auth)
 const source=await loadRelease(current(),version)
 ensureReady(c,auth)
 await replacePhoneScript(target,source)
 await explain('已安装 TimeGod '+version,'请重新点开 TimeGod，使用新版。配对、记录和桌面小组件已保留。')
 return true
}
