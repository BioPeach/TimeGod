import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {createPublicKey,sign,verify} from 'node:crypto'
import {phoneVersion as version} from '../update.mjs'
const root=path.join(import.meta.dirname,'..')
process.chdir(root)
const read=file=>fs.readFileSync(file,'utf8')
const bin=process.env.ESBUILD_BIN||path.resolve('tmp/buildes/package/esbuild.exe')
function bundle(src,opts=[]){
 const res=spawnSync(bin,[src,'--bundle','--format=iife','--minify','--target=safari16','--legal-comments=none','--charset=utf8',...opts],{encoding:'utf8',maxBuffer:12000000,windowsHide:true})
 if(res.status!==0)throw res.error||Error(res.stderr)
 return res.stdout
}
const png=p=>fs.readFileSync('public/'+p+'.png').toString('base64')
// The final frame of the bundled desktop icon is the transparent 256px PNG.
const cats=Array.from({length:10},(_,i)=>{
 const ico=fs.readFileSync('moods/cat-'+i+'.ico')
 const entry=6+16*(ico.readUInt16LE(4)-1),start=ico.readUInt32LE(entry+12)
 const image=ico.subarray(start,start+ico.readUInt32LE(entry+8))
 if(image.readUInt32BE(0)!==0x89504e47)throw Error('Missing 256px cat')
 return image.toString('base64')
})
const raw=bundle('public/app.mjs',['--define:localStorage=window.tgLocal'])
const app=raw.replaceAll('/icons.svg#','#').replace(/\/(?:apple-touch-)?icon\.png(?:\?v=cat12)?/g,'data:image/png;base64,'+png('apple-touch-icon'))
const style=['styles','life','pocket','studio'].map(k=>read('public/'+k+'.css')).join('\n').replaceAll('/cat.png','data:image/png;base64,'+cats[6])
const inline=src=>'<script>'+src.replace(/<\/script/gi,'<\\/script')+'</script>'
const libs=['calendar','lunar'].map(k=>inline(read('public/lib/'+k+'.js'))).join('\n')
const sprite=read('public/icons.svg').replace('<svg ','<svg style="position:absolute;height:0;width:0;overflow:hidden" ')
const basePage=read('public/index.html').replace(/<link[^>]+>|<script.*?<\/script>/g,'')
const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:; font-src data:; base-uri \'none\'; form-action \'none\'">'
const shell=basePage.replace('</head>',policy+'</head>').replace('</body>',()=>
 '<div id="tgOpening" style="position:fixed;inset:0;display:grid;place-content:center;text-align:center;z-index:2147483647;padding:26px;background:#f6f5ff;color:#322659;font:16px -apple-system,sans-serif"><b style="font-size:21px">掌控时间的神</b><p id="tgLabel" role="status">正在打开日历…</p><small>关闭此页可返回日程清单</small></div>'+inline(read('Build/phone-shell.js'))+'</body>')
const pack={style,sprite,calendar:read('public/lib/calendar.js'),lunar:read('public/lib/lunar.js'),bridge:read('Build/phone-bridge.js'),app}
const html=basePage
 .replace('<div id="body"></div>','<div id="body"><div class="gate stack"><img src="data:image/png;base64,'+cats[6]+'" width="80" alt=""><h2>掌控时间的神</h2><p id="tgProgress" role="status">正在启动日历…</p></div></div>')
 .replace('</head>',()=>policy+'<style>'+style+'</style></head>')
 .replace('</body>',()=>sprite+libs+inline('/*tg:preferences*/\n'+read('Build/phone-bridge.js'))+inline(app)+'</body>')
fs.mkdirSync('iPhone',{recursive:true})
fs.mkdirSync('tmp',{recursive:true})
fs.writeFileSync('tmp/phone.html',html)
const release=createPublicKey(fs.readFileSync('release.pub'))
if(release.asymmetricKeyType!=='ed25519')throw Error('Unexpected release key type')
const unsigned=read('Build/iphone.js').replace('__CATS__',()=>JSON.stringify(cats))
 .replace('__PUBLIC_KEY__',release.export({format:'jwk'}).x)
 .replace('__UPDATER__',()=>read('Build/iphone-update.js'))
 .replace('__LUNAR__',()=>bundle('public/lib/lunar.js',['--format=cjs','--platform=neutral']))
 .replace('__NACL__',()=>read('public/lib/nacl-fast.min.js'))
 .replace('__WIDGET__',()=>bundle('Build/iphone-entry.mjs',['--global-name=TimeGodWidget']))
 .replace('__HOME__',()=>read('Build/iphone-home.js'))
 .replace('__STUDIO__',()=>read('Build/iphone-studio.js').replace('__ICON_FILES__',()=>JSON.stringify([...cats.map((_,i)=>png('cat-'+i)),png('apple-touch-icon')])))
 .replace('__READER__',()=>read('Build/iphone-calendar.js'))
 .replace('__SHELL__',()=>JSON.stringify(shell))
 .replace('__PACK__',()=>JSON.stringify(pack))
 .replace(/\r\n/g,'\n').trimEnd()
if(!unsigned.split('\n')[2].startsWith('// 掌控时间的神 · 手机 '+version+'  |')||!unsigned.includes("const phoneBuild='"+version+"'")||!unsigned.endsWith('\nScript.complete()'))throw Error('Inconsistent mobile release version')
const signature=sign(null,Buffer.from(unsigned),fs.readFileSync('tmp/owner.pem'))
if(!verify(null,Buffer.from(unsigned),release,signature))throw Error('Wrong mobile release key')
const script=unsigned.slice(0,-'Script.complete()'.length)+'// TimeGod-Ed25519 '+signature.toString('base64url')+'\nScript.complete()\n'
const AsyncFunction=(async function(){}).constructor
new AsyncFunction(script)
fs.writeFileSync('iPhone/TimeGod.js',script)
console.log('TimeGod.js',Buffer.byteLength(script),'bytes')
