import {theme,palette,look,habitGrid,habitEditor,coach,fitnessPage,workoutForm,estimate,workoutData,coachForm,exerciseExample,sanMood} from './life.mjs'
import {fitness,fitnessReminder,activeDay,isWorkout,workoutList} from './fitness.mjs'
import {focusMatch,currentBlock,invested,focusTime,focusClock,projectSummary,eventCount,logbook,logParagraphs,logText,classify,priorities,spans,changeShift,shiftLog,groupSlices,orderedTasks,moveTaskOrder} from './projects.mjs'
import {workDocument,downloadLog,calendarBox,previewFiles,saveFiles,showFiles,releaseFiles} from './transfer.mjs'
import {planBatch,extractChat,prepareChat,bindHabits} from './conversation.mjs'
import {setupFeeling} from './forms.mjs'
import {today,stamp,shift,short,monday,weekday,pad,hm,len,mday,days,week,range,moveMonth,plus,diff,spanEvent,summary,san,sanSeries,sanOverview,joyDelta,joys,occasions,alerts,defaults,dur,validDay,reminderCalendar} from './core.mjs'
import {$,$$,esc,ic,btn,icon,dot,check,field,select,segment,duo,area,titles,inputs,valueOf,parse} from './forms.mjs'
import {plots,ring,hoursTable,stacked} from './charts.mjs'
import {Phone} from './phone.mjs'
import {openStudio} from './widget-studio.mjs'
import {holiday,installNotices,sources} from './holidays.mjs'
import {coverEditor,dateCard} from './cover-ui.mjs'
import {coverName} from './covers.mjs'
import {mergeWidget,desktopSlots} from './pocket.mjs'
import {mobilePanel,widgetPanel,widgetValues,showWidgets,conflictContents,pairContent,estimates,installLinks,updateStatus} from './pocket-ui.mjs'
const sheet=$('#sheet'),overlay=$('#overlay'),sidebar=$('#sidebar'),topbar=$('#top'),body=$('#body')
const mobile=()=>matchMedia('(max-width:760px)').matches
const phone=!!globalThis.tgIOS||location.protocol==='https:'
const handset=phone?new Phone((op,data)=>wire(op,data)):null
const storage=phone?localStorage:sessionStorage
let key=storage.getItem('access')||'',s,info,cal,section='calendar',view='week',d=today(),mini=d,period='week',filter='open',setting='general'
let review=[],indices=new Set(),origin='',skipText='',reviewScroll=0
let editing=null,toastTimer,searchText='',timerId,disconnected=false,working=false,formRev=0,reviewRev=0
let hidden=new Set()
const categories=()=>s.config.categories, cat=id=>categories().find(c=>c.id===id)||categories()[0]
const rows=k=>s.rows.filter(r=>r.kind===k)
const byId=id=>s.rows.find(x=>x.id===id)
const running=()=>s.rows.find(r=>r.running)
const num=n=>Number(n.toFixed(1))
const dayOf=r=>r.day||r.start?.slice(0,10)||''
const desc=r=>r.kind==='event'?`${r.start.slice(11)} – ${r.running?'计时中':(r.end.slice(0,10)!==r.day?'次日 ':'')+r.end.slice(11)}`:r.at||''
const itemsOn=d=>s.rows.filter(x=>x.day===d)
const nav=[['calendar','calendar-days','日历'],['logs','notebook-pen','工作日志'],['tasks','list-todo','待办与提醒'],['review','chart-pie','时间总结'],['focus','timer','专注计时'],['san','smile','快乐与 SAN'],['habits','sprout','习惯打卡'],['fitness','dumbbell','运动打卡'],['anniv','cake','生日与纪念日'],['settings','settings','设置与连接']]
theme()
function msg(text,undo=false){
 const el=$('#toast');clearTimeout(toastTimer)
 el.innerHTML=esc(text)+(undo?btn('undo','撤销','undo-2','tiny'):'')
 el.classList.add('show');toastTimer=setTimeout(()=>el.classList.remove('show'),4200)
}
function error(e){
 const text=e?.message||String(e)
 const modal=overlay.open?overlay:sheet.open?sheet:null
 if(!modal)return msg(text)
 let warn=$('.error',modal)
 if(!warn){warn=document.createElement('div');warn.className='error';modal.prepend(warn)}
 warn.textContent=text
}
async function api(op,data={},auth=key){
 if(phone){
  if(op==='state')return handset.view()
  if(op==='save')return handset.save(data)
  if(op==='focus'||op==='timer')return handset.live(op,data)
 }
 return wire(op,data,auth)
}
async function wire(op,data={},auth=key){
 if(globalThis.tgIOS)return tgIOS('request',{op,data})
 let response
 const abort=new AbortController(),timeout=phone?setTimeout(()=>abort.abort(),8000):null
 try{response=await fetch('/'+op,{method:'POST',signal:abort.signal,cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth},body:JSON.stringify(data)})}
 catch(e){
  if(phone)throw Error(op==='save'?'连接中断，暂时无法确认保存结果。请保留此页，恢复连接后再试。':'无法连接电脑，请检查网络和电脑上的托盘程序。')
  throw e
 }
 finally{clearTimeout(timeout)}
 const val=await response.json()
 if(op==='state'&&val.clock)clockDelta=val.clock-Date.now()
 if(!response.ok){
  if(response.status===401&&op!=='pair'&&!phone){key='';storage.removeItem('access');gate()}
  throw Object.assign(Error(val.error||'操作未完成'),{status:response.status})
 }
 return val
}
function gate(){
 rail.hidden=true
 sheet.close();overlay.close();clearInterval(timerId);s=null;sidebar.innerHTML=topbar.innerHTML=$('#bottom').innerHTML=''
 sidebar.hidden=true
 if(handset?.native){
  body.innerHTML='<div class="gate stack"><img width="80" src="/icon.png"><h2>掌控时间的神</h2><p>请在电脑「设置与连接 → 手机与同步」选择 iPhone 配对，用相机扫码后打开 TimeGod。</p>'+btn('retryPhone','重新连接','','primary')+'</div>'
  return
 }
 body.innerHTML=`<div class="gate stack"><img width="62" src="/icon.png"><h2>掌控时间的神</h2>${phone?'<p>电脑端打开「设置与连接 → 手机与同步」，输入 5 分钟内有效的配对码。</p>'+field('code','配对码','','text','inputmode="numeric" maxlength="8" autocomplete="off"')+btn('connect','连接这台电脑','smartphone','primary'):'<p>请从应用图标或系统托盘重新打开本地窗口。</p>'}</div>`
 if(phone)$('.gate').insertAdjacentHTML('beforeend','<small>Safari 点分享 → 添加到主屏幕，可从猫神图标进入。</small>'+installLinks())
}
async function start(){
 if(phone&&!handset.native&&location.search==='?install=ios'){
  location.replace('/iphone.html')
  return
 }
 if(phone&&!handset.native&&/^#ios=[\w-]{43}$/.test(location.hash)){
  const ticket=location.hash.slice(5)
  history.replaceState(null,'','/')
  gate()
  $('.gate').innerHTML='<img width="88" src="/apple-touch-icon.png"><h2>连接 iPhone</h2><p>确认这是你刚刚在电脑上生成的二维码。脚本名称应为 TimeGod。</p><a class="primary" id="openInApp">用 Scriptable 打开</a>'+installLinks()
  $('#openInApp').href='scriptable:///run/TimeGod?host='+encodeURIComponent(location.host)+'&ticket='+ticket
  return
 }
 const ticket=!phone&&new URLSearchParams(location.hash.slice(1)).get('desk')
 if(ticket){history.replaceState(null,'','/');key=(await api('desktop',{},ticket)).key}
 if(handset?.native)key='native'
 if(!key)return gate()
 storage.setItem('access',key)
 s=phone?await handset.open():await api('state');sidebar.hidden=false

 render()
 clearInterval(timerId)
 timerId=setInterval(poll,4800)
 if(phone){
  const forced=location.hash==='#sync'||globalThis.tgScanned
  if(location.hash==='#sync')history.replaceState(null,'','/')
  setTimeout(()=>phonePoll(!!forced,true).catch(error),100)
 }
}
let syncing=false,conflictShown='',qrTimer,themeUpdate
window.addEventListener('timegod-theme',()=>{
 clearTimeout(themeUpdate)
 if(handset?.native)return showWidgets(handset.cache.prefs.widgets,true)
 if(!phone&&key)themeUpdate=setTimeout(()=>api('widgetTheme',{theme:document.documentElement.style.getPropertyValue('--primary')}).catch(error),240)
})
const phoneBlocked=()=>sheet.open||overlay.open||working||railHeld||taskDrag||dragging||$('.fc-event-dragging')||$('input:focus,textarea:focus,select:focus')
function promptConflict(){
 const c=handset.cache,x=c.conflicts[0]
 if(!x)return
 conflictShown=x.id
 modal('选择保留的版本 · '+c.conflicts.length,conflictContents(c),
  btn('close','稍后')+btn('conflictPick','保留电脑','','outline','computer')+(x.running?'':btn('conflictPick','保留手机','','primary','phone')))
}
async function phonePoll(force=false,first=false){
 if(!s||!phone||(!force&&phoneBlocked()))return
 if(syncing){if(force)msg('同步中，请稍候');return}
 syncing=true
 const before=handset.cache.stampId
 let fail
 try{await handset.sync(force)}
 catch(e){fail=e}
 finally{syncing=false}
 if(!s)return
 const c=handset.cache
 if(force||!phoneBlocked()){
  const changed=before!==c.stampId||s.rev!==c.rev||s.focusSeq!==c.focusSeq||s.now!==stamp()
  if(changed||force){
   s=handset.view()
   if(section!=='settings'||force)render(true)
  }
  if(c.conflicts.length&&(force||first||conflictShown!==c.conflicts[0].id))promptConflict()
  else if(!c.conflicts.length)conflictShown=''
  if(!sheet.open&&!overlay.open){
   const due=handset.due()
   if(due.length){
    modal('提醒时间到了',due.map(r=>'<p>'+esc(r.when.slice(11))+'　'+esc(r.title)+'</p>').join(''),btn('close','知道了','','primary'))
    handset.markSeen(due)
   }
  }
 }
 updateStatus(handset)
 if(fail&&(force||first&&handset.paused))throw fail
 if(force&&!fail&&!c.conflicts.length)msg(handset.dirty?'部分已同步，待传 '+handset.dirty+' 条':'已与电脑同步')
}
if(phone){
 window.addEventListener('online',()=>{handset.lastCheck=0;poll()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){handset.lastCheck=0;poll()}})
 window.addEventListener('hashchange',()=>{if(location.hash==='#sync'&&s&&!phoneBlocked()){history.replaceState(null,'','/');phonePoll(true).catch(error)}})
}
async function poll(){
 if(!key||document.hidden||!s)return
 if(phone)return phonePoll().catch(error)
 try{
  const a=await api('poll')
  if(disconnected){msg('已重新连接');disconnected=false}
  if(a.version!==s.version&&!sheet.open&&!overlay.open)return location.reload()
  if(sheet.open||overlay.open||working||railHeld||taskDrag||dragging||$('.fc-event-dragging'))return
  if(s.focusSeq!==a.focusSeq||s.rev!==a.rev||s.now!==a.now||s.holidayRev!==a.holidayRev){
   const completed=s.focus&&s.focusSeq!==a.focusSeq&&s.rev!==a.rev
   const refresh=s.rev!==a.rev||s.focusSeq!==a.focusSeq||s.holidayRev!==a.holidayRev
   if(refresh){s=await api('state')}
   else s.now=a.now
   if(completed&&!s.focus){focusChoice='';msg('专注已结束，记录已保存')}
   if(refresh||section!=='settings'&&!$('input:focus,textarea:focus,select:focus'))render(true)
  }
 }catch{if(!disconnected&&key){msg('未连接到电脑，请检查网络和托盘服务');disconnected=true}}
}
async function after(text,undo=true){
 s=await api('state');dismiss();render(true)
 msg(text+(handset?.dirty?' · 手机已保存，待同步':''),undo&&!phone)
 if(phone)setTimeout(poll,180)
}
async function save(items,extra={},text='已保存',rv=s.rev){
 const res=await api('save',{rev:rv,items,...extra})
 await after(text+(res.skipped?' · 跳过重复 '+res.skipped+' 条':''));return res
}
function dismiss(){
 clearInterval(qrTimer)
 releaseFiles();overlay.close();sheet.close()
 overlay.innerHTML=sheet.innerHTML='';editing=null
}
function modal(title,html,footer='',size='',el=sheet){
 el.className=size
 el.innerHTML=`<div class="modalhead flex"><h2 class="grow">${title}</h2>${icon('close','x','关闭')}</div><div class="modalbody">${html}</div>${footer?'<div class="modalfoot flex">'+footer+'</div>':''}`
 if(!el.open)el.showModal()
 el.scrollTop=0
}
function ask(title,copy,run){
 const dlg=sheet.open?overlay:sheet
 modal(title,'<p>'+esc(copy)+'</p>',btn('close','取消')+btn('yes','确认','','primary'),'',dlg)
 $('[data-act=yes]',dlg).onclick=async e=>{e.stopPropagation();dlg.close();try{await run()}catch(e){error(e)}}
}
const frame=(title,content,action='',cls='')=>`<section class="box ${cls}"><div class="flex boxtop"><h3 class="grow">${title}</h3>${action}</div>${content}</section>`
const empty=(iconName,text,action='')=>`<div class="empty">${ic(iconName)}<p>${text}</p>${action}</div>`
const tag=(content,cls='')=>`<span class="pill ${cls}">${content}</span>`
function holidayMark(day,long=false){
 const h=holiday(day)
 if(!h)return ''
 return `<i class="cnDay ${h.work?'cnWork':''}" title="${esc(h.label+' · '+h.number)}" aria-label="${esc(h.label)}">${h.mark}</i>${long?'<em class="cnName">'+esc(h.name)+'</em>':''}`
}
function miniCalendar(){
 const a=monday(mini.slice(0,7)+'-01'),[lo,hi]=windowDays(),marks=new Set(s.rows.map(r=>r.day))
 const count=len(a,moveMonth(mini.slice(0,7)+'-01',1))>35?42:35
 return `<div class="mini"><div class="flex"><strong class="grow">${mini.slice(0,4)} 年 ${+mini.slice(5,7)} 月</strong>${icon('mini','chevron-left','上个月','-1')}${icon('mini','chevron-right','下个月','1')}</div><div class="mgrid">${week.map(x=>'<span>'+x+'</span>').join('')}${days(a,shift(a,count)).map(q=>btn('date',+q.slice(8)+holidayMark(q),'',[q===d?'on':'',q===today()?'now':'',q>=lo&&q<hi?'sel':'',q.slice(0,7)!==mini.slice(0,7)?'dim':'',marks.has(q)?'has':''].join(' '),q,q+(holiday(q)?' '+holiday(q).label:''))).join('')}</div></div>`
}
function side(){
 const data=san(s.rows,s.config,today()),nt=rows('task').filter(r=>!r.done).length
 const m=sanMood(data.value)
 const dynamic=!phone&&info?.widgets?.dynamic!==false
 const link=document.querySelector('link[rel="icon"]')
 if(link){
  const ico=!phone&&s.version!=='1.3.3'
  const url=ico?'/taskbar-'+(dynamic?m.i:7)+'.ico?v=134':phone?'/apple-touch-icon.png':dynamic?m.cat:'/icon.png?v=cat12'
  if(link.getAttribute('href')!==url){
   link.type=ico?'image/x-icon':phone||!dynamic?'image/png':'image/svg+xml'
   link.setAttribute('sizes',ico?'16x16 20x20 24x24 28x28 30x30 32x32 36x36 40x40 42x42 44x44 48x48 56x56 60x60 64x64 72x72 80x80 96x96':'any')
   link.href=url
  }
 }
 document.documentElement.style.setProperty('--cat-art','url("'+m.cat+'")')
 const item=([id,i,t])=>btn('nav','<span>'+t+'</span>'+(id==='tasks'&&nt?'<b class="badge">'+nt+'</b>':''),i,'sideitem '+(id===section?'active':''),id)
 sidebar.innerHTML=`<div class="brand"><img src="${m.cat}" alt="${m.name}的猫神">掌控时间的神</div>${btn('create','新建记录 <kbd>N</kbd>','plus','primary create')}${miniCalendar()}${nav.slice(0,5).map(item).join('')}<div class="navlabel">我的生活</div>${nav.slice(5,-1).map(item).join('')}<div class="grow"></div><button class="sancard" data-act="nav" data-id="san" data-tier="${m.i}" style="${moodStyle(m)}" title="今日 SAN ${data.value} · ${m.name}">${moodFace(m)}<span><small>今日 SAN · ${m.name}</small><strong>${data.value}</strong><span class="sanScale"><i style="left:${Math.max(0,Math.min(100,(data.value+40)/1.8))}%"></i></span></span></button>${item(nav.at(-1))}`
 $('#bottom').innerHTML=[...nav.slice(0,3),nav[3],['menu','menu','更多']].map(([id,i,t])=>btn(id==='menu'?'menu':'nav',t,i,id===section?'active':'',id)).join('')
 if(phone)updateStatus(handset)
}
const navArrows=()=>`<div class="navarrows">${icon('step','chevron-left','上一段','-1')+btn('today','今天','','outline')+icon('step','chevron-right','下一段','1')}</div>`
let coachDay=''
function render(keep=false,top=null){
 if(!s)return
 installNotices(s.holidays)
 const scroll=$('.scroll')?.scrollTop||0,calY=getTop()
 const opened=new Map()
 const remember=keep&&['logs','focus','review','tasks','san'].includes(section)
 const detailID=el=>el.dataset.group||[el.className,el.querySelector('summary b')?.textContent||el.querySelector('summary')?.textContent].join('|')
 if(remember)for(const el of $$('details',body))opened.set(detailID(el),el.open)
 titleObserver.disconnect();fitObserver?.disconnect();fitObserver=null;cancelAnimationFrame(fitTick)
 if(cal){cal.destroy();cal=null}
 side()
 const f=fitnessReminder(s.rows,s.config)
 if(f.overdue&&f.rules.notify&&coachDay!==today()){
  coachDay=today()
  const bubble=document.createElement('button')
  bubble.dataset.act='nav';bubble.dataset.id='fitness';bubble.className='coachPop'
  bubble.innerHTML='<img src="'+sanMood(san(s.rows,s.config,today()).value).cat+'" width="52" alt="猫神"><span>'+esc(f.message)+'</span>'
  document.body.append(bubble);bubble.onclick=()=>bubble.remove();setTimeout(()=>bubble.remove(),16000)
 }
 const cr=section==='calendar'
 const title=cr?`${d.slice(0,4)}年${+d.slice(5,7)}月`:nav.find(o=>o[0]===section)[2]
 topbar.innerHTML=`<button data-act="menu" class="mobileonly icon">${ic('menu')}</button><h1>${title}</h1>${cr?navArrows():''}<div class="grow"></div>${cr?segment('view',{day:'日',week:'七天',month:'月'},view):''}<div class="flex righthead">${cr?btn('nav','','timer','icon mobileonly','focus','专注计时'):''}${icon('search','search','搜索日志与待办')}${btn('alarms',(alerts(s.rows).length?'<i class="dot"></i>':''),'bell','icon bell','','提醒中心')}${btn('create','新建','plus',cr?'primary desktopCreate':'primary')}</div>`
 rail.hidden=!cr
 if(cr)railSync()
 if(cr)calendar(top??(keep?calY:null))
 else{
  const pages={focus:focusView,logs:logsView,tasks:tasksView,review:reviewView,san:sanView,habits:habitsView,fitness:fitnessView,anniv:annivView,settings:settingsView}
  body.innerHTML='<div class="scroll"><div class="container stack '+section+'Page">'+pages[section]()+'</div></div>'
  if(section==='settings'&&$('.widgetFields'))showWidgets(phone?handset.cache.prefs.widgets:info.widgets,false,s.rows,s.config)
  if(remember)for(const el of $$('details',body))if(opened.has(detailID(el)))el.open=opened.get(detailID(el))
  const allDays=$('[data-act=openDays]',body)
  if(allDays&&!$('details:not([open])',allDays.closest('section')))allDays.textContent='全部收起'
  const mark=$('.sanPoint[aria-pressed=true]',body)
  if(mark)inspectSanPoint(mark)
  if(keep)$('.scroll').scrollTop=scroll
 }
}
function lunar(d){
 const x=Solar.fromYmd(...d.split('-').map(Number)).getLunar()
 return x.getDay()===1?x.getMonthInChinese()+'月':x.getDayInChinese()
}
const fdate=date=>date.toISOString().slice(0,10)
const daytitle=(date,isMonth)=>`<div class="dayhead ${date===today()?'isnow':''}"><span>${isMonth?'':'<strong>'+ +date.slice(8)+'</strong>'}周${week[weekday(date)]}${isMonth?'':holidayMark(date,true)}</span>${isMonth?'':'<small>'+lunar(date)+'</small>'}</div>`
const quickTimer=()=>running()?btn('timerInfo','<span class="cut">'+esc(running().title.slice(0,12))+' · '+dur(Math.max(0,diff(stamp(),running().start)))+'</span>','pause','timer','',running().title):btn('new','开始计时','play','timer','timer')
function calendarItems(a,b){
 const links=new Map()
 for(const x of s.rows)if(x.focusLink){
  const source=byId(x.focusLink),rule=focusMatch(source,s.config.plans)
  if(source&&source.cat===x.cat&&source.start<=x.start&&spanEvent(source)>=x.end&&x.title===source.title&&x.project===rule?.project&&x.line===rule?.line)links.set(x.id,source.id)
 }
 const marked=new Set(links.values())
 const events=[],data=s.rows
 for(const r of data){
  if(r.kind==='event'&&!hidden.has(r.cat)&&!links.has(r.id)){
   const end=r.running&&stamp()<=r.start?plus(r.start,1):spanEvent(r)
   if(end<=a+'T00:00'||r.start>=b+'T00:00')continue
   const c=cat(r.cat)
   events.push({id:r.id,start:r.start,end,title:(marked.has(r.id)||r.focusId?'◷ ':'')+r.title,allDay:r.allDay,editable:!r.running&&!r.allDay,extendedProps:{r,c:c.color,tiny:diff(end,r.start)<43}})
  }else if(['birthday','count','task','joy'].includes(r.kind)&&!r.done){
   for(const day of occasions(r,shift(a,-7),shift(b,8))){
    // Tasks are deadlines, never work time.
    const timed=r.kind==='task'&&r.at
    const start=timed?day+'T'+r.at:day
    events.push({id:r.id,start,end:timed?plus(start,20):undefined,title:(r.kind==='birthday'?'生日 · ':r.kind==='task'?'待办 · ':r.kind==='joy'?(r.tag==='bad'?'糟心事 · ':'快乐 · '):'')+r.title,allDay:!timed,editable:false,extendedProps:{r,c:r.kind==='task'?'#F4933B':r.tag==='bad'?'#627aa4':'#E76D94',tiny:true}})
   }
  }
 }
 return events
}
// Prefer Chinese word boundaries, while keeping long words breakable on phones.
const words=Intl.Segmenter?new Intl.Segmenter('zh-CN',{granularity:'word'}):null
function calendarTitle(text){
 if(!words||text.length<4||text.length>120)return esc(text)
 return Array.from(words.segment(text),part=>esc(part.segment)).join('<wbr>')
}

// Measure the actual title in its rendered font. Batch layout reads across
// events so resizing a crowded week does not reflow it once per event.
function fitEventText(entries){
 const cells=[]
 for(const {target,contentRect:{width,height}} of entries){
  const title=target.querySelector('.ev b')
  if(!target.isConnected||!title||width<1||height<1)continue
  const box=title.parentElement
  const inset=width<40?1:width<66?2:width<115?4:6
  box.style.padding='0 '+inset+'px'
  box.classList.remove('noTime')
  title.style.fontSize=''
  title.style.webkitLineClamp=''
  cells.push({title,box,height,time:box.querySelector('time')})
 }
 for(const cell of cells){
  const style=getComputedStyle(cell.title)
  cell.size=parseFloat(style.fontSize)
  cell.min=Math.min(8,Math.floor(cell.height/1.2*2)/2)
 }
 let pending=cells
 while(pending.length){
  const smaller=pending.filter(c=>c.size>c.min&&c.title.getBoundingClientRect().height>c.height)
  for(const c of smaller){
   c.size=Math.max(c.min,Math.ceil(c.size*2-1)/2)
   c.title.style.fontSize=c.size+'px'
  }
  pending=smaller
 }
 for(const c of cells){
  const h=c.title.getBoundingClientRect().height
  const extra=c.time?.offsetHeight?c.time.offsetHeight+1:0
  c.hideTime=!c.time||!extra||h+extra>c.height||c.time.scrollWidth>c.time.clientWidth
  c.pad=Math.max(0,Math.min(4,Math.floor((c.height-h-(c.hideTime?0:extra))/2)))
  if(h>c.height)c.lines=Math.max(1,Math.floor(c.height/parseFloat(getComputedStyle(c.title).lineHeight)))
 }
 for(const c of cells){
  c.box.style.paddingTop=c.pad+'px'
  c.box.classList.toggle('noTime',c.hideTime)
  if(c.lines)c.title.style.webkitLineClamp=String(c.lines)
 }
}
const titleObserver=new ResizeObserver(fitEventText)
// Keep the label at the edge of the grid near midnight, with the line at the exact minute.
function tidyClockLabels(){
 const badge=$('.clockBadge',body)
 if(!badge)return
 const {top,bottom}=badge.getBoundingClientRect()
 for(const el of $$('.fc-timegrid-slot-label-cushion',body)){
  const b=el.getBoundingClientRect()
  el.style.opacity=b.bottom>top-1&&b.top<bottom+1?'0':''
 }
}
function clockMarker({isAxis,date}){
 if(!isAxis)return {html:''}
 requestAnimationFrame(tidyClockLabels)
 const h=date.getUTCHours(),m=date.getUTCMinutes(),minute=h*60+m
 const time=pad(h)+':'+pad(m),period=h<6?'凌晨':h<9?'早上':h<12?'上午':h<13?'中午':h<18?'下午':'晚上'
 const edge=Math.min(minute,1440-minute)
 const shift=edge<60?` style="--clock-shift:calc(${minute<60?1:-1} * max(0px, var(--clock-half) - var(--hourHeight,30px) * ${edge/60}))"`:''
 return {html:`<time class="clockBadge" datetime="${time}" aria-label="当前时间 ${time}"${shift}><span>${period}${h%12||12}:${pad(m)}</span><b>${time}</b></time>`}
}
let gridHeight=0
function calendar(y,passes=0){
 const month=view==='month'
 body.innerHTML=`${shiftButtons()}<div class="catbar">${categories().map(c=>btn('filter',dot(c.color)+esc(c.name),'','filter '+(hidden.has(c.id)?'off':''),c.id)).join('')}${icon('colors','sliders-horizontal','编辑分类与颜色')}<div class="grow"></div>${btn('nav',s.focus?'<span data-clock>'+focusClock(s.focus,nowMs())+'</span>':'专注','timer','timer calendarFocus','focus')}${quickTimer()}</div><div id="cal"></div>`
 $('#cal').classList.toggle('compact',visibleHours>=16)
 if(view==='week')$('#cal').classList.add('rolling')
 if(!month&&gridHeight){
  const unit=Math.max(9,(gridHeight-2.1)/visibleHours)
  const zone=$('#cal')
  zone.classList.toggle('dense',unit<29)
  zone.classList.toggle('tinySlots',unit<16)
  zone.style.setProperty('--hourHeight',unit+'px')
  zone.style.setProperty('--tickHeight',Math.max(1,Math.floor(unit*(visibleHours>=16?1:.5)*64)/64)+'px')
 }
 // A half-hour block should not be pushed into the next half hour by a fixed minimum.
 const minHeight=Math.min(visibleHours>=16?12:17,Math.max(8,Math.floor((gridHeight-2.1)/visibleHours/2)))
 const mode={day:'timeGridDay',week:'timeGridRolling',month:'dayGridMonth'}[view]
 cal=new FullCalendar.Calendar($('#cal'),{
  timeZone:'UTC',now:()=>new Date(stamp()+'Z'),initialDate:view==='week'?shift(d,-6):d,views:{timeGridRolling:{type:'timeGrid',duration:{days:7},dateIncrement:{days:1},dateAlignment:'day'}},initialView:mode,firstDay:1,headerToolbar:false,locale:'zh-cn',height:'100%',handleWindowResize:true,scrollTimeReset:false,events:(q,done)=>done(calendarItems(fdate(q.start),fdate(q.end))),
  slotDuration:visibleHours>=16?'01:00:00':'00:30:00',slotLabelInterval:'01:00:00',snapDuration:'00:05:00',slotLabelContent:x=>pad(x.date.getUTCHours())+':00',scrollTime:'00:00:00',allDayText:'全天',nowIndicator:true,nowIndicatorContent:clockMarker,
  selectable:true,selectMirror:true,selectMinDistance:6,editable:true,eventResizableFromStart:true,slotEventOverlap:false,dayMaxEvents:3,moreLinkText:n=>'另 '+n+' 条',eventMinHeight:minHeight,
  longPressDelay:340,selectLongPressDelay:340,eventLongPressDelay:340,
  dayHeaderContent:x=>({html:daytitle(fdate(x.date),month)}),
  dayCellContent:x=>({html:month?x.date.getUTCDate()+holidayMark(fdate(x.date))+'<small>'+esc(holiday(fdate(x.date))?.name||lunar(fdate(x.date)))+'</small>':''}),
  eventDidMount:x=>{
   x.el.style.setProperty('--c',x.event.extendedProps.c||'#7552df')
   x.el.title=x.event.title
   const main=x.el.querySelector('.fc-event-main')
   if(main&&x.el.classList.contains('fc-timegrid-event')){
    const time=main.querySelector('time')?.textContent
    x.el.setAttribute('aria-label',[x.event.title,time].filter(Boolean).join(' · '))
    titleObserver.observe(main)
   }
  },
  eventWillUnmount:x=>{
   const main=x.el.querySelector('.fc-event-main')
   if(main)titleObserver.unobserve(main)
  },
  eventClassNames:x=>x.event.extendedProps.tiny?['sm']:[],
  eventContent:x=>{
   const r=x.event.extendedProps.r
   if(!r)return {html:esc(x.timeText)}
   const time=r.kind==='event'&&!r.allDay?desc(r):''
   return {html:`<div class="ev"><b>${r.running?'● ':''}${calendarTitle(x.event.title)}</b>${time&&!month?'<time>'+time+'</time>':''}</div>`}
  },
  eventClick:x=>{const id=x.event.id;editor(byId(id))},
  dateClick:x=>{
   if(month&&!suppressClick&&!dragging?.active){d=mini=fdate(x.date);view='day';render()}
  },
  select:x=>{
   // A touch long-press alone can produce a selection in FullCalendar.
   const up=x.jsEvent?.changedTouches?.[0]||x.jsEvent
   if(suppressClick||dragging?.active||!selectOrigin||!up||
     Math.hypot(up.clientX-selectOrigin.x,up.clientY-selectOrigin.y)<6){
    cal?.unselect()
    return
   }
   const start=x.start.toISOString().slice(0,16),end=x.end.toISOString().slice(0,16)
   editor({kind:'event',start,end,allDay:x.allDay&&!month})
  },
  eventChange:changeCalendarTime
 })
 cal.render()
 if(!month)fitTimeGrid(y??Math.min(7.75,24-visibleHours),passes)
 $('#cal').onclick=e=>{const q=e.target.closest('.dayhead')?.closest('[data-date]')?.dataset.date;if(q&&!suppressClick){view='day';d=mini=q;render()}}
}
async function changeCalendarTime(info){
 const ev=info.event,r=byId(ev.id),rev=s.rev
 if(!r||r.kind!=='event'||!ev.start||!ev.end){info.revert();return}
 // A stationary long press can shift the snapped time by one slot during touch selection.
 if(selectOrigin?.touchEvent&&!selectOrigin.moved){info.revert();return}
 const next={...r,start:ev.start.toISOString().slice(0,16),end:ev.end.toISOString().slice(0,16),allDay:!!ev.allDay}
 if(next.start===r.start&&next.end===r.end&&!!r.allDay===next.allDay){info.revert();return}
 const apply=()=>save([next],{},'时间已调整',rev)
 if(!phone&&!mobile()&&!matchMedia('(pointer: coarse)').matches){
  try{await apply()}catch(e){info.revert();error(e)}
  return
 }
 // Revert the visual drag immediately. Dismiss, Escape and a failed save all keep the old time.
 info.revert()
 const span=item=>{
  const {start,end,allDay}=item,a=start.slice(0,10),b=end.slice(0,10)
  if(allDay){const last=shift(b,-1);return a+(last===a?'':' 至 '+last)+'　全天'}
  return a+'　'+start.slice(11)+' – '+(b===a?'':b+'　')+end.slice(11)
 }
 modal('确认调整时间？',`<div class="moveTimes"><h3>${esc(r.title)}</h3>
 <div><small>原时间</small><b>${span(r)}</b></div>
 <div><small>调整后</small><b>${span(next)}</b></div></div>`,
 btn('close','取消','','outline')+btn('confirmTime','确认调整','','primary'),'moveDialog')
 const ok=$('[data-act=confirmTime]',sheet)
 ok.onclick=async e=>{
  e.preventDefault();e.stopPropagation()
  if(working||ok.disabled)return
  working=true;ok.disabled=true
  try{await apply()}
  catch(err){
   if(err.status===409)await after('另一端已修改记录，已刷新。请核对后重新拖动。',false).catch(error)
   else {ok.disabled=false;error(err)}
  }finally{working=false}
 }
}
function dateBar(v='day'){
 const [a,b]=range(d,v)
 const label=v==='day'?d+'  周'+week[weekday(d)]:v==='year'?d.slice(0,4)+' 年':v==='month'?d.slice(0,7):a+' 至 '+short(shift(b,-1))
 return `<div class="flex wrap datebar"><h3>${label}</h3>${navArrows()}</div>`
}
const createBtn=(k,title,cls='soft')=>btn('new',title||titles[k],'plus',cls,k)
function lineRow(r){
 const sub=[r.day,desc(r),r.kind==='joy'?joys[r.tag]+' '+signedMood(joyDelta(r,s.config))+' SAN':'',r.project,r.line].filter(Boolean).join(' · ')
 return `<button class="row record" data-act="edit" data-id="${r.id}">${r.cat?dot(cat(r.cat).color):ic(({task:'list-todo',memo:'notebook-pen',joy:r.tag==='bad'?'heart':'smile',count:'flag',birthday:'cake'})[r.kind]||'calendar-days')}<span class="grow"><b>${esc(r.title)}</b><small>${esc(sub)}</small>${r.note?'<span class="notetext">'+esc(r.note)+'</span>':''}</span>${r.private?ic('lock-keyhole'):''}${ic('chevron-right')}</button>`
}
let logMode='week',logCats=localStorage.getItem('logCats')?.split(',').filter(Boolean)??['study','work','create','english']
const makeBook=(mode=logMode,priv=true,notes=true,day=d)=>logbook(s.rows,s.config,...range(day,mode==='day'?'day':'week'),logCats,stamp(),priv,notes)
function journalPart(g,open){
 const day=g.day,buttons=day?btn('oneDoc','导出当天','download','link tiny',day)+btn('addMemo','写日志','plus','link tiny',day):''
 return `<details class="journalPart" ${open?'open':''}><summary><b>${esc(g.title)}</b><small>${g.entries.length?g.entries.length+' 条':''}</small></summary>
  ${g.entries.map(x=>`<button class="journalItem" data-act="${day?'edit':'logDay'}" data-id="${esc(day?x.id:x.day)}"><span><b>${esc(x.lead)}</b>${x.body?'　'+esc(x.body):''}</span>${ic('chevron-right')}</button>`).join('')||'<small>暂无记录</small>'}
  ${day?'<div class="flex wrap journalFoot">'+btn('logDay','查看当天','','link tiny',day)+buttons+'</div>':''}</details>`
}
function logsView(){
 const book=makeBook(),day=logMode==='day'
 const data=s.rows.filter(r=>r.kind==='event'&&r.start<shift(d,1)+'T00:00'&&spanEvent(r)>d+'T00:00'||r.kind==='memo'&&r.day===d).sort((a,b)=>(a.start||'').localeCompare(b.start||''))
 const stats=projectSummary(s.rows,s.config.plans,d,shift(d,1))
 const filterList=categories().map(c=>btn('logCat',dot(c.color)+esc(c.name),'',logCats.includes(c.id)?'active':'',c.id)).join('')
 const sections=book.daily.map(x=>journalPart(x,x.day===d)).join('')
 const weekly=book.weekly.map((g,i)=>journalPart(g,i===0&&g.entries.length<=5)).join('')
 return `<div class="flex wrap logNav">${segment('logMode',{day:'每日',week:'每周'},logMode)}${dateBar(logMode)}${btn('weekIndex','按周查找','calendar-days','link')}<div class="grow"></div>${createBtn('memo','写日志')+btn('paste','粘贴记录','inbox','outline')}</div>

 <div class="flex wrap logCats"><small>计入工时</small>${filterList}</div>
 ${frame(day?d+' 工作日志':book.title,'<div class="journalIntro">'+(day?'北京时间 · '+dur(book.total):book.sub)+'</div>'+(day?sections:weekly||'<p class="note">所选分类本周还没有工时记录。</p>'),'')}
 ${day?'':frame('每日明细',sections,btn('openDays','全部展开','','link'))}
 ${frame('当天原始记录 · '+short(d)+' · 全分类 '+dur(stats.total),data.length?data.map(r=>`<div class="flex logline">${lineRow(r)}${r.kind==='event'&&!running()&&!r.allDay&&!r.training&&r.end<=stamp()?btn('resume','继续','play','link',r.id):''}</div>`).join(''):empty('notebook-pen','这天还没有日志。可补录一段时间，或只写下想法。',createBtn('event','补录时段')),quickTimer())}
 ${stats.projects.length?frame('当天按项目汇总',projectBars(stats)):''}`
}
function weekIndex(date=d){
 const [lo,hi]=range(date,'month'),weeks=[]
 for(let q=monday(lo);q<hi;q=shift(q,7)){
  const book=makeBook('week',true,true,q)
  weeks.push(`<details class="journalPart" ${d>=q&&d<book.b?'open':''}><summary><b>${short(q)} – ${short(shift(book.b,-1))}　${dur(book.total)}</b></summary>
   <div class="flex wrap">${btn('weekJump','查看本周','notebook-pen','soft',q)}</div>
   ${book.daily.map(x=>btn('dayJump',esc(x.title),'','row',x.day)).join('')}</details>`)
 }
 modal('按周查找',`<div class="flex wrap datebar">${icon('weekIndex','chevron-left','上月',moveMonth(lo,-1))+field('logMonth','',lo.slice(0,7),'month','aria-label="查找月份"')+icon('weekIndex','chevron-right','下月',hi)}</div><p class="note">周一至周日，按当前勾选的分类统计。</p>${weeks.join('')}`,btn('close','关闭'))
 $('[name=logMonth]',sheet).onchange=e=>{const q=e.target.value+'-01';if(validDay(q))weekIndex(q)}
}
function logDownload(day){
 modal('导出当天日志',`<form id="logForm" class="stack">${field('day','日期',day,'date','required')}
 <div class="flex wrap">${check('privacy','包含私密记录及导入日历',false)+check('notes','包含备注',false)}</div>
 <small>按勾选分类合计工时，另附手记。文件含标题和项目名，请先核对预览。</small><pre class="logPreview"></pre></form>`,btn('logFile','纯文本','','outline','txt')+btn('logFile','导出 Word','download','primary','docx'),'wide')
 const form=$('#logForm')
 const preview=()=>{const x=logOutput();$('.logPreview').textContent=x?logText(x.p):'请选择有效日期'}
 form.oninput=preview;preview()
}
function logOutput(){
 const v=values('logForm')
 if(!validDay(v.day))return
 const book=makeBook('day',!!v.privacy,!!v.notes,v.day)
 return {p:logParagraphs(book),file:'工作日志-'+book.a}
}
let focusTab='timer',focusMode='last7',focusChoice='',focusMinutes=0,focusRange=[],clockDelta=0
const nowMs=()=>Date.now()+clockDelta
const planKey=(p,l='')=>JSON.stringify([p,l])
const projectList=()=>{
 const plans=s.config.plans.map(p=>({...p,lines:p.lines.map(([l])=>l)}))
 for(const r of s.rows)if(r.project&&['event','task'].includes(r.kind)&&!r.excludeFocus){
  let p=plans.find(x=>x.name===r.project)
  if(!p){p={name:r.project,cat:r.cat||'study',color:cat(r.cat||'study').color,lines:[]};plans.push(p)}
  if(r.line&&!p.lines.includes(r.line))p.lines.push(r.line)
 }
 return plans
}
function focusTarget(){
 const block=currentBlock(s.rows,stamp(nowMs()),s.config.plans)
 const list=projectList(),first=list[0]
 if(focusChoice&&!list.some(p=>p.name===JSON.parse(focusChoice)[0]))focusChoice=''
 const picked=focusChoice?JSON.parse(focusChoice):block?[block.rule.project,block.rule.line]:[first?.name||'',first?.lines[0]||'']
 const [project,line]=picked,source=!focusChoice&&block?.r
 return {list,project,line,cat:source?.cat||list.find(p=>p.name===project)?.cat||'study',title:source?.title||line||project,link:source?.id||'',follow:!focusChoice,block}
}
function focusPanel(){
 const f=s.focus
 if(f){
  const live=f.live!=null
  return `<div class="timerHero activeTimer"><div class="flex wrap">${dot(cat(f.cat).color)}<strong id="focusLabel">${esc(f.project+(f.line?' / '+f.line:''))}</strong><span class="pill">${live?f.target?'倒计时':'正计时':'已暂停'}</span></div>
   <strong class="focusClock" data-clock>${focusClock(f,nowMs())}</strong>
   <small>${f.follow?'正在跟随日历，切换时间块时按项目自动分段':'已固定项目'} · 暂停时间不计入实测</small>
   <div class="flex wrap">${btn('focusOp',live?'暂停':'继续',live?'pause':'play','primary',live?'pause':'resume')+btn('focusOp','结束并保存','square','outline','stop')+btn('focusOp','放弃本次','','link','cancel')}</div></div>`
 }
 const target=focusTarget(),{list,project,line,block}=target
 const options=Object.fromEntries(list.flatMap(p=>['',...p.lines].map(l=>[planKey(p.name,l),p.name+(l?' / '+l:'')])))
 const clock=focusMinutes?focusClock({parts:[],live:null,target:focusMinutes*60000}):'00:00:00'
 const linked=block?desc(block.r)+'　'+block.r.title:'当前没有匹配的日历时段，先用所选项目'
 return `<div class="timerHero"><div class="chooseFocus flex wrap">${select('focusChoice','',planKey(project,line),options)+btn('autoFocus',target.follow?'跟随日历中':'跟随日历','calendar-days',target.follow?'soft':'outline')}</div>
 <small>${esc(target.follow?linked:'已手动指定项目，计时期间保持不变')}</small>
 <strong class="focusClock">${clock}</strong>
 <div class="flex wrap quickPicks">${btn('focusUp','正计时','',!focusMinutes?'soft':'outline')+ [10,20,30,45,60].map(n=>btn('focusStart',n+' 分钟','','outline',n,'立即开始 '+n+' 分钟')).join('')}</div>
 <div class="flex customTime">${field('duration','',focusMinutes||'','number','min="1" max="1440" step="1" aria-label="自定分钟" placeholder="自定分钟"')+btn('focusStart',focusMinutes?'开始倒计时':'开始专注','play','primary','custom')}</div>
 <small>点分钟数立即开始，或输入自定时长再开始。留空为正计时。</small></div>`
}
function focusView(){
 const bar=`<div class="flex wrap">${segment('focusTab',{timer:'专注计时',stats:'投入统计'},focusTab)}<div class="grow"></div>${btn('editPlan','新建项目','plus','outline')}</div>`
 if(focusTab==='stats')return bar+focusStats()
 const [a,b]=range(d,'week'),blocks=invested(summary(s.rows,a,b).slices,s.config.plans)
 const list=days(a,b),todayItems=blocks.items.filter(x=>x.day===d)
 const total=xs=>xs.reduce((n,x)=>n+x.m,0)
 const weekStrip=`<div class="focusWeek">${list.map(q=>btn('focusDay',`<small>周${week[weekday(q)]}</small><b>${+q.slice(8)}</b><i style="opacity:${blocks.items.some(x=>x.day===q)?1:0}"></i>`,'',q===d?'selected':'',q)).join('')}</div>`
 const target=focusTarget()
 const projects=s.config.plans.map((p,i)=>{
  const group=todayItems.filter(x=>x.r.project===p.name)
  const actions=l=>btn('pickPlan',ic('timer')+'<span>'+esc(l||p.name)+'</span>','','planName',planKey(p.name,l),'选择 '+p.name+' '+l)+
   '<small>'+dur(total(l?group.filter(x=>x.r.line===l):group))+'</small>'+icon('plusPlan','plus','补录日历时段',planKey(p.name,l))
  return `<div class="projectCard" style="--plan:${p.color}"><div class="flex">${actions('')}${icon('editPlan','pencil','编辑项目规则',i)}</div>
   ${p.lines.map(([l])=>`<div class="flex subPlan ${p.name===target.project&&l===target.line?'picked':''}">${actions(l)}</div>`).join('')}</div>`
 }).join('')
 const plan=frame('时间投入计划',weekStrip+'<small>点击项目选择计时，＋ 补录所选日的时段。</small>'+projects,dateBar(),'planPanel')
 const last=rows('event').filter(x=>x.focusId).sort((a,b)=>b.start.localeCompare(a.start)).slice(0,6)
 const history=frame('最近专注',last.map(x=>btn('edit',dot(cat(x.cat).color)+`<span class="grow">${esc([x.project,x.line].filter(Boolean).join(' / '))}<small>${short(x.day)}　${desc(x)}</small></span><b>${exactTime(x.focusMs)}</b>`,'','row',x.id)).join('')||'<small>完成后会在这里保留实际计时。</small>',btn('focusTab','看统计','chart-pie','link','stats'))
 return bar+`<div class="focusLayout"><div class="stack">${focusPanel()}${frame(short(d)+' 项目投入',metrics([['日历去重后',dur(total(todayItems))],['日程数',eventCount(todayItems)]])+(todayItems.length?detailTree(todayItems,r=>r.project,total(todayItems),1):'<small>有匹配的时段后自动统计，也可以从项目旁的 ＋ 补录。</small>'))}${history}</div>${plan}</div>`
}
function editPlan(id){
 const p=s.config.plans[+id]&&id!==''?s.config.plans[+id]:{name:'',cat:'study',match:'',color:'#459BF1',lines:[]}
 formRev=s.rev
 modal('专注项目',`<form id="planForm" class="stack">${field('name','大项目',p.name,'text','maxlength="60" required')+duo(select('cat','对应日历分类',p.cat,Object.fromEntries(categories().map(c=>[c.id,c.name]))),field('color','项目颜色',p.color,'color'))+field('match','标题关键词，用逗号分开',p.match,'text','maxlength="500"')+area('lines','每行一个小项目，竖线后可写关键词',p.lines.map(([k,v])=>k+(v?' | '+v:'')).join('\n'),'rows="7" placeholder="阅读 | 读书,精读&#10;课程 | 听课,讲座"')}<small>同一分类内优先匹配具体小项目。未命中关键词时，按分类匹配对应的默认项目。手动填过的项目和实测记录保持原名。</small></form>`,(id!==''?btn('dropPlan','移除规则','','danger',id):'')+btn('close','取消')+btn('savePlan','保存项目','check','primary',id))
}
function exactTime(ms){
 const n=Math.floor(ms/1000)
 return !ms?'0 分钟':!n?'不足 1 秒':(n>=3600?Math.floor(n/3600)+'小时':'')+(n>=60?Math.floor(n/60)%60+'分':'')+(n%60?n%60+'秒':'')
}
function focusStats(){
 const t=today(),end=shift(t,1),plans=s.config.plans
 const first=rows('event').reduce((q,r)=>r.day<q?r.day:q,t)
 const all=invested(summary(s.rows,first,end).slices,plans),earliest=all.items[0]?.day||t
 const [a,b]=focusMode==='last7'?[shift(t,-6),end]:focusMode==='all'?[earliest,end]:focusMode==='custom'?(focusRange.length?focusRange:[shift(t,-6),end]):range(d,focusMode)
 const recent=all.items.filter(x=>x.day>=shift(t,-6)).reduce((n,x)=>n+x.m,0)
 const st=invested(summary(s.rows,a,b).slices,plans)
 const dates=new Map()
 for(const x of all.items)dates.set(x.day,(dates.get(x.day)||0)+x.m)
 const heat=[-2,-1,0].map(i=>{
  const [l,h]=range(moveMonth(t,i),'month')
  return '<div><b>'+ +l.slice(5,7)+'月</b>'+days(l,h).map(q=>btn('focusStatsDay','','','',q,q+' · '+dur(dates.get(q)||0)).replace('<button','<button style="--level:'+(dates.has(q)?Math.min(100,25+dates.get(q)/5):0)+'%"')).join('')+'</div>'
 }).join('')
 const head=frame('累计项目投入',metrics([['总记录数',eventCount(all.items)],['累计投入',dur(all.total)],['周均投入',dur(Math.round(all.total/Math.max(1,len(earliest,end)/7)))],['最近 7 天',dur(recent)]])+'<div class="timeHeat">'+heat+'</div><small>色块越深，当日投入越多。点击查看当天。</small>')
 const nav=segment('focusMode',{last7:'最近 7 天',day:'日',week:'周',month:'月',year:'年',all:'全部',custom:'自定义'},focusMode)
 const picker=focusMode==='custom'?`<div class="flex wrap">${field('from','从',a,'date')+field('until','至',shift(b,-1),'date')+btn('rangeFocus','查看','','soft')}</div>`:['last7','all'].includes(focusMode)?'':dateBar(focusMode)
 const measured=rows('event').filter(x=>x.focusId&&!x.excludeFocus&&x.day>=a&&x.day<b)
 const exact=measured.reduce((n,x)=>n+x.focusMs,0)
 const summaryText=st.total?'投入最多的是'+st.groups[0].name+'，用时'+dur(st.groups[0].total)+'，占'+(st.groups[0].total*100/st.total).toFixed(1)+'%。':'这段时间还没有计入项目的时段。'
 const intro=`<div class="flex wrap">${nav}<div class="grow"></div>${picker}</div>`+frame(a+' 至 '+shift(b,-1),metrics([['项目投入',dur(st.total)],['专注计时实测',exactTime(exact)],['专注次数',new Set(measured.map(r=>r.focusId)).size]])+'<p>'+esc(summaryText)+'</p><small>投入包含日历归类和专注时段，按分钟去重。实测单列，按秒展示，已扣除暂停。</small>')
 const dist=frame('投入时间分布',`<div class="plot shares">${ring(st.groups,st.total,'项目总投入')}<div class="grow">${st.groups.map(g=>`<details class="projectTree"><summary>${dot(g.color)} <b>${esc(g.name)}</b><span>${dur(g.total)}　${(100*g.total/st.total).toFixed(1)}%</span><span class="meter"><i style="background:${g.color};width:${100*g.total/st.total}%"></i></span></summary>${detailTree(g.rows,r=>r.line||'项目本身',g.total,2)}</details>`).join('')||'<small>暂无项目</small>'}</div></div>`)
 const size=len(a,b),step=size<=31?10:size<=730?7:4
 const data=new Map(),parts=st.groups.map((g,i)=>({id:'p'+i,name:g.name,color:g.color}))
 const slots=[],gridEnd=b>end&&a<end?end:b
 for(let q=a;q<b;){
  const k=q.slice(0,step)
  if(!data.has(k))data.set(k,{day:q,total:0,label:step===10?short(q):step===7?+q.slice(5,7)+'月':k,minutes:{}})
  q=step===10?shift(q,1):moveMonth(q.slice(0,7)+'-01',step===7?1:12)
 }
 const lookup=new Map(st.groups.map((g,i)=>[g.name,parts[i]]))
 for(const x of st.items){
  const part=lookup.get(x.r.project),v=data.get(x.day.slice(0,step))
  v.total+=x.m;v.minutes[part.id]=(v.minutes[part.id]||0)+x.m
  if(x.day>=shift(gridEnd,-Math.min(7,len(a,gridEnd))))slots.push({...x,r:{...x.r,cat:part.id}})
 }
 const colors='<div class="colorKey">'+parts.map(x=>'<span>'+dot(x.color)+esc(x.name)+'</span>').join('')+'</div>'
 const trends=frame('投入趋势',stacked([...data.values()],parts,'focusBucket')+colors)
 const grid=frame('专注时间表','<small>截至 '+shift(gridEnd,-1)+' 的 '+Math.min(7,len(a,gridEnd))+' 天，颜色代表该小时投入最多的项目。</small>'+hoursTable(days(shift(gridEnd,-Math.min(7,len(a,gridEnd))),gridEnd),slots,parts,false,'inspectSlot')+colors)
 return head+intro+dist+(st.total?trends+grid:'')
}
async function focusCommand(op,more={}){
 const response=await api('focus',{op,seq:s.focusSeq,...more})
 clockDelta=response.clock-Date.now()
 if(op==='stop'||op==='cancel'||!response.focus){
  focusChoice='';focusMinutes=0
  return after(op==='cancel'?'本次专注已放弃':'专注已记录',false)
 }
 Object.assign(s,response);render(true)
}
async function handleFocus(a,id){
 if(a==='focusTab'){focusTab=id;return render()}
 if(a==='focusDay'){d=mini=id;return render(true)}
 if(a==='focusStatsDay'){d=mini=id;focusMode='day';render();return $('.focusPage .segment button[data-act=focusMode]')?.scrollIntoView({block:'start'})}
 if(a==='focusBucket'){
  d=mini=id;focusMode=focusMode==='year'?'month':'day';return render()
 }
 if(a==='focusMode'){focusMode=id;return render(true)}
 if(a==='rangeFocus'){
  const a=$('[name=from]',body).value,b=$('[name=until]',body).value
  if(!validDay(a)||!validDay(b)||a>b)throw Error('请检查起止日期')
  focusRange=[a,shift(b,1)];return render(true)
 }
 if(a==='editPlan')return editPlan(id)
 if(a==='savePlan'||a==='dropPlan'){
  const config=structuredClone(s.config)
  if(a==='dropPlan')return ask('移除项目匹配规则？','自动归类的记录会按剩余规则重新统计。原有日历和手动指定的项目保留。',async()=>{
   config.plans.splice(+id,1);focusChoice='';await save([],{config},'已移除规则',formRev)
  })
  if(!$('#planForm').reportValidity())return
  const x=values('planForm')
  x.lines=x.lines.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split(/[|｜]/).map(z=>z.trim()))
  if(id!=='')config.plans[+id]=x
  else config.plans.push(x)
  focusChoice='';return save([],{config},'已保存项目',formRev)
 }
 if(a==='plusPlan'){
  const [project,line]=JSON.parse(id),cat=s.config.plans.find(p=>p.name===project).cat
  const start=d===today()?plus(stamp(),-30):d+'T09:00'
  return editor({kind:'event',title:line||project,day:d,project,line,cat,start,end:plus(start,30),private:true})
 }
 if(a==='pickPlan'||a==='autoFocus'){
  if(s.focus)return msg('请先结束当前专注')
  focusChoice=a==='pickPlan'?id:'';return render()
 }
 if(a==='focusUp'){focusMinutes=0;return render(true)}
 if(a==='focusStart'){
  const target=focusTarget()
  if(!target.project)throw Error('请先新建专注项目')
  const minutes=id==='custom'?Number($('[name=duration]',body).value||0):+id
  if(!Number.isInteger(minutes)||minutes<0||minutes>1440||id==='custom'&&$('[name=duration]',body).value&&minutes===0)throw Error('请输入 1 至 1440 的整数分钟，正计时请留空')
  const {project,line,cat,title,link,follow}=target
  return focusCommand('start',{project,line,cat,title,link,follow,minutes})
 }
 if(a==='focusOp')return id==='cancel'?ask('放弃本次专注？','已经计时的部分也不会写入日历。',()=>focusCommand('cancel')):focusCommand(id)
}
let taskLayout='',taskDrag=null,taskClickGuard=null
const flatTasks=()=>taskLayout?taskLayout==='list':!!s.config.taskFlat
const sortedTasks=()=>orderedTasks(rows('task'),s.config.taskOrder)
function taskRow(r,flat){
 const late=!r.done&&r.day&&r.day<today()
 return `<div class="row flex taskRow" data-task="${r.id}">${btn('taskMove','','grip-vertical','icon taskGrip',r.id,'拖动排序，点按调整位置')}${icon('done',r.done?'circle-check':'circle',r.done?'重新打开':'标记完成',r.id)}<button class="grow textbtn ${r.done?'struck':''}" data-act="edit" data-id="${r.id}"><i class="priority ${r.priority||'normal'}">${priorities[r.priority||'normal']}</i>${esc(r.title)}<small class="${late?'danger':''}">${esc([flat&&[r.project||'其他事项',r.line].filter(Boolean).join(' / '),spans[r.span||'single'],r.done?'完成于 '+r.done:r.day||'未排期',r.at,r.remind?'已设提醒':'',r.active&&!r.done?'进行中':''].filter(Boolean).join(' · '))}</small></button>${!r.done?(running()?.taskId===r.id?btn('timerInfo','计时中','pause','link'):icon('startTask','play','按这条任务计时',r.id)):''}${icon('edit','pencil','编辑',r.id)}</div>`
}
function tasksView(){
 const all=sortedTasks(),flat=flatTasks()
 const data=all.filter(r=>filter==='done'?r.done:!r.done&&(filter==='open'||filter==='due'&&r.day&&r.day<=today()||filter==='alarm'&&r.remind))
 const actions=`<div class="flex wrap">${segment('taskFilter',{open:'未完成 '+all.filter(r=>!r.done).length,due:'今天及逾期',alarm:'提醒',done:'已完成'},filter)}<div class="grow"></div>${btn('say','说一句','sparkles','link chatEntry')+btn('paste','对话整理','inbox','link')+btn('batch','批量管理','list-checks','outline')+createBtn('task','新增待办')}</div>`
 const sortbar=`<div class="flex wrap taskSort">${segment('taskLayout',{group:'按项目',list:'自由排序'},flat?'list':'group')}<small class="grow">拖动左侧手柄排序，点按可上移或下移</small>${s.config.taskOrder?.length?btn('taskReset','恢复默认排序','rotate-ccw','link'):''}</div>`
 if(!data.length)return actions+sortbar+frame('任务清单',empty('list-todo',filter==='open'?'没有未完成的待办':'暂无对应记录',createBtn('task','新建待办')))
 const renderRows=rs=>rs.map(r=>taskRow(r,flat)).join('')
 if(flat)return actions+sortbar+frame('任务清单',renderRows(data))
 const projects=new Map()
 for(const r of data){
  const p=r.project||'',line=r.line||''
  if(!projects.has(p))projects.set(p,new Map())
  const lines=projects.get(p)
  if(!lines.has(line))lines.set(line,[])
  lines.get(line).push(r)
 }
 return actions+sortbar+[...projects].map(([p,lines])=>frame(esc(p||'其他事项'),[...lines].map(([line,list])=>
  `<details class="taskGroup" data-group="${esc(JSON.stringify([p,line]))}" open><summary>${esc(line||'其他任务')}</summary>${renderRows(list)}</details>`
 ).join(''))).join('')
}
const visibleTaskRows=parent=>$$('.taskRow',parent).filter(el=>el.getClientRects().length)
const taskIds=list=>list.map(el=>el.dataset.task)
function taskMenu(el){
 const group=el.closest('.taskGroup'),ids=taskIds(visibleTaskRows(group||body)),id=el.dataset.id,pos=ids.indexOf(id)
 const action=(label,i,to)=>`<button data-act="taskPosition" data-id="${to}" ${to===pos?'disabled':''}>${ic(i)}${label}</button>`
 const subtitle=group?'组内第 '+(pos+1)+' 项，共 '+ids.length+' 项。切到自由排序可以跨项目调整。':'当前第 '+(pos+1)+' 项，共 '+ids.length+' 项。'
 modal('调整待办顺序',`<div class="stack"><b class="taskName">${esc(byId(id).title)}</b><small>${subtitle}</small><div class="duo taskPositions">
  ${action('上移','arrow-up',Math.max(0,pos-1))+action('下移','arrow-down',Math.min(ids.length-1,pos+1))+action('置顶','chevron-up',0)+action('置底','chevron-down',ids.length-1)}</div></div>`,
  (group?btn('taskLayout','自由排序','','link','list'):'')+btn('close','取消'))
 const rev=s.rev
 for(const b of $$('[data-act=taskPosition]',sheet))b.moveTask=()=>reorderTask(ids,id,+b.dataset.id,!group,rev)
}
async function reorderTask(ids,id,to,flat,rev){
 if(ids.indexOf(id)===to)return
 const config={...s.config,taskOrder:moveTaskOrder(sortedTasks(),ids,id,to),taskFlat:flat}
 const switched=flat&&!flatTasks(),was=taskLayout
 taskLayout=''
 try{await save([],{config},switched?'已切到自由排序，所属项目不变':'已保存待办顺序',rev)}
 catch(e){taskLayout=was;throw e}
 const handle=$('.taskRow[data-task="'+id+'"] .taskGrip',body)
 handle?.focus({preventScroll:true})
 handle?.closest('.taskRow').scrollIntoView({block:'nearest'})
}
function taskDragFrame(){
 const g=taskDrag
 if(!g?.ghost)return
 const {top,bottom}=g.scroll.getBoundingClientRect()
 const delta=g.y<top+38?g.y-top-38:g.y>bottom-38?g.y-bottom+38:0
 if(delta)g.scroll.scrollTop+=Math.max(-13,Math.min(13,delta*.25))
 g.ghost.style.transform=`translate3d(${g.left}px,${g.y-g.offset}px,0)`
 const other=g.rows.filter(r=>r!==g.row)
 const originY=g.row.getBoundingClientRect().top
 const before=other.findIndex(r=>{const b=r.getBoundingClientRect();return g.y<b.top+b.height/2+(b.top<originY?3:-3)})
 const to=before<0?other.length:before
 if(to!==g.to){
  g.target?.classList.remove('dropBefore','dropAfter')
  g.to=to
  g.target=to<g.from?other[to]:to>g.from?other[to-1]:null
  g.target?.classList.add(to<g.from?'dropBefore':'dropAfter')
 }
 if(delta)g.frame=requestAnimationFrame(taskDragFrame)
}
function finishTaskDrag(commit=false){
 const g=taskDrag
 if(!g)return
 taskDrag=null
 cancelAnimationFrame(g.frame)
 if(!g.ghost)return
 g.ghost.remove();g.row.classList.remove('movingTask')
 g.target?.classList.remove('dropBefore','dropAfter')
 taskClickGuard=g.handle
 if(!commit||!g.target||!g.row.isConnected||working)return
 const group=g.row.closest('.taskGroup')
 const inside=group&&group===g.target.closest('.taskGroup')
 const list=inside?g.rows.filter(r=>group.contains(r)):g.rows
 working=true
 reorderTask(taskIds(list),g.row.dataset.task,list.indexOf(g.target),!inside,g.rev).catch(error).finally(()=>{working=false})
}
body.addEventListener('pointerdown',e=>{
 taskClickGuard=null
 const handle=e.target.closest('.taskGrip')
 if(!handle||!e.isPrimary||e.button||working||taskDrag)return
 const row=handle.closest('.taskRow'),els=visibleTaskRows(body),from=els.indexOf(row),b=row.getBoundingClientRect()
 if(els.length<2)return
 handle.setPointerCapture(e.pointerId)
 taskDrag={handle,row,rows:els,from,to:from,rev:s.rev,pointer:e.pointerId,start:e.clientY,offset:e.clientY-b.top,left:b.left,width:b.width,scroll:row.closest('.scroll')}
})
body.addEventListener('pointermove',e=>{
 const g=taskDrag
 if(!g||e.pointerId!==g.pointer)return
 if(!g.ghost){
  if(Math.abs(e.clientY-g.start)<5)return
  g.ghost=g.row.cloneNode(true)
  g.ghost.classList.add('taskGhost')
  g.ghost.style.width=g.width+'px'
  g.ghost.inert=true
  document.body.append(g.ghost)
  g.row.classList.add('movingTask')
 }
 g.y=e.clientY
 cancelAnimationFrame(g.frame)
 taskDragFrame()
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])body.addEventListener(type,e=>{
 if(taskDrag?.pointer===e.pointerId)finishTaskDrag(type==='pointerup')
})
window.addEventListener('blur',()=>finishTaskDrag())
body.addEventListener('click',e=>{
 if(taskClickGuard&&e.detail&&taskClickGuard.contains(e.target)){
  taskClickGuard=null;e.preventDefault();e.stopPropagation()
 }
},true)
function projectBars(stats){return detailTree(stats.slices,r=>cat(r.cat).name,stats.total)}
function metrics(list){
 return '<div class="stats">'+list.map(([n,v])=>`<div><small>${n}</small><strong>${v}</strong></div>`).join('')+'</div>'
}
function narrative(o,a,b){
 const top=Object.entries(o.cats).sort((x,y)=>y[1]-x[1])[0]
 const n=Object.keys(o.daily).length
 return `${a} 至 ${shift(b,-1)}，共记录 ${n} 天、${dur(o.total)}。${top?'用时最多的是'+cat(top[0]).name+'，共'+dur(top[1])+'，占已记录时间的'+(top[1]/o.total*100).toFixed(1)+'%。':''}完成 ${o.done} 条待办，留下 ${o.moments} 个快乐或成果记录。`
}
function sanReview(o,a,b){
 const {points,count,avg,low,high}=sanOverview(s.rows,s.config,a,b,stamp(),o.slices)
 const annual=period==='year',daily=period==='day',scale=annual?'月':'日'
 const title=({day:'当日',week:'每周',month:'每月',year:'年度'})[period]+' SAN'
 const mood=avg==null?null:sanMood(avg)
 const action=daily&&mood?btn('sanDetails','查看加减分','chevron-right','link',a):''
 if(!mood)return frame(title,'<small>这段时间还没有 SAN 记录，空白日不计入平均分。</small>')
 const headline=`<div class="sanOverview" style="${moodStyle(mood)}" data-tier="${mood.i}">
 <img src="${mood.cat}" alt="${mood.name}的猫神">
 <div class="periodRating"><small>${daily?'当日分数':'日均 SAN'}</small><div><strong>${avg}</strong>${moodFace(mood)}<b>${mood.name}</b></div></div>
 ${daily?'':`<div class="sanFacts"><div><small>最高</small><b>${high}</b></div><div><small>最低</small><b>${low}</b></div><div><small>计入</small><b>${count} 天</b></div></div>`}</div>`
 if(daily)return frame(title,headline,action,'sanReview')
 const values=points.filter(p=>p.value!=null).map(p=>p.value)
 const min=Math.min(...values),max=Math.max(...values)
 const step=Math.max(5,10**Math.floor(Math.log10(Math.max(1,max-min)/2)))
 let floor=Math.floor(min/step)*step,top=Math.ceil(max/step)*step
 if(top-floor<step*2){floor-=step;top+=step}
 const pos=value=>100*(top-value)/(top-floor)
 const x=i=>(i+.5)*100/points.length
 const path=points.map(({value},i)=>value==null?'':(points[i-1]?.value==null?'M':'L')+x(i)+' '+pos(value)).join(' ')
 const ticks=[top,(top+floor)/2,floor].map(t=>`<div class="sanTick" style="top:${pos(t)}%"><span>${num(t)}</span></div>`).join('')
 const last=points.findLastIndex(p=>p.value!=null)
 const markers=points.map(({day,value,count:used},i)=>{
  const time=annual?(+day.slice(5,7))+'月':period==='week'?short(day):String(+day.slice(-2))
  const label=annual?day.slice(0,7):day+' 周'+week[weekday(day)]
  const m=value==null?null:sanMood(value)
  const detail=label+(m?'　'+value+' 分 · '+m.name+(annual?' · '+used+' 天':''):'　暂无分数')
  const major=i===0||i===points.length-1||(i+1)%5===0&&i+2<points.length
  return `<button type="button" class="sanPoint ${major?'major':''}" data-act="sanPoint" data-id="${day}" data-caption="${detail}" aria-label="${detail}" title="${detail}" aria-pressed="${i===last}" ${m?'':'disabled'}>
  ${m?`<span class="pointMark" style="top:${pos(value)}%;${moodStyle(m)}">${moodFace(m)}<b>${value}</b></span>`:''}
  <small>${time}</small></button>`
 }).join('')
 return frame(title,headline+`<div class="sanGraph graph-${period}" role="group" aria-label="每${scale} SAN 折线图">
 <div class="sanPlane" style="--n:${points.length}">${ticks}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" stroke="var(--violet)" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
 ${markers}</div>
 <div class="sanReadout" aria-live="polite"></div>
 <small>${annual?'折线按月显示日均分，全年日均分按天计算。':'折线显示每日分数。'}空白日不计入均值。点选数据可查看详情。</small>
 </div>`,action,'sanReview')
}
function inspectSanPoint(el){
 const graph=el.closest('.sanGraph')
 for(const point of $$('.sanPoint',graph))point.setAttribute('aria-pressed',String(point===el))
 const action=period==='year'?btn('reviewDate','查看当月','chevron-right','link tiny',el.dataset.id):btn('sanDetails','查看当天','chevron-right','link tiny',el.dataset.id)
 $('.sanReadout',graph).innerHTML=`${$('.moodFace',el).outerHTML}<b class="grow">${esc(el.dataset.caption)}</b>${action}`
}
function reviewView(){
 const [a,b]=range(d,period),o=projectSummary(s.rows,s.config.plans,a,b)
 const prior=summary(s.rows,...range(shift(a,-1),period))
 const memo=rows('review').find(r=>r.day===a&&r.view===period)
 const right=({day:'天',week:'周',month:'月',year:'年'})[period]
 const relative=a===range(today(),period)[0]?'本'+right:b===range(today(),period)[0]?'上'+right:''
 return `<div class="flex wrap insightNav">${segment('period',{day:'天',week:'周',month:'月',year:'年'},period)}
 <div class="grow"></div>${relative?'<b>'+(relative==='本天'?'今天':relative==='上天'?'昨天':relative)+'</b>':''}${dateBar(period)}</div>
 ${frame('概览',metrics([['日程',eventCount(o.slices)],['总时长',dur(o.total)],['记录天数',Object.keys(o.daily).length],['完成待办',o.done],['快乐与成果',o.moments]])+'<p class="note">'+esc(narrative(o,a,b))+'</p><p class="notetext">'+esc(memo?.note)+'</p>',btn('reviewNote',memo?'编辑总结':'写下总结','square-pen','link'),'reviewHero')}
 ${sanReview(o,a,b)}
 ${o.total||prior.total?plots(o,categories(),a,b,period,prior):frame('时间分布',empty('chart-pie','暂无已发生的时间段。',createBtn('event','记录时间')))}
 ${o.total?frame('子分类占比 · 大项目与小项目',projectBars(o),period==='week'?'':btn('copyReview','复制文字总结','copy','link')):''}
 ${reviewDetails(a,b)}
 <small>以北京时间按分钟去重。重叠时优先保留专注实测时段，其余取较晚开始的事件。未来、全天和提醒不计时。</small>`
}
function inspectSlot(id){
 const [date,h]=id.split('|'),start=+h*60,end=start+60
 const slices=projectSummary(s.rows,s.config.plans,date,shift(date,1)).slices.filter(x=>x.start<end&&x.to>start)
 const parts=slices.map(x=>({ ...x,start:Math.max(x.start,start),to:Math.min(x.to,end),m:Math.min(x.to,end)-Math.max(x.start,start)}))
 modal(date+'　'+hm(start)+'–'+hm(end),parts.map(({r,start,to,m})=>btn('edit',dot(cat(r.cat).color)+'<span class="grow">'+esc(r.title)+'<small>'+hm(start)+' – '+hm(to)+'　'+esc([r.project,r.line].filter(Boolean).join(' / '))+'</small></span>'+dur(m),'','row',r.id)).join('')||'这一小时暂无记录',btn('close','关闭'))
}
const moodStyle=m=>'--mood:'+m.color+';--mood-ink:'+m.ink
const moodFace=m=>`<span class="moodFace" style="${moodStyle(m)}" data-tier="${m.i}">${m.face}</span>`
function moodGuide(){
 return `<details class="moodGuide"><summary>猫神和表情 · 每 20 分一档</summary><div class="moodGrid">${Array.from({length:10},(_,i)=>{
  const n=i*20-40,m=sanMood(n)
  return `<div style="${moodStyle(m)}"><img src="${m.cat}" alt="${m.name}的猫神">${moodFace(m)}<b>${m.name}</b><small>${(n<0?'−'+Math.abs(n):n)+' 分起'}</small></div>`
 }).join('')}</div><small>分数不封顶，也可以为负。低于 −40 分和高于 140 分时，猫神和表情保持在对应的最外一档。</small></details>`
}
function sanTrend(points){
 const values=points.map(p=>p.value).filter(v=>v!=null)
 const lo=Math.min(0,...values),hi=Math.max(100,...values)
 const y=v=>92-84*(v-lo)/(hi-lo),x=i=>50+100*i
 const grid=[0,100].map(n=>`<line x1="0" x2="700" y1="${y(n)}" y2="${y(n)}" stroke="currentColor" opacity=".2" stroke-dasharray="${n?'5 5':'0'}"/>`).join('')
 const path=points.map(({value:v},i)=>v==null?'':(points[i-1]?.value!=null?'L':'M')+x(i)+' '+y(v)).join(' ')
 return `<div class="sanTrend"><svg viewBox="0 0 700 100" preserveAspectRatio="none" aria-hidden="true">${grid}<path d="${path}" fill="none" stroke="var(--violet)" stroke-linejoin="round" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>${points.map(({day,value,causes})=>{
  const m=sanMood(value??0)
  const hint=causes.map(x=>x.reason+' '+(x.delta>0?'+':'')+x.delta).join(' · ')
  return `<button data-act="pick" data-id="${day}" class="${day===d?'selected':''}" title="${day}　${hint||'暂无加减分'}"><b>${value??'–'}</b><span>${value!=null?`<i style="top:${y(value)}%;${moodStyle(m)}"></i>`:''}</span><small>${short(day)}</small></button>`
 }).join('')}</div>`
}
function sanView(){
 const a=san(s.rows,s.config,d),m=sanMood(a.value),series=sanSeries(s.rows,s.config,shift(d,-6))
 const list=rows('joy').filter(r=>r.day===d)
 return `<div class="flex wrap">${dateBar()}<div class="grow"></div>${btn('rules','计分规则','sliders-horizontal','outline')}${createBtn('joy','记录心情','primary')}</div>
 <div class="twocol">${frame('当天 SAN',`<div class="sanhero" data-tier="${m.i}" style="${moodStyle(m)}"><img src="${m.cat}" alt="${m.name}的猫神"><div><strong>${a.value}</strong><div>${moodFace(m)}${m.name}</div></div></div>${metrics([['起始',a.start],['获得','+'+num(a.plus)],['消耗','−'+num(a.minus)]])}`)}
 ${frame('最近七天',sanTrend(series)+'<small>点击日期看明细。未到的日期和没有记录的日子留空。</small>')}</div>
 ${moodGuide()}
 ${joyReport(...range(d,'month'),true)}
 ${frame('心情小记',list.map(lineRow).join('')||empty('heart','开心的、糟心的，都可以记在这里。'),'<div class="flex wrap">'+Object.entries(joys).map(([k,t])=>btn('joyTag',t,({food:'utensils',view:'mountain',win:'trophy',joy:'sparkles',bad:'heart'})[k],'tiny soft',k)).join('')+'</div>')}
 ${frame('分值明细',a.items.map(x=>`<button data-act="edit" data-id="${x.id}" class="row"><span class="grow">${esc(x.title)}<small>${esc(x.detail)}</small></span><strong class="${x.delta>0?'good':'danger'}">${x.delta>0?'+':''}${num(x.delta)}</strong></button>`).join('')||'<small>暂无加减分</small>')}`
}
function habitsView(){
 return `<div class="flex wrap">${dateBar('month')}<div class="grow"></div>${btn('nav','运动记录','dumbbell','outline','fitness')}${btn('habitEdit','新建习惯','plus','primary')}</div>${habitGrid(s,d)}${s.config.habits.some(h=>h.archived)?frame('已停用',s.config.habits.filter(h=>h.archived).map(h=>btn('habitEdit',esc(h.name),'pencil','link',h.id)).join('')):''}`
}
function fitnessView(){
 return `<div class="flex wrap">${dateBar()}<div class="grow"></div>${btn('coachRules','提醒与计分','sliders-horizontal','outline')}${btn('workout','记录运动','plus','primary')}</div>${fitnessPage(s,d)}`
}
function sportEditor(r={}){
 formRev=s.rev;editing={r,kind:'workout'}
 modal(r.id?'编辑运动':'记录运动',workoutForm(s,r,section==='fitness'&&d<=today()?d:today()),(r.id?btn('delete','删除','trash-2','danger'):'')+'<div class="grow"></div>'+btn('close','取消')+btn('sportSave','保存并打卡','check','primary'))
 $('#sportForm').onsubmit=e=>e.preventDefault()
 estimate()
 editing.initial=workoutData(values('sportForm'),r)
}
const joyColors={food:'#e98d34',view:'#27ab97',win:'#9263d3',joy:'#df5d85',bad:'#627aa4'}
const signedMood=n=>(num(n)>0?'+':'')+num(n)
function joyReport(a,b,monthly=false){
 const moments=rows('joy').filter(x=>x.day>=a&&x.day<b&&x.day+'T'+x.at<=stamp())
 const bucket=new Map()
 for(const r of moments){if(!bucket.has(r.day))bucket.set(r.day,[]);bucket.get(r.day).push(r)}
 const total=moments.reduce((sum,r)=>sum+joyDelta(r,s.config),0)
 const legend=Object.entries(joys).map(([k,t])=>{
  const group=moments.filter(x=>x.tag===k)
  return `<details class="joyGroup"><summary>${dot(joyColors[k])} ${t}　<b>${group.length}</b><small>　${signedMood(group.reduce((n,x)=>n+joyDelta(x,s.config),0))}</small></summary>${group.map(lineRow).join('')||'<small>这段时间暂时没有记录</small>'}</details>`
 }).join('')
 const month=monthly?`<div class="joyMonth">${week.map(w=>'<small>周'+w+'</small>').join('')}${'<i></i>'.repeat(weekday(a))}${days(a,b).map(day=>{
  const list=bucket.get(day)||[]
  return `<button data-act="pick" data-id="${day}" class="${day===d?'chosenDay':''} ${list.length?'hasJoy':''}" title="${esc(list.map(r=>r.title).join(' · '))}"><b>${+day.slice(-2)}</b><span>${[...new Set(list.map(x=>x.tag))].map(k=>dot(joyColors[k])).join('')}</span>${list.length?'<em>'+list.length+'</em>':''}</button>`
 }).join('')}</div>`:''
 return frame((monthly?'快乐月历 · '+a.slice(0,7):'快乐小结')+'　'+moments.length+' 件',`<div class="${monthly?'joyLayout':''}">${month}<div class="joyDetail"><b>${bucket.size} 天有记录　${signedMood(total)} SAN</b>${legend}</div></div>`,monthly?icon('joyMonth','chevron-left','上个月','-1')+icon('joyMonth','chevron-right','下个月','1'):'')
}
function shiftButtons(){
 const r=running(),mode=r?.shiftMode||(!r?'off':'busy')
 return `<div class="shiftStrip"><div class="shiftButtons">${btn('shift','上班','play',mode==='work'?'on':'','work')}${btn('shift','休息','coffee',mode==='break'?'on':'','break')}${btn('shift','下班','moon','','off')}</div><div class="grow"></div>${btn('say','说一句','sparkles','link chatEntry')+btn('paste','对话整理','message-square-text','link chatEntry')}${view==='month'?'':scaleButtons()}<div class="mobileonly mobileActions">${quickTimer()}${btn('create','','plus','icon primary','','新建记录')}</div></div>`
}
function showLog(){
 formRev=s.rev
 const existing=rows('memo').find(x=>x.day===today()&&x.title==='下班小结')
 const text=shiftLog(s.rows)
 modal('下班啦 · '+today(),`<div class="stack"><p>今天辛苦了。可以在这里补充进展、困难和明天的第一件事。</p>${area('reportText','',text,'style="height:43vh" maxlength="30000"')}${existing?'<small>已有一篇小结，再保存会新增一篇，不会改动原文。</small>':''}<small>保存到私密工作日志，任务状态保持不变。</small></div>`,btn('close','先不保存')+btn('storeLog','存为今日日志','notebook-pen','primary'),'wide')
}
function confetti(x,y){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(let j=0;j<22;j++){
  const el=document.createElement('i'),r=j%2?48:77,angle=j*2*Math.PI/22
  const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r
  el.style.cssText='position:fixed;z-index:2000;pointer-events:none;width:5px;height:7px;border-radius:3px;left:'+x+'px;top:'+y+'px;background:'+['var(--accent)','var(--primary)','#21bc9b','#f25c8f','#f5c545'][j%5]
  document.body.append(el)
  el.animate([{transform:'scale(.4)'},{transform:'translate('+dx+'px,'+dy+'px) rotate(150deg)',opacity:1,offset:.63},{transform:'translate('+dx*1.2+'px,'+(dy+24)+'px) rotate(220deg)',opacity:0}],{duration:600+j*6,easing:'ease-out'}).onfinish=()=>el.remove()
 }
}
function projectHints(form,force=false){
 const f=form.elements
 if(!f.line)return
 const project=f.project.value===f.project.dataset.guess?'':f.project.value
 const plan=editing.kind==='event'&&!f.excludeFocus?.checked&&focusMatch({title:f.title.value,cat:f.cat?.value},s.config.plans)
 const guess=plan&&(!project||project===plan.project)?plan:classify({kind:editing.kind,project,title:f.title.value,private:f.private?.checked},s.rows)
 for(const k of ['project','line'])if(f[k]&&(force||!f[k].value||f[k].dataset.guess===f[k].value)){
  if((!editing.r.id&&!plan&&!f.excludeFocus?.checked)||force)f[k].value=f[k].dataset.guess=guess[k]||''
 }
 const lines=new Set(s.rows.filter(x=>x.line&&(!f.project.value||f.project.value===x.project)).map(x=>x.line))
 for(const p of s.config.plans)if(!f.project.value||p.name===f.project.value)for(const [l] of p.lines)lines.add(l)
 $('#lineList',form).innerHTML=[...lines].map(k=>'<option value="'+esc(k)+'"></option>').join('')
 $('#suggestion',form).textContent=plan?'自动归入 '+[plan.project,plan.line].filter(Boolean).join(' / '):guess.line?'本机建议 · '+guess.line:'可直接填写，或按标题智能归类'
}
function taskBatch(){
 formRev=s.rev
 const options=rows('task').filter(x=>!x.done).map(x=>'<option value="'+x.id+'">'+esc([x.project,x.line,x.title].filter(Boolean).join(' / '))+'</option>').join('')
 modal('批量管理待办',`<div class="stack">${area('batchText','每行一项，单写标题也可以','','placeholder="新书 | 写作 | 完成第一章 | 紧急 | 长期 | 2027-01-08&#10;周末买花"')}<small>大项目 | 小项目 | 标题 | 紧急 / 优先 / 普通 / 可稍后 | 单次 / 长期 | 日期（可选）</small>${btn('batchParse','预览新增','plus','soft')}
 ${options?`<hr><h3>批量修改已有任务</h3><form class="stack" id="bulkForm"><div class="flex">${btn('bulkAll','全部选择','','link','all')+btn('bulkAll','全部取消','','link','none')}</div><div class="batchList">${rows('task').filter(x=>!x.done).map(x=>`<label class="check"><input type="checkbox" name="choice" value="${x.id}">${esc([x.project,x.line,x.title].filter(Boolean).join(' / '))}</label>`).join('')}</div>${duo(field('project','大项目','','text','placeholder="留空保持原值"'),field('line','小项目','','text','placeholder="留空保持原值"'),select('priority','紧急程度','',{'':'保持原值',...priorities}),select('span','任务类型','',{'':'保持原值',...spans}),field('day','统一安排日期','','date'),select('status','状态','',{'':'保持原值',done:'全部完成',active:'进行中'}))}${check('auto','按标题重新推荐小项目（未填小项目时）')}</form>`:''}</div>`,btn('close','关闭')+(options?btn('bulkSave','应用到所选待办','check','primary'):''),'wide')
}
function detailTree(slices,key,total,level=0){
 return groupSlices(slices,key).map(({name,total:m,rows:pieces})=>`<details class="projectTree"><summary><b>${esc(name)}</b><span>${dur(m)}　${(100*m/total).toFixed(1)}%</span><span class="meter"><i style="width:${m*100/total}%"></i></span></summary>
 ${level===2?pieces.map(({r,day,m,start,to})=>`<button class="row" data-act="edit" data-id="${r.id}"><span class="grow">${esc(r.title)}<small>${day} · ${hm(start)} – ${hm(to)}</small></span>${dur(m)}${ic('chevron-right')}</button>`).join(''):detailTree(pieces,level===0?r=>r.project||'未分项目':r=>r.line||'未分小项目',m,level+1)}</details>`).join('')
}
function reviewDetails(a,b){
 const within=x=>x&&x>=a&&x<b
 const completed=rows('task').filter(x=>within(x.done))
 const carry=rows('task').filter(x=>!x.done&&within(x.day))
 const fit=workoutList(s.rows,s.config).filter(r=>within(activeDay(r)))
 const fitMinutes=fit.reduce((sum,r)=>sum+r.minutes,0)
 const activeDays=new Set(fit.map(r=>activeDay(r)))
 const energy=fit.filter(r=>r.energy!=null)
 const weight=energy.reduce((sum,r)=>sum+r.energy,0)
 const habits=s.config.habits.filter(h=>!h.archived).map(h=>{
  const marked=new Set(rows('habit').filter(r=>within(r.day)&&r.habit===h.id).map(r=>r.day))
  if(h.id==='fitness')activeDays.forEach(q=>marked.add(q))
  return `<div class="statline"><div class="flex">${dot(h.color)}<b class="grow">${esc(h.name)}</b><small>${h.cycle==='month'?'每月':'每周'}目标 ${h.target} 次</small><strong>${marked.size} 天</strong></div><span class="meter"><i style="background:${h.color};width:${100*marked.size/len(a,b)}%"></i></span></div>`
 }).join('')
 return `<div class="twocol">${frame('待办回顾',`<details><summary>已完成　${completed.length} 项</summary>${completed.map(lineRow).join('')}</details><details><summary>本期安排、仍未完成　${carry.length} 项</summary>${carry.map(lineRow).join('')}</details>`)}
 ${frame('运动与习惯',`<p>${fit.length} 次训练 · ${dur(fitMinutes)}${energy.length?' · 约 '+weight+' 千卡'+(energy.length===fit.length?'':'（部分）'):''}</p>${habits}`)}</div>
 ${frame('心情与成果',`<div class="flex wrap"><div class="grow">${Object.entries(joys).map(([k,t])=>`<details><summary>${dot(joyColors[k])} ${t} · ${rows('joy').filter(x=>within(x.day)&&x.day+'T'+x.at<=stamp()&&x.tag===k).length} 次　${signedMood(rows('joy').filter(x=>within(x.day)&&x.day+'T'+x.at<=stamp()&&x.tag===k).reduce((n,r)=>n+joyDelta(r,s.config),0))} SAN</summary>${rows('joy').filter(x=>within(x.day)&&x.day+'T'+x.at<=stamp()&&x.tag===k).map(lineRow).join('')}</details>`).join('')}</div></div>`)}`
}
function annivView(){
 const now=today()
 const list=[...rows('count'),...rows('birthday')].map(r=>({r,day:r.kind==='count'?r.day:occasions(r,now,shift(now,365*24))[0]})).sort((a,b)=>(a.day||'z').localeCompare(b.day||'z'))
 return `<div class="flex wrap">${createBtn('birthday','记生日')}${createBtn('count','新建正 / 倒计时','primary')}</div><div class="dateGrid">${list.map(({r,day})=>{return dateCard(r,day,now,dur)}).join('')}</div>${list.length?'':empty('cake','在这里记住生日、纪念日和重要的截止日。')}`
}
function options(){
 const c=s.config
 return `<div class="stack">${frame('外观与主题色',look(san(s.rows,c,today()).value))}
  ${frame('中国节假日与调休',`<p>「休」为国务院办公厅公布的放假日期，「班」为调休补班。普通周末和未公布日期不标记。</p>
  <small>电脑联网时自动检查，中国政府网公布新年度通知后同步至手机。${s.holidayChecked?'上次核对 '+esc(s.holidayChecked):''}</small>
  <div class="flex wrap">${Object.entries(sources()).reverse().map(([year,item])=>'<a class="noticeLink" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer" title="'+esc(item.number)+'">'+year+' 年通知 ↗</a>').join('')}</div>`,phone?'':btn('holidayCheck','检查更新','refresh-cw','outline'))}
  ${frame('日历迁移','<div class="flex wrap">'+btn('calendarBox','导入 Apple 日历','upload','outline')+'</div>')}
  ${frame('时间分类与 SAN 加减分',`<p class="sub">每小时按下方分值加分或扣分，按实际分钟折算。填 0 不计分。</p><div class="stack" id="catRows">${c.categories.map(catInputs).join('')}</div><div class="flex wrap">${btn('addCat','添加分类','plus','link')}<small class="grow">更改后会重新计算历史分数。</small>${btn('saveCats','保存分类','','primary')}</div>`)}
  ${frame('运动与 SAN',`<p>${exerciseExample(c.exercise)}</p><small>每天 ${c.exercise.at} 结算。打卡后重新计算，休息日重置间隔。</small>`,btn('coachRules','设置运动计分','sliders-horizontal','outline'))}
  ${frame('SAN 计分规则',`<form id="sanRules" class="stack"><div class="duo">${Object.entries({start:'每天起始分',food:'每次美食',view:'每次美景',joy:'每次小确幸',win:'每项工作成果',task:'每完成一条待办'}).map(([k,l])=>field(k,l,c.san[k],'number','step="0.1" min="'+(k==='start'?-10000:0)+'" max="10000" required')).join('')}</div><p class="sub">每天从起始分重新计算。时间、快乐、运动和待办都会影响分数，可以低于 0 或超过 100。修改规则也会更新历史分数。</p>${moodGuide()}<div class="flex">${btn('resetSan','填入默认值','rotate-ccw','link')}<div class="grow"></div>${btn('saveSan','保存规则','','primary')}</div></form>`)}
 </div>`
}
function catInputs(c){
 const gain=c.cost<0
 return `<div class="catrow" data-cat="${c.id}">${field('color','',c.color,'color','aria-label="分类颜色"')}${field('name','',c.name,'text','maxlength="22" required aria-label="分类名称"')}
 <label class="sanSign"><select name="direction" aria-label="${esc(c.name||'新分类')}每小时加减分"><option value="gain" ${gain?'selected':''}>加分</option><option value="cost" ${gain?'':'selected'}>扣分</option></select></label>
 ${field('cost','',Math.abs(c.cost),'number','step="0.1" min="0" max="1000" required inputmode="decimal" aria-label="每小时分值"')}<small>分 / 小时</small></div>`
}
function settingsView(){
 if(phone)return mobilePanel(handset,san(s.rows,s.config,today()).value)+options()
 const bar=`<div class="flex wrap">${segment('setting',{general:'外观与计分',sync:'手机与同步',widgets:'桌面组件',ai:'AI 助手',local:'数据与更新'},setting)}</div>`
 if(setting==='general')return bar+options()
 if(!info)return bar+'<small>正在读取设置…</small>'
 if(setting==='widgets')return bar+widgetPanel(info.widgets,san(s.rows,s.config,today()).value,s.rows)
 if(setting==='sync'){
  const w=info.sync
  return bar+frame('连接 iPhone',`<div class="stack"><p>电脑保留全部记录。手机默认保留近 14 天记录、未来的提醒，以及生日与纪念日（含封面），断网可以继续记。两端在同一局域网打开时自动同步，有冲突在手机上逐条选。</p>
  <details><summary>首次安装和添加小组件</summary><p>① 在 iPhone 安装 Scriptable，扫「Safari 安装」码，核对电脑地址和证书。展开安装说明，复制脚本。</p><p>② 打开 Scriptable，点 ＋，粘贴并命名为 TimeGod。切到「iPhone 配对」，用相机扫码，允许本地网络及通知。</p><p>③ 长按主屏幕，添加 Scriptable 组件后编辑并选择 TimeGod。同尺寸也能显示不同内容，在每块组件的 Parameter 分别填 cat（猫神）、days（倒计时）等。</p><p>只用 Safari 也可添加到主屏幕，关闭网页后没有定时通知。使用同一个入口，切换前请先同步。</p></details>
  <p>跨网络时，电脑和手机都要安装并登录 Tailscale，加入同一私网。确认设备列表有两台设备，再重新进入本页，选择电脑的 100. 开头地址。</p>
  ${info.mobile?tag(esc(info.mobile)+' · 已配对 '+info.paired+' 台'):tag('未开放手机访问')}
  ${info.mobileError?'<small class="danger">'+esc(info.mobileError)+'</small>':''}
  ${info.addresses.length?select('address','选择电脑的私网地址',info.mobile,Object.fromEntries(info.addresses.map(a=>[a,a]))):'<small>未发现本机私网 IPv4 地址。请先连接局域网或 Tailscale，再重新进入本页。</small>'}
  <small>开启后只监听所选 IP 的 HTTPS 端口。仅在可信网络允许专用网络防火墙提示，勿做公网映射。首次访问须核实本机证书。</small>
  <div class="flex wrap">${info.addresses.length?btn('pair','Safari 安装','qr-code','outline','web')+btn('pair','iPhone 配对','smartphone','primary','ios')+btn('installer','更新手机脚本','download','outline'):''}${info.mobile||info.paired||info.mobileError?btn('phoneOff','关闭并撤销所有配对','','danger'):''}</div></div>`)
  +frame('手机存储估算',estimates(info.estimate)+'<p>每台手机在自己的「设置与连接」里调整天数，互不影响。</p>')
  +frame('多台电脑 · 加密 WebDAV',`<form id="webdav" class="stack"><p>使用已有的 HTTPS 文件夹。用独立口令加密正式记录及分类，本机密钥不参与。新设备填写同一组信息。请妥善保管口令。</p>
  ${field('url','专用目录地址',w.url,'url','placeholder="https://…/TimeGod/" required')+field('user','用户名',w.user,'text','autocomplete="off" required')+duo(field('password','应用专用密码','','password','required autocomplete="new-password"'),field('pass','独立同步口令（至少 10 位）','','password','required minlength="10" autocomplete="new-password"'))}
  ${check('on','开启自动同步，每两分钟一次',w.on)}<small>${esc(w.message)} ${w.last?new Date(w.last).toLocaleString():''}</small><div class="flex wrap">${btn('davSetup','测试并保存','link','outline')}${w.url?btn('sync','立即双向同步','refresh-cw','primary')+btn('davOff','断开','','danger'):''}</div>${w.conflict?'<div class="flex wrap">'+btn('resolve','保留本机版本','','outline','local')+btn('resolve','保留远端版本','','outline','remote')+'</div>':''}</form>`)
 }
 if(setting==='ai'){
  const m=info.model
  return bar+frame('本机助手与 MCP',`<div class="stack"><p>支持本机 stdio MCP 的会话可按你的指令调用工具。可以读写非私密日志、待办、快乐，控制计时。不会扫描聊天，也不会自动回填旧对话。</p>
  <small>「连接本机助手」会备份用户配置，并只追加 time_god_community。需要重新启动支持本机工具的客户端。也可以只启用接口，在其他助手里粘贴配置。</small>
  <div class="flex wrap">${btn('install','连接本机助手','plug','primary')+btn('mcp',info.mcp?'关闭 MCP 授权':'只启用 MCP','','outline')+btn('copyMcp','复制 JSON','copy','link')+btn('copyToml','复制 TOML','copy','link')}</div>
  <details><summary>测试接入和日常用语</summary><p class="note">先说「用 time_read 查看今天日志，先不写入」。确认能读后，再说「以后我明确记日志、待办和快乐时，同时记到掌控时间的神。比如停、继续、下班，只切换计时，完成任务要我明确说。」</p>${btn('copyPrompt','复制助手指令','copy','link')}</details></div>`,tag(info.mcp?'已允许本机 MCP':'未授权'))
  +frame('本机 HTTP API',`<p>地址 <code>${esc(info.url)}</code></p><p class="sub">为不同客户端分配独立密钥。只在电脑回环接口开放，权限与 MCP 的记录范围一致。</p>
  ${info.api.map(x=>'<div class="row"><span class="grow">'+esc(x.name)+'</span>'+btn('delApi','撤销','','danger',x.id)+'</div>').join('')}
  <div class="flex">${field('client','','','text','placeholder="助手名称"')}${btn('addApi','生成密钥','key-round','outline')}</div>`)
  +frame('可选模型 · 粘贴记录时解析',`<form id="model" class="stack"><p class="sub">仅在点击「用模型整理」或「用模型理解」并确认后，将该次粘贴文本和当前时间发送到指定的 Chat Completions 接口。请先检查文本中的私人信息。密钥由本机 Windows 账户保护。</p>${field('url','接口地址（含版本路径）',m.url,'url','placeholder="https://…/v1" required')+field('model','模型名称',m.model,'text','required')+field('key','API Key','','password','autocomplete="new-password" placeholder="'+(m.key?'已保存，同地址留空可沿用':'本地模型可留空')+'"')}<div class="flex">${btn('model','保存模型','','primary')+btn('noModel','清除','','danger')}</div></form>`)
 }
 return bar+frame('本机数据与备份',`<div class="stack"><p>SQLite · ${s.rows.length} 条正式记录</p><code>${esc(info.data)}</code><p class="sub">本地数据库和 JSON 备份包含原文，请妥善保管。备份不含助手密钥。</p><div class="flex wrap">${btn('backup','立即备份','database-backup','primary')+btn('restore','从备份恢复','history','outline')+btn('undo','撤销上次修改','undo-2','outline')}</div></div>`)
 +frame('版本与自动更新',`<div class="stack"><p>电脑 v${esc(info.version)} · ${info.updates.on?'已开启自动更新':'自动更新已关闭'} · ${info.updates.address?'使用指定的 HTTPS 更新源':'仅检查本机更新文件夹'}</p>
 ${check('updates','自动更新电脑版本',info.updates.on)}
 <small>启动时及每 6 小时检查。验签通过后，下次完全退出托盘并重新打开时安装。关闭并保存也会暂停待安装的版本。</small>
 ${btn('setFeed','填入 GitHub 发布地址','download','link')+field('address','更新包 HTTPS 直链（可选）',info.updates.address,'url')}
 <small>留空只读取程序目录的 Updates/TimeGod-v2.tgu。关闭自动更新后，手动检查仅提示版本，不会安排安装。节假日核对独立进行。</small>
 <div class="flex wrap">${btn('saveUpdate','保存更新设置','check','primary')+btn('update','保存并立即检查','refresh-cw','outline')}</div><small>${esc(info.updates.message||'')}</small></div>`)
 +frame('iPhone 脚本更新',`<div class="stack"><p>TimeGod 1.3.6 起，电脑升级后在手机清单顶部点「一键更新」。也可点「版本与更新」手动检查。</p>
 <small>首次启用或恢复时，请先同步，再用 iPhone 相机扫码。若 iCloud 云盘的 Scriptable 文件夹已有 TimeGod.js，下载并替换原文件。本机脚本按页面提示替换一次，无需重新配对。</small>
 <div>${info.mobile?btn('installer','更新手机脚本','qr-code','primary'):btn('setting','前往手机与同步','smartphone','outline','sync')}</div>
 <small>手机更新会核对发布签名并保留一份旧版备份。桌面两块小号的 Parameter 仍分别填 cat（猫神）和 days（倒计时）。</small></div>`)
}
function editor(r,idx=null){
 if(r?.training)return sportEditor(r)
 if(r?.id==='fitness')return pickSection('fitness')
 const kind=r.kind
 formRev=idx===null?s.rev:reviewRev
 editing={r,idx,kind}
 const html=inputs(kind,r,s.config,section==='calendar'||section==='logs'||section==='san'?d:today(),[...new Set([...s.config.plans.map(p=>p.name),...s.rows.map(x=>x.project).filter(Boolean)])])
 modal((idx!==null?'修改预览 · ':r.id?'编辑':'')+titles[kind],'<form class="stack" id="entry" autocomplete="off">'+html+'</form>',
 (r.id?btn('delete','删除','trash-2','danger'):'')+'<div class="grow"></div>'+btn('close','取消')+btn('submit',idx!==null?'更新预览':kind==='timer'?'开始计时':'保存','','primary'),'',idx!==null?overlay:sheet)
 const form=$('#entry')
 if(['birthday','count'].includes(kind))coverEditor(form,{...r,kind},msg)
 if(kind==='joy')setupFeeling(form,r,s.rows)
 if(form.elements.line){
  projectHints(form)
  form.addEventListener('input',e=>{if(['title','project','cat','excludeFocus'].includes(e.target.name))projectHints(form)})
 }
 editing.initial=valueOf(form,r,kind)
 form.onsubmit=e=>{e.preventDefault();$('[data-act=submit]',idx===null?sheet:overlay)?.click()}
 if(!mobile()&&!r.id&&idx===null)$('input[name=title]',form)?.focus()
}
// Use the values actually shown when the form opened (including defaults) as the baseline.
const editLabels={cover:'纪念日封面',birthYear:'出生年份',title:'标题',note:'详细记录',project:'大项目',line:'小项目',cat:'分类',day:'日期',at:'时间',start:'开始',end:'结束',allDay:'全天',running:'计时中',private:'私密',excludeFocus:'不计入专注',win:'工作成果',priority:'紧急程度',span:'任务类型',active:'进行中',done:'完成日期',remind:'提醒',lead:'提前分钟数',lunar:'使用农历',month:'月',num:'日',leap:'闰月',tag:'类型',deduct:'扣除 SAN',mult:'倍数',training:'运动详情'}
function editDisplay(k,v,config){
 if(k==='cover')return coverName(v)
 if(v==null||v===''||k==='done'&&!v)return '未设置'
 if(typeof v==='boolean')return v?'是':'否'
 if(k==='cat')return config.categories.find(c=>c.id===v)?.name||v
 if(k==='training')return [v.kg!=null?v.kg+' kg':'未填体重',v.met+' MET'].join(' · ')
 if(['start','end'].includes(k))return v.replace('T',' ')
 return ({priority:priorities,span:spans,tag:joys})[k]?.[v]??String(v)
}
const equalField=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function compareEdit(edit,latest,live){
 const {initial,draft}=edit
 const next=live?{...live}:{...draft}
 if(!live){
  for(const k of ['id','source','updated','importRef','focusId','focusLink','focusMs','taskId','shiftMode'])delete next[k]
 }
 const fields=[]
 for(const [key,label] of Object.entries(editLabels)){
  if(key==='day'&&draft.kind==='event')continue
  const changed=!equalField(draft[key],initial[key])
  if(changed)next[key]=draft[key]
  const current=editDisplay(key,live?.[key],latest.config),proposed=editDisplay(key,next[key],latest.config)
  if(live?current===proposed&&equalField(live[key],edit.r[key]):!['title','day','start','end','note'].includes(key)||!draft[key])continue
  fields.push(`<div class="compareField"><small>${label}</small><div>${live?esc(current):'已删除'}</div><div>${esc(proposed)}</div></div>`)
 }
 edit.conflict={next,rev:latest.rev}
 const summary=live?'另一端已更新这条记录。只会提交你改动的字段，其余内容沿用最新版本。':'另一端已删除这条记录。你可以保留删除结果，或把当前输入另存为新记录。'
 modal(live?'同一条记录有修改':'记录已删除',`<div class="stack"><p>${summary}</p><div class="compareEdits"><b>电脑已保存</b><b>提交后</b>${fields.join('')}</div></div>`,
  btn('close','返回编辑')+btn('useLatest',live?'用最新版本':'保留删除')+btn('applyEdits',live?'保存我的修改':'另存为新记录','','primary'),'',overlay)
}
async function saveEdited(item,revision=formRev,retry=true){
 const edit=editing
 if(!edit.conflict)edit.draft=item
 // Retrying an identical save after a lost response must not create a second record.
 const payload=JSON.stringify([revision,item])
 if(edit.request?.payload!==payload)edit.request={payload,id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')}
 const extra={requestId:edit.request.id}
 let text='已保存'
 if(edit.kind==='workout'){
  const day=activeDay(item)
  extra.remove=rows('rest').filter(x=>x.day===day).map(x=>x.id)
  text=fitness([...s.rows.filter(x=>x.id!==item.id),item],s.config,day).message
 }
 try{
  await save([item],extra,text,revision)
  return true
 }catch(err){
  if(err.status!==409||edit!==editing)throw err
  const latest=await api('state')
  if(edit!==editing)return false
  const live=latest.rows.find(x=>x.id===edit.r.id)
  if(edit.r.id&&(edit.conflict||!equalField(live,edit.r))){
   compareEdit(edit,latest,live)
   return false
  }
  if(!retry)throw err
  formRev=latest.rev
  return saveEdited(item,formRev,false)
 }
}
async function submit(){
 const form=$('#entry')
 if(form.photoBusy)throw Error('正在处理封面，请稍等。')
 if(!phone&&['birthday','count'].includes(editing.kind)&&s.version==='1.3.3')throw Error('请从电脑托盘完全退出并重新打开程序，启用纪念日封面。')
 if(!form.reportValidity())return
 const {r,idx,kind}=editing,x=valueOf(form,r,kind)
 if(kind==='timer'&&x.start>stamp())throw Error('不能从未来开始计时')
 if(idx!==null){if(kind==='habit'){x.habit=s.config.habits.find(h=>h.name===x.title)?.id||'';x.newHabit=!x.habit}review[idx]=x;overlay.close();editing=null;showReview();return}
 if(kind==='timer'){
  await api('timer',{rev:formRev,op:'start',data:x,at:x.start});return after('计时已开始')
 }
 if(kind==='event'&&!x.running&&x.end<=x.start)throw Error('请检查结束日期。跨午夜时选择次日。')
 if(!await saveEdited(x))return
 if(x.kind==='task'&&x.done&&!r.done)confetti(innerWidth/2,innerHeight/3)
}
function create(){
 const opts=[['event','calendar-plus','日历事件','补记一段时间'],['timer','timer','开始计时','记录现在的工作'],['task','list-todo','待办与提醒','安排任务和截止时间'],['memo','notebook-pen','详细日志','写下过程和想法'],['joy','smile','心情与成果','美食、美景、小确幸或糟心事'],['workout','dumbbell','记录运动','类型、时长与活动热量'],['birthday','cake','生日','公历或农历'],['count','hourglass','重要日','正计数或倒计时']]
 modal('新建记录','<div class="duo choices">'+opts.map(([k,i,t,n])=>btn('new','<span>'+t+'<small>'+n+'</small></span>',i,'',k)).join('')+'</div>',btn('paste','对话整理','inbox','link')+btn('habitEdit','自定义习惯','sprout','link'))
}
function openReview(items,from,skipped=[]){
 if(!items.length)throw Error('未识别到可新增的明确记录。请核对日期、打卡状态或选择是否读取助手回复。')
 origin=from;review=structuredClone(items);review.sort((x,y)=>x.kind.localeCompare(y.kind));indices=new Set(review.map((_,i)=>i));skipText=skipped.join('\n');reviewScroll=0;reviewRev=s.rev
 showReview()
}
function showReview(){
 const lines=review.map((r,i)=>`<div class="row flex"><input type="checkbox" class="pickRow" data-idx="${i}" aria-label="选择记录" ${indices.has(i)?'checked':''}>${r.cat?dot(cat(r.cat).color):ic(r.kind==='memo'?'notebook-pen':r.remind?'bell':'list-todo')}<button class="textbtn grow" data-act="editDraft" data-id="${i}">${esc(r.title)}<small>${esc([r.newHabit?'将创建习惯':titles[r.kind]||'习惯打卡',r.day||'未排期',desc(r),r.project,r.line,r.kind==='habit'?r.note:'',r.remind?(r.at?'提醒'+(r.lead?' · 提前 '+dur(r.lead):''):'提醒暂按 09:00'):''].filter(Boolean).join(' · '))}</small></button>${icon('editDraft','pencil','编辑候选',i)}</div>`).join('')
 modal('核对记录 · '+esc(origin),`<div class="note">勾选需要的记录，点标题修改。可确认部分，未选项不会写入。</div>${skipText?'<details><summary>未自动识别的原文（不写入）</summary><p class="notetext">'+esc(skipText)+'</p></details>':''}<div class="flex wrap">${[...new Set(review.map(r=>r.kind))].map(k=>tag((titles[k]||'习惯')+' '+review.filter(r=>r.kind===k).length)).join('')}</div><div class="flex wrap">${btn('choose','全选','','link','all')+btn('choose','全不选','','link','none')+btn('choose','只选时段','','link','event')+btn('choose','只选待办','','link','task')+btn('choose','只选习惯','','link','habit')}</div>${lines}`,
 '<span class="grow sub" id="ncheck">已选 '+indices.size+' / '+review.length+'</span>'+btn('close','取消')+btn('import','确认入库','check','primary'),'wide')
 $('.modalbody',sheet).scrollTop=reviewScroll
}
function editRow(i){reviewScroll=$('.modalbody',sheet).scrollTop;editor(review[i],i)}
function sayBox(){
 const sample='上午九点到十点半写方案，明天下午三点提醒我交稿，健身了三十分钟，还吃到了好吃的面包。'
 modal('说一句',`<div class="stack"><p class="sub">像平时说话一样输入，时间、待办和小事可以一起写。</p>
 ${area('pasteText','','','id="sayText" maxlength="12000" placeholder="例：'+sample+'" style="height:126px"')}
 <div class="flex wrap">${btn('useExample','试试例句','sparkles','link')}<small class="grow">Ctrl + Enter 生成预览</small></div>
 ${field('anchor','以这一天为「今天」',today(),'date','required')}<small>本机理解常见表达。没说起止的活动不填进日历，无法判断的描述留作日志候选。请核对日期、提醒和分类。</small></div>`,
 btn('paste','粘贴对话','message-square-text','link')+'<div class="grow"></div>'+(!phone?btn('ai','用模型理解','','link'):'')+btn('localParse','本机预览','check','primary'))
 const input=$('#sayText')
 input.dataset.example=sample
 input.focus()
 input.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();$('[data-act=localParse]',sheet).click()}}
}
function pasted(){
 modal('对话整理',`<div class="stack"><p class="sub">粘贴整段聊天、语音转写或随手记。本机先按日期、角色和明确的动作整理，自动合并完全相同的记录。建议逐条核对改口和取消事项。</p>${area('pasteText','','','style="height:31vh" maxlength="300000" placeholder="我：上午 9 点到 10 点整理文档&#10;今天健身了 30 分钟&#10;待办：给花浇水&#10;美景：窗外的晚霞"')}${field('anchor','对话里「今天」是哪天',today(),'date')}${check('includeBot','本机解析也读助手回复（可能包含未执行的建议）')}<small>原始聊天只留在当前输入框。可选模型会在再次确认后收到整段文字。</small></div>`,(!phone?btn('ai','用模型整理','sparkles','link'):'')+btn('localParse','本机整理并预览','inbox','primary'),'wide')
}
function reminderCenter(){
 const a=alerts(s.rows),upcoming=[]
 for(const r of s.rows.filter(r=>r.remind&&!r.done))for(const q of occasions(r,today(),shift(today(),730))){
  const when=plus(q+'T'+(r.kind==='event'&&!r.allDay?r.start.slice(11):r.at||'09:00'),-r.lead)
  if(when>stamp())upcoming.push({r,when})
 }
 const line=(r,when)=>`<button class="row" data-act="edit" data-id="${r.id}">${ic('bell')}<span class="grow">${esc(r.title)}<small>${when.replace('T',' ')}</small></span></button>`
 modal('提醒中心','<h3>今天已到时间</h3>'+(a.map(x=>line(byId(x.id),x.when)).join('')||'<p class="sub">暂无到期提醒</p>')+'<br><h3>接下来</h3>'+(upcoming.sort((x,y)=>x.when.localeCompare(y.when)).slice(0,24).map(x=>line(x.r,x.when)).join('')||'<p class="sub">暂无提醒</p>'),btn('offline','脱敏提醒 .ics','download','outline')+createBtn('task','新建待办'))
}
const named=(n,p=document)=>$('[name="'+n+'"]',p)
const values=id=>Object.fromEntries(new FormData($('#'+id)))
function copy(text){
 if(!navigator.clipboard)return modal('复制内容','<textarea readonly>'+esc(text)+'</textarea>')
 navigator.clipboard.writeText(text).then(()=>msg('已复制'),()=>modal('复制内容','<textarea readonly>'+esc(text)+'</textarea>'))
}
async function settings(tab){
 dismiss();section='settings';setting=tab;info=phone?null:await api('info');render()
}
async function pickSection(id){
 dismiss();closeMenu()
 if(id==='settings')return settings('general')
 if(id==='focus'&&section!=='focus'){d=mini=today();focusTab='timer'}
 if(id==='san'||id==='fitness'||id==='habits')d=mini=today()
 section=id;render()
}
function closeMenu(){document.body.classList.remove('menuopen')}
function timerBox(){
 const r=running()
 if(!r)return editor({kind:'timer'})
 modal('正在计时','<div class="stack"><h2>'+esc(r.title)+'</h2><p>'+r.start.replace('T',' ')+' 开始 · '+dur(Math.max(0,diff(stamp(),r.start)))+'</p>'+field('stopAt','结束时间（可回填）',stamp(),'datetime-local')+check('achievement','结束时记录工作成果')+'<small>暂停或结束计时都不改变待办状态。用日志旁的「继续」可重新开始。</small></div>',btn('edit','编辑','pencil','link',r.id)+btn('pause','暂停','pause','outline')+btn('stop','结束','square','primary'))
}
function showSearch(){
 modal('搜索记录',field('search','','','search','placeholder="标题、项目、备注或日期"')+'<div id="searchList"></div>','','wide')
 const input=named('search')
 input.focus()
 input.oninput=()=>{
  const q=input.value.toLowerCase().trim()
  const found=s.rows.filter(r=>!['habit','rest','review'].includes(r.kind)&&[r.title,r.note,r.project,r.day].join(' ').toLowerCase().includes(q))
  $('#searchList').innerHTML=q?found.slice(0,80).map(lineRow).join('')||empty('search','没有找到相关记录'):''
 }
}
function handleHabit(id){
 const x=s.config.habits.find(o=>o.id===id)
 modal('自定义习惯',habitEditor(x),btn('close','取消')+btn('habitSave','保存','','primary',id))
}
async function dispatch(a,id='',el){
 if(['focusTab','focusDay','focusStatsDay','focusBucket','focusMode','rangeFocus','editPlan','savePlan','dropPlan','plusPlan','pickPlan','autoFocus','focusUp','focusStart','focusOp'].includes(a))return handleFocus(a,id)
 if(a==='weekIndex')return weekIndex(id||d)
 if(a==='weekJump'||a==='dayJump'){dismiss();logMode=a==='weekJump'?'week':'day';d=mini=id;return render()}
 if(a==='logMode'){logMode=id;return render()}
 if(a==='logCat'){logCats=logCats.includes(id)?logCats.filter(x=>x!==id):[...logCats,id];localStorage.setItem('logCats',logCats.join(','));return render(true)}
 if(a==='logDay'){logMode='day';d=mini=id;return render()}
 if(a==='addMemo')return editor({kind:'memo',day:id,private:true})
 if(a==='openDays'){const dd=$$('details',el.closest('section')),open=dd.some(x=>!x.open);dd.forEach(x=>x.open=open);el.textContent=open?'全部收起':'全部展开';return}
 if(a==='oneDoc')return logDownload(id)
 if(a==='logFile'){
  const x=logOutput()
  if(!x)throw Error('请选择有效日期')
  downloadLog(x.file+'.'+id,id==='docx'?workDocument(x.p):new Blob(['\ufeff',logText(x.p)],{type:'text/plain;charset=utf-8'}))
  return
 }
 if(a==='palette'||a==='resetLook'){palette(a==='palette'?id:'');if(a==='resetLook'){localStorage.setItem('theme','light');theme()}return render(true)}
 if(a==='joyMonth'){d=mini=moveMonth(d,+id);return render(true)}
 if(a==='holidayCheck'){
  try{
   const status=await api('holidayCheck')
   Object.assign(s,status);render(true)
   msg('已核对中国政府网，当前已有 '+Math.max(...Object.keys(sources()))+' 年安排。')
  }catch{msg('暂未取得完整的官方通知，已保留上次核对的日期。')}
  return
 }
 if(a==='calendarBox')return calendarBox(modal)
 if(a==='calendarRead')return previewFiles(s,modal)
 if(a==='calendarPage'||a==='calendarAll')return showFiles(modal,a,id)
 if(a==='calendarSave')return saveFiles(save)
 if(a==='fitnessDay'){section='fitness';d=mini=id;return render()}
 if(a==='workout'||a==='new'&&id==='workout')return sportEditor()
 if(a==='sportSave'){
  if(!$('#sportForm').reportValidity())return
  const r=workoutData(values('sportForm'),editing.r),day=activeDay(r)
  if(section==='fitness')d=mini=day
  return saveEdited(r)
 }
 if(a==='rest'){
  const rest=rows('rest').find(r=>r.day===d)
  return rest?save([],{remove:[rest.id]},'已取消休息日'):save([{kind:'rest',day:d}],{},'今天安心休息吧。')
 }
 if(a==='coachRules'){
  formRev=s.rev;modal('猫神 · 运动与 SAN',coachForm(s.config.exercise),btn('close','取消')+btn('coachSave','保存','','primary'))
  $('#coachForm').oninput=()=>{
   const {cost,step,bonus,cutoff}=values('coachForm'),input=named('at',$('#coachForm'))
   $('#customCutoff').hidden=input.disabled=cutoff==='end';input.required=!input.disabled
   if($('#coachForm').checkValidity())$('#exerciseExample').textContent=exerciseExample({cost:+cost,step:+step,bonus:+bonus})
  }
  return
 }
 if(a==='coachSave'){
  if(!$('#coachForm').reportValidity())return
  const config=structuredClone(s.config),v=values('coachForm')
  config.exercise={...config.exercise,at:v.cutoff==='end'?'24:00':v.at,kg:v.kg?+v.kg:null,notify:!!v.notify,days:+v.days,cost:+v.cost,step:+v.step,bonus:+v.bonus}
  return save([],{config},'已更新运动计分和提醒',formRev)
 }
 if(a==='shift'){
  const r=running()
  if(r?.shiftMode===id)return timerBox()
  const perform=async()=>{
   const {items,remove}=changeShift(r,id)
   if(items.length||remove.length)await save(items,{remove},id==='work'?'已开始工作':id==='break'?'休息一下吧':'下班啦')
   if(id==='off')showLog()
  }
  if(r&&!r.shiftMode)return ask('结束当前计时？','将先结束「'+r.title+'」的计时。待办不会自动完成。',perform)
  return perform()
 }
 if(a==='storeLog'){
  const note=named('reportText').value
  return save([{kind:'memo',day:today(),title:'下班小结',note,private:true}],{},'今日日志已保存',formRev)
 }
 if(a==='guess')return projectHints(el.closest('form'),true)
 if(a==='batch')return taskBatch()
 if(a==='batchParse')return openReview(planBatch(named('batchText').value,s.rows),'批量新增')
 if(a==='bulkAll'){for(const c of $$('#bulkForm [name=choice]'))c.checked=id==='all';return}
 if(a==='bulkSave'){
  const form=$('#bulkForm')
  if(!form.reportValidity())return
  const x=values('bulkForm'),selected=new FormData(form).getAll('choice')
  if(!selected.length)throw Error('请先勾选任务')
  const changes=selected.map(id=>{
   const r={...byId(id)}
   for(const k of ['project','line','priority','span','day'])if(x[k])r[k]=x[k]
   if(x.auto&&!x.line)r.line=classify({...r,line:''},s.rows.filter(z=>z.id!==id)).line||r.line
   if(x.status==='done')r.done=today()
   if(x.status==='active')r.active=true
   return r
  })
  await save(changes,{},'已更新 '+changes.length+' 项待办',formRev)
  if(x.status==='done')confetti(innerWidth/2,innerHeight/3)
  return
 }

 if(a==='close'){
  if(overlay.open){overlay.close();overlay.innerHTML='';if(editing?.idx!=null)editing=null;else if(editing)delete editing.conflict;return}
  dismiss();cal?.unselect();return
 }
 if(a==='menu'){document.body.classList.toggle('menuopen');return}
 if(a==='nav')return pickSection(id)
 if(a==='date'||a==='pick'){d=mini=id;if(a==='date')section='calendar';closeMenu();return render()}
 if(a==='mini'){mini=moveMonth(mini,+id);return side()}
 if(a==='today'){d=mini=today();return render(section==='calendar')}
 if(a==='view'){view=id;return render()}
 if(a==='sanPoint')return inspectSanPoint(el)
 if(a==='sanDetails'){d=mini=id;section='san';return render()}
 if(a==='reviewDate'){
  if(id.includes('|'))return inspectSlot(id)
  d=mini=id;period=period==='year'?'month':'day';return render()
 }
 if(a==='inspectSlot')return inspectSlot(id)
 if(a==='reviewCat'){
  const data=projectSummary(s.rows,s.config.plans,...range(d,period))
  const pieces=data.slices.filter(x=>x.r.cat===id)
  return modal(esc(cat(id).name)+' · '+dur(data.cats[id]),detailTree(pieces,r=>r.project||'未分项目',data.cats[id],1),btn('close','关闭'),'wide')
 }
 if(a==='period'){period=id;return render()}
 if(a==='railMove')return railMove(+id)
 if(a==='step'){
  if(section==='calendar'&&view!=='month')return moveWindow(+id)
  const v=section==='calendar'?view:section==='review'?period:section==='logs'?logMode:section==='focus'?(focusTab==='stats'?focusMode:'week'):section==='habits'?'month':'day'
  d=mini=['day','week'].includes(v)?shift(d,+id*(v==='day'?1:7)):moveMonth(d,+id*(v==='year'?12:1))
  return render()
 }
 if(a==='hourStep')return changeHours(visibleHours+Number(id))
 if(a==='fullDay')return changeHours(visibleHours===24?Number(localStorage.getItem('previousHours'))||10:24)
 if(a==='filter'){hidden.has(id)?hidden.delete(id):hidden.add(id);return render(true)}
 if(a==='taskMove')return taskMenu(el)
 if(a==='taskPosition')return el.moveTask()
 if(a==='taskLayout'){if(sheet.open)dismiss();taskLayout=id;return render()}
 if(a==='taskReset'){
  const config={...s.config}
  delete config.taskOrder;delete config.taskFlat
  taskLayout=''
  return save([],{config},'已恢复按优先级和日期排序')
 }
 if(a==='taskFilter'){filter=id;return render()}
 if(a==='say')return sayBox()
 if(a==='useExample'){const input=$('#sayText');if(input.value.trim())input.value+='\n';input.value+=input.dataset.example;input.focus();return}
 if(a==='paste')return pasted()
 if(a==='localParse'||a==='ai'){
  const raw=named('pasteText').value,anchor=named('anchor').value
  if(!raw.trim())throw Error('请粘贴需要解析的记录')
  if(!validDay(anchor))throw Error('请检查默认日期')
  if(a==='ai'){
   const model=(await api('info')).model
   if(!model.url)throw Error('请先到设置与连接 → AI 助手配置模型，或使用本机整理')
   return ask('发给已配置的模型？','本次共 '+raw.length+' 字，将分段发送到 '+new URL(model.url).host+'，同时发送参考日期和字段说明。请检查隐私。',async()=>{
    const all=[],parts=raw.match(/[\s\S]{1,17000}(?:\n|$)|[\s\S]{1,17000}/g)
    el.disabled=true
    try{
     for(const [i,text] of parts.entries()){
      el.textContent='整理 '+(i+1)+' / '+parts.length
      all.push(...await api('ai',{text,anchor}))
      if(!el.isConnected)return
     }
     const res=prepareChat(all,s);openReview(res.items,'模型整理',res.extra)
    }finally{el.disabled=false;el.textContent='用模型整理'}
   })
  }
  const spoken=!!$('#sayText')
  const res=extractChat(raw,anchor,s,!!named('includeBot')?.checked,spoken)
  return openReview(res.items,spoken?'自然语言':'本机整理',res.extra)
 }
 if(a==='editDraft')return editRow(+id)
 if(a==='choose'){indices=new Set(review.map((r,i)=>id==='all'||id===r.kind?i:-1).filter(i=>i>=0));return showReview()}
 if(a==='import'){
  const items=structuredClone(review.filter((_,i)=>indices.has(i)))
  if(!items.length)throw Error('请勾选要导入的记录')
  const config=bindHabits(items,s)
  const request={items,rev:reviewRev,dedupe:true,...(config?{config}:{})}
  const x=await api('save',request)
  return after('已保存 '+x.ids.length+' 条 · 跳过重复 '+x.skipped+' 条')
 }
 if(a==='create'){closeMenu();return create()}
 if(a==='new'&&id==='timer'&&running())return ask('切换计时？','新的计时开始时，将在同一时刻结束上一段。',()=>editor({kind:id}))
 if(a==='new')return editor({kind:id})
 if(a==='joyTag')return editor({kind:'joy',tag:id})
 if(a==='edit')return id==='fitness'?dispatch('fitnessDay',d):editor(byId(id))
 if(a==='submit')return submit()
 if(a==='useLatest')return after('已保留最新记录',false)
 if(a==='applyEdits'){
  const {next,rev}=editing.conflict
  return saveEdited(next,rev)
 }
 if(a==='delete'){
  const item=editing.r
  return ask('删除这条记录？',item.title||'将移除所选记录。',()=>save([],{remove:[item.id]},'已删除',formRev))
 }
 if(a==='undo'){
  await api('save',{undo:true,rev:s.rev})

  return after('已撤销',false)
 }
 if(a==='timerInfo')return timerBox()
 if(a==='pause'||a==='stop'){
  await api('timer',{rev:s.rev,op:a,at:named('stopAt').value,data:{win:named('achievement').checked}})
  return after(a==='pause'?'已暂停，可从日志继续':'已结束计时')
 }
 if(a==='resume'||a==='startTask'){
  const x=byId(id)
  if(a==='startTask')return editor({kind:'timer',title:x.title,project:x.project,line:x.line,private:x.private,taskId:id})
  await api('timer',{rev:s.rev,op:'resume',data:{id}})
  return after('已继续，新时段开始计时')
 }
 if(a==='done'){
  const r=byId(id)
  const rect=el.getBoundingClientRect()
   await save([{...r,done:r.done?'':today()}],{},r.done?'已重新打开':'已完成待办')
   if(!r.done)confetti(rect.x+rect.width/2,rect.y+rect.height/2)
   return
 }
 if(a==='reviewNote'){
  const day=range(d,period)[0]
  return editor(rows('review').find(x=>x.day===day&&x.view===period)||{kind:'review',day,view:period})
 }
 if(a==='alarms')return reminderCenter()
 if(a==='offline'){
  const data=reminderCalendar(s.rows)
  if(!data.count)throw Error('三年内暂无即将触发的提醒')
  return ask('保存 '+data.count+' 条提醒？','导出下一次日期、时间与通用类型，不含原文。导入系统日历后请核对闹钟。后续改动不会自动更新此文件。',()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([data.text],{type:'text/calendar;charset=utf-8'}));a.download='掌控时间的神-脱敏提醒.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3500)
  })
 }
 if(a==='search')return showSearch()
 if(a==='copyReview'&&period!=='week'){
  const [l,h]=range(d,period),stats=projectSummary(s.rows,s.config.plans,l,h)
  return copy(narrative(stats,l,h)+'\n'+stats.projects.map(([p,m])=>p+' '+dur(m)).join('\n')+'\n'+(rows('review').find(x=>x.day===l&&x.view===period)?.note||''))
 }
 if(a==='habitEdit')return handleHabit(id)
 if(a==='habitSave'){
  const f=$('#habitForm')
  if(!f.reportValidity())return
  const x=values('habitForm'),config=structuredClone(s.config)
  const h={id:id||'h'+Math.random().toString(36).slice(2),name:x.name,target:+x.target,cycle:x.cycle,color:x.color,archived:!!x.archived}
  if(id)config.habits=config.habits.map(o=>o.id===id?h:o)
  else config.habits.push(h)
  return save([],{config})
 }
 if(a==='tick'){
  const [habit,day]=id.split('|'),hit=rows('habit').find(o=>o.habit===habit&&o.day===day)
  if(habit==='fitness'&&s.rows.some(r=>isWorkout(r)&&activeDay(r)===day))return dispatch('fitnessDay',day)
   const item={kind:'habit',habit,day},f=fitness([...s.rows,item],s.config,day)
   return hit?save([],{remove:[hit.id]},'已取消打卡'):save([item],{remove:habit==='fitness'?rows('rest').filter(r=>r.day===day).map(x=>x.id):[]},habit==='fitness'?f.message:'又坚持了一天，猫神给你盖章！')
 }
 if(a==='setting')return settings(id)
 if(a==='theme'){localStorage.setItem('theme',id);theme();return render(true)}
 if(a==='rules'||a==='colors'){await settings('general');if(a==='rules')$('#sanRules').scrollIntoView({block:'center'});return}
 if(a==='addCat')return $('#catRows').insertAdjacentHTML('beforeend',catInputs({id:'c'+Math.random().toString(36).slice(2),color:'#4275dd',cost:0,name:''}))
 if(a==='saveCats'){
  const config=structuredClone(s.config)
  if($$('#catRows input').some(el=>!el.reportValidity()))return
  config.categories=$$('.catrow').map(o=>({
   id:o.dataset.cat,color:named('color',o).value,name:named('name',o).value,
   cost:named('cost',o).valueAsNumber*(named('direction',o).value==='gain'?-1:1)||0
  }))
  return save([],{config})
 }
 if(a==='resetSan'){for(const el of $$('#sanRules input'))el.value=defaults.san[el.name];return}
 if(a==='saveSan'){
  if(!$('#sanRules').reportValidity())return
  const config=structuredClone(s.config)
  for(const el of $$('#sanRules input'))config.san[el.name]=el.valueAsNumber
  return save([],{config})
 }
 if(a==='retryPhone')return start()
 if(a==='copyIOS'){
  const source=fetch('/TimeGod.js',{cache:'no-store'}).then(r=>{
   if(!r.ok)throw Error('未找到 iPhone 安装脚本')
   return r.text()
  })
  if(window.ClipboardItem&&navigator.clipboard?.write){
   try{
    const data=source.then(t=>new Blob([t],{type:'text/plain'}))
    await navigator.clipboard.write([new ClipboardItem({'text/plain':data})])
    return msg('已复制。已有 TimeGod 请全选替换原脚本，新安装点 ＋ 后粘贴。')
   }catch{}
  }
  return copy(await source)
 }
 if(a==='syncNow')return phonePoll(true)
 if(a==='showConflict')return promptConflict()
 if(a==='conflictPick'){
  await handset.resolve(conflictShown,id)
  dismiss();s=handset.view();render(true)
  if(handset.cache.conflicts.length)return promptConflict()
  return phonePoll(true)
 }
 if(a==='savePhone'||a==='measure'){
  const f=$('#phoneSettings')
  if(!f.reportValidity())return
  const days=+named('days',f).value
  if(a==='measure'){
   let list=handset.cache.estimates
   if(!list.some(x=>x.days===days))list=await handset.request('estimate',{days})
   $('#estimate').innerHTML=estimates(list,days)
   return
  }
  const prefs={days,auto:named('auto',f).checked,banners:named('banners',f).checked,widgets:handset.native?widgetValues(f,false):handset.cache.prefs.widgets}
  await handset.setPrefs(prefs)
  s=handset.view();render(true);msg('手机设置已保存')
  if(prefs.auto)setTimeout(poll,120)
  return
 }
 if(a==='widgetStudio'){
  const device=phone?handset.native?'native':'web':'pc'
  if(!phone)info=await api('info')
  if(!phone&&info.version==='1.3.3')throw Error('请从托盘退出并重新打开程序，启用独立组件。')
  return openStudio({device,rows:s.rows,config:s.config,recordId:id,widgets:phone?handset.cache.prefs.widgets:info.widgets,
   send:packet=>api('widgetOffer',packet),
   apply:async(packet,theme,add)=>{
    if(phone){
     const prefs=handset.cache.prefs
     await handset.setPrefs({...prefs,widgets:mergeWidget(prefs.widgets,packet)})
     s=handset.view()
    }else{
     const current=(await api('info')).widgets
     const next=mergeWidget(current,packet)
     info.widgets=await api('widgets',{...next,theme,enabled:desktopSlots(current,packet.size,packet.mode,add)})
     if(info.widgets.error)throw Error(info.widgets.error)
    }
    render(true)
    return phone?handset.cache.prefs.widgets:info.widgets
   }})
 }
 if(a==='desktopWidgets'){
  if(!$('#widgetSettings').reportValidity())return
  info.widgets=await api('widgets',{...widgetValues($('#widgetSettings'),true),reset:id==='reset'})
  render(true);msg(info.widgets.error||'桌面设置已应用');return
 }
 if(a==='rePair')return modal('重新配对',field('code','电脑新生成的配对码','','text','inputmode="numeric" maxlength="8"'),btn('connect','连接这台电脑','','primary'))
 if(a==='logout'){
  if(handset.dirty)throw Error('请先同步手机里的修改，再解除配对。')
  return ask('解除配对？','清理本机手机副本和提醒，电脑记录保留。',async()=>{
   try{await api('logout')}catch(e){if(e.status!==401)throw e}
   await handset.clear();storage.removeItem('access');key='';gate()
  })
 }
 if(a==='installer'){
  const {url,certHash}=await api('installer',{address:setting==='local'?info.mobile:named('address').value})
  modal('更新手机脚本',`<div class="stack"><div class="qr"></div><p>首次启用时用 iPhone 相机扫码。已有 iCloud 脚本可直接替换原文件，本机脚本请按页面提示操作。以后在手机清单里点「一键更新」。</p><code>${esc(url)}</code><small>此码只打开脚本更新页，无需输入配对码。</small><details><summary>电脑证书 SHA-256</summary><code>${esc(certHash)}</code></details></div>`,btn('paired','完成','','primary'))
  const qr=qrcode(0,'M');qr.addData(url);qr.make();$('.qr').innerHTML=qr.createSvgTag(6,24)
  return
 }
 if(a==='pair'||a==='qrMode'){
  // Safari pairing and the Scriptable ticket are both single-use.
  // Switching after a long installation must issue a new ticket.
  const qrOffer=await api('pair',{address:named('address').value})
  clearInterval(qrTimer)
  const ios=id==='ios'||id==='landing'
  const fallback=ios?btn('qrMode',id==='landing'?'改用直接扫码':'相机无法识别？改用网页中转','','link',id==='landing'?'ios':'landing'):''
  modal('扫码安装与同步',pairContent(qrOffer,ios),fallback+btn('qrMode','换新码','refresh-cw','outline',id)+btn('paired','完成','','primary'))
  const url=id==='landing'?qrOffer.url+'#ios='+new URL(qrOffer.ios).searchParams.get('ticket'):ios?qrOffer.ios:qrOffer.url+'#sync'
  const qr=qrcode(0,'M');qr.addData(url);qr.make();$('.qr').innerHTML=qr.createSvgTag(6,24)
  const deadline=Date.now()+300000
  const countdown=()=>{
   const el=$('#pairTime')
   if(!el||!sheet.open){clearInterval(qrTimer);return}
   const left=Math.max(0,Math.ceil((deadline-Date.now())/1000))
   el.textContent=left?'限用一次 · 最长剩余 '+pad(Math.floor(left/60))+':'+pad(left%60):'已过期，请点「换新码」'
   if(!left){clearInterval(qrTimer);$('.qr').replaceChildren();if($('center h1',sheet))$('center h1',sheet).textContent='已过期'}
  }
  qrTimer=setInterval(countdown,1000);countdown()
  return
 }
 if(a==='paired')return settings('sync')
 if(a==='phoneOff'){await api('phoneOff');return settings('sync')}
 if(a==='backup'){const r=await api('backup');return msg('已保存至 data/backups/'+r.file)}
 if(a==='restore'){
  const f=document.createElement('input');f.type='file';f.accept='.json'
  f.onchange=async()=>{try{
   const snapshot=JSON.parse(await f.files[0].text())
   if(!Array.isArray(snapshot.rows))throw Error('不是有效备份')
   ask('用备份替换当前记录？','将恢复 '+snapshot.rows.length+' 条记录及配置。恢复前自动备份当前数据库。',async()=>{await api('restore',{snapshot,rev:s.rev});await after('已恢复')})
  }catch(e){error(e)}}
  return f.click()
 }
 if(a==='davSetup'||a==='sync'||a==='davOff'||a==='resolve'){
  if(a==='davSetup'&&!$('#webdav').reportValidity())return
  const run=async()=>{
   let result
   try{result=await api('sync',a==='davSetup'?{setup:true,...values('webdav')}:a==='davOff'?{disable:true}:a==='resolve'?{resolve:id,rev:s.rev}:{})}
   finally{s=await api('state');await settings('sync')}
   msg(result)
  }
  if(a==='resolve')return ask('确认版本选择','将按选定方向替换冲突版本，并备份被替换的记录。',run)
  return run()
 }
 if(a==='model'||a==='noModel'){
  if(a==='model'&&!$('#model').reportValidity())return
  await api('model',a==='model'?values('model'):{clear:true});await settings('ai');return msg('连接设置已保存')
 }
 if(a==='install')return ask('接入本机助手？','备份用户目录 .codex/config.toml，追加 time_god_community 并允许本地助手访问非私密日志、待办和快乐。不会修改原有连接。',async()=>{await api('install');await settings('ai');msg('已配置，请重启支持本机工具的客户端')})
 if(a==='mcp'){await api('mcp',{on:!info.mcp});return settings('ai')}
 if(a==='copyMcp')return copy(JSON.stringify({mcpServers:{time_god_community:{command:info.exe,args:['--no-warnings',info.bridge]}}},null,2))
 if(a==='copyToml')return copy('[mcp_servers.time_god_community]\ncommand = '+JSON.stringify(info.exe)+'\nargs = ["--no-warnings", '+JSON.stringify(info.bridge)+']')
 if(a==='copyPrompt')return copy('我明确要求记录日志、待办、提醒、快乐或计时的时候，请同步到掌控时间的神。先使用 time_read 核对版本，再用 time_write 或 time_timer 写入，报告回执。时间按北京时间。停、继续、下班只切换计时，未明确完成的待办保持原状。模糊内容先预览核对。')
 if(a==='addApi'){
  const r=await api('apiAdd',{name:named('client').value})
  await settings('ai')
  return modal('保存密钥','<p>只显示这一次，请妥善保存。</p><code>'+esc(r.secret)+'</code>',btn('keyCopy','复制密钥','copy','primary'))
 }
 if(a==='keyCopy')return copy($('code',sheet).textContent)
 if(a==='delApi'){await api('apiDel',{id});return settings('ai')}
 if(a==='setFeed'){named('address').value='https://github.com/BioPeach/TimeGod/releases/latest/download/TimeGod-v2.tgu';return}
 if(a==='update'||a==='saveUpdate'){
  if(info.version==='1.3.3')throw Error('请先完全退出电脑托盘再重开程序，启用新版本更新设置。')
  const message=await api('update',{address:named('address').value,on:named('updates').checked,saveOnly:a==='saveUpdate'});await settings('local');return msg(message)
 }
 if(a==='connect'){
  const val=await api('pair',{code:named('code').value.trim()})
  if(handset.cache.server&&val.server!==handset.cache.server)throw Error('这不是原来配对的电脑，无法合并。')
  key=val.key;storage.setItem('access',key);dismiss()
  if(s)return phonePoll(true)
  await start()
 }
}
document.addEventListener('click',async ev=>{
 const target=ev.target.closest('[data-act]')
 if(!target||working)return
 ev.preventDefault()
 working=true
 try{await dispatch(target.dataset.act,target.dataset.id,target)}
 catch(e){error(e)}
 finally{working=false}
})
document.addEventListener('input',e=>{
 if(e.target.name==='duration'&&e.target.closest('.timerHero')){
  focusMinutes=Number(e.target.value)||0
  const v=focusMinutes>0&&focusMinutes<=1440?focusMinutes:0
  $('.focusClock',body).textContent=focusClock({parts:[],live:null,target:v*60000})
  $('.customTime button',body).innerHTML=ic('play')+(v?'开始倒计时':'开始专注')
 }
})
document.addEventListener('change',e=>{
 if(e.target.name==='focusChoice'){focusChoice=e.target.value;return render(true)}
 if(e.target.matches('.pickRow')){
  const i=+e.target.dataset.idx
  e.target.checked?indices.add(i):indices.delete(i)
  $('#ncheck').textContent='已选 '+indices.size+' / '+review.length
 }
})
document.addEventListener('keydown',e=>{
 if(taskDrag){if(e.key==='Escape')finishTaskDrag();return}
 if(e.key==='Escape'){closeMenu();cal?.unselect()}
 if(sheet.open||overlay.open||!s||e.target.matches('input,textarea,select'))return
 if(e.key==='q'&&!e.ctrlKey&&!e.metaKey)dispatch('say')
 if(e.key==='n'&&!e.ctrlKey&&!e.metaKey)create()
 if(e.key==='k'&&(e.ctrlKey||e.metaKey)){e.preventDefault();showSearch()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')if(['calendar','review','logs'].includes(section))dispatch('step',e.key==='ArrowLeft'?'-1':'1')
})
for(const dlg of [sheet,overlay]){
 dlg.addEventListener('cancel',e=>{e.preventDefault();dispatch('close')})
 dlg.addEventListener('click',e=>{if(e.target===dlg&&e.target.getBoundingClientRect().left>e.clientX)dispatch('close')})
}
$('#shade').onclick=closeMenu
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})
const windowDays=()=>view==='week'?[shift(d,-6),shift(d,1)]:range(d,view)
let visibleHours=phone||mobile()?Math.min(24,Math.max(2,+localStorage.getItem('visibleHours')||10)):24,fitObserver,scrollAnchor=8,fitTick=0,dragging=null,suppressClick=false
const timeScroll=()=>$('.fc-timegrid-body')?.closest('.fc-scroller')
function getTop(){
 const box=timeScroll()
 return box&&box.scrollHeight?box.scrollTop*24/box.scrollHeight:scrollAnchor
}
function scaleButtons(){
 return `<div class="scaleBox" title="缩放时间轴，Ctrl + 滚轮"><button data-act="hourStep" data-id="1" aria-label="缩小时间轴" ${visibleHours===24?'disabled':''}>${ic('minus')}</button><select aria-label="显示多少小时" id="visibleHours">${Array.from({length:23},(_,i)=>`<option value="${i+2}" ${i+2===visibleHours?'selected':''}>${i+2} 小时</option>`).join('')}</select><button data-act="hourStep" data-id="-1" aria-label="放大时间轴" ${visibleHours===2?'disabled':''}>${ic('plus')}</button>${btn('fullDay',visibleHours===24?'还原':'全天','','', '',visibleHours===24?'还原刻度':'显示全部 24 小时')}</div>`
}
function changeHours(n,ratio=.5){
 if(!cal||view==='month')return
 n=Math.min(24,Math.max(2,Math.round(n)))
 if(n===visibleHours)return
 const top=getTop()
 if(n===24){
  localStorage.setItem('previousHours',visibleHours)
  localStorage.setItem('previousTop',String(top))
 }
 scrollAnchor=Math.max(0,Math.min(24-n,top+(visibleHours-n)*ratio))
 if(visibleHours===24&&ratio===.5&&n===+localStorage.getItem('previousHours'))scrollAnchor=+localStorage.getItem('previousTop')||0
 visibleHours=n;localStorage.setItem('visibleHours',n)
 render(false,scrollAnchor)
}
function fitTimeGrid(top,passes){
 const grid=$('#cal'),box=timeScroll(),instance=cal
 if(!box||!grid||!cal)return
 let previous=top,lastHeight=0,frame
 const apply=()=>{
  if(instance!==cal||!box.isConnected||!box.clientHeight)return
  const h=box.clientHeight
  if(lastHeight===h)return
  if(lastHeight)previous=getTop()
  lastHeight=h
  // FullCalendar measures the rows during mount. Size them before mounting
  // so its selection geometry, time labels and event positions always agree.
  if(Math.abs(h-gridHeight)>1&&passes<4){
   gridHeight=h
   fitObserver?.disconnect()
   cancelAnimationFrame(fitTick);cancelAnimationFrame(frame)
   titleObserver.disconnect();instance.destroy();cal=null
   calendar(previous,passes+1)
   return
  }
  passes=0
  box.scrollTop=visibleHours===24?0:previous*box.scrollHeight/24
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
   if(instance===cal&&box.isConnected)box.scrollTop=visibleHours===24?0:previous*box.scrollHeight/24
  })
 }
 fitObserver=new ResizeObserver(()=>{cancelAnimationFrame(fitTick);fitTick=requestAnimationFrame(apply)})
 fitObserver.observe(box)
 apply()
}

// This control lives outside of the calendar's DOM so capture survives all-day row resizes.
const rail=$('#dateRail')
let railAnchor,railMode,railHeld=false,railFrame=0,railTarget
rail.innerHTML=`<output for="dateSlider"></output>${icon('railMove','chevron-left','向前快移','-1')}<input id="dateSlider" type="range" aria-label="左右滑动日期" title="拖动浏览日期，方向键微调，Page Up / Down 快移" step="1">${icon('railMove','chevron-right','向后快移','1')}`
const slider=$('#dateSlider')
const railOffset=q=>view==='month'?(+q.slice(0,4)- +railAnchor.slice(0,4))*12+(+q.slice(5,7)- +railAnchor.slice(5,7)):len(railAnchor,q)
function railSync(reset=false){
 const limit=view==='month'?12:mobile()?21:42
 if(reset||railMode!==view||!railAnchor||Math.abs(railOffset(d))>limit){railAnchor=d;railMode=view}
 if(!railHeld){slider.min=-limit;slider.max=limit;slider.value=railOffset(d)}
 const text=view==='month'?d.slice(0,7):view==='day'?d:short(shift(d,-6))+' – '+short(d)
 $('output',rail).textContent=text
 slider.setAttribute('aria-valuetext',view==='week'?shift(d,-6)+' 至 '+d:text)
}
function railPreview(){
 railFrame=0
 const q=railTarget
 if(!cal||!q||d===q||section!=='calendar'||railMode!==view)return
 d=mini=q
 const top=getTop()
 cal.gotoDate(view==='week'?shift(d,-6):d)
 const box=timeScroll()
 if(box)box.scrollTop=top*box.scrollHeight/24
 $('h1',topbar).textContent=d.slice(0,4)+'年'+ +d.slice(5,7)+'月'
 const miniNode=$('.mini',sidebar)
 if(miniNode&&!mobile())miniNode.outerHTML=miniCalendar()
 railSync()
}
function railEnd(){
 if(!railHeld&&!railFrame)return
 if(railFrame){cancelAnimationFrame(railFrame);railPreview()}
 railHeld=false
 if(section==='calendar'&&cal){
  railSync(Math.abs(+slider.value)>=+slider.max*.88)
  side()
 }
}
function railMove(n){
 d=mini=view==='month'?moveMonth(d,n*3):shift(d,n*7)
 render(true)
}
slider.addEventListener('pointerdown',()=>{railHeld=true})
slider.addEventListener('input',()=>{
 railTarget=view==='month'?moveMonth(railAnchor,+slider.value):shift(railAnchor,+slider.value)
 if(!railFrame)railFrame=requestAnimationFrame(railPreview)
})
slider.addEventListener('keydown',e=>{
 if(['PageUp','PageDown'].includes(e.key)){e.preventDefault();railMove(e.key==='PageUp'?-1:1);slider.focus()}
})
for(const evt of ['pointerup','pointercancel','blur','change'])slider.addEventListener(evt,railEnd)
window.addEventListener('blur',railEnd)
window.addEventListener('pointerup',railEnd)

function moveWindow(delta){
 if(!delta||!cal)return
 d=mini=shift(d,delta)
 render(true)
}
document.addEventListener('change',e=>{if(e.target.id==='visibleHours')changeHours(+e.target.value)})
let wheelTotal=0,wheelLast=0
body.addEventListener('wheel',e=>{
 if(!cal||view==='month'||!e.target.closest('#cal'))return
 if(e.ctrlKey||e.metaKey){
  e.preventDefault()
  const box=timeScroll()
  if(box)changeHours(visibleHours+Math.sign(e.deltaY),Math.min(1,Math.max(0,(e.clientY-box.getBoundingClientRect().top)/box.clientHeight)))
 }else if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.2||e.shiftKey){
  e.preventDefault()
  if(performance.now()-wheelLast>220)wheelTotal=0
  wheelLast=performance.now()
  wheelTotal+=e.deltaX||e.deltaY
  if(Math.abs(wheelTotal)>=70){const jump=Math.max(-14,Math.min(14,Math.trunc(wheelTotal/70)));wheelTotal%=70;moveWindow(jump)}
 }
},{passive:false})
let selectOrigin=null
function dragDate(p,source){
 // Ignore the compatibility mouse event a long press sends to the drag mirror.
 if(source==='mouse'&&selectOrigin?.touchEvent&&(p.sourceCapabilities?.firesTouchEvents||p.target.closest('.fc-event-mirror')))return
 selectOrigin={x:p.clientX,y:p.clientY,touchEvent:source==='touch'&&!!p.target.closest('.fc-event'),moved:false}
 if(!cal||!p.target.closest('#cal')||p.target.closest('.fc-event,button,a.fc-more-link')||sheet.open)return
 if(view==='month'&&source==='mouse')return
 const grid=$('#cal')
 dragging={x:p.clientX,y:p.clientY,t:performance.now(),source,grid,active:false,header:!!p.target.closest('.fc-col-header'),delta:0}
}
function dateMove(p,e){
 if(!dragging)return
 const g=dragging,dx=p.clientX-g.x,dy=p.clientY-g.y
 if(!g.active){
  if(!g.header&&(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)||g.source==='touch'&&performance.now()-g.t>325)){dragging=null;return}
  if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)*1.35)return
  g.active=true
  g.grid.classList.add('datePan')
  cal?.unselect()
 }
 if(e.cancelable)e.preventDefault()
 const cell=$('.fc-timegrid-col[data-date]')?.getBoundingClientRect().width||125
 g.delta=Math.sign(-dx)*Math.min(14,Math.max(1,Math.round(Math.abs(dx)/Math.min(190,Math.max(45,cell)))))
 g.grid.style.setProperty('--pan',Math.sign(dx)*Math.min(Math.abs(dx)*.64,130)+'px')
 g.grid.dataset.offset=(g.delta<0?'往前 ':'往后 ')+Math.abs(g.delta)+' 天'
}
function dateEnd(cancel=false){
 const g=dragging;dragging=null
 if(!g?.active)return
 g.grid.classList.remove('datePan')
 suppressClick=true;setTimeout(()=>suppressClick=false,160)
 if(!cancel){
  if(view==='month')dispatch('step',String(Math.sign(g.delta)))
  else moveWindow(g.delta)
 }
}
body.addEventListener('mousedown',e=>{if(!e.button)dragDate(e,'mouse')},true)
window.addEventListener('mousemove',e=>{if(dragging?.source==='mouse')dateMove(e,e)},true)
window.addEventListener('mouseup',()=>{if(dragging?.source==='mouse')dateEnd()},true)
body.addEventListener('touchstart',e=>{if(e.touches.length===1)dragDate(e.touches[0],'touch');else dateEnd(true)},{passive:true,capture:true})
body.addEventListener('touchmove',e=>{
 if(e.touches.length!==1)return
 const p=e.touches[0]
 if(selectOrigin?.touchEvent&&Math.hypot(p.clientX-selectOrigin.x,p.clientY-selectOrigin.y)>=4)selectOrigin.moved=true
 if(dragging?.source==='touch')dateMove(p,e)
},{passive:false,capture:true})
body.addEventListener('touchend',()=>{if(dragging?.source==='touch')dateEnd()},{passive:true,capture:true})
body.addEventListener('touchcancel',()=>dateEnd(true),{passive:true})
window.addEventListener('blur',()=>dateEnd(true))
body.addEventListener('click',e=>{if(suppressClick&&e.target.closest('#cal')){e.preventDefault();e.stopPropagation()}},true)
setInterval(()=>{
 if(!s?.focus||document.hidden)return
 const f=s.focus,now=nowMs()
 for(const el of $$('[data-clock]'))el.textContent=focusClock(f,now)
 const label=$('#focusLabel')
 if(label&&f.follow){
  const live=f.live!=null&&currentBlock(s.rows,stamp(now),s.config.plans)
  label.textContent=[(live?.rule||f).project,(live?.rule||f).line].filter(Boolean).join(' / ')
 }
 const {due}=focusTime(f,now)
 if(due&&now>=due&&!working)poll()
},1000)
start().catch(e=>{gate();error(e)})
