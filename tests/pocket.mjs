import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {today,shift,stamp,plus} from '../public/core.mjs'
import {initialPrefs,newCache,edit,accept,pullRequest,resolveOne,trimmed,notices,widgetData,bytes,widgetArt,widgetStyle} from '../public/pocket.mjs'
import {createRequire} from 'node:module'
process.env.TG_DATA=fs.mkdtempSync(path.join(os.tmpdir(),'tg-pocket-'))
const {state,commit}=await import('../store.mjs')
const {reconcile,mobileStats}=await import('../pocket-server.mjs')
const day=today(),first=shift(day,-13),old=shift(day,-14),future=shift(day,15)
const records=[
 {kind:'memo',title:'outside',day:old},
 {kind:'memo',title:'first',day:first},
 {kind:'event',title:'overnight',start:old+'T23:15',end:first+'T00:15',cat:'sleep'},
 {kind:'task',title:'today',day},
 {kind:'task',title:'future',day:future,remind:true,at:'00:05',lead:25},
 {kind:'event',title:'private title',private:true,start:future+'T10:00',end:future+'T11:00',remind:true,lead:10,cat:'work'},
 {kind:'task',title:'later',day:future},
 {kind:'task',title:'done',day:future,remind:true,done:old},
 {kind:'birthday',month:1,num:20,title:'birthday',remind:true},
 {kind:'task',title:'undated'}]
commit({items:records,rev:0})
const sync=c=>accept(c,reconcile(pullRequest(c)))
let c=sync(newCache())
const find=(name,cache=c)=>cache.rows.find(r=>r.title===name)
assert.equal(c.prefs.days,14)
assert.deepEqual(c.rows.map(r=>r.title),['first','overnight','today','future','private title','birthday','undated'])
assert.equal(c.estimates.find(r=>r.days===14).count,c.rows.length)
assert.equal(c.estimates.find(r=>r.days===14).bytes,bytes({rows:c.rows,config:c.config,days:14,date:day}))
assert.ok(mobileStats(16).find(e=>e.days===16).bytes>mobileStats(7).find(e=>e.days===7).bytes)
assert.throws(()=>reconcile({days:0}))
assert.throws(()=>reconcile({days:14,server:'other'}),/电脑/)
const alarms=notices(c.rows)
assert.equal(alarms.find(x=>x.id===find('future').id).when,shift(future,-1)+'T23:40')
assert.equal(alarms.find(x=>x.id===find('private title').id).at,Date.parse(future+'T09:50:00+08:00'))
assert.equal(alarms.length,3)
for(const titles of [false,true]){
 const view=widgetData(c.rows,c.config,{...initialPrefs().widgets,titles})
 assert.ok(!JSON.stringify(view).includes('private title'))
 assert.ok(Number.isInteger(view.tier))
}
const firstItem=find('first'),todayItem=find('today')
const patch=(items,remove=[])=>{c=edit(c,{items,remove,rev:c.rev}).cache}
const local={...firstItem,title:'phone'}
patch([local,{kind:'memo',title:'手机新建一条',day}], [todayItem.id])
c=trimmed({...c,prefs:{...c.prefs,days:1}},1)
assert.ok(find('phone'))
assert.equal(c.pending.length,3)
commit({rev:state().rev,items:[{...firstItem,title:'pc'},{...todayItem,title:'computer'}]})
const lost=pullRequest(c)
reconcile(lost)
c=sync(c)
assert.equal(c.conflicts.length,2)
assert.equal(c.pending.length,2)
assert.equal(state().rows.filter(r=>r.title==='手机新建一条').length,1)
assert.ok(find('outside',state()))
c=resolveOne(c,firstItem.id,'phone')
c=resolveOne(c,todayItem.id,'computer')
commit({rev:state().rev,items:[{...firstItem,title:'changed again'}]})
c=sync(c)
assert.equal(c.conflicts.length,1)
assert.ok(find('computer'))
c=sync(resolveOne(c,firstItem.id,'phone'))
assert.ok(find('phone',state()))
assert.ok(!find('phone'))
assert.equal(c.pending.length,0)
const memo=find('手机新建一条')
patch([{...memo,title:'手机还在编辑'}])
commit({rev:state().rev,remove:[memo.id]})
c=sync(c)
assert.equal(c.conflicts[0].row,null)
c=sync(resolveOne(c,memo.id,'phone'))
assert.equal(find('手机还在编辑').id,memo.id)
patch([],[memo.id]);c=sync(c)
assert.ok(!find('手机还在编辑',state()))
patch([{kind:'task',title:'未提交',day}]);patch([],[find('未提交').id])
assert.equal(c.pending.length,0)
const stale={...c,server:'changed'}
assert.throws(()=>sync(stale))
const tomorrow=shift(day,1)
assert.ok(!find('computer',trimmed(c,1,tomorrow)))
assert.ok(find('computer',state()))
assert.equal(notices([{kind:'task',id:'x',day,at:stamp().slice(11),remind:true}],plus(stamp(),-1)).length,1)
assert.throws(()=>patch([{kind:'task',title:'invalid',remind:true}]),/日期/)
assert.throws(()=>patch([{kind:'birthday',title:'invalid',month:2,num:31}]),/日期/)
assert.throws(()=>edit(c,{rev:c.rev-1,items:[]}),e=>e.status===409)
patch([{kind:'review',view:'day',note:'手机内容',day}])
commit({rev:state().rev,items:[{kind:'review',view:'day',note:'电脑内容',day}]})
c=sync(c)
assert.equal(c.conflicts.length,1)
assert.notEqual(c.conflicts[0].row.id,c.conflicts[0].id)
c=sync(resolveOne(c,c.conflicts[0].id,'phone'))
assert.equal(c.pending.length,0)
assert.deepEqual(state().rows.filter(r=>r.kind==='review').map(r=>r.note),['手机内容'])
const cfg={...c.config,san:{...c.config.san}}
for(let i=0;i<10;i++){
 cfg.san.start=-40+i*20
 assert.equal(widgetData([],cfg,c.prefs.widgets).tier,i)
}
const tooOld={kind:'rest',day:shift(day,-32)}
assert.equal(trimmed({rows:[tooOld],config:cfg},14).config.previousReset,tooOld.day)
const lunar=createRequire(import.meta.url)('../public/lib/lunar.js')
const date='2026-12-27',calendarRows=[
 {id:'trip',kind:'count',day:shift(date,-128),title:'旅行'},
 {id:'birth',kind:'birthday',month:12,num:28,title:'密名',private:true},
 {id:'event',kind:'event',day:'2026-12-28',start:'2026-12-28T13:00',end:'2026-12-28T14:00',title:'阅读'},
 {id:'item',kind:'task',day:'2026-12-29',at:'08:00',title:'取书'},
 {id:'past',kind:'task',day:'2026-12-30',done:date,title:'已完成'},
 {id:'import',kind:'event',day:'2027-01-01',start:'2027-01-01T00:00',end:'2027-01-02T00:00',allDay:true,title:'私密',importRef:'hidden'},
 {id:'other',kind:'count',day:'2027-01-01',title:'假日'}]
const settings={...initialPrefs().widgets,titles:true,medium:'days',large:'schedule',theme:'#382062',
 styles:{medium:{target:'trip'},large:{background:'theme',opacity:68}}}
const w=widgetData(calendarRows,cfg,settings,date,lunar,date+'T12:00')
assert.deepEqual(w.schedule.map(x=>x.label),['12月27日 星期日','明天','12月29日 星期二','1月1日 星期五'])
assert.equal(w.schedule[0].lunar,'冬月十九')
assert.deepEqual(w.schedule.map(x=>x.list.length),[0,2,1,1])
assert.equal(w.schedule[1].list[0].title,'生日')
assert.equal(w.schedule[1].list[1].end,'14:00')
assert.equal(w.schedule[3].list[0].title,'2 个全天日程')
assert.doesNotMatch(JSON.stringify(w),/私密|密名|已完成/)
const panel=widgetArt(w,'large').elements
assert.equal(panel[0].color,settings.theme)
assert.equal(panel[0].a,.68)
assert.ok(panel.some(t=>t.text==='今天无日程'))
assert.ok(panel.some(t=>t.text==='下午 2:00'))
assert.ok(widgetArt(w,'medium').elements.some(x=>x.text==='128'))
for(const delta of [-2,0,6]){
 settings.styles.medium={target:'manual',label:'自设',day:shift(date,delta)}
 const texts=widgetArt(w,'medium').elements.map(x=>x.text)
 assert.ok(texts.includes(delta<0?'已经':delta?'还有':'就是今天'))
 assert.ok(texts.includes(String(Math.abs(delta))))
 assert.ok(texts.includes('自设'))
}
settings.titles=false
assert.ok(!widgetArt(w,'medium').elements.some(x=>x.text==='自设'))
assert.equal(widgetStyle({background:'photo',photo:'https://other.invalid/'}).photo,'')
assert.equal(widgetStyle({background:'solid',color:'invalid',opacity:125}).opacity,100)
assert.equal(widgetStyle({background:'solid',opacity:0}).opacity,0)
const {mergeWidget,widgetPacket,widgetPrefs}=await import('../public/pocket.mjs')
const ws=mergeWidget(settings,{size:'large',mode:'schedule',style:{titles:true,feed:'events',clock24:true,lunar:false,weight:'bold'}})
assert.equal(widgetPrefs(ws,'medium').titles,false)
assert.equal(widgetPrefs(ws,'large').titles,true)
const page=widgetArt({...w,widgets:ws},'large').elements.filter(t=>t.kind==='text')
assert.ok(page.every(t=>t.bold))
assert.ok(page.some(t=>t.text==='14:00'))
assert.doesNotMatch(page.map(t=>t.text).join(),/取书|冬月|私密|密名/)
assert.throws(()=>widgetPacket({size:'large',mode:'days',style:{target:'manual'}}))
assert.throws(()=>widgetPacket({size:'small',mode:'cat',style:{background:'photo'}}))
assert.throws(()=>widgetPacket({size:'constructor',mode:'cat'}))
assert.equal(widgetStyle({limit:25}).limit,8)
assert.equal(widgetStyle(null).weight,'auto')
console.log('PASS · 农历、跨年、全天合并、待办过滤、标题隐私、正倒数、背景透明及主题色')
console.log('PASS · 保留范围与空间估算、未来和跨日提醒、隐藏标题、断网重试、缩短缓存、删除与双向冲突、二次冲突保护')
