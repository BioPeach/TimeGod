import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {defaults,san,sanTier,sanSeries,sanOverview,summary,joys,joyDelta} from '../public/core.mjs'
import {activities,kcal,fitness,fitnessReminder,workoutList,isWorkout} from '../public/fitness.mjs'
import {extractChat,bindHabits,planBatch} from '../public/conversation.mjs'
import {readCalendars} from '../public/ical-import.mjs'
import {changeShift,classify,shiftLog,orderedTasks,moveTaskOrder} from '../public/projects.mjs'
process.env.TG_DATA=mkdtempSync(path.join(tmpdir(),'timegod-test-'))
const {commit,state,rules,clean}=await import('../store.mjs')
const {assistant}=await import('../api.mjs')
const c=state().config
c.exercise.since='2024-01-01'
c.habits[0].cycle='month';c.habits[0].target=20
assert.equal(rules(c).habits[0].target,20)
assert.throws(()=>rules({...c,habits:[{...c.habits[0],cycle:'week'}]}))
const at='2024-01-04T18:15',d=at.slice(0,10)
assert.equal(san([],c,d,at).value,80)
assert.equal(san([],c,d,d+'T17:59').value,80)
assert.equal(san([{kind:'rest',day:d}],c,d,at).value,80)
assert.equal(kcal(5,60,30),120);assert.equal(kcal(5,null,20),null)
assert(Object.keys(activities).length>30)
const session={kind:'event',title:'测试运动',start:d+'T11:00',end:d+'T11:30',training:{kg:60,type:'walk',met:5}}
assert.equal(san([session,{kind:'habit',habit:'fitness',day:d}],c,d,at).value,90)
assert.equal(fitness([session],c,d,at).streak,1)
commit({rev:0,items:[session],config:c})
assert.throws(()=>commit({rev:1,items:[session]}))
assert.equal(assistant('time_read',{from:d}).rows.length,0)
const x=extractChat('我：上午 9 点到 10 点整理资料\n今天打卡：种花\nAI：明天待办：示例建议\n我：待办：记录花期\n美食：橘子',d,state())
assert.deepEqual(x.items.map(r=>r.kind),['event','habit','task','joy'])
commit({rev:1,items:x.items,config:bindHabits(x.items,state())})
assert.equal(state().config.habits.at(-1).name,'种花')
assert.equal(planBatch('图鉴|设计|画图|紧急|长期',[])[0].span,'long')
assert.equal(classify({title:'整理资料'},[]).line,'整理与归档')
const a=changeShift(null,'work',d+'T08:00')
const b=changeShift({...a.items[0],id:'r1'},'break',d+'T09:00')
assert.equal(summary(b.items,d,'2024-01-05',d+'T09:20').total,80)
assert.match(shiftLog(b.items,d,d+'T09:20'),/1小时/)
const opts={from:'2024-01-01',until:'2024-01-08',categories:c.categories}
const raw=['BEGIN:VCALENDAR','VERSION:2.0','X-WR-CALNAME:工作',
 'BEGIN:VEVENT','UID:u1','DTSTART:20240101T153000Z','DTEND:20240101T161500Z','SUMMARY:晚间','DESCRIPTION:private','RRULE:FREQ=DAILY;COUNT=3','EXDATE:20240102T153000Z','END:VEVENT',
 'BEGIN:VEVENT','UID:u2','DTSTART;VALUE=DATE:20240103','DTEND;VALUE=DATE:20240106','SUMMARY:假期','END:VEVENT',
 'BEGIN:VEVENT','UID:u3','DTSTART;TZID=America/New_York:20240105T090000','DTEND;TZID=America/New_York:20240105T100000','SUMMARY:展览','END:VEVENT',
 'BEGIN:VEVENT','UID:u4','DTSTART:20240106T093000','DTEND:20240106T100000','SUMMARY:放映','RRULE:FREQ=DAILY;COUNT=3','END:VEVENT',
 'BEGIN:VEVENT','UID:u4','RECURRENCE-ID:20240107T093000','DTSTART:20240107T103000','DTEND:20240107T110000','SUMMARY:改期','END:VEVENT',
 'END:VCALENDAR'].join('\r\n')
const res=await readCalendars([{name:'sample.ics',raw}],opts)
assert.equal(res.rows.length,7)
assert.equal(res.rows[0].end,'2024-01-02T00:15')
assert.equal(res.rows[0].note,'')
assert.equal(res.rows[1].allDay,true)
assert.equal(res.rows.find(r=>r.title==='展览').start,'2024-01-05T22:00')
assert.equal(res.rows.find(r=>r.title==='改期').start,'2024-01-07T10:30')
assert(res.rows.every(r=>r.private&&r.cat==='work'))
assert.equal(commit({rev:2,items:res.rows,dedupe:true}).ids.length,7)
assert.equal(commit({rev:3,items:res.rows,dedupe:true}).skipped,7)
assert.equal((await readCalendars([{name:'source.txt',raw:'2024-01-01 12:00|2024-01-01 13:00|生活|午餐'}],opts)).rows.length,1)
console.log('PASS · 习惯目标、运动热量与 SAN、对话、层级、下班、日历时区与重复规则')
const said=text=>extractChat(text,'2024-01-04',{config:c,rows:[]},false,true).items
const spoken=said('上午九点到十点半写方案，明天下午三点提醒我交稿，健身了三十分钟，还吃到了好吃的面包。')
assert.deepEqual(spoken.map(x=>x.kind),['event','task','habit','joy'])
assert.equal(spoken[0].end,'2024-01-04T10:30')
assert.equal(spoken[1].day,'2024-01-05')
assert.equal(spoken[1].at,'15:00')
assert.equal(spoken[1].remind,true)
assert.equal(spoken[2].note,'30 分钟')
assert.equal(said('昨晚十一点半睡到今天早上七点')[0].end,'2024-01-04T07:00')
assert.equal(said('今天下午三点读书一个半小时')[0].end,'2024-01-04T16:30')
assert.equal(said('下周三上午九点提醒我寄信')[0].day,'2024-01-10')
assert.equal(said('今天没健身').length,0)
const hiit={kind:'event',cat:'sport',day:d,title:'hiit',start:d+'T11:15',end:d+'T11:45'}
const gym={kind:'habit',habit:'fitness',day:d}
assert.equal(fitness([hiit],c,d,hiit.end).first,hiit)
assert.equal(fitness([hiit],c,d,hiit.start).first,null)
assert.equal(fitness([gym,hiit,session],c,d,at).done.size,1)
assert.equal(san([hiit,session,gym],c,d,at).value,90)
assert.equal(fitness([{kind:'rest',day:d},hiit],c,d,at).first,hiit)
assert.equal(fitness([hiit],c,d,at).overdue,false)
assert.equal(fitness([],c,d,at).overdue,false)
for(const change of [{allDay:true},{running:true},{cat:'work'},{kind:'task'},{end:d+'T19:00'},{end:hiit.start}]){
 const edited={...hiit,...change}
 assert.equal(isWorkout(edited,at),false)
 assert.equal(fitness([edited],c,d,at).first,null)
 assert.equal(workoutList([edited],c,at).length,0)
}
assert.deepEqual(workoutList([hiit,session,{...hiit,focusId:'f1'}],c,at).map(r=>r.minutes),[15,30])
assert.equal(workoutList([hiit],{exercise:{kg:60}},at)[0].energy,kcal(activities.hiit.met,60,30))
assert.equal(hiit.training,undefined)
assert.equal(hiit.minutes,undefined)
assert.equal(fitness([{...hiit,start:'2024-01-03T23:59',end:d+'T00:30'}],c,d,at).streak,1)
for(const text of ['上午十点到十点半hiit','上午十点到十点半健身']){
 assert.deepEqual(said(text).map(r=>[r.kind,r.cat]),[['event','sport']])
}
console.log('PASS · 日历运动联动健身、手动打卡与计时去重、跨夜、撤回和未结束时段')
assert.equal(said('今天写了一页草稿')[0].kind,'memo')
console.log('PASS · 中文时间、相对日期、一句话多条、未定时间与否定句')

const {set,get,focusStatus,focusAction,finishDue}=await import('../store.mjs')
const {focusMatch,focusClock,focusSegments,currentBlock,invested,projectSummary,eventCount,logbook,logParagraphs,logText}=await import('../public/projects.mjs')
const {hourCells}=await import('../public/charts.mjs')
const {workDocument}=await import('../public/transfer.mjs')
assert.deepEqual(c.categories.map(x=>x.name),['学习','创作','工作','娱乐','睡眠','通勤','运动','语言','社交'])
const prevConfig={...state().config,iosNine:false,categories:[...c.categories.filter(v=>['study','travel','work','sport','sleep','fun'].includes(v.id)),{id:'life',name:'生活',color:'#999999',cost:0}]}
set('rules',prevConfig)
assert.deepEqual(state().config.categories,c.categories)
assert.equal(get('rules').categories.at(-1).id,'life')
assert.equal(clean({kind:'event',start:d+'T12:00',end:d+'T12:10',cat:'life',title:'午饭'},state().config).cat,'travel')
assert.equal(focusMatch({title:'晨跑',cat:'sport'}).line,'跑步')
assert.equal(focusMatch({title:'研究',cat:'study',excludeFocus:true}),null)
assert.equal(focusMatch({title:'自习',project:'手动',cat:'study'}).project,'手动')
assert.equal(focusMatch({title:'地铁',cat:'travel'}),null)
assert.equal(focusMatch({title:'课本',cat:'study',allDay:true}),null)
const date='2025-03-10',next='2025-03-11'
const event=(cat,title,a,b)=>({kind:'event',title,cat,start:date+'T'+a,end:date+'T'+b})
const batch=[event('study','阅读','09:00','09:30'),event('english','语言语法','09:30','10:00'),event('study','阅读','10:00','10:05')]
commit({rev:state().rev,items:batch})
const ms=str=>Date.parse(date+'T'+str+':00+08:00')
const t0=ms('09:15')
const {r,rule}=currentBlock(state().rows,date+'T09:15',c.plans)
assert.equal(rule.line,'阅读')
const start={op:'start',project:rule.project,line:rule.line,title:r.title,link:r.id,follow:true,cat:r.cat,seq:0,minutes:30}
assert.equal(focusClock(focusAction(start,t0).focus,t0),'00:30:00')
assert.throws(()=>focusAction(start,t0))
let paused=focusAction({op:'pause',seq:1},ms('09:20'))
assert.equal(focusClock(paused.focus,ms('09:25')),'00:25:00')
assert.equal(finishDue(ms('10:30')),false)
assert.throws(()=>focusAction({op:'resume',seq:1},ms('09:25')))
focusAction({op:'resume',seq:2},ms('09:25'))
assert.equal(finishDue(ms('09:49')),false)
assert.equal(finishDue(ms('18:01')),true)
assert.equal(finishDue(ms('18:02')),false)
assert.equal(focusStatus().focus,null)
const records=state().rows.filter(x=>x.focusId)
assert.deepEqual(records.map(x=>[x.project,x.line,x.focusMs/60000]),[['学习','阅读',5],['学习','阅读',5],['语言','语法',20]])
assert.ok(records.every(x=>x.private&&x.focusLink))
const o=projectSummary(state().rows,c.plans,date,next)
assert.equal(o.total,65);assert.equal(eventCount(o.slices),3);assert.equal(invested(o.slices,c.plans).total,65)
assert.equal(hourCells(o.slices).get(date+'|9').get('study'),30)
assert.equal(hourCells(o.slices).get(date+'|9').get('english'),30)
const active={...start,follow:false,parts:[],live:ms('23:59')+30000,target:90000}
assert.deepEqual(focusSegments(active,ms('23:59')+180000).map(x=>x.focusMs),[30000,60000])
const hand=focusAction({...start,seq:4,minutes:0},t0);assert.equal(focusClock(hand.focus,t0+92000),'00:01:32')
focusAction({op:'cancel',seq:5},t0+94000)
assert.equal(state().rows.filter(x=>x.focusId).length,3)
const sample=[...state().rows,{kind:'memo',title:'手记',note:'不进入公开文字',day:date,private:true}]
const log=logbook(sample,c,date,'2025-03-17',['study','english'])
assert.equal(log.total,65)
assert.equal(log.daily.length,7)
assert.equal(log.weekly[0].total,35)
assert.match(log.daily[0].entries[0].lead,/09:00–09:30、10:00–10:05/)
const publicLog=logbook(sample,c,date,next,['study','english'],undefined,false)
assert.ok(!logText(logParagraphs(publicLog)).includes('不进入公开文字'))
assert.throws(()=>logParagraphs(log),/选择一天/)
const shared=logbook([
 {...event('study','阅读练习','09:00','09:20'),note:'隐藏备注'},
 {...event('study','外部日历','10:00','10:20'),importRef:'example'},
 {...event('study','个人事项','11:00','11:20'),private:true}
],c,date,next,['study'],undefined,false,false)
assert.equal(shared.total,20)
const plain=logText(logParagraphs(shared))
assert.ok(plain.includes('阅读练习')&&!/隐藏备注|外部日历|个人事项/.test(plain))
assert.throws(()=>clean({kind:'unsupported',day:date},c),/类型无效/)
const paragraphs=logParagraphs(logbook(sample,c,date,next,['study','english']))
assert.ok(logText(paragraphs).includes('不进入公开文字'))
const output=Buffer.from(await workDocument(paragraphs).arrayBuffer())
const endAt=output.length-22
assert.equal(output.readUInt32LE(endAt),0x06054b50)
let offset=output.readUInt32LE(endAt+16)
for(let i=0;i<output.readUInt16LE(endAt+10);i++){
 assert.equal(output.readUInt32LE(offset),0x02014b50)
 assert.equal(output.readUInt32LE(output.readUInt32LE(offset+42)),0x04034b50)
 offset+=46+output.readUInt16LE(offset+28)
}
assert.equal(offset,endAt)
console.log('PASS · 九分类兼容、自动跨项目、暂停、计时恢复、延后结算、去重、时块、日志与 DOCX 容器')

{
 const tasks=[{id:'a',priority:'normal',day:'2026-03-07'},{id:'b',priority:'high'},{id:'c',priority:'normal',day:'2026-03-06'},{id:'d',priority:'low'}]
 const auto=orderedTasks(tasks)
 assert.deepEqual(auto.map(x=>x.id),['b','c','a','d'])
 const ids=moveTaskOrder(auto,['b','a','d'],'d',0)
 assert.deepEqual(ids,['d','c','b','a'])
 assert.deepEqual(orderedTasks([...tasks,{id:'e',priority:'urgent'}],ids).map(r=>r.id),[...ids,'e'])
 assert.throws(()=>moveTaskOrder(auto,['a','a'],'a',1))
 assert.throws(()=>moveTaskOrder(auto,['a','z'],'z',0))
 assert.throws(()=>rules({...state().config,taskOrder:['a','a']}))
 const created=commit({rev:state().rev,items:tasks.map(({id,...t})=>({...t,kind:'task',title:id,project:id==='a'?'项目一':'项目二'}))})
 const prev=state(),order=created.ids.slice().reverse()
 commit({rev:prev.rev,config:{...prev.config,taskOrder:order,taskFlat:true}})
 assert.deepEqual(state().rows,prev.rows)
 assert.deepEqual(state().config.taskOrder,order)
 assert.equal(state().config.taskFlat,true)
 assert.throws(()=>commit({rev:prev.rev,remove:[order[0]]}),{code:'REVISION_CONFLICT'})
 commit({rev:state().rev,remove:[order[0]]})
 assert.deepEqual(state().config.taskOrder,order.slice(1))
 commit({rev:state().rev,undo:true})
 assert.deepEqual(state().config.taskOrder,order)
 console.log('PASS · 待办可见项排序、保留筛选位置、保存与撤销、冲突保护')
}
{
 const end='2024-01-05T00:00',last='2024-01-04T23:59'
 const points=v=>v.map(x=>sanTier(x))
 assert.deepEqual(points([-999,-40,-20,0,20,40,60,80,100,120,140,950]),[0,0,1,2,3,4,5,6,7,8,9,9])
 assert.deepEqual(points([-20.1,-.1,19.9,39.9,59.9,79.9,99.9,119.9,139.9]),[0,1,2,3,4,5,6,7,8])
 const idle=['2024-01-01','2024-01-02','2024-01-03',d]
 assert.deepEqual(idle.map(date=>fitness([],c,date,end).delta),[-2,-4,-6,-8])
 assert.equal(fitness([],c,d,last).delta,0)
 assert.equal(fitness([],c,'2023-12-31',end).delta,0)
 assert.equal(fitnessReminder([],c,end).overdue,true)
 assert.equal(fitnessReminder([{...gym,day:'2024-01-05'}],c,end).overdue,false)
 assert.equal(fitness([{kind:'rest',day:d}],c,d,end).delta,0)
 assert.equal(fitness([{kind:'rest',day:'2024-01-03'}],c,d,end).delta,-2)
 assert.equal(fitness([{...gym,day:'2024-01-02'}],c,d,end).delta,-4)
 assert.equal(fitness([gym,hiit,session],c,d,end).delta,10)
 const cfg=structuredClone(c)
 cfg.exercise={...cfg.exercise,bonus:12,cost:1,step:.5,at:'17:30',days:2}
 assert.equal(fitness([],rules(cfg),d,at).delta,-2.5)
 assert.equal(fitness([gym],rules(cfg),d,at).delta,12)
 assert.equal(fitness([],rules(cfg),d,d+'T17:29').delta,0)
 assert.throws(()=>rules({...cfg,exercise:{...cfg.exercise,at:'24:01'}}))
 assert.throws(()=>rules({...cfg,exercise:{...cfg.exercise,step:-1}}))
 const play={kind:'event',title:'SECRET-PRIVATE',cat:'fun',start:d+'T10:00',end:d+'T13:00',note:'hidden-note',project:'hidden-project'}
 // Keep the walkthrough in the guide in sync with the defaults.
 const sampleDay=[
  {kind:'event',cat:'work',start:d+'T09:00',end:d+'T11:00'},
  {kind:'task',done:d},
  {kind:'joy',day:d,at:'12:00',tag:'food',mult:1},
  {kind:'event',cat:'sport',start:d+'T17:30',end:d+'T18:00'},
  {...play,start:d+'T20:00',end:d+'T21:30'}
 ]
 const checkpoints=['11:00','11:15','12:00','18:00','21:30']
 assert.deepEqual(checkpoints.map((time,i)=>san(sampleDay.slice(0,i+1),c,d,d+'T'+time).value),[74,76,81,91,106])
 assert.equal(san(sampleDay,c,d,end).value,106)
 assert.equal(sanTier(106),7)
 const flat={...c,exercise:{...c.exercise,cost:1,step:0}}
 assert.deepEqual(idle.map(day=>fitness([],flat,day,end).delta),[-1,-1,-1,-1])
 const rewardOnly={...flat,exercise:{...flat.exercise,cost:0}}
 assert.equal(fitness([],rewardOnly,d,end).delta,0)
 assert.equal(fitness([gym],rewardOnly,d,end).delta,10)
 assert.equal(san([play],c,d,at).value,110)
 assert.equal(san([play],c,d,d+'T10:30').value,85)
 assert.equal(san([play,play],c,d,at).value,110)
 assert.equal(san([{...play,allDay:true}],c,d,at).value,80)
 assert.equal(san([{...play,start:'2024-01-03T23:00',end:d+'T00:30'}],c,d,at).value,85)
 const changed=structuredClone(c)
 changed.categories.find(x=>x.id==='fun').cost=45
 assert.equal(san([play],rules(changed),d,at).value,-55)
 changed.categories.find(x=>x.id==='fun').cost=-25
 assert.equal(san([play],rules(changed),d,at).value,155)
 changed.san.start=-123;assert.equal(san([],rules(changed),d,at).value,-123)
 changed.san.start=220;assert.equal(san([],rules(changed),d,at).value,220)
 changed.categories.push({id:'newCat',name:'hidden-name',cost:-3,color:'#afafa0'})
 const test=[{...play,private:true},{...play,cat:'newCat',start:d+'T13:30',end:d+'T14:30'},{...gym,title:'hidden-exercise'}]
 const safe=sanSeries(test,changed,'2024-01-01',at)
 assert.equal(safe.length,7);assert.equal(safe[3].value,308)
 assert.deepEqual(safe[3].causes,[{reason:'私人记录',delta:75},{reason:'运动奖励',delta:10},{reason:'其他活动',delta:3}])
 assert.equal(safe[4].value,null)
 const later={...c,exercise:{...c.exercise,since:'2024-02-01'}}
 const reset=[{...gym,day:'2023-12-31'},{...gym,day:'2024-01-06'}]
 assert.deepEqual(['01','02','03','04','05','06','07','08'].map(x=>fitness(reset,later,'2024-01-'+x,'2024-02-15T12:00').delta),[-2,-4,-6,-8,-10,10,-2,-4])
 const chart=sanOverview(reset,later,'2024-01-01','2024-01-08','2024-02-15T12:00')
 assert.deepEqual(chart.points.map(p=>p.value),[78,76,74,72,70,90,78])
 assert.equal(chart.avg,76.9)
 const withEmpty={...c,exercise:{...c.exercise,since:'2025-01-01'}}
 const year=sanOverview([play,{...play,start:'2024-02-03T01:00',end:'2024-02-03T02:00'},{...play,start:'2024-02-04T01:00',end:'2024-02-04T02:00'}],withEmpty,'2024-01-01','2025-01-01','2024-02-17T11:00')
 assert.equal(year.avg,96.7)
 assert.equal(year.count,3)
 assert.equal(year.points.length,12)
 assert.deepEqual(year.points.slice(0,3).map(x=>x.value),[110,90,null])
 assert.equal(sanOverview([],withEmpty,'2024-02-01','2024-03-01',at).points.length,29)
 assert.deepEqual(sanSeries([{...hiit,private:true}],c,d,at)[0].causes,[{reason:'私人记录',delta:10}])
 assert.equal(sanSeries([],c,d,last)[0].value,null)
 assert.equal(sanSeries([],c,d,end)[0].value,72)
 assert(!/hidden|SECRET|T10:00|newCat/.test(JSON.stringify(safe)))
 console.log('PASS · SAN 双向计分、十档表情、跨午夜递增、补记和折线统计')
}

{
 const bad={kind:'joy',tag:'bad',day:d,at:'14:00',title:'雨天忘带伞'}
 const good={...bad,tag:'food',title:'午后甜点',mult:2}
 assert.equal(joys.bad,'糟心事')
 assert.ok(!('bad' in rules(c).san))
 const write=items=>assistant('time_write',{rev:state().rev,items})
 const rev=state().rev
 for(const deduct of [undefined,null,'',0,-1,'3',0.01,2.34,10000.1,Infinity,NaN]){
  assert.throws(()=>write([{...bad,deduct}]),/扣分/)
  assert.throws(()=>clean({...bad,deduct},c),/扣分/)
 }
 assert.equal(state().rev,rev)
 for(const deduct of [0.1,2.3,10000]){
  const item=clean({...bad,deduct,mult:20},c)
  assert.equal(joyDelta(item,c),-deduct)
  assert.ok(!('mult' in item))
 }
 const saved=write([{...bad,deduct:4.5}])
 const id=saved.ids[0],current=()=>state().rows.filter(r=>r.id===id)
 assert.equal(joyDelta(good,c),10)
 assert.equal(san(current(),c,d,d+'T13:59').value,80)
 const score=san([...current(),good],c,d,at)
 assert.equal(score.value,85.5)
 assert.equal(score.plus,10)
 assert.equal(score.minus,4.5)
 assert.equal(score.items.find(x=>x.id===id).detail,'糟心事 · 扣 4.5 分')
 assert.equal(summary([...current(),good],d,'2024-01-05',at).moments,1)
 assert.deepEqual(sanSeries(current(),c,d,at)[0].causes,[{reason:'糟心事',delta:-4.5}])
 write([{id,deduct:7}])
 assert.equal(san(current(),c,d,at).value,73)
 const undo=()=>commit({rev:state().rev,undo:true})
 undo()
 assert.equal(current()[0].deduct,4.5)
 write([{id,tag:'food',mult:2}])
 assert.ok(!('deduct' in current()[0]))
 assert.equal(san(current(),c,d,at).value,90)
 assert.throws(()=>write([{id,tag:'bad'}]),/扣分/)
 write([{id,tag:'bad',deduct:3.7}])
 assert.ok(!('mult' in current()[0]))
 commit({rev:state().rev,remove:[id]})
 assert.equal(san(current(),c,d,at).value,80)
 undo()
 assert.equal(san(current(),c,d,at).value,76.3)
 const {modelDraft}=await import('../api.mjs')
 const fetchBefore=globalThis.fetch
 try{
  set('model',{url:'https://example.invalid',model:'test'})
  globalThis.fetch=async()=>Response.json({choices:[{message:{content:JSON.stringify({items:[{...bad,deduct:4.5}]})}}]})
  await assert.rejects(modelDraft('糟心事，等了4.5分钟'),/扣分/)
  await assert.rejects(modelDraft('糟心事，计时多扣了4.5分钟'),/扣分/)
  assert.equal((await modelDraft('糟心事，雨天忘带伞，扣 4.5 分'))[0].deduct,4.5)
 }finally{globalThis.fetch=fetchBefore;set('model',null)}
 console.log('PASS · 糟心事逐条扣分、必填校验、修改删除与撤销、快乐统计独立、拒绝推测分值')
}
