import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {defaults,san,summary} from '../public/core.mjs'
import {activities,kcal,fitness} from '../public/fitness.mjs'
import {extractChat,bindHabits,planBatch} from '../public/conversation.mjs'
import {readCalendars} from '../public/ical-import.mjs'
import {changeShift,classify,shiftLog} from '../public/projects.mjs'
process.env.TG_DATA=mkdtempSync(path.join(tmpdir(),'timegod-test-'))
const {commit,state,rules,clean}=await import('../store.mjs')
const {assistant}=await import('../api.mjs')
const c=state().config
c.exercise.since='2024-01-01'
c.habits[0].cycle='month';c.habits[0].target=20
assert.equal(rules(c).habits[0].target,20)
assert.throws(()=>rules({...c,habits:[{...c.habits[0],cycle:'week'}]}))
const at='2024-01-04T18:15',d=at.slice(0,10)
assert.equal(san([],c,d,at).value,76)
assert.equal(san([],c,d,d+'T17:59').value,80)
assert.equal(san([{kind:'rest',day:d}],c,d,at).value,80)
assert.equal(kcal(5,60,30),120);assert.equal(kcal(5,null,20),null)
assert(Object.keys(activities).length>30)
const session={kind:'event',title:'测试运动',start:d+'T11:00',end:d+'T11:30',training:{kg:60,type:'walk',met:5}}
assert.equal(san([session,{kind:'habit',habit:'fitness',day:d}],c,d,at).value,85)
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
assert.equal(said('今天写了一页草稿')[0].kind,'memo')
console.log('PASS · 中文时间、相对日期、一句话多条、未定时间与否定句')
