import {$,esc,ic,field,select} from './forms.mjs'
import {themes,dateChoice,imageFor,linkedStyle} from './covers.mjs'
import {widgetDrafts,widgetData,widgetPacket,widgetStyle,sizes,modes,volume} from './pocket.mjs'
import {cropWidget,demoWidget,themeColor,widgetSVG} from './pocket-ui.mjs'

const colors=['#ffffff','#efeaff','#cfe7fc','#dff3ec','#ffebdf','#ffd9e5','#345873','#25283e']
const button=(op,title,cls='')=>`<button type="button" class="${cls}" data-ws="${op}">${title}</button>`
const pills=(prop,values,active)=>`<div class="wsPills">${Object.entries(values).map(([v,title])=>
 `<button type="button" data-ws="${prop}:${v}" aria-pressed="${String(active)===v}">${title}</button>`).join('')}</div>`
const toggle=(key,name,checked)=>`<label class="wsToggle">${name}<input type="checkbox" name="${key}" ${checked?'checked':''}></label>`
const section=(name,html)=>`<div class="wsField"><b>${name}</b>${html}</div>`

export function openStudio({device,rows,config,widgets,apply,send,recordId}){
 const dlg=document.createElement('dialog')
 dlg.className='studioDialog'
 dlg.setAttribute('aria-label','组件设计')
 const pc=device==='pc',native=device==='native',theme=themeColor()
 const {current:drafts,pick}=widgetDrafts(widgets,rows)
 const choose=(k,m)=>{
  const draft=drafts[k]=pick(k,m)
  draft.style.titles??=widgets.titles===true
  return draft
 }
 for(const size of Object.keys(sizes))choose(size,widgets[size])
 const masked=widgetData(rows,config,{titles:false}),named=widgetData(rows,config,{titles:true})
 const demo=demoWidget(named.score)
 const targets={'':'自动选择最近一项',manual:'手动填写'}
 const records=new Map(rows.filter(x=>['count','birthday'].includes(x.kind)).map(r=>[r.id,r]))
 for(const x of named.dates)targets[x.id]=dateChoice(records.get(x.id))
 let k=recordId?'small':'large',page='content',demoOn=false,busy=false,expiry
 if(records.has(recordId))Object.assign(choose(k,'days').style,linkedStyle(recordId))
 dlg.innerHTML=`<div class="wsHeader"><h2>组件设计</h2><div class="grow"></div>${button('close',ic('x')+'<span>关闭</span>','wsClose')}</div>
 <div class="wsBody"><div class="wsLeft"><div class="wsSizes"></div><div class="wsBackdrop"><div class="wsCanvas"></div></div><div class="wsSource"></div></div>
 <div class="wsRight"><div class="wsGallery"></div><div class="wsPages"></div><div class="wsOptions"></div></div></div>
 <div class="wsFoot"><small role="status"></small>${pc?button('extra','同时显示','outline')+button('apply','应用到电脑','outline'):''}
 ${native?button('apply','保存到组件','primary'):button('send',pc?'发到 iPhone':'发到 Scriptable','primary')}</div><div class="wsOffer" hidden></div>`
 const find=sel=>$(sel,dlg),note=txt=>{find('[role=status]').textContent=txt}
 const show=()=>{
  const {mode,style}=drafts[k]
  const data=demoOn&&mode!=='days'?demo:style.titles?named:masked
  find('.wsCanvas').innerHTML=widgetSVG({...data,widgets:{titles:style.titles,theme,styles:{[k]:style}}},k,mode)
  const msg=style.photo&&style.background==='photo'&&!native?'发送时会附上压缩后的背景图。':''
  const extra=find('[data-ws=extra]')
  const other=widgets.enabled?.includes(k)&&widgets[k]!==mode
  if(extra)extra.hidden=!other
  note((other?'同时显示可保留已有的同尺寸组件。':'iPhone 参数填 '+mode+'。')+(style.background==='record'?'封面随记录同步。':msg))
 }
 function controls(){
  const {mode,style:s}=drafts[k]
  const list=['schedule','agenda','today'].includes(mode)||mode==='month'&&k!=='small'||mode==='cat'&&k==='large'&&!s.hideScore
  let html=''
  if(page==='style'){
   html=section('背景',pills('background',{...mode==='days'&&s.target!=='manual'?{record:'随记录'}:{},plain:'默认',theme:'主题色',solid:'纯色',photo:'照片',preset:'预设'},s.background))
   if(s.background==='preset')html+='<div class="coverChoices">'+Object.entries(themes).map(([id,n])=>`<button type="button" data-ws="preset:${id}" aria-pressed="${s.preset===id}"><img src="${imageFor(id)}" alt="">${n}</button>`).join('')+'</div>'
   if(s.background==='solid')html+=`<div class="wsColors">${colors.map(c=>`<button type="button" aria-label="${c}" aria-pressed="${s.color===c}" style="background:${c}" data-ws="color:${c}"></button>`).join('')}<label>＋<input aria-label="自选颜色" name="color" type="color" value="${s.color}"></label></div>`
   if(s.background==='photo')html+=`<label class="wsPhoto">${ic('image')} ${s.photo?'更换照片 · '+volume(s.photo.length):'选择背景照片'}<input type="file" name="photo" accept="image/*"></label>`
   html+=`<label class="wsRange">${['photo','preset','record'].includes(s.background)?'照片遮罩':'背景透明度'}<input type="range" name="opacity" min="0" max="100" value="${100-s.opacity}"><output>${100-s.opacity}%</output></label>`
   html+=section('文字颜色',pills('ink',{auto:'自动',dark:'深色',light:'浅色'},s.ink))
   html+=section('字重',pills('weight',{auto:'默认',normal:'常规',bold:'加粗'},s.weight))
   html+='<small>主题色跟随使用组件的设备。iPhone 由系统决定是否透出壁纸。</small>'
  }else{
   if(mode==='days'){
    const options=s.target&&!Object.hasOwn(targets,s.target)?{...targets,[s.target]:'该设备上没有此记录'}:targets
    html+=select('target','选择已有生日或纪念日',s.target,options)
    if(records.has(s.target))html+=`<small>日期和封面来自「生日与纪念日」。可在「背景与文字」里单独改这块组件。</small>`
    if(s.target==='manual')html+=`<div class="wsDates">${field('label','名称',s.label,'text','maxlength="48" placeholder="纪念日"')}${field('day','日期',s.day,'date')}</div>`
    html+=section('对齐',pills('align',{left:'居左',center:'居中',right:'居右'},s.align))+toggle('showDate','显示日期',s.showDate)
   }
   if(mode==='cat')html+=toggle('hideScore','只显示猫神',s.hideScore)+'<small>使用原来的十种表情，随当天 SAN 变化。</small>'
   if(mode==='month')html+=toggle('marks','标记有安排的日期',s.marks)
   if(list)html+=section('日程筛选',pills('feed',{all:'全部',events:'日程',tasks:'待办'},s.feed))
   if(mode==='schedule')html+=toggle('lunar','农历日期',s.lunar)+(k==='small'?'':toggle('clock24','24 小时制',s.clock24))
   if(list||mode==='tasks')html+=section('最多显示',select('limit','',s.limit,{0:'按空间自动排列',...Object.fromEntries(Array.from({length:8},(_,i)=>[i+1,i+1+' 条']))}))
   if(list||['tasks','days'].includes(mode))html+=toggle('titles',mode==='days'?'显示纪念日名称':'显示普通事项标题',s.titles)+'<small>私密和导入记录的标题始终隐藏。</small>'
  }
  find('.wsOptions').innerHTML=html
 }
 function render(){
  const {mode}=drafts[k]
  find('.wsSizes').innerHTML=pills('size',sizes,k)
  find('.wsSource').innerHTML=mode==='days'?'<small>日期随日历更新</small>':pills('source',{live:'我的日历',demo:'示例数据'},demoOn?'demo':'live')
  find('.wsGallery').innerHTML=Object.entries(modes).map(([m,label])=>{
   const example={...demo,widgets:{titles:true,styles:{small:widgetStyle()}}}
   return `<button type="button" data-ws="mode:${m}" aria-pressed="${m===mode}"><span>${widgetSVG(example,'small',m)}</span>${label.split(' · ')[0]}</button>`
  }).join('')
  find('.wsPages').innerHTML=pills('page',{content:'显示内容',style:'背景与文字'},page)
  controls()
  show()
 }
 function offer(code,packet){
  if(!/^\d{8}$/.test(code))throw Error('请先更新电脑上的掌控时间的神。')
  const url='scriptable:///run/TimeGod?widget='+code
  const qr=qrcode(0,'M')
  qr.addData(url);qr.make()
  const pane=find('.wsOffer')
  const desc=sizes[packet.size]+' · '+modes[packet.mode]
  pane.innerHTML=`<div><h2>${desc}</h2>${pc?qr.createSvgTag(6,24):'<a href="'+url+'">在 Scriptable 中预览</a>'}
  <strong>${esc(code)}</strong><p>${pc?'用 iPhone 相机扫码，或在 ':''}TimeGod → 接收电脑组件，输入上方组件码。预览后点保存。</p>
  <small>需已配对的 TimeGod 1.3.4 或更高版本。桌面编辑小组件 → Parameter 填 <b>${packet.mode}</b>。组件码仅限一次，10 分钟内有效。${packet.style.photo?'包含裁剪后的背景图。':''}</small>${button('back','返回设计','outline')}</div>`
  pane.hidden=false
  find('.wsBody').inert=find('.wsFoot').inert=true
  pane.querySelector('button').focus()
  expiry=setTimeout(()=>{pane.querySelector('strong').textContent='已过期';pane.querySelector('svg,a')?.remove()},600000)
 }
 function lock(on){
  busy=on
  find('.wsBody').inert=on
  for(const b of dlg.querySelectorAll('.wsFoot button'))b.disabled=on
 }
 dlg.addEventListener('input',e=>{
  const el=e.target,s=drafts[k].style
  if(el.name==='opacity'){
   s.opacity=100-Number(el.value)
   find('.wsRange output').textContent=el.value+'%'
  }else if(['color','label','day'].includes(el.name)){
   s[el.name]=el.value
   if(el.name==='color')for(const b of dlg.querySelectorAll('.wsColors button'))b.setAttribute('aria-pressed',String(b.getAttribute('aria-label')===el.value))
  }else return
  show()
 })
 dlg.addEventListener('change',async e=>{
  const el=e.target,s=drafts[k].style
  if(el.name==='photo'&&el.files[0]){
   lock(true);note('正在本机裁剪…')
   try{s.photo=await cropWidget(el.files[0],'cover');s.squarePhoto=true;controls();show()}
   catch{note('照片处理失败，请换用 JPG 或 PNG。')}
   finally{lock(false)}
   return
  }
  if(el.type==='checkbox')s[el.name]=el.checked
  else if(el.name==='target'){
   if(el.value==='manual')Object.assign(s,{target:'manual',...s.background==='record'?{background:'plain',ink:'auto'}:{}})
   else Object.assign(s,linkedStyle(el.value))
  }
  else if(el.name==='limit')s.limit=Number(el.value)
  else return
  if(el.name==='target'||el.name==='hideScore')controls()
  show()
 })
 dlg.addEventListener('click',async e=>{
  const b=e.target.closest('[data-ws]')
  if(!b||busy)return
  const [op,v]=b.dataset.ws.split(':'),draft=drafts[k]
  if(op==='close')return dlg.close()
  if(op==='back'){
   clearTimeout(expiry);find('.wsOffer').hidden=true;find('.wsOffer').replaceChildren()
   find('.wsBody').inert=find('.wsFoot').inert=false
   return
  }
  if(op==='apply'||op==='extra'||op==='send'){
   lock(true)
   let result
   try{
    const packet=widgetPacket({size:k,...draft})
    if(op!=='send'){
     const updated=await apply(packet,theme,op==='extra')
     if(updated)widgets=updated
     show()
     note(sizes[k]+(pc?'已应用到电脑桌面。':'已保存，等待 iOS 刷新。'))
    }else result=[(await send(packet)).code,packet]
   }catch(err){note(err.message)}
   finally{lock(false)}
   if(result)try{offer(...result)}catch(err){note(err.message)}
   return
  }
  if(op==='size'){
   k=v
   if(draft.mode==='days'){
    const next=choose(k,'days').style
    if(draft.style.background!=='photo'||draft.style.squarePhoto)Object.assign(next,draft.style)
   }
  }
  else if(op==='mode'){choose(k,v);page='content'}
  else if(op==='background'&&['record','preset'].includes(v))Object.assign(draft.style,{background:v,ink:'light',opacity:100})
  else if(op==='page')page=v
  else if(op==='source')demoOn=v==='demo'
  else draft.style[op]=v
  render()
 })
 dlg.addEventListener('keydown',e=>e.stopPropagation())
 dlg.addEventListener('close',()=>{clearTimeout(expiry);dlg.remove()})
 render()
 document.body.append(dlg)
 dlg.showModal()
}
