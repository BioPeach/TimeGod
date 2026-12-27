import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {today,shift} from '../public/core.mjs'
import {initialWidgets,mergeWidget,widgetPrefs,widgetData,widgetArt,desktopSlots,edit,newCache,pullRequest,accept,widgetDrafts,resolveOne} from '../public/pocket.mjs'
import {themes,imageFor,coverOf,originLabel,linkedStyle} from '../public/covers.mjs'
import {holiday,sources} from '../public/holidays.mjs'
import {parseNotice,readPublished} from '../holiday-source.mjs'
import {createRequire} from 'node:module'
process.env.TG_TEST='1'
process.env.TG_DATA=fs.mkdtempSync(path.join(tmpdir(),'tg-independent-'))
const {state,commit}=await import('../store.mjs')
const {widgetPayload,updateWidgets,widgetSettings}=await import('../widgets.mjs')
const {reconcile}=await import('../pocket-server.mjs')
const lunar=createRequire(import.meta.url)('../public/lib/lunar.js')
const legacy={kind:'birthday',month:2,num:11,title:'测试阳历',note:'出生日期为 1998 年 2 月 11 日。'}
assert.equal(originLabel(legacy),'1998.02.11')
assert.equal(originLabel({...legacy,month:3}),'公历3月11日')
for(const key of Object.keys(themes))assert.ok(imageFor(key).startsWith('data:image/jpeg;base64,/9j/'))
commit({rev:0,items:[legacy,{kind:'birthday',month:1,num:15,lunar:true,title:'测试元宵'},{kind:'count',day:shift(today(),-430),title:'相遇纪念日'}]})
let s=state()
const b=s.rows.find(x=>!x.lunar&&x.kind==='birthday')
const trip=s.rows.find(x=>x.kind==='count')
const lunarB=s.rows.find(x=>x.lunar)
const testDay='2026-12-27'
const art=(w,k,id,rows=s.rows)=>{
 const p=widgetPrefs(w,k,id,rows)
 return widgetArt(widgetData(rows,s.config,p,testDay,lunar),k)
}
const cat={size:'small',mode:'cat',style:{background:'theme',hideScore:true,opacity:79}}
const days={size:'small',mode:'days',style:linkedStyle(b.id)}
const original=initialWidgets()
assert.equal(art(original,'small','days').photo,imageFor('cake'))
assert.equal(art(original,'small','cat').photo,'')
let w=mergeWidget(mergeWidget(original,days),cat)
for(let i=0;i<5;i++){
 w=mergeWidget(JSON.parse(JSON.stringify(w)),i%2?cat:days)
 const a=art(w,'small',' Cat '),d=art(w,'small','days')
 assert.equal(a.photo,'')
 assert.equal(a.elements[0].a,.79)
 assert.ok(a.elements.some(x=>x.kind==='cat'))
 assert.equal(d.photo,imageFor('cake'))
 assert.ok(!d.elements.some(x=>x.kind==='box'||x.kind==='cat'))
 assert.ok(d.elements.some(x=>x.text==='1998.02.11'))
 assert.ok(d.elements.some(x=>x.text==='46'))
 assert.ok(!JSON.stringify(d).includes('测试阳历'))
}
const pool=widgetDrafts(w,s.rows)
pool.pick('small','cat').style.color='#123456'
assert.notEqual(pool.pick('small','days').style.color,'#123456')
const enabled=desktopSlots({...w,enabled:['small']},'small','cat',true)
assert.deepEqual(enabled,['small-days','small-cat'])
const cfg=updateWidgets({...w,enabled})
assert.deepEqual(widgetSettings().enabled,enabled)
const panels=widgetPayload(s,cfg).panels
assert.equal(panels['small-cat'].photo,'')
assert.ok(panels['small-days'].photo.startsWith('/9j/'))
assert.equal(panels['small-cat'].w,panels['small-days'].w)
assert.equal(coverOf(lunarB),'spring')
assert.equal(coverOf(trip),'love')
for(const size of ['large','medium','small']){
 const f=art(mergeWidget(w,{...days,size,style:linkedStyle(lunarB.id)}),size,'days')
 assert.equal(f.photo,imageFor('spring'))
 const p=f.elements[0]
 assert.equal(p.width,p.height);assert.ok(p.width>=f.w&&p.height>=f.h)
 assert.equal(2*p.x+p.width,f.w);assert.equal(2*p.y+p.height,f.h)
 assert.ok(f.elements.some(x=>x.text==='农历1月15日'))
}
console.log('PASS · 两端同尺寸独立样式、重复切换与重载、出生日期与下次生日、三种封面比例')
const round=c=>accept(c,reconcile(pullRequest(c)))
let c=round(newCache())
assert.ok(c.rows.find(x=>x.id===trip.id))
const edited=(c,id,cover)=>edit(c,{rev:c.rev,items:[{id,cover}]}).cache
c=round(edited(c,b.id,imageFor('tide')))
assert.equal(state().rows.find(x=>x.id===b.id).cover,imageFor('tide'))
assert.equal(art(w,'small','days',c.rows).photo,imageFor('tide'))
c=edited(c,b.id,'love')
const curr=state()
commit({rev:curr.rev,items:[{...curr.rows.find(r=>r.id===b.id),cover:'study'}]})
c=round(c)
assert.equal(c.conflicts[0].row.cover,'study')
c=resolveOne(c,b.id,'computer')
assert.equal(art(w,'small','days',c.rows).photo,imageFor('study'))
assert.equal(art(w,'small','cat',c.rows).photo,'')
c=round(edited(c,b.id,''))
assert.equal(art(w,'small','days',c.rows).photo,imageFor('cake'))
assert.throws(()=>edited(c,b.id,'https://example.invalid/'),/背景/)
console.log('PASS · 自选图片双向同步、修改冲突、跟随记录与自动配图、拒绝外部图片')
const ns=sources()
for(const [y,[rest,work]] of Object.entries({2024:[28,8],2025:[28,5],2026:[33,6],2027:[29,5]})){
 const values=Object.values(ns[y].days)
 assert.equal(values.filter(x=>x[0]==='休').length,rest)
 assert.equal(values.filter(x=>x[0]==='班').length,work)
}
assert.equal(holiday('2026-12-27'),null)
assert.equal(holiday('2027-01-31').mark,'班')
assert.equal(holiday('2027-02-06').name,'春节')
assert.equal(holiday('2027-02-14').mark,'班')
assert.equal(holiday('2027-02-20'),null)
assert.equal(holiday('2028-01-01'),null)
const month=widgetArt({...widgetData([],s.config,original,'2027-02-01',lunar),widgets:original},'small','month')
assert.equal(month.elements.filter(x=>x.text==='休').length,9)
assert.equal(month.elements.filter(x=>x.text==='班').length,1)
const address=ns[2027].url
assert.throws(()=>parseNotice('',2027,address))
await assert.rejects(readPublished([2027],async()=>JSON.stringify([{TITLE:'国务院办公厅关于2027年部分节假日安排的通知',URL:'https://example.invalid/fake'}])))
const {checkHolidays,holidayData}=await import('../holiday-update.mjs')
const saved=holidayData()
await assert.rejects(checkHolidays(true,async()=>{throw Error('offline')}))
assert.deepEqual(holidayData(),saved)
const check=await checkHolidays(true,async years=>{assert.deepEqual(years,[2026,2027]);return {2027:ns[2027]}},'2026-12-30')
assert.equal(check.holidayChecked,'2026-12-30')
console.log('PASS · 四年放假与补班计数、月历、普通周末空白、拒绝非官方来源、断网保留已核对日期')
