import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {generateKeyPairSync,sign} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {spawnSync} from 'node:child_process'
import {summary,san,birthday,alerts,stamp,shift,range,defaults,reminderCalendar} from '../public/core.mjs'
import {parse} from '../public/forms.mjs'
import {version,files,check} from '../update.mjs'
const root=path.join(import.meta.dirname,'..')
fs.mkdirSync(path.join(root,'tmp'),{recursive:true})
process.env.TG_DATA=fs.mkdtempSync(path.join(root,'tmp','test-'))
const {state,commit,timerPlan,set,get,clean}=await import('../store.mjs')
const {seal,open,merge}=await import('../sync.mjs')
const {assistant}=await import('../api.mjs')
const {Lunar}=createRequire(import.meta.url)('../public/lib/lunar.js')
assert.equal(birthday({lunar:true,num:1,month:1},2027,Lunar),'2027-02-06')
assert.equal(birthday({lunar:false,num:29,month:2},2027,Lunar),null)
const alarms=alerts([{id:'a',kind:'birthday',lunar:true,num:1,month:1,lead:3*1440,at:'10:00',remind:true}],'2027-02-03T10:01',Lunar)
assert.equal(alarms[0].when,'2027-02-03T10:00')
const ics=reminderCalendar([{id:'r1',title:'SECRET',kind:'task',day:'2027-04-01',at:'09:00',lead:20,remind:true}],'2027-03-30T15:00',Lunar)
assert.equal(ics.count,1)
assert(ics.text.includes('DTSTART:20270401T010000Z')&&ics.text.includes('TRIGGER:-PT20M')&&!ics.text.includes('SECRET'))
assert.equal(parse('今天9-12汇报了').rows[0].start.slice(11),'09:00')
assert.deepEqual(range('2026-12-31','week'),['2026-12-28','2027-01-04'])
const ev={kind:'event',cat:'study',title:'写作练习',note:'test-only',project:'周记',start:'2024-01-01T23:00',end:'2024-01-02T01:00'}
const req={rev:0,items:[ev,{...ev,title:'晚饭',cat:'travel',private:true,start:'2024-01-02T00:15',end:'2024-01-02T00:45'}],requestId:'smoke'}
const result=commit(req)
assert.deepEqual(result,commit(req))
assert.throws(()=>commit({...req,requestId:'rev-mismatch'}))
const s=state()
const stats=summary(s.rows,'2024-01-01','2024-01-03')
assert.equal(stats.total,120);assert.equal(stats.cats.study,90);assert.equal(stats.daily['2024-01-02'].travel,30)
const add={kind:'joy',title:'面包',day:'2024-01-02',at:'09:00',tag:'food',mult:2}
const task={kind:'task',title:'报告',day:'',done:'2024-01-02'}
commit({rev:s.rev,items:[add,task]})
const cfg=structuredClone(s.config);cfg.san.food=7;cfg.categories.find(v=>v.id==='study').cost=4
assert.equal(san(state().rows,cfg,add.day).value,94)
assert.equal(san(state().rows,s.config,add.day).value,90.5)
const actual=state()
assert.equal(commit({rev:actual.rev,items:[ev],dedupe:true}).skipped,1)
const testTimer=op=>commit(timerPlan(state(),...op))
testTimer(['start',{title:'写作'},'2025-02-17T08:00'])
testTimer(['pause',{},'2025-02-17T09:00'])
const pause=state().rows.at(-1)
assert.equal(pause.end,'2025-02-17T09:00')
testTimer(['resume',{id:pause.id},'2025-02-17T10:00'])
testTimer(['stop',{},'2025-02-17T11:00'])
assert.equal(summary(state().rows,'2025-02-17','2025-02-18').total,120)
assert.equal(assistant('time_read',{from:'2024-01-01',until:'2024-01-03'}).minutes,120)
assert(!assistant('time_read',{from:'2024-01-01',until:'2024-01-03'}).rows.some(x=>x.private))
const snap=state()
commit({rev:snap.rev,remove:[pause.id]});commit({rev:state().rev,undo:true})
assert.deepEqual(state().rows.find(x=>x.id===pause.id),pause)
const encrypted=seal(snap,'timekeeper-passphrase')
assert.deepEqual(open(encrypted,'timekeeper-passphrase'),snap)
assert.throws(()=>open(encrypted,'other-key'))
const data=rows=>({rows,config:defaults})
assert.equal(merge(data([]),data([{id:'x'}]),data([{id:'y'}])).rows.length,2)
assert.throws(()=>merge(data([]),data([{id:'x',n:1}]),data([{id:'x',n:2}])))
const {publicKey,privateKey}=generateKeyPairSync('ed25519')
const newer=version.split('.').map((v,i)=>i===2?Number(v)+1:v).join('.')
const body=gzipSync(JSON.stringify({version:newer,app:'TimeGod',files:Object.fromEntries(files.map(x=>[x,'aA==']))}))
const packet=Buffer.concat([sign(null,body,privateKey),body])
assert.equal(check(packet,publicKey).version,newer)
packet[100]^=1
assert.throws(()=>check(packet,publicKey))
const parsed=parse('今天 09:00–10:30 整理会议纪要\n待办：校对图表\n明天 14:30 提醒我参加例会\n美景：窗外的晚霞')
assert.equal(parsed.rows.length,4)
assert.equal(parsed.rows[2].at,'14:30')
set('mcp',true)
const rpc=(id,method,params={})=>JSON.stringify({id,method,params,jsonrpc:'2.0'})
const input=[rpc(1,'initialize'),rpc(2,'tools/list'),rpc(3,'tools/call',{name:'time_read',arguments:{from:'2024-01-02'}})].join('\n')+'\n'
const mcp=spawnSync(process.execPath,['--no-warnings','assistant.mjs'],{cwd:root,env:process.env,input,encoding:'utf8',windowsHide:true})
const reply=mcp.stdout.trim().split('\n').map(x=>JSON.parse(x))
assert.equal(reply[1].result.tools.length,3)
assert.equal(JSON.parse(reply[2].result.content[0].text).minutes,60)
console.log('PASS · 日期、跨夜、重叠、SAN、去重、计时、撤销、私密范围、同步合并、更新验签、MCP')
