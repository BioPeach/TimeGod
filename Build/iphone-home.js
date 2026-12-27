// This screen is native. It never needs WebKit, a web origin or a browser
// callback to open, read the local calendar or make an offline edit.
const phoneBuild='1.3.9'
const waitMS=ms=>new Promise(done=>Timer.schedule(ms,false,()=>done()))
function appearance(){
 try{return TimeGodWidget.widgetColor(JSON.parse(read('prefs')?.palette||'{}').primary)}catch{return '#7254df'}
}
async function ask(title,message,choices,fields=[]){
 const a=new Alert()
 a.title=title
 if(message)a.message=message
 for(const [label,val] of fields)a.addTextField(label,val||'')
 for(const label of choices)a.addAction(label)
 a.addCancelAction('取消')
 const index=await a.presentAlert()
 return {index,values:index<0?[]:fields.map((_,i)=>a.textFieldValue(i).trim())}
}
async function explain(title,message){
 const a=new Alert()
 a.title=title;a.message=message;a.addAction('知道了')
 await a.presentAlert()
}
const localStamp=t=>t?TimeGodWidget.stamp(t).replace('T',' ').slice(5):'尚未同步'
const recordInfo=r=>{
 if(!r)return '已删除'
 const when=r.kind==='event'?[r.start,r.running?'进行中':r.end].join(' — ').replaceAll('T',' '):[r.day,r.at].filter(Boolean).join(' ')
 return [r.title||'记录',when,r.tag==='bad'?'糟心事 · −'+r.deduct+' SAN':'',['count','birthday'].includes(r.kind)?'封面 · '+TimeGodWidget.coverName(r.cover):'',r.done?'已完成':'',r.project,r.line,r.note].filter(Boolean).join('\n')
}
function nativeWrite(base,value){
 const next={...value,stampId:UUID.string()}
 putCache(next,base.stampId)
 return next
}
async function adjustAlerts(c){
 try{
  const list=c.prefs.banners?TimeGodWidget.notices(c.rows,undefined,calendarLibrary().Lunar):[]
  await alarms(list)
  return ''
 }catch{return '通知未更新，请检查 Scriptable 通知权限。'}
}
async function refreshLocal(c,force){
 const auth=current()
 if(!auth)throw Error('请在电脑「手机与同步 → iPhone 配对」扫新码。')
 if(c.server&&auth.server!==c.server)throw Error('手机和电脑对应不同的日历，原记录已保留。')
 if(c.conflicts.length)return c
 if(c.pending.length&&TimeGodWidget.needsCoverSupport(c)){
  const status=await request('poll',{},auth)
  TimeGodWidget.checkCoverSupport(status)
 }
 if(!force&&c.server&&!c.pending.length&&c.days===c.prefs.days&&c.date===TimeGodWidget.today()){
  const p=await request('poll',{},auth)
  if(p.rev===c.rev&&p.focusSeq===c.focusSeq&&p.holidayRev===c.holidayRev&&p.version===c.version)return c
 }
 const verified=current()
 if(!sameDevice(auth,verified))throw Error('配对已变化，请重新打开 TimeGod。')
 const res=await request('pocket',TimeGodWidget.pullRequest(c),verified)
 if(res.server!==auth.server)throw Error('配对信息有变化，原记录已保留。')
 return nativeWrite(c,TimeGodWidget.accept(c,res))
}
async function handleConflict(c){
 const x=c.conflicts[0]
 if(!x)return c
 const local=c.rows.find(r=>r.id===x.id)
 const options=x.running?['保留电脑']:['保留电脑','保留手机']
 const {index}=await ask('两边都修改了这条记录','电脑\n'+recordInfo(x.row)+'\n\n手机\n'+recordInfo(local)+(x.running?'\n\n电脑正在计时，可等计时结束后再处理。':''),options)
 if(index<0)return c
 return nativeWrite(c,TimeGodWidget.resolveOne(c,x.id,index===0?'computer':'phone'))
}
async function newItem(c){
 const t=TimeGodWidget,now=t.stamp(),day=now.slice(0,10)
 const {index}=await ask('新建记录','按北京时间记录。',['日历事件','待办','日志','糟心事'])
 if(index<0)return c
 const kind=['event','task','memo','joy'][index]
 const inputs=[['标题',''],['日期 YYYY-MM-DD',day]]
 if(kind==='event')inputs.push(['开始 HH:mm',now.slice(11)],['结束 HH:mm',t.plus(now,60).slice(11)])
 else if(kind==='task')inputs.push(['时间 HH:mm（选填）',''])
 else if(kind==='joy')inputs.push(['扣多少分（填正数）',''])
 else inputs.push(['内容（选填）',''])
 const answer=await ask(['日历事件','待办','日志','糟心事'][index],kind==='event'?'依次填标题、日期、开始和结束时间。结束早于开始时按跨夜记录。':'请填标题、日期和选填项。',['下一步'],inputs)
 if(answer.index<0)return c
 const [title,d,a,b]=answer.values
 if(!title||!t.validDay(d))throw Error('请填写标题和正确的日期。')
 const item={kind,title,day:d}
 if(kind==='event'){
  if(!t.validTime(a)||!t.validTime(b)||a===b)throw Error('请按 09:30 这样的格式填写不同的起止时间。')
  item.start=d+'T'+a;item.end=(b<a?t.shift(d,1):d)+'T'+b
  const categories=c.config.categories
  const pick=await ask('选择分类',title,categories.map(o=>o.name))
  if(pick.index<0)return c
  item.cat=categories[pick.index].id
 }else if(kind==='joy'){
  item.deduct=Number(a)
  if(!t.validDeduction(item.deduct))throw Error('请填这次想扣的分数，0.1 至 10000，最多一位小数。')
  item.tag='bad';item.at=d===day?now.slice(11):'00:00'
 }else if(kind==='memo')item.note=a
 else if(a){
  if(!t.validTime(a))throw Error('请按 09:30 这样的格式填写待办时间。')
  item.at=a
 }
 const notify=kind!=='memo'&&kind!=='joy'&&(kind==='task'?a||'09:00':a)
 let message=recordInfo(item)
 if(item.deduct>=10){
  const {related,soft,gentle}=t.comfortChoices(c.rows,item.day+'T'+item.at,undefined,now)
  message+='\n\n猫神　'+(item.deduct>=30?soft[0]:related[0]||gentle[0])
 }
 const save=await ask('确认记录',message,notify?['保存','保存并在 '+notify+' 提醒']:['保存'])
 if(save.index<0)return c
 if(save.index===1)item.remind=true
 const {cache,result}=t.edit(c,{rev:c.rev,items:[item],dedupe:true},()=> 'r'+UUID.string().replace(/-/g,''))
 if(result.skipped){await explain('已有相同记录','没有重复添加。');return c}
 return nativeWrite(c,cache)
}
async function selectedItem(c,id){
 const row=c.rows.find(x=>x.id===id)
 if(!row)return c
 if(row.kind!=='task'||row.done){await explain('记录详情',recordInfo(row));return c}
 if(c.conflicts.some(x=>x.id===id))return handleConflict(c)
 const action=await ask('待办详情',recordInfo(row),['标记完成'])
 if(action.index<0)return c
 return nativeWrite(c,TimeGodWidget.edit(c,{rev:c.rev,items:[{id,done:true}]}).cache)
}
async function selectPhoto(size){
 const image=await Photos.fromLibrary()
 if(!image)return ''
 const ratio=size==='small'||size==='cover'?1:size==='medium'?352/164:352/366
 for(const width of [size==='small'?400:700,410,285,180]){
  const ctx=new DrawContext(),height=Math.round(width/ratio)
  ctx.size=new Size(width,height);ctx.respectScreenScale=false;ctx.opaque=true
  const scale=Math.max(width/image.size.width,height/image.size.height)
  const w=image.size.width*scale,h=image.size.height*scale
  ctx.drawImageInRect(image,new Rect((width-w)/2,(height-h)/2,w,h))
  const url=TimeGodWidget.widgetPhoto('data:image/jpeg;base64,'+Data.fromJPEG(ctx.getImage()).toBase64String())
  if(url)return url
 }
 throw Error('图片过大，请换一张照片。')
}
async function configureWidgets(c){
 const t=TimeGodWidget,w={...t.initialWidgets(),...c.prefs.widgets}
 const sizes=Object.keys(t.sizes)
 const buttons=sizes.map(k=>t.sizes[k]+' · '+t.modes[w[k]])
 const {index}=await ask('主屏幕组件','在 iPhone 桌面添加 Scriptable 组件，Script 选 TimeGod，两个小号分别填 Parameter 为 cat 和 days。纪念日封面随记录同步。',[
  ...buttons,w.titles?'隐藏普通标题':'显示普通标题',c.prefs.auto?'关闭自动同步':'开启自动同步',c.prefs.banners?'关闭提醒通知':'开启提醒通知'
 ])
 if(index<0)return c
 const prefs={...c.prefs,widgets:w}
 if(index===3){
  w.titles=!w.titles
  w.styles=Object.fromEntries(Object.entries(w.styles||{}).map(([k,s])=>[k,{...s,titles:null}]))
 }
 else if(index===4)prefs.auto=!prefs.auto
 else if(index===5)prefs.banners=!prefs.banners
 else{
  const k=sizes[index]
  const pick=await ask(t.sizes[k]+'组件','选择显示内容。',Object.values(t.modes))
  if(pick.index<0)return c
  const mode=Object.keys(t.modes)[pick.index]
  const {style}=t.widgetDraft(w,k,mode,c.rows)
  if(mode==='days'){
   const targets=c.rows.filter(r=>['count','birthday'].includes(r.kind)).sort((a,b)=>(a.day||'').localeCompare(b.day||''))
   const sel=await ask('纪念日','可选择手机保存的记录或单独填日期。',['自动选择最近一项','仅给组件填写日期',...targets.map(t.dateChoice)])
   if(sel.index<0)return c
   style.target=sel.index===0?'':sel.index===1?'manual':targets[sel.index-2].id
   if(style.target!=='manual')Object.assign(style,t.linkedStyle(style.target))
   else if(style.background==='record')Object.assign(style,{background:'plain',ink:'auto'})
   if(style.target==='manual'){
    const ans=await ask('填写纪念日','名称默认隐藏，可在组件设置开启普通标题。',['继续'],[['名称',style.label],['日期 YYYY-MM-DD',style.day||t.today()]])
    if(ans.index<0)return c
    if(!t.validDay(ans.values[1]))throw Error('日期格式应为 YYYY-MM-DD。')
    style.label=ans.values[0];style.day=ans.values[1]
   }
  }
  const paint=await ask('组件背景','跟随主题色会使用手机日历的主题色。',['保持原背景','默认背景','跟随主题色','自选颜色','本机照片'])
  if(paint.index<0)return c
  if(paint.index)style.background=['','plain','theme','solid','photo'][paint.index]
  if(paint.index===4){
   style.photo=await selectPhoto('cover');style.squarePhoto=true
   if(!style.photo)return c
  }
  const fields=[['背景透明度 0–100',String(100-style.opacity)]]
  if(style.background==='solid')fields.push(['颜色 #RRGGBB',style.color])
  const ink=await ask('文字与透明度','首行填透明度百分比，0 为不透明。再选择文字颜色保存。',['自动对比','深色文字','浅色文字'],fields)
  if(ink.index<0)return c
  if(!/^\d{1,3}$/.test(ink.values[0])||+ink.values[0]>100)throw Error('请填 0 到 100 的整数。')
  if(fields.length===2&&!t.widgetColor(ink.values[1],''))throw Error('请输入如 #7254df 的颜色。')
  style.opacity=100-Number(ink.values[0]);style.ink=['auto','dark','light'][ink.index]
  if(fields.length===2)style.color=ink.values[1]
  prefs.widgets=t.mergeWidget(w,{size:k,mode,style})
 }
 return nativeWrite(c,{...c,prefs})
}

// Use the same snapshot and the same revision guards as the full calendar.
// A row selection closes this table before presenting another native screen.
function newerPhone(v){
 if(!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v||''))return false
 const local=phoneBuild.split('.').map(Number),remote=v.split('.').map(Number)
 for(let i=0;i<3;i++)if(remote[i]!==local[i])return remote[i]>local[i]
 return false
}
async function previewSchedule(){
 const c=read('cache')
 if(!c?.server)throw Error('请先打开清单同步一次。')
 const prefs=TimeGodWidget.widgetPrefs(c.prefs.widgets,'large','schedule',c.rows)
 const table=new UITable()
 const shot=new UITableRow()
 shot.height=340
 // Match the home widget's header height so the final row fits identically.
 const header=scheduleHeader(typeof ListWidget==='undefined'?null:new ListWidget())
 shot.addImage(widgetPicture(c,'large','schedule',prefs,undefined,header)).centerAligned()
 table.addRow(shot)
 for(const [title,caption] of [
  ['手机缓存 · '+header.at+' 读取','大号日历清单预览，保留当前筛选和隐私设置。'],
  ['这里有，桌面还没有','点组件右上角「刷新」。没有按钮时请等系统刷新。'],
  ['这里也没有','先核对清单和同步状态，再检查日程筛选和显示条数。']
 ]){
  const row=new UITableRow()
  row.height=75
  const cell=row.addText(title,caption)
  cell.titleFont=Font.boldSystemFont(15);cell.subtitleFont=Font.systemFont(13)
  table.addRow(row)
 }
 await table.present(false)
}
async function homePage(initial,note,force,planAlerts){
 const t=TimeGodWidget,table=new UITable()
 table.showSeparators=true
 const accent=new Color(appearance())
 let c=initial,closed=false,choice=null,inFlight=null,updated=false
 let status='',notify=''
 function add(title,detail,action,opts={}){
  const row=new UITableRow()
  row.height=opts.header?34:opts.cat?75:detail?58:45
  row.cellSpacing=9
  if(opts.header)row.isHeader=true
  if(opts.cat){
   try{row.addImage(Image.fromData(Data.fromBase64String(cats[opts.cat-1]))).widthWeight=17}catch{}
  }
  const cell=row.addText(title,detail||'')
  cell.widthWeight=opts.cat?83:opts.right?70:100
  cell.titleFont=opts.cat?Font.boldSystemFont(20):opts.bold?Font.boldSystemFont(16):Font.systemFont(opts.header?13:16)
  if(opts.tint)cell.titleColor=accent
  if(detail)cell.subtitleFont=Font.systemFont(12)
  if(opts.right){
   const right=row.addText(opts.right)
   right.widthWeight=30;right.titleFont=Font.systemFont(13);right.rightAligned()
  }
  if(action){
   row.dismissOnSelect=true
   row.onSelect=()=>{choice=action}
  }
  table.addRow(row)
 }
 function display(){
  table.removeAllRows()
  const date=t.today(),tomorrow=t.shift(date,1)
  const dayTitle=d=>t.mday(d)+' 星期'+t.week[t.weekday(d)]
  let data
  if(c.server){
   try{data=t.widgetData(c.rows,c.config,{...c.prefs.widgets,titles:true},date,calendarLibrary())}catch{}
  }
  t.installNotices(c.holidays)
  add(t.markedDate(date,dayTitle(date)),['TimeGod '+phoneBuild,'日程清单',data?'SAN '+data.score:''].filter(Boolean).join('   ·   '),null,{cat:data?data.tier+1:7})
  const hasData=!!c.server
  const syncLine=hasData?'最近同步 '+localStamp(c.last)+'   ·   待同步 '+c.pending.length+' 条':'等待电脑传送日历'
  add('同步到电脑',status||syncLine,'sync',{right:'立即同步',tint:true,bold:true})
  if(newerPhone(c.version))add('一键更新','手机 '+phoneBuild+' → '+c.version+' · 保留原配对和组件','install',{right:'更新 ›',tint:true,bold:true})
  if(note)add(note)
  if(notify)add('通知设置',notify,'config')
  if(c.conflicts.length)add('有 '+c.conflicts.length+' 条冲突','点此逐条选择保留电脑或手机版本','conflict',{tint:true,bold:true})
  if(!hasData){
   if(!current())add('尚未配对','到电脑「手机与同步 → iPhone 配对」扫新码。')
   else add('已配对','保持电脑和手机联网，点上方「立即同步」。')
   return
  }
  add('＋  新建记录','日程、待办、日志或糟心事','new',{tint:true,bold:true})
  add('打开完整日历','七天视图、编辑与更多设置','calendar',{right:'›',tint:true,bold:true})
  add('生日与纪念日','看封面、换背景或选作倒计时','dates',{right:'›',tint:true})
  add('主屏幕组件','两个小号的 Parameter 分别填 cat 和 days','studio',{right:'设计 ›',tint:true,bold:true})
  add('预览大号日历清单','读取手机最新记录，核对桌面是否已刷新','previewSchedule',{right:'查看 ›',tint:true})
  add('接收电脑组件','','receive',{right:'输入组件码 ›',tint:true})
  add('选猫神图标','','icon',{right:'主屏幕 ›',tint:true})
  add('快速设置','组件、自动同步与通知','config',{right:'›',tint:true})
  if(!newerPhone(c.version))add('版本与更新','手机 '+phoneBuild+' · 电脑 '+(c.desktopVersion||c.version||'待同步'),'upgrade',{right:'检查 ›',tint:true})
  const list=c.rows.filter(r=>!r.done&&['event','task','count','memo'].includes(r.kind))
  const groups=new Map([[date,[]]]),tasks=[]
  for(const row of list){
   let day=row.day
   if(row.kind==='event'&&day<date&&(row.running||row.end>date+'T00:00'))day=date
   if(row.kind==='task'&&(!day||day<date)){tasks.push(row);continue}
   if(!day||day<date)continue
   if(!groups.has(day))groups.set(day,[])
   groups.get(day).push(row)
  }
  for(const b of data?.agenda||[]){
   if(b.kind!=='birthday')continue
   if(!groups.has(b.day))groups.set(b.day,[])
   groups.get(b.day).push(b)
  }
  const clock=r=>r.allDay?'全天':r.kind==='event'?r.start.slice(11)+' – '+(r.running?'计时中':r.end.slice(11)):r.at||''
  const sortTime=r=>r.allDay?'':r.start?.slice(11)||r.at||'99'
  function showRow(r){
   const label={task:'○  ',memo:'日志 · ',count:'纪念日 · ',birthday:'生日 · '}[r.kind]||''
   const title=r.private||r.importRef?'私人记录':r.title
   add(label+title,'',{id:r.id},{right:clock(r)})
  }
  for(const day of [...groups.keys()].sort().slice(0,14)){
   const rows=groups.get(day)
   add((day===date?'今天   ':day===tomorrow?'明天   ':'')+t.markedDate(day,dayTitle(day)),'',null,{header:true,tint:true})
   if(!rows.length)add('今天无日程')
   for(const r of rows.sort((a,b)=>sortTime(a).localeCompare(sortTime(b))))showRow(r)
  }
  if(tasks.length){
   add('其他未完成待办','','',{header:true,tint:true})
   for(const row of tasks)showRow(row)
  }
 }
 function redraw(){
  if(closed||choice)return
  display();table.reload()
 }
 async function tick(manual){
  try{
   if((manual||c.prefs.auto)&&!c.conflicts.length&&current()){
    const next=await refreshLocal(c,manual)
    updated=next!==c
    c=next
    if(status||updated){status='';redraw()}
   }
  }catch(e){
   if(status!==e.message){status=e.message;redraw()}
  }
  if(c.server&&(planAlerts||updated)){
   planAlerts=false;updated=false
   const diagnostic=await adjustAlerts(c)
   if(notify!==diagnostic){notify=diagnostic;redraw()}
  }
 }
 const poll=manual=>{
  if(closed||choice||inFlight)return
  inFlight=tick(manual).catch(()=>{status='同步未完成，可点「立即同步」重试。'}).finally(()=>{inFlight=null})
 }
 if((force||!c.server)&&current())status='正在同步…'
 display()
 const shown=table.present(false)
 const first=Timer.schedule(400,false,()=>poll(force))
 const loop=Timer.schedule(18000,true,()=>poll(false))
 try{await shown}finally{
  closed=true;loop.invalidate()
  if(inFlight)await inFlight
 }
 // On some devices the selection is delivered at the end of dismissal.
 if(!choice)await waitMS(120)
 return {choice,c}
}
async function nativeHome(scanned){
 const t=TimeGodWidget
 let note='',force=scanned,plan=true
 while(true){
  let cache=read('cache')||t.newCache()
  if(cache.server&&cache.date!==t.today())cache=nativeWrite(cache,t.trimmed(cache,cache.prefs.days))
  const {choice,c}=await homePage(cache,note,force,plan)
  if(!choice)return
  note='';force=false;plan=false
  try{
   if(choice==='calendar'){
    note=await openCalendar()
    continue
   }
   if(choice==='sync'){
    if(!current())await explain('请先配对','请在电脑打开「设置与连接 → 手机与同步 → iPhone 配对」，然后用 iPhone 相机扫新码。')
    else if(c.conflicts.length)await handleConflict(c)
    else force=true
    plan=true
    continue
   }
   if(choice==='upgrade'||choice==='install'){
    if(await phoneUpgrade(c,choice==='install'))return
    continue
   }
   if(choice==='icon'){await chooseHomeIcon();continue}
   if(choice==='previewSchedule'){await previewSchedule();continue}
   if(choice==='dates'){note=await dateGallery(c);continue}
   if(choice==='studio'){note=await designWidget(c);continue}
   if(choice==='receive'){await receiveWidget(c);continue}
   const next=choice==='config'?await configureWidgets(c)
    :choice==='conflict'?await handleConflict(c)
    :choice==='new'?await newItem(c):await selectedItem(c,choice.id)
   if(next!==c){
    plan=true
    note=choice==='config'?'手机设置已保存。':'已保存到手机。'
   }
  }catch(e){await explain('掌控时间的神 · '+phoneBuild,e.message||'操作未完成，请重试。')}
 }
}
