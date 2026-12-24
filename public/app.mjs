import {theme,palette,look,habitGrid,habitEditor,coach,fitnessPage,workoutForm,estimate,workoutData,coachForm} from './life.mjs'
import {fitness,activeDay,kcal} from './fitness.mjs'
import {classify,priorities,spans,changeShift,shiftLog,groupSlices} from './projects.mjs'
import {calendarBox,previewFiles,saveFiles,showFiles,releaseFiles} from './transfer.mjs'
import {planBatch,extractChat,prepareChat,bindHabits} from './conversation.mjs'
import {today,stamp,shift,short,monday,weekday,pad,hm,len,mday,days,week,range,moveMonth,plus,diff,spanEvent,summary,san,joys,occasions,alerts,defaults,dur,validDay,reminderCalendar} from './core.mjs'
import {$,$$,esc,ic,btn,icon,dot,check,field,select,segment,duo,area,titles,inputs,valueOf,parse} from './forms.mjs'
import {plots} from './charts.mjs'
const sheet=$('#sheet'),overlay=$('#overlay'),sidebar=$('#sidebar'),topbar=$('#top'),body=$('#body')
const mobile=()=>matchMedia('(max-width:760px)').matches
const phone=location.protocol==='https:'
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
const nav=[['calendar','calendar-days','日历'],['logs','notebook-pen','工作日志'],['tasks','list-todo','待办与提醒'],['review','chart-pie','时间总结'],['san','smile','快乐与 SAN'],['habits','sprout','习惯打卡'],['fitness','dumbbell','运动打卡'],['anniv','cake','生日与纪念日'],['settings','settings','设置与连接']]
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
 const response=await fetch('/'+op,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth},body:JSON.stringify(data)})
 const val=await response.json()
 if(!response.ok){
  if(response.status===401&&op!=='pair'){key='';storage.removeItem('access');gate()}
  throw Error(val.error||'操作未完成')
 }
 return val
}
function gate(){
 sheet.close();overlay.close();clearInterval(timerId);s=null;sidebar.innerHTML=topbar.innerHTML=$('#bottom').innerHTML=''
 sidebar.hidden=true
 body.innerHTML=`<div class="gate stack"><img width="62" src="/icon.png"><h2>掌控时间的神</h2>${phone?'<p>电脑端打开「设置与连接 → 手机同步」，输入 5 分钟内有效的配对码。</p>'+field('code','配对码','','text','inputmode="numeric" maxlength="8" autocomplete="off"')+btn('connect','连接这台电脑','smartphone','primary'):'<p>请从应用图标或系统托盘重新打开本地窗口。</p>'}</div>`
}
async function start(){
 const ticket=new URLSearchParams(location.hash.slice(1)).get('desk')
 if(ticket){history.replaceState(null,'','/');key=(await api('desktop',{},ticket)).key}
 if(!key)return gate()
 storage.setItem('access',key)
 s=await api('state');sidebar.hidden=false
 
 render()
 clearInterval(timerId)
 timerId=setInterval(poll,4800)
}
async function poll(){
 if(!key||document.hidden||!s)return
 try{
  const a=await api('poll')
  if(disconnected){msg('已重新连接');disconnected=false}
  if(a.version!==s.version&&!sheet.open&&!overlay.open)return location.reload()
  if(sheet.open||overlay.open||working||dragging||$('.fc-event-dragging'))return
  if(s.rev!==a.rev||s.now!==a.now){
   const refresh=s.rev!==a.rev
   if(refresh){s=await api('state');}
   else s.now=a.now
   if(refresh||section!=='settings'&&!$('input:focus,textarea:focus,select:focus'))render(true)
  }
 }catch{if(!disconnected&&key){msg('未连接到电脑，请检查网络和托盘服务');disconnected=true}}
}
async function after(text,undo=true){
 s=await api('state');dismiss();render(true);msg(text,undo)
}
async function save(items,extra={},text='已保存',rv=s.rev){
 const res=await api('save',{rev:rv,items,...extra})
 await after(text+(res.skipped?' · 跳过重复 '+res.skipped+' 条':''));return res
}
function dismiss(){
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
function miniCalendar(){
 const a=monday(mini.slice(0,7)+'-01'),[lo,hi]=windowDays(),marks=new Set(s.rows.map(r=>r.day))
 const count=len(a,moveMonth(mini.slice(0,7)+'-01',1))>35?42:35
 return `<div class="mini"><div class="flex"><strong class="grow">${mini.slice(0,4)} 年 ${+mini.slice(5,7)} 月</strong>${icon('mini','chevron-left','上个月','-1')}${icon('mini','chevron-right','下个月','1')}</div><div class="mgrid">${week.map(x=>'<span>'+x+'</span>').join('')}${days(a,shift(a,count)).map(q=>btn('date',+q.slice(8),'',[q===d?'on':'',q===today()?'now':'',q>=lo&&q<hi?'sel':'',q.slice(0,7)!==mini.slice(0,7)?'dim':'',marks.has(q)?'has':''].join(' '),q,q)).join('')}</div></div>`
}
function side(){
 const data=san(s.rows,s.config,today()),nt=rows('task').filter(r=>!r.done).length
 const item=([id,i,t])=>btn('nav','<span>'+t+'</span>'+(id==='tasks'&&nt?'<b class="badge">'+nt+'</b>':''),i,'sideitem '+(id===section?'active':''),id)
 sidebar.innerHTML=`<div class="brand"><img src="/icon.png" alt="">掌控时间的神</div>${btn('create','新建记录 <kbd>N</kbd>','plus','primary create')}${miniCalendar()}${nav.slice(0,4).map(item).join('')}<div class="navlabel">我的生活</div>${nav.slice(4,-1).map(item).join('')}<div class="grow"></div><button class="sancard" data-act="nav" data-id="san"><span class="face">${ic('smile')}</span><span><small>今日 SAN</small><strong>${data.value}</strong> <span class="sub">/ ${data.ceiling}</span><span class="meter"><i style="width:${100*data.value/data.ceiling}%"></i></span></span></button>${item(nav.at(-1))}`
 $('#bottom').innerHTML=[...nav.slice(0,3),nav[3],['menu','menu','更多']].map(([id,i,t])=>btn(id==='menu'?'menu':'nav',t,i,id===section?'active':'',id)).join('')
}
const navArrows=()=>`<div class="navarrows">${icon('step','chevron-left','上一段','-1')+btn('today','今天','','outline')+icon('step','chevron-right','下一段','1')}</div>`
let coachDay=''
function render(keep=false,top=null){
 if(!s)return
 const scroll=$('.scroll')?.scrollTop||0,calY=getTop()
 fitObserver?.disconnect();fitObserver=null;cancelAnimationFrame(fitTick)
 if(cal){cal.destroy();cal=null}
 side()
 const f=fitness(s.rows,s.config,today())
 if(f.overdue&&f.rules.notify&&coachDay!==today()){
  coachDay=today()
  const bubble=document.createElement('button')
  bubble.dataset.act='nav';bubble.dataset.id='fitness';bubble.className='coachPop'
  bubble.innerHTML='<img src="/icon.png" width="52" alt="猫神"><span>'+esc(f.message)+'</span>'
  document.body.append(bubble);bubble.onclick=()=>bubble.remove();setTimeout(()=>bubble.remove(),16000)
 }
 const cr=section==='calendar'
 const title=cr?`${d.slice(0,4)}年${+d.slice(5,7)}月`:nav.find(o=>o[0]===section)[2]
 topbar.innerHTML=`<button data-act="menu" class="mobileonly icon">${ic('menu')}</button><h1>${title}</h1>${cr?navArrows():''}<div class="grow"></div>${cr?segment('view',{day:'日',week:'七天',month:'月'},view):''}<div class="flex righthead">${icon('search','search','搜索日志与待办')}${btn('alarms',(alerts(s.rows).length?'<i class="dot"></i>':''),'bell','icon bell','','提醒中心')}${btn('create','新建','plus','primary')}</div>`
 if(cr)calendar(top??(keep?calY:null))
 else{
  const pages={logs:logsView,tasks:tasksView,review:reviewView,san:sanView,habits:habitsView,fitness:fitnessView,anniv:annivView,settings:settingsView}
  body.innerHTML='<div class="scroll"><div class="container stack '+section+'Page">'+pages[section]()+'</div></div>'
  if(keep)$('.scroll').scrollTop=scroll
 }
}
function lunar(d){
 const x=Solar.fromYmd(...d.split('-').map(Number)).getLunar()
 return x.getDay()===1?x.getMonthInChinese()+'月':x.getDayInChinese()
}
const fdate=date=>date.toISOString().slice(0,10)
const daytitle=(date,isMonth)=>`<div class="dayhead ${date===today()?'isnow':''}"><span>${isMonth?'':'<strong>'+ +date.slice(8)+'</strong>'}周${week[weekday(date)]}</span>${isMonth?'':'<small>'+lunar(date)+'</small>'}</div>`
const quickTimer=()=>running()?btn('timerInfo',esc(running().title.slice(0,12))+' · '+dur(Math.max(0,diff(stamp(),running().start))),'pause','timer'):btn('new','开始计时','play','timer','timer')
let gridHeight=0
function calendar(y,passes=0){
 const month=view==='month'
 body.innerHTML=`${shiftButtons()}<div class="catbar">${categories().map(c=>btn('filter',dot(c.color)+esc(c.name),'','filter '+(hidden.has(c.id)?'off':''),c.id)).join('')}${icon('colors','sliders-horizontal','编辑分类与颜色')}<div class="grow"></div>${quickTimer()}</div><div id="cal"></div>`
 $('#cal').classList.toggle('compact',visibleHours>=16)
 if(view==='week')$('#cal').classList.add('rolling')
 if(!month&&gridHeight){
  const unit=(gridHeight-2.1)/visibleHours
  const zone=$('#cal')
  zone.classList.toggle('dense',unit<29)
  zone.classList.toggle('tinySlots',unit<16)
  zone.style.setProperty('--tickHeight',Math.max(1,Math.floor(unit*(visibleHours>=16?1:.5)*64)/64)+'px')
 }
 const mode={day:'timeGridDay',week:'timeGridRolling',month:'dayGridMonth'}[view]
 const events=[],data=s.rows
 const [a,b]=windowDays()
 for(const r of data){
  if(r.kind==='event'&&!hidden.has(r.cat)){
   const end=r.running&&stamp()<=r.start?plus(r.start,1):spanEvent(r)
   const c=cat(r.cat)
   events.push({id:r.id,start:r.start,end,title:r.title,allDay:r.allDay,editable:!r.running&&!r.allDay,extendedProps:{r,c:c.color,tiny:diff(end,r.start)<43}})
  }else if(['birthday','count','task','joy'].includes(r.kind)&&!r.done){
   for(const day of occasions(r,shift(a,-7),shift(b,8))){
    // Tasks are deadlines, never work time.
    const timed=r.kind==='task'&&r.at
    const start=timed?day+'T'+r.at:day
    events.push({id:r.id,start,end:timed?plus(start,20):undefined,title:(r.kind==='birthday'?'生日 · ':r.kind==='task'?'待办 · ':r.kind==='joy'?'快乐 · ':'')+r.title,allDay:!timed,editable:false,extendedProps:{r,c:r.kind==='task'?'#F4933B':'#E76D94',tiny:true}})
   }
  }
 }
 cal=new FullCalendar.Calendar($('#cal'),{
  timeZone:'UTC',now:()=>new Date(stamp()+'Z'),initialDate:view==='week'?shift(d,-6):d,views:{timeGridRolling:{type:'timeGrid',duration:{days:7},dateIncrement:{days:1},dateAlignment:'day'}},initialView:mode,firstDay:1,headerToolbar:false,locale:'zh-cn',height:'100%',handleWindowResize:true,events,
  slotDuration:visibleHours>=16?'01:00:00':'00:30:00',slotLabelInterval:visibleHours>=16?'02:00:00':'01:00:00',snapDuration:'00:05:00',slotLabelContent:x=>pad(x.date.getUTCHours())+':00',scrollTime:'00:00:00',allDayText:'全天',nowIndicator:true,
  selectable:true,selectMirror:true,selectMinDistance:4,editable:true,eventResizableFromStart:true,slotEventOverlap:false,dayMaxEvents:3,moreLinkText:n=>'另 '+n+' 条',eventMinHeight:visibleHours>=16?6:17,
  longPressDelay:340,selectLongPressDelay:340,eventLongPressDelay:340,
  dayHeaderContent:x=>({html:daytitle(fdate(x.date),month)}),
  dayCellContent:x=>({html:month?x.date.getUTCDate()+'<small>'+lunar(fdate(x.date))+'</small>':''}),
  eventDidMount:x=>{x.el.style.setProperty('--c',x.event.extendedProps.c||'#7552df');x.el.title=x.event.title},
  eventClassNames:x=>x.event.extendedProps.tiny?['sm']:[],
  eventContent:x=>{
   const r=x.event.extendedProps.r
   if(!r)return {html:esc(x.timeText)}
   const time=r.kind==='event'&&!r.allDay?desc(r):''
   return {html:`<div class="ev"><b>${r.running?'● ':''}${esc(x.event.title)}</b>${time&&!month?'<time>'+time+'</time>':''}</div>`}
  },
  eventClick:x=>{const id=x.event.id;editor(byId(id))},
  dateClick:x=>{
   if(suppressClick||dragging?.active)return
   if(month){d=mini=fdate(x.date);view='day';render();return}
   const start=x.date.toISOString().slice(0,16)
   editor({kind:'event',start,end:plus(start,x.allDay?1440:60),allDay:x.allDay})
  },
  select:x=>{if(suppressClick||dragging?.active)return;const start=x.start.toISOString().slice(0,16),end=x.end.toISOString().slice(0,16);editor({kind:'event',start,end,allDay:x.allDay&&!month})},
  eventChange:async x=>{
   const ev=x.event,r=byId(ev.id)
   try{await save([{...r,start:ev.start.toISOString().slice(0,16),end:ev.end.toISOString().slice(0,16),allDay:ev.allDay}],{},'时间已调整')}
   catch(e){x.revert();error(e)}
  }
 })
 cal.render()
 if(!month)fitTimeGrid(y??Math.min(7.75,24-visibleHours),passes)
 for(const node of $$('.dayhead'))node.onclick=()=>{const q=node.closest('[data-date]')?.dataset.date;if(q){view='day';d=mini=q;render()}}
}
function dateBar(v='day'){
 const [a,b]=range(d,v)
 const label=v==='day'?d+'  周'+week[weekday(d)]:v==='year'?d.slice(0,4)+' 年':v==='month'?d.slice(0,7):a+' 至 '+short(shift(b,-1))
 return `<div class="flex wrap datebar"><h3>${label}</h3>${navArrows()}</div>`
}
const createBtn=(k,title,cls='soft')=>btn('new',title||titles[k],'plus',cls,k)
function lineRow(r){
 const sub=[r.day,desc(r),r.project,r.line].filter(Boolean).join(' · ')
 return `<button class="row record" data-act="edit" data-id="${r.id}">${r.cat?dot(cat(r.cat).color):ic(({task:'list-todo',memo:'notebook-pen',joy:'smile',count:'flag',birthday:'cake'})[r.kind]||'calendar-days')}<span class="grow"><b>${esc(r.title)}</b><small>${esc(sub)}</small>${r.note?'<span class="notetext">'+esc(r.note)+'</span>':''}</span>${r.private?ic('lock-keyhole'):''}${ic('chevron-right')}</button>`
}
function logsView(){
 const data=s.rows.filter(r=>r.kind==='event'&&r.start<shift(d,1)+'T00:00'&&spanEvent(r)>d+'T00:00'||r.kind==='memo'&&r.day===d).sort((a,b)=>(a.start||'').localeCompare(b.start||''))
 const stats=summary(s.rows,d,shift(d,1))
 return `<div class="flex wrap">${dateBar()}<div class="grow"></div>${quickTimer()}${createBtn('memo','写日志')}${btn('paste','粘贴记录','inbox','outline')}</div>
 ${frame('当天记录 · '+dur(stats.total),data.length?data.map(r=>`<div class="flex logline">${lineRow(r)}${r.kind==='event'&&!running()&&!r.allDay&&!r.training&&r.end<=stamp()?btn('resume','继续','play','link',r.id):''}</div>`).join(''):empty('notebook-pen','这天还没有日志。可补录一段时间，或只写下想法。',createBtn('event','补录时段')),btn('copyDay','复制日志','copy','link'))}
 ${stats.projects.length?frame('按项目汇总',projectBars(stats)):''}`
}
function taskRow(r){
 const late=!r.done&&r.day&&r.day<today()
 return `<div class="row flex">${icon('done',r.done?'circle-check':'circle',r.done?'重新打开':'标记完成',r.id)}<button class="grow textbtn ${r.done?'struck':''}" data-act="edit" data-id="${r.id}"><i class="priority ${r.priority||'normal'}">${priorities[r.priority||'normal']}</i>${esc(r.title)}<small class="${late?'danger':''}">${esc([spans[r.span||'single'],r.done?'完成于 '+r.done:r.day||'未排期',r.at,r.remind?'已设提醒':'',r.active&&!r.done?'进行中':''].filter(Boolean).join(' · '))}</small></button>${!r.done?(running()?.taskId===r.id?btn('timerInfo','计时中','pause','link'):icon('startTask','play','按这条任务计时',r.id)):''}${icon('edit','pencil','编辑',r.id)}</div>`
}
function tasksView(){
 const all=rows('task').sort((x,y)=>Object.keys(priorities).indexOf(x.priority||'normal')-Object.keys(priorities).indexOf(y.priority||'normal')||(x.day||'9999').localeCompare(y.day||'9999')||(x.at||'').localeCompare(y.at||''))
 const data=all.filter(r=>filter==='done'?r.done:!r.done&&(filter==='open'||filter==='due'&&r.day&&r.day<=today()||filter==='alarm'&&r.remind))
 const projects=[...new Set(data.map(x=>x.project))]
 return `<div class="flex wrap">${segment('taskFilter',{open:'未完成 '+all.filter(r=>!r.done).length,due:'今天及逾期',alarm:'提醒',done:'已完成'},filter)}<div class="grow"></div>${btn('say','说一句','sparkles','link chatEntry')+btn('paste','对话整理','inbox','link')+btn('batch','批量管理','list-checks','outline')+createBtn('task','新增待办')}</div>${projects.map(p=>frame(esc(p||'其他事项'),[...new Set(data.filter(x=>x.project===p).map(r=>r.line||''))].map(line=>'<details class="taskGroup" open><summary>'+esc(line||'其他任务')+'</summary>'+data.filter(x=>x.project===p&&(x.line||'')===line).map(taskRow).join('')+'</details>').join(''))).join('')||frame('任务清单',empty('list-todo',filter==='open'?'没有未完成的待办':'暂无对应记录',createBtn('task','新建待办')))}`
}
function projectBars(stats){return detailTree(stats.slices,r=>cat(r.cat).name,stats.total)}
function metrics(list){
 return '<div class="stats">'+list.map(([n,v])=>`<div><small>${n}</small><strong>${v}</strong></div>`).join('')+'</div>'
}
function narrative(o,a,b){
 const top=Object.entries(o.cats).sort((x,y)=>y[1]-x[1])[0]
 const n=Object.keys(o.daily).length
 return `${a} 至 ${shift(b,-1)}，共记录 ${n} 天、${dur(o.total)}。${top?'用时最多的是'+cat(top[0]).name+'，共'+dur(top[1])+'，占已记录时间的'+(top[1]/o.total*100).toFixed(1)+'%。':''}完成 ${o.done} 条待办，留下 ${o.moments} 个快乐或成果记录。`
}
function reviewView(){
 const [a,b]=range(d,period),o=summary(s.rows,a,b)
 const memo=rows('review').find(r=>r.day===a&&r.view===period)
 return `<div class="flex wrap">${dateBar(period)}<div class="grow"></div>${segment('period',{week:'周',month:'月',year:'年'},period)}</div>
 ${frame(({week:'这一周',month:'这个月',year:'这一年'})[period]+' · 时间复盘',metrics([['已记录',dur(o.total)],['记录天数',Object.keys(o.daily).length],['完成待办',o.done],['快乐与成果',o.moments]])+'<p class="note">'+esc(narrative(o,a,b))+'</p><p class="notetext">'+esc(memo?.note)+'</p>',btn('reviewNote',memo?'编辑总结':'写下总结','square-pen','link'),'reviewHero')}
 ${o.total?plots(o,categories(),a,b,period)+frame('分类 → 大项目 → 小项目',projectBars(o),btn('copyReview','复制文字总结','copy','link')):frame('时间分布',empty('chart-pie','暂无已发生的时间段。',createBtn('event','记录时间')))}
 ${reportExtra(o,a,b)}
  <small>按北京自然日切分。按分钟去重，重叠处优先较晚开始的事件。未来、全天和提醒不算时长。占比按已记录时长计算。</small>`
}
function sanView(){
 const a=san(s.rows,s.config,d),w=days(shift(d,-6),shift(d,1))
 const list=rows('joy').filter(r=>r.day===d)
 return `<div class="flex wrap">${dateBar()}<div class="grow"></div>${btn('rules','计分规则','sliders-horizontal','outline')}${createBtn('joy','记一件开心事','primary')}</div>
 ${joyReport(...range(d,'month'),true)}
  <div class="twocol">${frame('当天 SAN',`<div class="sanhero"><strong>${a.value}</strong><span> / ${a.ceiling}</span></div>${metrics([['起始',a.start],['获得','+'+num(a.plus)],['消耗','−'+num(a.minus)]])}<small>每日重置，只统计已经发生的时间。数值按当前规则重新计算。</small>`)}
 ${frame('最近七天',`<div class="trend">${w.map(q=>{const v=san(s.rows,s.config,q);return `<button data-act="pick" data-id="${q}"><small>${v.items.length?v.value:'–'}</small><span style="height:${v.items.length?v.value*100/v.ceiling:0}%"></span><small>${short(q)}</small></button>`}).join('')}</div>`)}</div>
 ${frame('快乐小记',list.map(lineRow).join('')||empty('heart','留住今天让你开心的一刻。'),'<div class="flex wrap">'+Object.entries(joys).map(([k,t])=>btn('joyTag',t,({food:'utensils',view:'mountain',win:'trophy',joy:'sparkles'})[k],'tiny soft',k)).join('')+'</div>')}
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
}
const joyColors={food:'#e98d34',view:'#27ab97',win:'#9263d3',joy:'#df5d85'}
function joyReport(a,b,monthly=false){
 const moments=rows('joy').filter(x=>x.day>=a&&x.day<b&&x.day+'T'+x.at<=stamp())
 const bucket=new Map()
 for(const r of moments){if(!bucket.has(r.day))bucket.set(r.day,[]);bucket.get(r.day).push(r)}
 const total=moments.reduce((sum,r)=>sum+s.config.san[r.tag]*r.mult,0)
 const legend=Object.entries(joys).map(([k,t])=>{
  const group=moments.filter(x=>x.tag===k)
  return `<details class="joyGroup"><summary>${dot(joyColors[k])} ${t}　<b>${group.length}</b><small>　+${num(group.reduce((n,x)=>n+x.mult*s.config.san[k],0))}</small></summary>${group.map(lineRow).join('')||'<small>这段时间暂时没有记录</small>'}</details>`
 }).join('')
 const month=monthly?`<div class="joyMonth">${week.map(w=>'<small>周'+w+'</small>').join('')}${'<i></i>'.repeat(weekday(a))}${days(a,b).map(day=>{
  const list=bucket.get(day)||[]
  return `<button data-act="pick" data-id="${day}" class="${day===d?'chosenDay':''} ${list.length?'hasJoy':''}" title="${esc(list.map(r=>r.title).join(' · '))}"><b>${+day.slice(-2)}</b><span>${[...new Set(list.map(x=>x.tag))].map(k=>dot(joyColors[k])).join('')}</span>${list.length?'<em>'+list.length+'</em>':''}</button>`
 }).join('')}</div>`:''
 return frame((monthly?'快乐月历 · '+a.slice(0,7):'快乐小结')+'　'+moments.length+' 件',`<div class="${monthly?'joyLayout':''}">${month}<div class="joyDetail"><b>${bucket.size} 天有快乐　+${num(total)} SAN</b>${legend}</div></div>`,monthly?icon('joyMonth','chevron-left','上个月','-1')+icon('joyMonth','chevron-right','下个月','1'):'')
}
function shiftButtons(){
 const r=running(),mode=r?.shiftMode||(!r?'off':'busy')
 return `<div class="shiftStrip"><div class="shiftButtons">${btn('shift','上班','play',mode==='work'?'on':'','work')}${btn('shift','休息','coffee',mode==='break'?'on':'','break')}${btn('shift','下班','moon','','off')}</div><div class="grow"></div>${btn('say','说一句','sparkles','link chatEntry')+btn('paste','对话整理','message-square-text','link chatEntry')}${view==='month'?'':scaleButtons()}</div>`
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
 const guess=classify({kind:editing.kind,project:f.project.value,title:f.title.value,private:f.private?.checked},s.rows)
 for(const k of ['project','line'])if(f[k]&&(force||!f[k].value||f[k].dataset.guess===f[k].value)){
  if(!editing.r.id||force)f[k].value=f[k].dataset.guess=guess[k]||''
 }
 const lines=new Set(s.rows.filter(x=>x.line&&(!f.project.value||f.project.value===x.project)).map(x=>x.line))
 $('#lineList',form).innerHTML=[...lines].map(k=>'<option value="'+esc(k)+'"></option>').join('')
 $('#suggestion',form).textContent=guess.line?'本机建议 · '+guess.line:'可直接填写，或按标题智能归类'
}
function taskBatch(){
 formRev=s.rev
 const options=rows('task').filter(x=>!x.done).map(x=>'<option value="'+x.id+'">'+esc([x.project,x.line,x.title].filter(Boolean).join(' / '))+'</option>').join('')
 modal('批量管理待办',`<div class="stack">${area('batchText','每行一项，单写标题也可以','','placeholder="新书 | 写作 | 完成第一章 | 紧急 | 长期 | 2027-01-08&#10;周末买花"')}<small>大项目 | 小项目 | 标题 | 紧急 / 优先 / 普通 / 可稍后 | 单次 / 长期 | 日期（可选）</small>${btn('batchParse','预览新增','plus','soft')}
 ${options?`<hr><h3>批量修改已有任务</h3><form class="stack" id="bulkForm"><div class="flex">${btn('bulkAll','全部选择','','link','all')+btn('bulkAll','全部取消','','link','none')}</div><div class="batchList">${rows('task').filter(x=>!x.done).map(x=>`<label class="check"><input type="checkbox" name="choice" value="${x.id}">${esc([x.project,x.line,x.title].filter(Boolean).join(' / '))}</label>`).join('')}</div>${duo(field('project','大项目','','text','placeholder="留空保持原值"'),field('line','小项目','','text','placeholder="留空保持原值"'),select('priority','紧急程度','',{'':'保持原值',...priorities}),select('span','任务类型','',{'':'保持原值',...spans}),field('day','统一安排日期','','date'),select('status','状态','',{'':'保持原值',done:'全部完成',active:'进行中'}))}${check('auto','按标题重新推荐小项目（未填小项目时）')}</form>`:''}</div>`,btn('close','关闭')+(options?btn('bulkSave','应用到所选待办','check','primary'):''),'wide')
}
function detailTree(slices,key,total,level=0){
 return groupSlices(slices,key).map(({name,total:m,rows:pieces})=>`<details class="projectTree"><summary><b>${esc(name)}</b><span>${dur(m)}</span><span class="meter"><i style="width:${m*100/total}%"></i></span></summary>
 ${level===2?pieces.map(({r,day,m,start,to})=>`<button class="row" data-act="edit" data-id="${r.id}"><span class="grow">${esc(r.title)}<small>${day} · ${hm(start)} – ${hm(to)}</small></span>${dur(m)}${ic('chevron-right')}</button>`).join(''):detailTree(pieces,level===0?r=>r.project||'未分项目':r=>r.line||'未分小项目',m,level+1)}</details>`).join('')
}
function reportExtra(o,a,b){
 const within=x=>x&&x>=a&&x<b
 const completed=rows('task').filter(x=>within(x.done))
 const carry=rows('task').filter(x=>!x.done&&within(x.day))
 const fit=s.rows.filter(r=>r.training&&within(activeDay(r)))
 const fitMinutes=fit.reduce((sum,r)=>sum+diff(r.end,r.start),0)
 const activeDays=new Set(fit.map(r=>activeDay(r)))
 const energy=fit.filter(r=>r.training.kg)
 const weight=energy.reduce((sum,r)=>sum+kcal(r.training.met,r.training.kg,diff(r.end,r.start)),0)
 const habits=s.config.habits.filter(h=>!h.archived).map(h=>{
  const marked=new Set(rows('habit').filter(r=>within(r.day)&&r.habit===h.id).map(r=>r.day))
  if(h.id==='fitness')activeDays.forEach(q=>marked.add(q))
  return `<div class="statline"><div class="flex">${dot(h.color)}<b class="grow">${esc(h.name)}</b><small>${h.cycle==='month'?'每月':'每周'}目标 ${h.target} 次</small><strong>${marked.size} 天</strong></div><span class="meter"><i style="background:${h.color};width:${100*marked.size/len(a,b)}%"></i></span></div>`
 }).join('')
 const daily=new Map()
 for(const r of s.rows){
  for(const day of new Set([r.day,r.done,r.end?.slice(0,10)].filter(within))){if(!daily.has(day))daily.set(day,[]);daily.get(day).push(r)}
 }
 for(const x of o.slices){if(!daily.has(x.day))daily.set(x.day,[]);if(!daily.get(x.day).includes(x.r))daily.get(x.day).push(x.r)}
 const motion=s.rows.filter(r=>r.kind==='rest'||r.training||r.habit==='fitness')
 const vals=[...daily].filter(([q])=>q<=today()).map(([q,list])=>san(list,s.config,q,stamp(),fitness(motion,s.config,q)).value)
 const avg=vals.length?num(vals.reduce((x,y)=>x+y,0)/vals.length):'—'
 return `<div class="twocol">${frame('待办回顾',`<details><summary>已完成　${completed.length} 项</summary>${completed.map(lineRow).join('')}</details><details><summary>本期安排、仍未完成　${carry.length} 项</summary>${carry.map(lineRow).join('')}</details>`)}
 ${frame('运动与习惯',`<p>${fit.length} 次训练 · ${dur(fitMinutes)}${energy.length?' · 约 '+weight+' 千卡'+(energy.length===fit.length?'':'（部分）'):''}</p>${habits}`)}</div>
 ${frame('快乐与能量',`<div class="flex wrap"><div class="grow"><h2>${avg} <small>SAN</small></h2><small>有记录日期的平均值 · ${vals.length} 天</small></div><div class="grow">${Object.entries(joys).map(([k,t])=>`<details><summary>${dot(joyColors[k])} ${t} · ${rows('joy').filter(x=>within(x.day)&&x.day+'T'+x.at<=stamp()&&x.tag===k).length} 次　+${num(rows('joy').filter(x=>within(x.day)&&x.day+'T'+x.at<=stamp()&&x.tag===k).reduce((n,r)=>n+r.mult*s.config.san[k],0))} SAN</summary>${rows('joy').filter(x=>within(x.day)&&x.day+'T'+x.at<=stamp()&&x.tag===k).map(lineRow).join('')}</details>`).join('')}</div></div>`)}`
}
function annivView(){
 const now=today()
 const list=[...rows('count'),...rows('birthday')].map(r=>({r,day:r.kind==='count'?r.day:occasions(r,now,shift(now,365*24))[0]})).sort((a,b)=>(a.day||'z').localeCompare(b.day||'z'))
 return `<div class="flex wrap">${createBtn('birthday','记生日')}${createBtn('count','新建正 / 倒计时','primary')}</div><div class="twocol">${list.map(({r,day})=>{
  const n=day?len(now,day):null,birth=r.kind==='birthday'
  return frame(ic(birth?'cake':'flag')+' '+esc(r.title),`<div class="bigday">${n===null?'近期无对应日期':n===0?'就是今天':(n>0?'还有 ':'已过 ')+'<strong>'+Math.abs(n)+'</strong> 天'}</div><small>${day||''}　${birth?(r.lunar?'农历':'公历')+(r.leap?'闰':'')+r.month+'月'+r.num+'日 · 每年':''}${r.remind?(r.lead?' · 提前 '+(r.lead%1440===0?r.lead/1440+' 天':dur(r.lead))+'提醒':' · 准时提醒'):''}</small>`,icon('edit','pencil','编辑',r.id))
 }).join('')}</div>${list.length?'':empty('cake','在这里记住生日、纪念日和重要的截止日。')}`
}
function options(){
 const c=s.config
 return `<div class="stack">${frame('外观与主题色',look())}
  ${frame('日历与运动','<div class="flex wrap">'+btn('calendarBox','导入 Apple 日历','upload','outline')+btn('coachRules','猫神提醒与计分','dumbbell','outline')+'</div>')}
 ${frame('时间分类与 SAN 消耗',`<div class="stack" id="catRows">${c.categories.map(catInputs).join('')}</div><div class="flex wrap">${btn('addCat','添加分类','plus','link')}<small class="grow">每小时扣分设为 0 即不消耗。</small>${btn('saveCats','保存分类','','primary')}</div>`)}
 ${frame('SAN 计分规则',`<form id="sanRules" class="stack"><div class="duo">${Object.entries({start:'每天起始分',ceiling:'分数上限',food:'每次美食',view:'每次美景',joy:'每次小确幸',win:'每项工作成果',task:'每完成一条待办'}).map(([k,l])=>field(k,l,c.san[k],'number','step="0.1" min="0" max="10000" required')).join('')}</div><p class="sub">当天得分 = 起始分 − 各分类实际小时 × 对应消耗 ＋ 各项奖励 × 倍数。最低为 0，历史明细也会按新规则重算。完成待办和标记成果可分别加分。</p><div class="flex">${btn('resetSan','填入默认值','rotate-ccw','link')}<div class="grow"></div>${btn('saveSan','保存规则','','primary')}</div></form>`)}
 ${phone?frame('手机连接','<p>只保留配对授权和界面偏好，记录仅在页面内存中查看。</p>',btn('logout','解除配对','','danger')):''}</div>`
}
function catInputs(c){
 return `<div class="catrow" data-cat="${c.id}">${field('color','',c.color,'color')}${field('name','',c.name,'text','maxlength="22" aria-label="名称"')}${field('cost','',c.cost,'number','step="0.1" min="0" aria-label="每小时扣分"')}<small>分 / 小时</small></div>`
}
function settingsView(){
 if(phone)return options()
 const bar=`<div class="flex wrap">${segment('setting',{general:'外观与计分',sync:'手机与同步',ai:'AI 助手',local:'数据与更新'},setting)}</div>`
 if(setting==='general')return bar+options()
 if(!info)return bar+'<small>正在读取设置…</small>'
 if(setting==='sync'){
  const w=info.sync
  return bar+frame('手机轻量模式',`<div class="stack"><p>电脑保持运行，手机在同一可信网络中打开专用页面。手机只保存授权及偏好，不离线存储整份数据库。</p>
  ${info.mobile?tag(esc(info.mobile)+' · 已配对 '+info.paired+' 台'):tag('未开放手机访问')}
  ${info.mobileError?'<small class="danger">'+esc(info.mobileError)+'</small>':''}
  ${info.addresses.length?select('address','选择本机局域网地址',info.mobile,Object.fromEntries(info.addresses.map(a=>[a,a]))):'<small>未发现可用的私有 IPv4 地址。请先连接 Wi-Fi 或局域网。</small>'}
  <small>开启后只监听所选 IP 的 HTTPS 端口。仅在可信网络允许专用网络防火墙提示，勿做公网映射。首次访问须核实本机证书。</small>
  <div class="flex wrap">${info.addresses.length?btn('pair','生成配对二维码','qr-code','primary'):''}${info.mobile||info.paired||info.mobileError?btn('phoneOff','关闭并撤销所有配对','','danger'):''}</div></div>`)
  +frame('多台电脑 · 加密 WebDAV',`<form id="webdav" class="stack"><p>使用已有的 HTTPS 文件夹。用独立口令加密正式记录及分类，本机密钥不参与。新设备填写同一组信息。请妥善保管口令。</p>
  ${field('url','专用目录地址',w.url,'url','placeholder="https://…/TimeGod/" required')+field('user','用户名',w.user,'text','autocomplete="off" required')+duo(field('password','应用专用密码','','password','required autocomplete="new-password"'),field('pass','独立同步口令（至少 10 位）','','password','required minlength="10" autocomplete="new-password"'))}
  ${check('on','开启自动同步，每两分钟一次',w.on)}<small>${esc(w.message)} ${w.last?new Date(w.last).toLocaleString():''}</small><div class="flex wrap">${btn('davSetup','测试并保存','link','outline')}${w.url?btn('sync','立即双向同步','refresh-cw','primary')+btn('davOff','断开','','danger'):''}</div>${w.conflict?'<div class="flex wrap">'+btn('resolve','保留本机版本','','outline','local')+btn('resolve','保留远端版本','','outline','remote')+'</div>':''}</form>`)
 }
 if(setting==='ai'){
  const m=info.model
  return bar+frame('电脑上的 Dot 与本机 MCP',`<div class="stack"><p>支持本机 stdio MCP 的会话可按你的指令调用工具。可以读写非私密日志、待办、快乐，控制计时。不会扫描聊天，也不会自动回填旧对话。</p>
  <small>「连接本机助手」会备份用户配置，并只追加 time_god_community。需要重新启动支持本机工具的客户端。也可以只启用接口，在其他助手里粘贴配置。</small>
  <div class="flex wrap">${btn('install','连接本机助手','plug','primary')+btn('mcp',info.mcp?'关闭 MCP 授权':'只启用 MCP','','outline')+btn('copyMcp','复制 JSON','copy','link')+btn('copyToml','复制 TOML','copy','link')}</div>
  <details><summary>测试接入和日常用语</summary><p class="note">先说「用 time_read 查看今天日志，先不写入」。确认能读后，再说「以后我明确记日志、待办和快乐时，同时记到掌控时间的神。比如停、继续、下班，只切换计时，完成任务要我明确说。」</p>${btn('copyPrompt','复制助手指令','copy','link')}</details></div>`,tag(info.mcp?'已允许本机 MCP':'未授权'))
  +frame('本机 HTTP API',`<p>地址 <code>${esc(info.url)}</code></p><p class="sub">为不同客户端分配独立密钥。只在电脑回环接口开放，权限与 MCP 的记录范围一致。</p>
  ${info.api.map(x=>'<div class="row"><span class="grow">'+esc(x.name)+'</span>'+btn('delApi','撤销','','danger',x.id)+'</div>').join('')}
  <div class="flex">${field('client','','','text','placeholder="助手名称"')}${btn('addApi','生成密钥','key-round','outline')}</div>`)
  +frame('可选模型 · 粘贴记录时解析',`<form id="model" class="stack"><p class="sub">仅在点「用模型解析」时，将该次粘贴文本和当前时间发送到指定的 Chat Completions 接口。请先检查文本中的私人信息。密钥由本机 Windows 账户保护。</p>${field('url','接口地址（含版本路径）',m.url,'url','placeholder="https://…/v1" required')+field('model','模型名称',m.model,'text','required')+field('key','API Key','','password','autocomplete="new-password" placeholder="'+(m.key?'已保存，同地址留空可沿用':'本地模型可留空')+'"')}<div class="flex">${btn('model','保存模型','','primary')+btn('noModel','清除','','danger')}</div></form>`)
 }
 return bar+frame('本机数据与备份',`<div class="stack"><p>SQLite · ${s.rows.length} 条正式记录</p><code>${esc(info.data)}</code><p class="sub">本地数据库和 JSON 备份包含原文，请妥善保管。备份不含助手密钥。</p><div class="flex wrap">${btn('backup','立即备份','database-backup','primary')+btn('restore','从备份恢复','history','outline')+btn('undo','撤销上次修改','undo-2','outline')}</div></div>`)
 +frame('版本与自动更新',`<div class="stack"><p>当前版本 v${esc(info.version)} · 只接受发布公钥签名的更新。默认只检查本地 Updates 文件夹，填写地址后才会联网。</p>${btn('setFeed','填入 GitHub 发布地址','download','link')+field('address','更新包地址（可空）',info.updates.address,'url')+check('updates','启动时及每 6 小时检查，下次启动安装',info.updates.on)}<small>${esc(info.updates.message)}</small><div>${btn('update','保存并检查','refresh-cw','outline')}</div></div>`)
}
function editor(r,idx=null){
 if(r?.training)return sportEditor(r)
 if(r?.id==='fitness')return pickSection('fitness')
 const kind=r.kind
 formRev=idx===null?s.rev:reviewRev
 editing={r,idx,kind}
 const html=inputs(kind,r,s.config,section==='calendar'||section==='logs'||section==='san'?d:today(),[...new Set(s.rows.map(x=>x.project).filter(Boolean))])
 modal((idx!==null?'修改预览 · ':r.id?'编辑':'')+titles[kind],'<form class="stack" id="entry" autocomplete="off">'+html+'</form>',
 (r.id?btn('delete','删除','trash-2','danger'):'')+'<div class="grow"></div>'+btn('close','取消')+btn('submit',idx!==null?'更新预览':kind==='timer'?'开始计时':'保存','','primary'),'',idx!==null?overlay:sheet)
 const form=$('#entry')
 if(form.elements.line){
  projectHints(form)
  form.addEventListener('input',e=>{if(['title','project'].includes(e.target.name))projectHints(form)})
 }
 form.onsubmit=e=>{e.preventDefault();dispatch('submit').catch(error)}
 if(!mobile()&&!r.id&&idx===null)$('input[name=title]',form)?.focus()
}
async function submit(){
 const form=$('#entry')
 if(!form.reportValidity())return
 const {r,idx,kind}=editing,x=valueOf(form,r,kind)
 if(kind==='timer'&&x.start>stamp())throw Error('不能从未来开始计时')
 if(idx!==null){if(kind==='habit'){x.habit=s.config.habits.find(h=>h.name===x.title)?.id||'';x.newHabit=!x.habit}review[idx]=x;overlay.close();editing=null;showReview();return}
 if(kind==='timer'){
  await api('timer',{rev:formRev,op:'start',data:x,at:x.start});return after('计时已开始')
 }
 if(kind==='event'&&!x.running&&x.end<=x.start)throw Error('请检查结束日期。跨午夜时选择次日。')
 await save([x],{},'已保存',formRev)
 if(x.kind==='task'&&x.done&&!r.done)confetti(innerWidth/2,innerHeight/3)
}
function create(){
 const opts=[['event','calendar-plus','日历事件','补记一段时间'],['timer','timer','开始计时','记录现在的工作'],['task','list-todo','待办与提醒','安排任务和截止时间'],['memo','notebook-pen','详细日志','写下过程和想法'],['joy','smile','快乐与成果','美食、美景或小确幸'],['workout','dumbbell','记录运动','类型、时长与活动热量'],['birthday','cake','生日','公历或农历'],['count','hourglass','重要日','正计数或倒计时']]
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
function dailyText(){
 const dayLogs=s.rows.filter(r=>r.kind==='memo'&&r.day===d||r.kind==='event'&&r.start<shift(d,1)+'T00:00'&&spanEvent(r)>d+'T00:00')
 return d+' 当日日志 · '+dur(summary(s.rows,d,shift(d,1)).total)+'\n'+dayLogs.sort((a,b)=>(a.start||'').localeCompare(b.start||'')).map(r=>[(r.day<d?'前一天起 ':'')+desc(r),r.project,r.title,r.note].filter(Boolean).join(' · ')).join('\n')
}
async function dispatch(a,id='',el){
 if(a==='palette'||a==='resetLook'){palette(a==='palette'?id:'');if(a==='resetLook'){localStorage.setItem('theme','light');theme()}return render(true)}
 if(a==='joyMonth'){d=mini=moveMonth(d,+id);return render(true)}
 if(a==='calendarBox')return calendarBox(modal)
 if(a==='calendarRead')return previewFiles(s,modal)
 if(a==='calendarPage'||a==='calendarAll')return showFiles(modal,a,id)
 if(a==='calendarSave')return saveFiles(save)
 if(a==='fitnessDay'){section='fitness';d=mini=id;return render()}
 if(a==='workout'||a==='new'&&id==='workout')return sportEditor()
 if(a==='sportSave'){
  if(!$('#sportForm').reportValidity())return
  const r=workoutData(values('sportForm'),editing.r),day=activeDay(r)
  const f=fitness([...s.rows.filter(x=>x.id!==r.id),r],s.config,day)
  if(section==='fitness')d=mini=day
  return save([r],{remove:rows('rest').filter(x=>x.day===day).map(x=>x.id)},f.message,formRev)
 }
 if(a==='rest'){
  const rest=rows('rest').find(r=>r.day===d)
  return rest?save([],{remove:[rest.id]},'已取消休息日'):save([{kind:'rest',day:d}],{},'今天安心休息吧。')
 }
 if(a==='coachRules'){
  formRev=s.rev;return modal('猫神 · 运动与 SAN',coachForm(s.config.exercise),btn('close','取消')+btn('coachSave','保存','','primary'))
 }
 if(a==='coachSave'){
  if(!$('#coachForm').reportValidity())return
  const config=structuredClone(s.config),v=values('coachForm')
  config.exercise={...v,kg:v.kg?+v.kg:null,notify:!!v.notify,days:+v.days,cost:+v.cost,bonus:+v.bonus}
  return save([],{config},'已更新猫神提醒',formRev)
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
  if(overlay.open){overlay.close();overlay.innerHTML='';editing=null;return}
  dismiss();cal?.unselect();return
 }
 if(a==='menu'){document.body.classList.toggle('menuopen');return}
 if(a==='nav')return pickSection(id)
 if(a==='date'||a==='pick'){d=mini=id;if(a==='date')section='calendar';closeMenu();return render()}
 if(a==='mini'){mini=moveMonth(mini,+id);return side()}
 if(a==='today'){d=mini=today();return render(section==='calendar')}
 if(a==='view'){view=id;return render()}
 if(a==='period'){period=id;return render()}
 if(a==='step'){
  if(section==='calendar'&&view!=='month')return moveWindow(+id)
  const v=section==='calendar'?view:section==='review'?period:section==='habits'?'month':'day'
  d=mini=['day','week'].includes(v)?shift(d,+id*(v==='day'?1:7)):moveMonth(d,+id*(v==='year'?12:1))
  return render()
 }
 if(a==='hourStep')return changeHours(visibleHours+Number(id))
 if(a==='fullDay')return changeHours(visibleHours===24?Number(localStorage.getItem('previousHours'))||10:24)
 if(a==='filter'){hidden.has(id)?hidden.delete(id):hidden.add(id);return render(true)}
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
 if(a==='edit')return id==='fitness'?pickSection('fitness'):editor(byId(id))
 if(a==='submit')return submit()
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
 if(a==='copyDay')return copy(dailyText())
 if(a==='copyReview'){
  const [l,h]=range(d,period),stats=summary(s.rows,l,h)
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
  if(habit==='fitness'&&s.rows.some(r=>r.training&&activeDay(r)===day))return dispatch('fitnessDay',day)
   const item={kind:'habit',habit,day},f=fitness([...s.rows,item],s.config,day)
   return hit?save([],{remove:[hit.id]},'已取消打卡'):save([item],{remove:habit==='fitness'?rows('rest').filter(r=>r.day===day).map(x=>x.id):[]},habit==='fitness'?f.message:'又坚持了一天，猫神给你盖章！')
 }
 if(a==='setting')return settings(id)
 if(a==='theme'){localStorage.setItem('theme',id);theme();return render(true)}
 if(a==='rules'||a==='colors'){await settings('general');if(a==='rules')$('#sanRules').scrollIntoView({block:'center'});return}
 if(a==='addCat')return $('#catRows').insertAdjacentHTML('beforeend',catInputs({id:'c'+Math.random().toString(36).slice(2),color:'#4275dd',cost:0,name:''}))
 if(a==='saveCats'){
  const config=structuredClone(s.config)
  config.categories=$$('.catrow').map(o=>({id:o.dataset.cat,color:named('color',o).value,name:named('name',o).value,cost:named('cost',o).valueAsNumber}))
  return save([],{config})
 }
 if(a==='resetSan'){for(const [k,v] of Object.entries(defaults.san))named(k).value=v;return}
 if(a==='saveSan'){
  if(!$('#sanRules').reportValidity())return
  const config=structuredClone(s.config)
  for(const k in config.san)config.san[k]=named(k).valueAsNumber
  return save([],{config})
 }
 if(a==='logout'){await api('logout');storage.removeItem('access');key='';return gate()}
 if(a==='pair'){
  const o=await api('pair',{address:named('address').value})
  modal('配对手机',`<div class="stack"><p>手机连同一个可信网络，扫描二维码，用 Safari 打开地址。核对电脑上的 IP 和证书指纹，有疑问请停止配对。</p><div class="qr"></div><center><code>${esc(o.url)}</code><small>一次性配对码 · 5 分钟有效</small><h1>${esc(o.code)}</h1></center><small>建议先「分享 → 添加到主屏幕」，再从主屏幕图标输入配对码。浏览器与主屏幕可能需要分开配对。</small><details><summary>本机证书 SHA-256 指纹</summary><code>${esc(o.certHash)}</code></details></div>`,btn('paired','完成','','primary'))
  const qr=qrcode(0,'M');qr.addData(o.url);qr.make();$('.qr').innerHTML=qr.createSvgTag(6,12)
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
 if(a==='setFeed'){named('address').value='https://github.com/BioPeach/TimeGod/releases/latest/download/TimeGod.tgu';return}
 if(a==='update'){
  const message=await api('update',{address:named('address').value,on:named('updates').checked});await settings('local');return msg(message)
 }
 if(a==='connect'){
  const val=await api('pair',{code:named('code').value.trim()})
  key=val.key;await start()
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
document.addEventListener('change',e=>{
 if(e.target.matches('.pickRow')){
  const i=+e.target.dataset.idx
  e.target.checked?indices.add(i):indices.delete(i)
  $('#ncheck').textContent='已选 '+indices.size+' / '+review.length
 }
})
document.addEventListener('keydown',e=>{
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
let visibleHours=Math.min(24,Math.max(2,+localStorage.getItem('visibleHours')||10)),fitObserver,scrollAnchor=8,fitTick=0,dragging=null,suppressClick=false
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
   instance.destroy();cal=null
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
  if(Math.abs(wheelTotal)>=86){moveWindow(Math.sign(wheelTotal));wheelTotal=0}
 }
},{passive:false})
function dragDate(p,source){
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
body.addEventListener('touchmove',e=>{if(e.touches.length===1&&dragging?.source==='touch')dateMove(e.touches[0],e)},{passive:false,capture:true})
body.addEventListener('touchend',()=>{if(dragging?.source==='touch')dateEnd()},{passive:true,capture:true})
body.addEventListener('touchcancel',()=>dateEnd(true),{passive:true})
window.addEventListener('blur',()=>dateEnd(true))
body.addEventListener('click',e=>{if(suppressClick&&e.target.closest('#cal')){e.preventDefault();e.stopPropagation()}},true)
start().catch(e=>{gate();error(e)})
