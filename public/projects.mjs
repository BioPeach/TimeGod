import {today,shift,summary,stamp,dur,hm,diff} from './core.mjs'
export const priorities={urgent:'紧急',high:'优先',normal:'普通',low:'可稍后'}
export const spans={single:'单次任务',long:'长期任务'}
const patterns=[
 ['写作',/初稿|定稿|改稿|撰写|写作|改文|写文|修订|润色|改论文|写论文/],
 ['资料阅读',/阅读|文献|读书|查阅|检索/],['数据分析',/数据分析|统计|建模|分析数据|清洗|处理数据/],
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
 return [d+'  ·  工作与科研 '+dur(active.reduce((a,x)=>a+x.m,0)),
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
  items.push({kind:'event',cat:pause?'life':'work',title:pause?'休息':'上班',line:pause?'':'日常工作',start:at,running:true,shiftMode:action})
 }
 return {items,remove}
}
