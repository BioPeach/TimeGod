import fs from 'node:fs'
import path from 'node:path'
import {verify} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {spawnSync} from 'node:child_process'
export const version='1.3.6'
// Scriptable has its own signed release and can be updated independently.
export const phoneVersion='1.3.7'
const root=import.meta.dirname
export const files=['server.mjs','sync.mjs','store.mjs','api.mjs','assistant.mjs','update.mjs','public/index.html','public/styles.css','public/core.mjs','public/app.mjs','public/charts.mjs','public/forms.mjs','public/manifest.webmanifest','public/cat.png','public/fitness.mjs','public/projects.mjs','public/conversation.mjs','public/life.mjs','public/life.css','public/transfer.mjs','public/ical-import.mjs','public/lib/ical.mjs','public/icons.svg','public/icon.png','public/lib/calendar.js','public/lib/lunar.js','public/lib/qr.js']
files.push('widgets.mjs','pocket-server.mjs','TimeGodWidgets.exe','iPhone/TimeGod.js','public/moods.mjs','public/pocket.mjs','public/pocket-ui.mjs','public/phone.mjs','public/pocket.css','public/sw.js','public/lib/nacl-fast.min.js','public/apple-touch-icon.png','licenses/tweetnacl.txt')
for(let i=0;i<10;i++)files.push('public/cat-'+i+'.png','moods/cat-'+i+'.ico')
files.push('public/records.mjs','public/widget-art.mjs','public/widget-studio.mjs','public/studio.css','public/iphone.html','public/iphone-install.js','public/cat-home.html','public/cat-home.js')
files.push('holiday-source.mjs','holiday-update.mjs','public/holiday-seed.mjs','public/holidays.mjs','public/covers.mjs','public/cover-art.mjs','public/cover-ui.mjs')
const folder=path.join(root,'Updates')
export function check(bytes,pub=fs.readFileSync(path.join(root,'release.pub'))){
 if(bytes.length>12000000||!verify(null,bytes.subarray(64),pub,bytes.subarray(0,64)))throw Error('更新包签名不符')
 const m=JSON.parse(gunzipSync(bytes.subarray(64),{maxOutputLength:30000000}))
 if(!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(m.version)||m.app!=='TimeGod-Community-v2'||!files.every(k=>typeof m.files[k]==='string'&&m.files[k].length))throw Error('不是完整的掌控时间的神更新包')
 if(m.version.localeCompare(version,'en',{numeric:true})<=0)return null
 return m
}
export function pauseInstall(){
 const pending=path.join(folder,'pending.tgu')
 if(!fs.existsSync(pending))return false
 fs.renameSync(pending,path.join(folder,'paused-'+Date.now()+'.tgu'))
 return true
}
export async function stage(address='',installOnRestart=true){
 fs.mkdirSync(folder,{recursive:true})
 let bytes
 if(address){
  const url=new URL(address)
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error('需要 HTTPS 地址，无需密码')
  const res=await fetch(url,{signal:AbortSignal.timeout(35000),redirect:address==='https://github.com/BioPeach/TimeGod/releases/latest/download/TimeGod-v2.tgu'?'follow':'error'})
  if(!res.ok)throw Error('更新源返回 '+res.status)
  const chunks=[];let length=0
  for await(const chunk of res.body){length+=chunk.length;if(length>12000000)throw Error('更新文件过大');chunks.push(chunk)}
  bytes=Buffer.concat(chunks)
 }else{
  const file=path.join(folder,'TimeGod-v2.tgu')
  if(!fs.existsSync(file))return '更新文件夹暂无新版本'
  bytes=fs.readFileSync(file)
 }
 const m=check(bytes)
 if(!m)return '已是当前版本'
 if(!installOnRestart)return '发现 '+m.version+'，已验签。自动更新已关闭，开启后再检查即可安排安装。'
 fs.writeFileSync(path.join(folder,'pending.tgu'),bytes)
 return m.version+' 已验签，退出托盘并重开应用即可更新'
}
function install(){
 const file=path.join(folder,'pending.tgu')
 if(!fs.existsSync(file))return
 const m=check(fs.readFileSync(file))
 if(!m)return
 const old=path.join(folder,'backup-'+version+'-'+Date.now())
 const staged=path.join(folder,'verified-'+Date.now())
 for(const k of files){
  for(const base of [old,staged])fs.mkdirSync(path.dirname(path.join(base,k)),{recursive:true})
  fs.copyFileSync(path.join(root,k),path.join(old,k))
  fs.writeFileSync(path.join(staged,k),Buffer.from(m.files[k],'base64'))
  if(k.endsWith('.mjs')&&spawnSync(process.execPath,['--check',path.join(staged,k)],{windowsHide:true}).status!==0)throw Error('更新文件语法错误')
 }
 try{
  for(const k of files)fs.copyFileSync(path.join(staged,k),path.join(root,k))
  fs.renameSync(file,path.join(old,'applied.tgu'))
 }catch(e){
  for(const k of files)fs.copyFileSync(path.join(old,k),path.join(root,k))
  throw e
 }
}
if(process.argv[2]==='--apply'){
 try{install()}catch(e){fs.writeFileSync(path.join(folder,'failed.txt'),e.message)}
}
