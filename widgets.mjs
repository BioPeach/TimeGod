import {spawn} from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
import {get,set,state,base,rev,need} from './store.mjs'
import {initialWidgets,modes,sizes,widgetData,widgetColor,widgetStyle,widgetArt,widgetPrefs,widgetPacket} from './public/pocket.mjs'
import {createRequire} from 'node:module'
const calendar=createRequire(import.meta.url)('./public/lib/lunar.js')
import {stamp} from './public/core.mjs'
const exe=path.join(base,'TimeGodWidgets.exe')
let proc,last='',lastError='',off=false
const slot=k=>{
 if(typeof k!=='string')return null
 const [size,mode,...extra]=k.split('-')
 return !extra.length&&Object.hasOwn(sizes,size)&&(mode===undefined||Object.hasOwn(modes,mode))?{size,mode}:null
}
export function widgetSettings(){
 return {...initialWidgets(),enabled:[],top:false,positions:{},...get('widgets',{}),available:fs.existsSync(exe),error:lastError}
}
export function updateWidgetTheme(x){
 const settings=get('widgets',{}),theme=widgetColor(x.theme)
 if(settings.theme===theme||![...Object.values(settings.styles||{}),...Object.values(settings.variants||{}).flatMap(group=>Object.values(group))].some(s=>s.background==='theme'))return true
 set('widgets',{...settings,theme});refreshWidgets(true)
 return true
}
export function updateWidgets(x){
 const {enabled=[],titles,top}=x
 need(Array.isArray(enabled)&&enabled.every(k=>slot(k)),'请选择有效的组件尺寸')
 const next={enabled:[...new Set(enabled)],dynamic:x.dynamic!==false,titles:!!titles,top:!!top,positions:x.reset?{}:get('widgets',{}).positions||{}}
 next.styles={};next.theme=widgetColor(x.theme);next.variants={}
 for(const k of Object.keys(sizes)){
  need(Object.hasOwn(modes,x[k]),'请选择组件内容')
  next[k]=x[k]
  const style=widgetStyle(x.styles?.[k])
  need(style.background!=='photo'||style.photo,'请重新选择背景图片。')
  need(x[k]!=='days'||style.target!=='manual'||style.day,'请填写纪念日日期。')
  next.styles[k]=style
  const saved={}
  for(const m of Object.keys(modes)){
   if(m!==x[k]&&x.variants?.[k]?.[m])saved[m]=widgetPacket({size:k,mode:m,style:x.variants[k][m]}).style
  }
  next.variants[k]=saved
 }
 need(!enabled.length||fs.existsSync(exe),'请安装 Windows 桌面组件')
 set('widgets',next);lastError='';off=false;refreshWidgets(true)
 return widgetSettings()
}
export function refreshWidgets(force=false){
 if(process.env.TG_TEST||process.platform!=='win32'||off)return
 const cfg=widgetSettings()
 if(!cfg.enabled.length){if(proc){proc.stdin.end();proc=null}return}
 const key=rev()+'@'+stamp()
 if(!force&&key===last&&proc)return
 if(!proc){
  if(!cfg.available){lastError='桌面组件文件不存在';off=true;return}
  const p=proc=spawn(exe,[],{windowsHide:true,stdio:['pipe','pipe','ignore'],cwd:base})
  const stop=()=>{if(proc===p){proc=null;off=true;lastError='桌面组件已关闭，点「应用到桌面」可重新打开。'}}
  p.on('error',stop);p.on('close',stop);p.stdin.on('error',stop)
  let buf=''
  p.stdout.on('data',chunk=>{
   buf+=chunk
   while(buf.includes('\n')){
    const at=buf.indexOf('\n'),line=buf.slice(0,at).trim();buf=buf.slice(at+1)
    if(p!==proc)continue
    const [op,size,x,y]=line.split(' ')
    if(!slot(size))continue
    const settings=get('widgets',{})
    if(op==='move'&&Number.isInteger(+x)&&Number.isInteger(+y)){
     settings.positions[size]={x:+x,y:+y}
     set('widgets',settings)
    }else if(op==='hide'){
     settings.enabled=settings.enabled.filter(k=>k!==size);updateWidgets(settings)
    }else if(op==='open'){
     const child=spawn(path.join(base,'掌控时间的神.exe'),[],{windowsHide:true,stdio:'ignore'})
     child.on('error',()=>{});child.unref()
    }
   }
  })
 }
 last=key
 const s=state()
 proc.stdin.write(JSON.stringify(widgetPayload(s,cfg))+'\n')
}
export function widgetPayload(s,cfg){
 const {positions,enabled,top}=cfg
 const panels={}
 const byVisibility=new Map()
 for(const k of enabled){
  const {size,mode}=slot(k)
  const prefs=widgetPrefs(cfg,size,mode,s.rows)
  if(!byVisibility.has(prefs.titles))byVisibility.set(prefs.titles,widgetData(s.rows,s.config,prefs,undefined,calendar))
  const v=byVisibility.get(prefs.titles)
  panels[k]=widgetArt({...v,widgets:prefs},size,prefs[size])
  if(panels[k].photo)panels[k].photo=panels[k].photo.split(',')[1]
 }
 return {positions,enabled,top,panels}
}
