// The scripts below use native tables, including when the calendar WebView is unavailable.
async function chooseHomeIcon(){
 const icons=__ICON_FILES__
 const names=['崩溃','炸毛','低落','疲惫','平静','舒心','愉快','雀跃','心花怒放','闪耀','初代猫神 · 默认']
 const table=new UITable()
 let selected=-1
 const tip=new UITableRow()
 tip.height=75
 tip.addText('选一个猫神放到主屏幕','点选后可保存图片并复制 TimeGod 地址。图标固定，SAN 组件跟随当天分数。')
 table.addRow(tip)
 for(const i of [10,0,1,2,3,4,5,6,7,8,9]){
  const row=new UITableRow()
  row.height=68;row.cellSpacing=15
  row.addImage(Image.fromData(Data.fromBase64String(icons[i]))).widthWeight=20
  row.addText(names[i]).widthWeight=80
  row.dismissOnSelect=true;row.onSelect=()=>{selected=i}
  table.addRow(row)
 }
 await table.present(false)
 if(selected<0)await waitMS(120)
 if(selected<0)return
 const a=await ask('主屏幕 · '+names[selected],'将这张猫神存到「照片」，并复制打开 TimeGod 的地址到剪贴板。',['保存图片并复制地址'])
 if(a.index<0)return
 try{await Photos.save(Image.fromData(Data.fromBase64String(icons[selected])))}
 catch{throw Error('保存失败，请允许 Scriptable 将图片添加到「照片」。')}
 Pasteboard.copyString(runURL)
 await explain('已保存猫神并复制地址','1. 打开「快捷指令」，点 ＋，搜索「打开 URL」并粘贴地址。\n\n2. 在快捷指令菜单中选「添加到主屏幕」，点图标 → 选取照片，选刚才的猫神。\n\n3. 名称填「掌控时间的神」，点「添加」。请保留 Scriptable。\n\n'+runURL)
}

async function chooseCover(forRecord){
 const t=TimeGodWidget,table=new UITable()
 let choice=null
 for(const key of [...forRecord?['']:[],...Object.keys(t.themes),...forRecord?['photo']:[]]){
  const r=new UITableRow()
  r.height=key&&key!=='photo'?95:52;r.cellSpacing=14
  if(t.themes[key]){
   r.addImage(Image.fromData(Data.fromBase64String(t.imageFor(key).split(',')[1]))).widthWeight=32
  }
  r.addText(!key?'按名称自动配图':key==='photo'?'从照片中选择':t.themes[key]).widthWeight=68
  r.dismissOnSelect=true;r.onSelect=()=>{choice=key}
  table.addRow(r)
 }
 await table.present(false)
 if(choice===null)await waitMS(120)
 if(choice==='photo')return (await selectPhoto('cover'))||null
 return choice
}

async function dateGallery(c){
 const t=TimeGodWidget,table=new UITable()
 const dates=t.widgetData(c.rows,c.config,{titles:true},undefined,calendarLibrary())
 const records=new Map(c.rows.map(r=>[r.id,r]))
 let selected=''
 if(!dates.dates.length){
  await explain('生日与纪念日','请先同步，或在「打开完整日历 → 生日与纪念日」添加记录。')
  return ''
 }
 for(const d of dates.dates){
  const record=records.get(d.id)
  const row=new UITableRow()
  row.height=112;row.cellSpacing=12
  const style=t.widgetStyle(t.linkedStyle(d.id))
  const image=widgetPicture(c,'medium','days',{titles:true,styles:{medium:style}},dates)
  row.addImage(image).widthWeight=48
  const cell=row.addText(record.title,t.originLabel(record)+(record.kind==='birthday'?'\n下次 '+d.day:'')+'\n'+t.coverName(d.cover))
  cell.widthWeight=52;cell.titleFont=Font.boldSystemFont(15);cell.subtitleFont=Font.systemFont(12)
  row.dismissOnSelect=true;row.onSelect=()=>{selected=d.id}
  table.addRow(row)
 }
 await table.present(false)
 if(!selected)await waitMS(120)
 if(!selected)return ''
 const rec=records.get(selected)
 const a=await ask(rec.title,'更换封面会随记录同步到电脑和跟随此记录的倒计时。',['选作倒计时组件','更换纪念日封面'])
 if(a.index===0)return designWidget(c,t.widgetPacket({size:'small',mode:'days',style:t.linkedStyle(selected)}))
 if(a.index!==1)return ''
 const cover=await chooseCover(true)
 if(cover===null)return ''
 const next=t.edit(c,{items:[{id:selected,cover}],rev:c.rev}).cache
 nativeWrite(c,next)
 return '封面已保存，下一次同步时更新电脑。'
}
function saveDesign(c,packet){
 const widgets=TimeGodWidget.mergeWidget(c.prefs.widgets,packet)
 return nativeWrite(c,{...c,prefs:{...c.prefs,widgets}})
}
async function receiveWidget(c,code){
 if(!c?.server||!current())throw Error('请先完成配对和首次同步。')
 if(!code){
  const result=await ask('接收组件','在电脑「设置与连接 → 桌面组件 → 设计组件」中点「发到 iPhone」。',['查看预览'],[['8 位组件码','']])
  if(result.index<0)return
  code=result.values[0].replace(/\s/g,'')
 }
 if(!/^\d{8}$/.test(code))throw Error('请输入 8 位组件码。')
 const packet=TimeGodWidget.widgetPacket(await request('widgetReceive',{code}))
 if(packet.mode==='days'&&packet.style.target!=='manual'){
  c=await refreshLocal(c,true)
  if(c.conflicts.length)throw Error('请先在日程清单里处理冲突，保留要使用的封面后再发送组件。')
 }
 const note=await designWidget(c,packet,true)
 if(note)await explain('主屏幕组件',note)
}
async function designWidget(c,incoming,received=false){
 const t=TimeGodWidget,w={...t.initialWidgets(),...c.prefs.widgets}
 const {current:drafts,pick}=t.widgetDrafts(w,c.rows,incoming)
 let size=incoming?.size||'large',warning=''
 const dates=c.rows.filter(r=>r.kind==='birthday'||r.kind==='count')
 const data=new Map()
 const sample=titles=>{
  if(!data.has(titles))data.set(titles,t.widgetData(c.rows,c.config,{titles},undefined,calendarLibrary()))
  return data.get(titles)
 }
 while(true){
  const table=new UITable()
  table.showSeparators=true
  let action=''
  function row(height,go){
   const r=new UITableRow()
   r.height=height;r.cellSpacing=6
   if(go){r.dismissOnSelect=true;r.onSelect=()=>{action=go}}
   table.addRow(r)
   return r
  }
  function option(label,detail,go,tint=false){
   const r=row(detail?53:43,go)
   const cell=r.addText(label,detail||'')
   cell.titleFont=tint?Font.boldSystemFont(16):Font.systemFont(15)
   if(tint)cell.titleColor=new Color(appearance())
   if(detail)cell.subtitleFont=Font.systemFont(12)
   return r
  }
  function choices(values,val,change){
   const r=row(42)
   for(const [key,title] of Object.entries(values)){
    const btn=r.addButton((key===String(val)?'✓ ':'')+title)
    btn.widthWeight=1;btn.centerAligned();btn.dismissOnTap=false
    btn.onTap=()=>{change(key);warning='';paint();table.reload()}
   }
  }
  function paint(){
   table.removeAllRows()
   const draft=drafts[size],s=draft.style,mode=draft.mode,titles=s.titles??w.titles
   const image=(k,m)=>widgetPicture(c,k,m,{...w,titles,styles:{[k]:s}},sample(titles))
   if(!received)choices(t.sizes,size,k=>{
    size=k
    if(mode==='days'){
     const next=drafts[k]=pick(k,mode)
     if(s.background!=='photo'||s.squarePhoto)Object.assign(next.style,s)
    }
   })
   else option('收到'+t.sizes[size]+'组件','预览使用同步后的记录。其他内容的设置保留。')
   const preview=row(size==='large'?248:157)
   preview.backgroundColor=new Color('#e3e4f3')
   const cell=preview.addImage(image(size,mode))
   cell.centerAligned()
   option('保存'+t.sizes[size]+' · '+t.modes[mode],warning||'编辑桌面小组件 → TimeGod → Parameter 填 '+mode,'save',true)
   if(!received)option('展示内容',t.modes[mode]+'　›　点此浏览 7 种样式','mode')
   if(mode==='days'){
    const which=dates.find(x=>x.id===s.target)
    option('纪念日',s.target==='manual'?(titles&&s.label||'纪念日')+'  '+s.day:s.target?which?t.dateChoice(which):'手机未保存该记录，请点此重选':'自动选择最近一项','date')
    if(s.target!=='manual')option('跟随纪念日封面　'+(s.background==='record'?'✓':''),'更换记录的封面后，组件随同步更新。','follow')
    choices({left:'左对齐',center:'居中',right:'右对齐'},s.align,k=>s.align=k)
    option('显示日期　'+(s.showDate?'开':'关'),'','showDate')
   }
   if(mode==='cat')option('只显示猫神　'+(s.hideScore?'开':'关'),'','hideScore')
   if(mode==='month')option('标记有安排的日期　'+(s.marks?'开':'关'),'','marks')
   if(mode==='schedule'){
    option('显示农历　'+(s.lunar?'开':'关'),'','lunar')
    if(size!=='small')choices({no:'12 小时制',yes:'24 小时制'},s.clock24?'yes':'no',k=>s.clock24=k==='yes')
   }
   const hasList=['today','agenda','schedule'].includes(mode)||mode==='month'&&size!=='small'||mode==='cat'&&size==='large'&&!s.hideScore
   if(hasList)choices({all:'全部',events:'日程',tasks:'待办'},s.feed,k=>s.feed=k)
   if(hasList||mode==='tasks')option('最多显示　'+(s.limit?s.limit+' 条':'自动适配'),'','limit')
   if(hasList||mode==='tasks'||mode==='days')option('普通标题　'+(titles?'显示':'隐藏'),'私密和导入记录的标题始终隐藏。','titles')
   option('背景　'+({plain:'默认',record:'随纪念日',preset:t.coverName(s.preset),solid:s.color,theme:'跟随主题色',photo:'照片'})[s.background],'点此选择配色、照片或输入色值。','bg')
   option('插画预设','云上烛光 · 花灯迎春 · 星海远行 · 灯下书页 · 玫瑰星轨','preset')
   option((['record','photo','preset'].includes(s.background)?'照片遮罩　':'背景透明度　')+(100-s.opacity)+'%','照片调整蒙层，壁纸透出效果由 iOS 决定。','alpha')
   choices({auto:'自动对比',dark:'深色字',light:'浅色字'},s.ink,k=>s.ink=k)
   choices({auto:'原字重',normal:'常规',bold:'加粗'},s.weight,k=>s.weight=k)
   option('放弃本次修改','','cancel')
  }
  paint()
  await table.present(false)
  if(!action)await waitMS(120)
  if(!action||action==='cancel')return ''
  const draft=drafts[size],s=draft.style
  warning=''
  if(action==='save'){
   if(draft.mode==='days'&&s.target&&s.target!=='manual'&&!sample(false).dates.some(d=>d.id===s.target)){
    warning='请在下方选择手机中的纪念日或手动填写日期。';continue
   }
   saveDesign(c,draft)
   return t.sizes[size]+'组件已保存。编辑桌面小组件 → Parameter 填 '+draft.mode+'，等待 iOS 刷新。'
  }
  if(action==='mode'){
   const gallery=new UITable()
   let picked=''
   for(const [key,label] of Object.entries(t.modes)){
    const r=new UITableRow()
    r.height=size==='large'?128:86;r.cellSpacing=12
    const other=pick(size,key).style,visible=other.titles??w.titles
    r.addImage(widgetPicture(c,size,key,{...w,titles:visible,styles:{[size]:other}},sample(visible))).widthWeight=48
    r.addText((draft.mode===key?'✓ ':'')+label).widthWeight=52
    r.dismissOnSelect=true;r.onSelect=()=>{picked=key}
    gallery.addRow(r)
   }
   await gallery.present(false)
   if(!picked)await waitMS(120)
   if(picked)drafts[size]=pick(size,picked)
  }else if(action==='date'){
   const a=await ask('选择已有记录','选择后日期和封面都会跟随记录。',['自动选择','手动填写',...dates.map(t.dateChoice)])
   if(a.index===0||a.index>=2)Object.assign(s,t.linkedStyle(a.index===0?'':dates[a.index-2].id))
   if(a.index===1){
    const d=await ask('手动填写','打开「普通标题」才能显示名称。',['预览'],[['名称',s.label],['YYYY-MM-DD',s.day||t.today()]])
    if(d.index>=0){
     if(t.validDay(d.values[1]))Object.assign(s,{...s.background==='record'?{background:'plain',ink:'auto'}:{},target:'manual',label:d.values[0].slice(0,48),day:d.values[1]})
     else warning='日期格式应为 YYYY-MM-DD。'
    }
   }
  }else if(action==='follow'){
   Object.assign(s,t.linkedStyle(s.target))
  }else if(action==='preset'){
   const preset=await chooseCover(false)
   if(preset)Object.assign(s,{background:'preset',preset,opacity:100,ink:'light'})
  }else if(action==='bg'){
   const palette=['#efeaff','#dff3ec','#ffebdf','#cfe7fc','#25283e']
   const a=await ask('组件背景','主题色使用本机日历的配色。',['默认背景','跟随主题色','从照片选择','输入颜色','浅紫','薄荷','杏色','天蓝','午夜'])
   if(a.index===0||a.index===1)s.background=a.index?'theme':'plain'
   if(a.index===2){
    try{const photo=await selectPhoto('cover');if(photo)Object.assign(s,{background:'photo',photo,squarePhoto:true})}
    catch{warning='未更换背景，请检查照片权限或选择其他照片。'}
   }
   if(a.index===3){
    const col=await ask('背景颜色','格式示例 #D5EAFF',['预览'],[['色值',s.color]])
    if(col.index>=0){
     if(t.widgetColor(col.values[0],''))Object.assign(s,{background:'solid',color:col.values[0]})
     else warning='请填六位颜色值，例如 #D5EAFF。'
    }
   }
   if(a.index>=4)Object.assign(s,{background:'solid',color:palette[a.index-4]})
  }else if(action==='alpha'||action==='limit'){
   const alpha=action==='alpha'
   const a=await ask(alpha?'背景透明度':'显示条数',alpha?'0 为完全不透明。':'填 0 让组件按剩余空间排列。',['预览'],[[alpha?'0–100':'0–8',String(alpha?100-s.opacity:s.limit)]])
   if(a.index>=0){
    const x=Number(a.values[0])
    if(!Number.isInteger(x)||x<0||x>(alpha?100:8))warning='数值超出范围，请重新输入。'
    else if(alpha)s.opacity=100-x
    else s.limit=x
   }
  }else if(action==='titles')s.titles=!(s.titles??w.titles)
  else if(['hideScore','marks','showDate','lunar'].includes(action))s[action]=!s[action]
 }
}
