import {$,$$,btn,esc,ic,field,check,select,segment,titles} from './forms.mjs'
import {themes,coverName,coverOf,imageFor,dateChoice,linkedStyle} from './covers.mjs'
import {mergeWidget,widgetDraft,widgetData,modes,sizes,volume,widgetArt,widgetStyle,widgetPhoto,widgetColor} from './pocket.mjs'
import {sanMood} from './life.mjs'
import {today,shift,len,weekday,week,mday,sanTier} from './core.mjs'
const box=(title,body,action='')=>`<section class="box pocketBox"><div class="flex boxtop wrap"><h3 class="grow">${title}</h3>${action}</div>${body}</section>`
const when=t=>t?new Date(t).toLocaleString('zh-CN',{hour12:false}):'等待首次同步'
export function estimates(data=[],n=14){
 const list=data.filter(a=>[7,14,30,90,365,n].includes(a.days)),max=Math.max(...list.map(a=>a.bytes),1)
 return `<div class="usage">${list.map(a=>`<div class="${n===a.days?'current':''}"><b>${a.days} 天</b><i><em style="width:${Math.max(3,100*a.bytes/max)}%"></em></i><small>${a.count} 条</small><b>${volume(a.bytes)}</b></div>`).join('')}</div><small>按电脑中实际记录和设置的字节数估算，含未来提醒、生日与纪念日和压缩封面。未计应用本身、系统缓存和待同步副本。</small>`
}
export const themeColor=()=>widgetColor(getComputedStyle(document.documentElement).getPropertyValue('--primary').trim())
function widgetChoice(rows){
 const values={'':'自动选择最近一项',manual:'仅给组件填写日期'}
 for(const r of rows)if(['birthday','count'].includes(r.kind)){
  values[r.id]=dateChoice(r)
 }
 return values
}
function widgetFields(w,desktop,score,rows){
 const options=widgetChoice(rows)
 return `<div class="widgetFields" data-score="${score}">${Object.keys(sizes).map(k=>{
  const style=widgetStyle(w.styles?.[k]),custom=style.target==='manual',days=w[k]==='days'
  const list=style.target&&!Object.hasOwn(options,style.target)?{...options,[style.target]:'所选记录不在当前设备'}:options
  return `<section class="widgetOpt" data-size="${k}">
   <div class="widgetTop">${desktop?check('enable'+k,sizes[k],w.enabled.includes(k)):'<b>'+sizes[k]+'</b>'}
    ${select(k,'',w[k],modes)}</div><div class="wpreview" aria-label="组件示例"></div>
   <div class="widgetControls stack">
    <div class="wDate stack" ${days?'':'hidden'}>${select('target-'+k,'纪念日',style.target,list)}
    <div class="wManual stack" ${custom?'':'hidden'}>${field('label-'+k,'显示名称',style.label,'text','placeholder="纪念日" maxlength="48"')}
    ${field('day-'+k,'日期',style.day,'date',days&&custom?'required':'')}</div></div>
    ${select('background-'+k,'背景',style.background,{record:'跟随纪念日封面',preset:'插画预设',plain:'默认背景',theme:'跟随主题色',solid:'自选颜色',photo:'本机照片'})}
    <div class="wPreset">${select('preset-'+k,'插画预设',style.preset,themes)}</div>
    <div class="wSolid" ${style.background==='solid'?'':'hidden'}>${field('color-'+k,'背景颜色',style.color,'color')}</div>
    <div class="wPhoto" ${style.background==='photo'?'':'hidden'}><label class="pickPhoto">${ic('image')}<span>${style.photo?'更换图片':'选择图片'}</span><input type="file" accept="image/*" aria-label="选择背景照片" data-photo></label><small role="status"></small></div>
    <label class="wOpacity"><span class="flex"><span class="grow">背景透明度</span><output>${100-style.opacity}%</output></span>
      <input type="range" min="0" max="100" step="1" name="opacity-${k}" value="${100-style.opacity}"></label>
    ${select('ink-'+k,'文字颜色',style.ink,{auto:'自动对比',dark:'深色文字',light:'浅色文字'})}
   </div></section>`
 }).join('')}</div>
 ${check('titles','所有尺寸显示普通标题与自填名称（切换可覆盖单独设置）',w.titles)}
 <small>预览使用示例。实际组件默认隐藏标题，私密和导入记录始终隐藏标题。选择 SAN 猫神会显示分数和表情。纪念日封面随记录同步，组件单独选的照片随设计发送。${desktop?'':'iPhone 的透明效果由系统决定，不保证透出壁纸。'}</small>`
}
function readStyle(el){
 const k=el.dataset.size,value=n=>$('[name="'+n+'-'+k+'"]',el).value
 return widgetStyle({...el._style,preset:value('preset'),background:value('background'),opacity:100-Number(value('opacity')),photo:el._photo,color:value('color'),
  target:value('target'),label:value('label'),day:value('day'),ink:value('ink')})
}
export function demoWidget(score,style={}){
 const date=today(),tomorrow=shift(date,1),later=shift(date,3)
 const demoDay=style.target==='manual'&&style.day||shift(date,-128)
 const entry={day:tomorrow,kind:'event',title:'读书会',color:'#ac40da',time:'13:00',end:'14:00'}
 const task={day:later,kind:'task',title:'预约场地',color:'#ed8a30',time:'09:00'}
 const heading=d=>mday(d)+' 星期'+week[weekday(d)]
 const group=(day,list)=>{
  const lunar=globalThis.Solar.fromYmd(...day.split('-').map(Number)).getLunar()
  return {day,label:day===tomorrow?'明天':heading(day),lunar:lunar.getMonthInChinese()+'月'+lunar.getDayInChinese(),list}
 }
 return {date,agenda:[entry,task],marks:[date,tomorrow],count:1,tasks:[task],
  schedule:[group(date,[]),group(tomorrow,[{title:'生日',time:'全天',allDay:true,color:'#85bb47',kind:'birthday'},entry]),
   group(later,[task]),group(shift(date,5),[{...task,title:'还书',color:'#347eff'}])],
  dates:[{title:'相识纪念日',day:demoDay,delta:len(date,demoDay)}],
  score,tier:sanTier(score)}
}
export function widgetSVG(sample,k,mode){
 const style=sample.widgets.styles[k],tier=sanMood(sample.score)
 const {w,h,elements,photo}=widgetArt(sample,k,mode)
 const draw=e=>{
  const pos=`x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}"`
  if(e.kind==='box')return `<rect ${pos} rx="${e.r}" fill="${e.color}" opacity="${e.a}"/>`
  if(e.kind==='text'){
   const right=e.align==='right',center=e.align==='center'
   return `<text x="${e.x+(center?e.width/2:right?e.width:0)}" y="${e.y+e.font*1.04}" text-anchor="${center?'middle':right?'end':'start'}" fill="${e.color}" font-size="${e.font}" font-weight="${e.bold?680:450}">${esc(e.text)}</text>`
  }
  return `<image ${pos} href="${e.kind==='cat'?tier.cat:photo}" preserveAspectRatio="xMidYMid slice"/>`
 }
 return `<svg class="wArt ${k}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${modes[mode]}预览">${elements.map(draw).join('')}</svg>`
}
function preview(el){
 const k=el.dataset.size,mode=$('[name="'+k+'"]',el).value,style=readStyle(el)
 const sample=demoWidget(+el.closest('.widgetFields').dataset.score,style)
 const selected=el._dates?.find(x=>x.id===style.target)
 if(mode==='days'&&style.target!=='manual'&&el._dates)sample.dates=selected?[selected]:style.target?[]:el._dates
 sample.widgets={theme:themeColor(),styles:{[k]:{...style,target:''}}}
 $('.wpreview',el).innerHTML=widgetSVG(sample,k,mode)
 $('output',el).textContent=(100-style.opacity)+'%'
 $('.wPreset',el).hidden=style.background!=='preset'
 $('.wSolid',el).hidden=style.background!=='solid'
 $('.wPhoto',el).hidden=style.background!=='photo'
 $('.wDate',el).hidden=mode!=='days'
 $('.wManual',el).hidden=style.target!=='manual'
 $('[name="day-'+k+'"]',el).required=mode==='days'&&style.target==='manual'
}
function fillStyle(el,style){
 const k=el.dataset.size
 el._style=style;el._photo=style.photo
 for(const field of ['preset','target','background','color','ink','label','day','opacity']){
  const input=$('[name="'+field+'-'+k+'"]',el)
  input.value=field==='opacity'?100-style.opacity:style[field]
 }
}
export function showWidgets(w,keep=false,rows,config){
 const dates=rows&&widgetData(rows,config,{titles:w.titles}).dates
 for(const el of $$('.widgetOpt')){
  if(!keep){
   el._widgets=w;el._dates=dates;el._rows=rows;el._mode=w[el.dataset.size];el._drafts={}
   el._style=w.styles?.[el.dataset.size]||{}
   el._photo=widgetPhoto(el._style.photo)
  }
  preview(el)
 }
}
export async function cropWidget(file,k){
 const url=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=url
  await img.decode()
  const canvas=document.createElement('canvas')
  const aspect=k==='small'||k==='cover'?1:k==='medium'?352/164:352/366
  const width=Math.min(img.naturalWidth,img.naturalHeight*aspect),height=width/aspect
  canvas.width=k==='small'?420:k==='cover'?660:720;canvas.height=Math.round(canvas.width/aspect)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(img,(img.naturalWidth-width)/2,(img.naturalHeight-height)/2,width,height,0,0,canvas.width,canvas.height)
  for(const q of [.83,.71,.55,.36,.22]){
   const data=widgetPhoto(canvas.toDataURL('image/jpeg',q))
   if(data)return data
  }
  throw Error()
 }finally{URL.revokeObjectURL(url)}
}
async function photo(el,input){
 const file=input.files[0]
 if(!file)return
 const msg=$('.wPhoto small',el)
 el._busy=true;input.disabled=true;msg.textContent='正在本机裁剪…'
 try{
  el._photo=await cropWidget(file,'cover');el._style={...el._style,squarePhoto:true}
  msg.textContent='约 '+volume(el._photo.length);$('.pickPhoto span',el).textContent='更换图片';preview(el)
 }catch{msg.textContent='图片处理失败，请换一张 JPG 或 PNG。'}
 finally{input.value='';input.disabled=false;el._busy=false}
}
document.addEventListener('change',e=>{
 const changed=e.target
 if(changed.checked&&changed.closest('#widgetSettings')){
  const controls=changed.form.elements
  if(changed.name.startsWith('slot-')){
   const size=changed.name.split('-')[1],single=controls.namedItem('enable'+size)
   if(single?.checked){
    single.checked=false
    controls.namedItem('slot-'+size+'-'+controls.namedItem(size).value).checked=true
   }
  }else if(changed.name.startsWith('enable')){
   const size=changed.name.slice(6)
   for(const mode of Object.keys(modes))controls.namedItem('slot-'+size+'-'+mode).checked=false
  }
 }
 if(e.target.matches('.pocketBox [name=titles]')){
  for(const opt of $$('.widgetOpt'))opt._style={...opt._style,titles:null}
 }
 const el=e.target.closest('.widgetOpt')
 if(!el)return
 if(e.target.matches('[data-photo]'))return photo(el,e.target)
 const k=el.dataset.size
 if(e.target.name===k&&el._widgets){
  el._drafts[el._mode]=readStyle(el)
  el._mode=e.target.value
  fillStyle(el,el._drafts[el._mode]||widgetDraft(el._widgets,k,el._mode,el._rows).style)
 }
 if(e.target.name==='target-'+k){
  const id=e.target.value
  const style=readStyle(el)
  if(id!=='manual')fillStyle(el,{...style,...linkedStyle(id)})
  else if(style.background==='record')fillStyle(el,{...style,background:'plain',ink:'auto'})
 }
 preview(el)
})
document.addEventListener('input',e=>{
 const el=e.target.closest('.widgetOpt')
 if(el&&e.target.matches('input[type=range],input[type=color]'))preview(el)
})
export function widgetValues(el,desktop){
 const v=Object.fromEntries(new FormData(el)),ks=Object.keys(sizes)
 let prefs=$('.widgetOpt',el)?._widgets||{}
 for(const opt of $$('.widgetOpt',el)){
  const k=opt.dataset.size,style=readStyle(opt)
  if(opt._busy)throw Error('请等图片处理完成。')
  if(style.background==='photo'&&!style.photo)throw Error('请为'+sizes[k]+'组件选择背景照片。')
  if(v[k]==='days'&&style.target==='manual'&&!style.day)throw Error('请填写有效的纪念日日期。')
  for(const [mode,draft] of Object.entries(opt._drafts||{})){
   if(mode===v[k]||draft.background==='photo'&&!draft.photo||mode==='days'&&draft.target==='manual'&&!draft.day)continue
   prefs=mergeWidget(prefs,{size:k,mode,style:draft})
  }
  prefs=mergeWidget(prefs,{size:k,mode:v[k],style})
 }
 const enabled=ks.flatMap(k=>v['enable'+k]?[k]:Object.keys(modes).filter(m=>v['slot-'+k+'-'+m]).map(m=>k+'-'+m))
 return {...prefs,theme:themeColor(),titles:!!v.titles,...desktop?{enabled,top:!!v.top,dynamic:!!v.dynamic}:{}}
}
const studioLink=target=>`<div class="studioLink"><img src="/icon.png" alt=""><div class="grow"><b>组件设计</b><small>${target==='pc'?'实时预览，可应用到电脑或发到 iPhone。':target==='native'?'预览后，直接保存到 Scriptable。':'预览后，可发到已配对的 Scriptable。'}</small></div>${btn('widgetStudio','设计组件','image','primary')}</div>`
export function widgetPanel(w,score,rows){
 return studioLink('pc')+box('Windows 桌面组件',`<form id="widgetSettings" class="stack"><p>勾选想放到桌面的尺寸，每种都可以单独选内容。按住拖动，双击打开日历，右键隐藏。关闭日历窗口后，托盘仍会更新组件。</p>
 ${widgetFields(w,true,score,rows)}
 <details ${w.enabled.some(id=>id.includes('-'))?'open':''}><summary>同尺寸放多个组件</summary>
 <p>同一尺寸可勾选多个内容。例如小号同时选「SAN 猫神」和「纪念日」。每项保留自己的设计。重新勾选上方尺寸可切回单个组件。</p>
 ${Object.keys(sizes).map(k=>`<div class="slotList"><b>${sizes[k]}</b>${Object.entries(modes).map(([m,n])=>check('slot-'+k+'-'+m,n.split(' · ')[0],w.enabled.includes(k+'-'+m))).join('')}</div>`).join('')}
 </details>
 ${check('dynamic','任务栏、托盘和桌面快捷方式的猫神随今日 SAN 变化',w.dynamic)}
 ${check('top','组件始终在其他窗口上方',w.top)}
 <small>关闭动态猫神后使用固定图标。若电脑正投屏，建议隐藏标题和 SAN。</small>
 ${w.error||!w.available?'<p class="danger">'+esc(w.error||'未找到桌面组件程序')+'</p>':''}
 <div class="flex wrap">${btn('desktopWidgets','还原位置','rotate-ccw','link','reset')}<div class="grow"></div>${btn('desktopWidgets','应用到桌面','','primary')}</div></form>`)
}
export const installLinks=()=>`<details class="iosSetup"><summary>安装 iPhone 小组件和定时提醒</summary><div class="stack"><p>先从 App Store 安装 <a href="https://apps.apple.com/cn/app/scriptable/id1405459188" target="_blank" rel="noreferrer">Scriptable</a>。核对电脑地址和证书后，点下方复制，在 Scriptable 点 ＋，粘贴并命名为 <b>TimeGod</b>。也可由电脑传送 iPhone 文件夹中的 TimeGod.js。</p>
 <div class="flex wrap">${btn('copyIOS','复制安装脚本','copy','outline')}<a href="/TimeGod.js" download>下载脚本</a></div>
 <p>在电脑点「iPhone 配对」，用相机扫描新二维码。回到主屏幕长按空白处，添加 Scriptable 组件，编辑组件将脚本选为 TimeGod。</p>
 <details><summary>把猫神放到主屏幕</summary><p>想让猫神随 SAN 变化，在小号组件里选「SAN 猫神」。想固定一种表情，<a href="/cat-home.html">选择初代猫神或其他表情</a>，长按图片保存。在「快捷指令」新建「打开 URL」，填 <code>scriptable:///run/TimeGod</code>，添加到主屏幕时选择刚存的图片。</p>
 <div class="catIcons">${Array.from({length:10},(_,i)=>`<a href="/cat-${i}.png"><img src="/cat-${i}.png" alt="${sanMood(i*20-40).name}" loading="lazy"></a>`).join('')}</div></details>
 <small>请只使用自己电脑提供的脚本。Safari 与 Scriptable 各自保存数据，换入口前先同步。</small></div></details>`
export function mobilePanel(h,score){
 const c=h.cache,p=c.prefs
 return studioLink(h.native?'native':'web')+box('手机与电脑',`<div class="stack"><p><b id="syncState">${esc(h.badge)}</b></p><small id="syncTime">上次同步　${when(c.last)}</small>
 <small id="syncIssue">${esc(h.problem)}</small>
 <div class="flex wrap">${btn('syncNow','立即同步','refresh-cw','primary')+ (c.conflicts.length?btn('showConflict','选择版本','','outline'): '')+(!h.native?btn('rePair','重新配对','','link'):'')}</div>
 <small>电脑保存完整记录。离线可增删改记录，计时、专注和全局设置需连电脑。手机统计仅覆盖已保存的时段。</small>
 ${h.native?'<small>电脑开启自动连接后，TimeGod 会在局域网和 Tailscale 之间自动切换。两条线路都失效时，再扫描电脑上的「iPhone 配对」码。</small>':`<small>Safari 只使用当前网址。点分享 → 添加到主屏幕，开启「作为网页 App 打开」。${h.offlineShell?'已缓存离线界面。':'浏览器未确认离线缓存，断网时请保留此页。'}</small>${installLinks()}`}</div>`)+
 `<form id="phoneSettings" class="stack">`+box('这台手机的存储',`<div class="stack">
 <div class="flex wrap">${field('days','保留天数（含今天）',p.days,'number','required min="1" max="3650" step="1" inputmode="numeric"')}${btn('measure','估算占用','','outline')}</div>
 <p>另存未来提醒和生日、纪念日及其压缩封面。未同步及冲突记录始终保留。缩短天数只清理手机副本。</p>
 <div id="estimate">${estimates(c.estimates,p.days)}</div>
 <small id="actualSize">手机数据约 ${volume(h.storage())} · ${c.rows.length} 条 · 待同步 ${c.pending.length} 条</small>
 ${check('auto','打开时自动同步',p.auto)+check('banners',h.native?'启用 iPhone 定时通知':'页面打开时弹窗提醒',p.banners)}
 <small>${h.native?esc(h.notificationStatus||'请允许 Scriptable 通知。每次打开会补排接下来的提醒。'):'关闭 Safari 后不会定时弹窗。需要关掉后也能提醒，请用 Scriptable。'}</small></div>`)+
 (h.native?box('iPhone 主屏幕组件',`<div class="stack"><p>两个小号均选 TimeGod，在 Parameter 分别填 cat 和 days。留空显示该尺寸的默认内容。日历清单显示手机已有的日程、生日和待办，保存后等待系统刷新。</p>${widgetFields(p.widgets,false,score,c.rows)}</div>`):'')+
 `<div class="flex wrap">${btn('logout','解除配对','','danger')}<div class="grow"></div>${btn('savePhone','保存手机设置','','primary')}</div></form>`
}
export function updateStatus(h){
 const c=h.cache
 for(const [id,text] of Object.entries({syncState:h.badge,syncTime:'上次同步　'+when(c.last),syncIssue:h.problem,actualSize:'手机数据约 '+volume(h.storage())+' · '+c.rows.length+' 条 · 待同步 '+h.dirty+' 条'})){
  const el=$('#'+id);if(el)el.textContent=text
 }
 const b=$('#bottom [data-act=menu]')
 if(b){b.classList.toggle('localPending',!!h.dirty);b.title=h.badge}
}
export function conflictContents(c){
 const {id,row,running}=c.conflicts[0],local=c.rows.find(r=>r.id===id)
 const entry=(r,title)=>`<section class="syncVersion"><small>${title}</small>${r?`<strong>${esc(r.title||titles[r.kind]||'记录')}</strong>
 <div>${esc([r.start||r.day,r.end,r.at,r.done?'已完成':'',r.project,r.line,r.note].filter(Boolean).join(' · '))}</div>
 ${['birthday','count'].includes(r.kind)?'<img alt="封面" style="width:100%;max-height:108px;object-fit:cover;border-radius:12px" src="'+imageFor(coverOf(r))+'">':''}
 <details><summary>查看全部字段</summary>${Object.entries(r).filter(([k])=>!['_v','id','updated','source'].includes(k)).map(([k,v])=>'<div>'+esc(k)+'　'+esc(k==='cover'?coverName(v):typeof v==='object'?JSON.stringify(v):v)+'</div>').join('')}</details>`:'<strong>已删除</strong>'}</section>`
 return `<p>两端都改过这条记录。请选择要保留的版本，其他记录不受影响。</p>${entry(row,'电脑')+entry(local,'手机')}${running?'<p>电脑仍在计时，结束后再同步可保留手机版本。</p>':''}`
}
const channel=address=>address.startsWith('100.')?'Tailscale':'局域网'
export function desktopPhonePanel(o){
 const mode=o.mobileMode||o.mobile||'auto',auto=mode==='auto'
 const active=o.mobileAddresses||(o.mobile?[o.mobile]:[]),available=o.autoAddresses||[]
 const choices={auto:'自动连接局域网和 Tailscale'}
 for(const ip of o.addresses)choices[ip]='仅使用 '+ip
 if(!auto&&!o.addresses.includes(mode))choices[mode]='仅使用 '+mode+'（当前不可用）'
 const enabled=auto?available.length:o.addresses.includes(mode)
 const status=active.map(ip=>`<span class="pill">${auto||available.includes(ip)?channel(ip):'指定地址'}已开启</span>`).join('')
 return `<div class="stack" id="phoneConnection">
 <div class="flex wrap"><b>${auto?'自动连接':'手动连接'}</b>${status||'<span class="pill">未开放手机访问</span>'}<small>已配对 ${o.paired} 台</small></div>
 <p>${auto?'iPhone 上的 TimeGod 自动选择可用线路。外出时，请让电脑和手机连接同一个 Tailscale 私网。':'当前只使用指定地址。可在高级设置中恢复自动连接。'}</p>
 ${o.mobileError?'<small class="danger">'+esc(o.mobileError)+'</small>':''}
 ${enabled?`<div class="flex wrap">${btn('pair','Safari 安装','qr-code','outline','web')+btn('pair','iPhone 配对','smartphone','primary','ios')+btn('installer','更新手机脚本','download','outline')}</div>`:
 '<small>当前连接方式不可用。请连接可信的局域网或 Tailscale，刷新后重试，也可在高级设置中指定地址。</small>'}
 ${auto&&o.paired?'<small>已配对的旧版手机请在原地址可用时点「一键更新」，重新打开 TimeGod 并同步一次，之后就能自动切换。</small>':''}
 <details><summary>首次安装和添加小组件</summary>
 <p>① 在 iPhone 安装 Scriptable。扫「Safari 安装」码，核对电脑地址和证书，展开安装说明并复制脚本。</p>
 <p>② 在 Scriptable 点 ＋，粘贴并命名为 TimeGod。用相机扫「iPhone 配对」码，允许本地网络和通知。</p>
 <p>③ 长按主屏幕，添加 Scriptable 组件，编辑组件时选 TimeGod。各尺寸的内容在手机「设置与连接」里选。</p>
 <p>电脑保留全部记录。手机默认保存近 14 天、未来提醒和纪念日，离线可继续记录，有冲突时在手机逐条选择。Safari 只用当前网址，关闭后没有定时通知，换入口前请先同步。</p></details>
 <details><summary>高级设置 · 私网地址与单路连接</summary><div class="stack">
 ${select('mobileRoute','连接方式',mode,choices)}
 <small>${active.length?'正在监听 '+active.map(esc).join('、'):available.length?'自动连接可用地址 '+available.map(esc).join('、'):'暂无可自动连接的地址'}。仅在可信网络开放 HTTPS，不要映射到公网。</small>
 <div class="flex wrap">${o.addresses.length?btn('mobileMode',active.length?'应用连接方式':'应用并开启手机访问','check','outline'):''}${btn('setting','刷新','refresh-cw','link','sync')}${o.mobile||o.paired||o.mobileError?btn('phoneOff','关闭并撤销所有配对','','danger'):''}</div></div></details></div>`
}
export function pairContent(o,mode,index=0){
 const install=mode==='installer',direct=mode==='ios',landing=mode==='landing',native=direct||landing
 const routes=o.endpoints||[o],route=routes[index]
 const switcher=direct||routes.length<2?'':`<div class="flex wrap"><small>扫码入口</small><div class="segment">${routes.map(({url},i)=>`<button type="button" data-route="${i}" class="${i===index?'chosen':''}" aria-pressed="${i===index}">${channel(new URL(url).hostname)}</button>`).join('')}</div></div>`
 const url=install?route.url:direct?o.ios:landing?route.url+'#ios='+new URL(o.ios).searchParams.get('ticket'):route.url+'#sync'
 const help=install?'用 iPhone 相机扫码打开脚本更新页，无需输入配对码。已启用一键更新的手机可直接在 TimeGod 里更新。'
  :native?(landing?'扫码后在网页点「用 Scriptable 打开」。':'用 iPhone 相机扫码并打开 Scriptable。')+(routes.length>1?'配对后 TimeGod 会自动切换局域网和 Tailscale。':'')+'配对码仅限本人使用，请勿分享。'
  :'扫码后核对网址和证书，展开安装说明复制脚本。仅使用 Safari 时，可先「分享 → 添加到主屏幕」，从主屏幕打开后再输入配对码。'
 const html=`<div class="stack">${install?'':segment('qrMode',{web:'Safari 安装',ios:'iPhone 配对'},native?'ios':'web')}
 ${switcher}<div class="qr"></div>${install?'':'<small id="pairTime" style="text-align:center"></small>'}
 ${mode==='web'?`<center><small>仅 Safari 登录需用此配对码</small><h1 id="pairCode">${esc(o.code)}</h1></center>`:''}
 <p>${help}</p>
 ${direct?'':`<code>${esc(route.url)}</code><details><summary>电脑证书 SHA-256</summary><code>${esc(route.certHash)}</code></details>`}</div>`
 const fallback=native?btn('qrMode',landing?'改用直接扫码':'相机无法识别？改用网页中转','','link',landing?'ios':'landing'):''
 return {url,html,footer:fallback+(install?'':btn('qrMode','换新码','refresh-cw','outline',mode))+btn('paired','完成','','primary')}
}
