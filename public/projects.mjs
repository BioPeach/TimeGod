import {today,shift,summary,stamp,dur,hm,diff,days,short,mday,weekday,week} from './core.mjs'
export const priorities={urgent:'紧急',high:'优先',normal:'普通',low:'可稍后'}
export const spans={single:'单次任务',long:'长期任务'}

export function orderedTasks(tasks,order=[]){
 const ranks=new Map(order.map((id,i)=>[id,i])),levels=Object.keys(priorities)
 return [...tasks].sort((x,y)=>(ranks.get(x.id)??order.length)-(ranks.get(y.id)??order.length)
  ||levels.indexOf(x.priority||'normal')-levels.indexOf(y.priority||'normal')
  ||(x.day||'9999').localeCompare(y.day||'9999')||(x.at||'').localeCompare(y.at||''))
}

// Move only visible IDs. Other filters, collapsed groups and completed tasks keep their slots.
export function moveTaskOrder(tasks,visible,id,to){
 const ids=tasks.map(r=>r.id),subset=new Set(visible),from=visible.indexOf(id)
 if(from<0||!Number.isInteger(to)||to<0||to>=visible.length||subset.size!==visible.length||ids.filter(k=>subset.has(k)).length!==visible.length)throw Error('待办已变化，请重新选择位置')
 if(from===to)return ids
 const order=[...visible]
 order.splice(from,1)
 order.splice(to,0,id)
 let i=0
 return ids.map(k=>subset.has(k)?order[i++]:k)
}
const patterns=[
 ['写作',/初稿|定稿|改稿|撰写|写作|改文|写文|修订|润色|改论文|写论文/],
 ['资料阅读',/阅读|精读|读书|查阅|检索/],['数据分析',/数据分析|统计|建模|分析数据|清洗|处理数据/],
 ['设计与制图',/设计|排版|配图|绘图|插图|画图|做图/],['开发',/编程|代码|写程序|开发|调试|修复|测试/],
 ['沟通与会议',/沟通|例会|讨论|邮件|开会|复盘会|联系|汇报|会议/],
 ['整理与归档',/归档|整理|备份|汇总/],['准备与计划',/准备|排期|规划|安排|计划/]
]
const norm=s=>(s||'').toLowerCase().replace(/[\s·｜|，。:：\-]/g,'')
export function classify(x,rows){
 const t=norm(x.title)
 let best=0,found
 if(!t)return {}
 for(const r of rows){
  if(!['task','event','memo'].includes(r.kind)||(!r.project&&!r.line)||r.private&&!x.private||r.importRef||x.project&&r.project!==x.project)continue
  const p=norm(r.project),q=norm(r.line),u=norm(r.title)
  const pts=r.id===x.taskId?100:(t===u?50:u.length>=4&&t.includes(u)?20:0)+(p.length>=2&&t.includes(p)?6:0)+(q.length>=2&&t.includes(q)?12:0)
  if(pts>best){found=r;best=pts}
 }
 const project=x.project||found?.project||''
 const line=x.line||(best>=12?found?.line:'')||patterns.find(([,re])=>re.test(t))?.[0]||''
 return {project,line}
}
export function groupSlices(slices,key){
 const map=new Map()
 for(const x of slices){
  const k=key(x.r)
  if(!map.has(k))map.set(k,{name:k,total:0,rows:[]})
  const o=map.get(k);o.total+=x.m;o.rows.push(x)
 }
 return [...map.values()].sort((x,y)=>y.total-x.total)
}
export function shiftLog(rows,d=today(),now=stamp()){
 const stats=summary(rows,d,shift(d,1),now)
 const active=stats.slices.filter(x=>['work','study'].includes(x.r.cat)||x.r.shiftMode==='work'||x.r.taskId)
 const tasks=rows.filter(r=>r.kind==='task')
 const label=r=>[r.project,r.line,r.title].filter(Boolean).join(' / ')
 const lines=(a,fn)=>a.length?a.map(r=>'· '+fn(r)).join('\n'):'· 暂无'
 const done=tasks.filter(r=>r.done===d)
 const wins=[...new Set(active.filter(x=>x.r.win&&x.r.end<=now&&x.r.end.startsWith(d)).map(x=>x.r))]
 const open=tasks.filter(r=>!r.done).sort((a,b)=>Object.keys(priorities).indexOf(a.priority||'normal')-Object.keys(priorities).indexOf(b.priority||'normal')||(a.day||'9999').localeCompare(b.day||'9999'))
 const remaining=open.filter(r=>r.active||r.day&&r.day<=d||active.some(x=>x.r.taskId===r.id))
 return [d+'  ·  工作与学习 '+dur(active.reduce((a,x)=>a+x.m,0)),
 '今日完成 '+done.length+' 项待办，记录 '+wins.length+' 项成果\n'+lines([...done,...wins],label),
 '还要继续 '+remaining.length+' 项\n'+lines(remaining,r=>'['+priorities[r.priority||'normal']+'] '+label(r)+(r.day?' · '+r.day:'')),
 '其余未完成 '+(open.length-remaining.length)+' 项\n'+lines(open.filter(r=>!remaining.includes(r)),r=>label(r)+(r.day?' · '+r.day:'')),
 '时间明细\n'+lines(active,x=>hm(x.start)+'–'+hm(x.to)+'  '+label(x.r)),'明天先做什么\n'].join('\n\n')
}
export function changeShift(current,action,at=stamp()){
 const items=[],remove=[]
 if(current){
  if(at>current.start)items.push({...current,running:false,end:at})
  else if(current.shiftMode&&at===current.start&&!current.note&&!current.taskId)remove.push(current.id)
  else throw Error('这段计时未满一分钟，请先编辑开始时间或稍后再试')
 }
 if(action!=='off'){
  const pause=action==='break'
  items.push({kind:'event',cat:pause?'travel':'work',title:pause?'休息':'上班',line:pause?'':'日常工作',start:at,running:true,shiftMode:action})
 }
 return {items,remove}
}

// Focus projects are an independent dimension. A rule changes the view, never the source event.
export const defaultPlans=[
 {name:'学习',cat:'study',color:'#9762DA',match:'学习,自习',lines:[['阅读','读书,精读,阅读'],['课程','听课,讲座,上课'],['笔记','摘录,笔记']]},
 {name:'创作',cat:'create',color:'#F78B52',match:'创作',lines:[['写作','初稿,写作,修订'],['设计','设计,配色,插画,绘画,排版']]},
 {name:'工作',cat:'work',color:'#72AD48',match:'工作',lines:[['会议','例会,讨论,开会'],['整理','整理,归档,汇总']]},
 {name:'运动',cat:'sport',color:'#6652CC',match:'运动,健身',lines:[['跑步','夜跑,晨跑,慢跑'],['瑜伽','瑜伽'],['步行','快走,散步']]},
 {name:'语言',cat:'english',color:'#DB518D',match:'英语,外语',lines:[['语法','语法'],['词汇','背词,单词'],['听力','听力,听写']]}
]
export function focusMatch(r,plans=defaultPlans){
 if(!r||r.excludeFocus||r.allDay||r.shiftMode&&!r.project)return null
 const t=norm(r.title),hit=k=>(k||'').split(/[,，、\n]/).map(norm).filter(Boolean).reduce((m,w)=>t.includes(w)?Math.max(m,w.length):m,0)
 const manual=r.project?.trim()
 if(manual)return {project:manual,line:r.line||'',auto:false}
 if(!r.cat||['sleep','travel'].includes(r.cat)&&!plans.some(p=>p.cat===r.cat))return null
 let best=0,result=null
 for(const p of plans){
  if(p.cat!==r.cat)continue
  let score=Math.max(hit(p.match),hit(p.name)),line=''
  const matched=p.lines.map(([label,words])=>[label,Math.max(hit(words),hit(label))]).sort((a,b)=>b[1]-a[1])[0]
  if(matched?.[1]){score+=matched[1]+2;line=matched[0]}
  const base=defaultPlans.some(x=>x.cat===p.cat&&x.name===p.name)
  if(!score&&base)score=.5
  if(score<=best)continue
  best=score
  result={project:p.name,line:r.line||line,auto:true}
 }
 return result
}
export function invested(slices,plans){
 const items=[],groups=new Map()
 for(const x of slices){
  const rule=focusMatch(x.r,plans)
  if(!rule)continue
  const part={...x,r:{...x.r,project:rule.project,line:rule.line},auto:rule.auto}
  const p=groups.get(rule.project)||{name:rule.project,total:0,rows:[],color:plans.find(k=>k.name===rule.project)?.color||'#8F76DD'}
  p.total+=x.m;p.rows.push(part);groups.set(rule.project,p)
  items.push(part)
 }
 return {items,groups:[...groups.values()].sort((x,y)=>y.total-x.total),total:items.reduce((n,x)=>n+x.m,0)}
}
export function currentBlock(rows,now,plans){
 const active=rows.filter(r=>r.kind==='event'&&!r.allDay&&!r.excludeFocus&&!r.focusId&&r.start<=now&&(r.running||r.end>now)&&!r.shiftMode)
 const choices=active.map(r=>({r,rule:focusMatch(r,plans)})).filter(o=>o.rule)
 choices.sort((a,b)=>b.r.start.localeCompare(a.r.start)||(b.r.updated||0)-(a.r.updated||0))
 return choices[0]
}
export function focusTime(f,now=Date.now()){
 const used=f.parts.reduce((t,p)=>t+p[1]-p[0],0)
 return {used,elapsed:used+(f.live==null?0:Math.max(0,Math.min(now,f.target?f.live+f.target-used:now)-f.live)),due:f.target&&f.live!=null?f.live+f.target-used:null}
}
export function focusClock(f,now=Date.now()){
 const {elapsed}=focusTime(f,now)
 const sec=f.target?Math.ceil((f.target-elapsed)/1000):Math.floor(elapsed/1000)
 return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function focusSegments(f,now=Date.now(),rows=[],plans=defaultPlans){
 const {due}=focusTime(f,now),parts=f.parts.slice()
 if(f.live!=null)parts.push([f.live,Math.min(now,due??now)])
 const out=[],epoch=x=>Date.parse(x+'+08:00')
 for(const [lo,hi] of parts){
  if(hi<=lo)continue
  const points=new Set([lo,hi])
  const source=f.follow?rows.filter(r=>r.kind==='event'&&!r.focusId&&!r.shiftMode&&!r.allDay&&r.start<=stamp(hi)&&(r.running||r.end>stamp(lo))):[]
  for(const r of source)for(const at of [epoch(r.start),epoch(r.end)])if(at>lo&&at<hi)points.add(at)
  for(let mid=epoch(shift(stamp(lo).slice(0,10),1)+'T00:00');mid<hi;mid+=86400000)points.add(mid)
  const sorted=[...points].sort((a,b)=>a-b)
  for(let i=1;i<sorted.length;i++){
   const start=stamp(sorted[i-1]),end=stamp(sorted[i]),focusMs=sorted[i]-sorted[i-1]
   const block=currentBlock(source,start,plans)
   const chosen=block?{cat:block.r.cat,title:block.r.title,project:block.rule.project,line:block.rule.line,focusLink:block.r.id}:
     {cat:f.cat,title:f.title,project:f.project,line:f.line,focusLink:f.follow?'':f.link}
   const earlier=out.at(-1)
   if(earlier&&earlier.end>=start&&earlier.focusLink===chosen.focusLink&&earlier.start.slice(0,10)===start.slice(0,10)){
    earlier.end=end;earlier.focusMs+=focusMs
   }else out.push({start,end,focusMs,...chosen})
  }
 }
 // The calendar is minute-based. The timer retains its actual milliseconds separately.
 for(const row of out)if(row.end===row.start)row.end=stamp(epoch(row.start)+60000)
 return out
}

// Resolve projects at read time. Reclassifying a calendar doesn't rewrite any imported event.
export function projectSummary(rows,plans,a,b,now=stamp()){
 const o=summary(rows,a,b,now)
 o.slices=o.slices.map(x=>{
  const rule=focusMatch(x.r,plans)
  return rule?{...x,r:{...x.r,project:rule.project,line:rule.line},auto:rule.auto}:x
 })
 o.projects=groupSlices(o.slices,r=>r.project||'未分项目').map(g=>[g.name,g.total])
 return o
}
export const eventCount=slices=>new Set(slices.map(({r})=>r.focusLink||r.focusId||r.id)).size
const howLong=m=>(m>=60?Math.floor(m/60)+' 小时':'')+(m%60||!m?(m>=60?' ':'')+m%60+' 分钟':'')
const uniq=list=>[...new Set(list.filter(Boolean))]
export function logbook(rows,config,a,b,cats,now=stamp(),privateText=true,notes=true){
 const o=projectSummary(rows,config.plans,a,b,now)
 const allow=r=>privateText||(!r.private&&!r.importRef)
 const blocks=o.slices.filter(x=>allow(x.r)&&cats.includes(x.r.cat))
 const sources=new Map(rows.filter(r=>r.kind==='event'&&allow(r)).map(r=>[r.id,r]))
 const name=r=>r.project||config.categories.find(x=>x.id===r.cat)?.name||'其他'
 const memos=rows.filter(r=>r.kind==='memo'&&r.day>=a&&r.day<b&&allow(r))
 const daily=days(a,b).map(day=>{
  const list=blocks.filter(x=>x.day===day),total=list.reduce((a,x)=>a+x.m,0)
  const map=new Map()
  for(const x of list){
   const r=x.r,project=name(r),key=JSON.stringify([project,r.line||'',r.title])
   const item=map.get(key)||{id:r.focusLink&&sources.has(r.focusLink)?r.focusLink:r.id,project,line:r.line,title:r.title,mins:0,spans:[],notes:[],day}
   if(item.spans.at(-1)?.[1]===x.start)item.spans.at(-1)[1]=x.to
   else item.spans.push([x.start,x.to])
   item.mins+=x.m
   if(notes){
    const source=sources.get(r.focusLink)
    if(source?.note&&r.title===source.title)item.notes.push(source.note)
    if(r.note)item.notes.push(r.note)
   }
   map.set(key,item)
  }
  const entries=[...map.values()].map(x=>({...x,
   lead:x.spans.map(([l,h])=>hm(l)+'–'+hm(h)).join('、')+'｜'+uniq([x.project,x.line]).join(' / ')+'，'+howLong(x.mins),
   body:uniq([x.title!==x.line&&x.title!==x.project?x.title:'',...x.notes]).join('。').replace(/。+/g,'。')
  }))
  const extra=memos.filter(x=>x.day===day).map(x=>({id:x.id,day,project:x.project||'工作手记',mins:0,lead:uniq([x.project,x.line,x.title]).join(' / '),body:notes?x.note:''}))
  const all=[...entries,...extra]
  return {day,total,entries:all,title:short(day)+' 周'+week[weekday(day)]+'｜'+(total?howLong(total):'暂无工时记录')}
 })
 const groups=new Map()
 for(const day of daily)for(const x of day.entries){
  const g=groups.get(x.project)||{name:x.project,total:0,entries:[]}
  g.total+=x.mins
  let row=g.entries.at(-1)
  if(row?.day!==x.day){
   row={day:x.day,mins:0,parts:[]}
   g.entries.push(row)
  }
  row.mins+=x.mins
  row.lead=short(x.day)+'｜'+(row.mins?howLong(row.mins):'手记')
  row.parts.push(uniq([x.mins?x.line:x.lead,x.body]).join('　')||x.title)
  row.body=uniq(row.parts).join('。').replace(/。+/g,'。')
  groups.set(x.project,g)
 }
 const total=daily.reduce((a,x)=>a+x.total,0)
 const weekly=[...groups.values()].sort((x,y)=>y.total-x.total).map(x=>({...x,title:x.name+(x.total?'｜'+howLong(x.total):'')}))
 return {a,b,daily,weekly,total,title:'本周工作日志｜'+mday(a)+'–'+mday(shift(b,-1))+'｜北京时间',sub:'累计 '+howLong(total)+'，共 '+daily.filter(x=>x.total).length+' 天有工时记录。'}
}
export function logParagraphs(book){
 if(book.daily.length!==1||book.b!==shift(book.a,1))throw Error('请先选择一天')
 const [day]=book.daily
 return [{text:day.title,level:1,keep:!!day.entries.length},
  ...day.entries.map(row=>({text:row.lead,body:row.body||'',list:true}))]
}
export const logText=paragraphs=>paragraphs.map(x=>(x.level?'\n':x.list?'• ':'')+x.text+(x.body?'　'+x.body:'')).join('\n').trim()
