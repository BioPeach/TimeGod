import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const cwd=join(import.meta.dirname,'..')
fs.mkdirSync(join(cwd,'tmp'),{recursive:true})
const dir=process.env.TG_DATA=fs.mkdtempSync(join(cwd,'tmp','mcp-read-'))
const file=join(dir,'time.sqlite')
const {readCommittedImage,openAssistantReader,get,state}=await import('../store.mjs')
const {assistant}=await import('../api.mjs')
const day='2026-01-02'
function rpc(method,params){
 const child=spawnSync(process.execPath,['--no-warnings','assistant.mjs'],{cwd,windowsHide:true,encoding:'utf8',input:JSON.stringify({jsonrpc:'2.0',id:1,method,params})+'\n'})
 assert.equal(child.status,0,child.stderr)
 return JSON.parse(child.stdout.trim()).result
}
const call=(name,args)=>rpc('tools/call',{name,arguments:args})
const read=()=>call('time_read',{statusOnly:true})
assert.equal(rpc('tools/list').tools.length,3)
assert(read().isError)
assert(!fs.existsSync(file))
const active=new DatabaseSync(file)
active.exec('PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE meta(k TEXT PRIMARY KEY,v TEXT); CREATE TABLE records(id TEXT PRIMARY KEY,body TEXT)')
const change=(k,v)=>active.prepare('INSERT OR REPLACE INTO meta VALUES(?,?)').run(k,JSON.stringify(v))
change('revision',1)
change('mcp',false)
assert(read().isError)
change('mcp',true)
const event={kind:'memo',title:'fixture',day,id:'rA'}
for(const x of [event,{...event,id:'rB',private:true}])active.prepare('INSERT INTO records VALUES(?,?)').run(x.id,JSON.stringify(x))
function checkImage(rev,enabled=true){
 const db=readCommittedImage()
 try{
  assert.equal(get('revision',0,db),rev)
  assert.equal(get('mcp',false,db),enabled)
  assert.equal(state(db).rev,rev)
  assert.throws(()=>db.prepare('DELETE FROM records').run(),/readonly/i)
  if(enabled){
   assert.deepEqual(assistant('time_read',{from:day},'MCP',db).rows,[event])
   assert.throws(()=>assistant('time_write',{rev,items:[event]},'MCP',db),/只读/)
  }
 }finally{db.close()}
}
checkImage(1)
const info=JSON.parse(read().content[0].text)
assert.deepEqual(Object.keys(info).sort(),['connected','now','rev'])
assert.equal(info.rev,1)
assert(call('time_write',{rev:1,preview:true,items:[{kind:'task',title:'预览'}]}).content[0].text.includes('"preview":true'))
assert(!active.prepare("SELECT v FROM meta WHERE k='coachSince'").get())
assert.equal(active.prepare('SELECT count(*) AS n FROM records').get().n,2)
const reader=openAssistantReader()
try{
 assert.equal(get('revision',0,reader),1)
 assert.throws(()=>reader.exec('DELETE FROM records'),/readonly/i)
}finally{reader.close()}
active.exec('BEGIN IMMEDIATE')
change('revision',2)
checkImage(1)
active.exec('COMMIT')
checkImage(2)
active.exec('PRAGMA wal_checkpoint(RESTART)')
change('revision',3)
checkImage(3)
change('mcp',false)
checkImage(3,false)
assert(read().isError)
active.exec('PRAGMA wal_checkpoint(TRUNCATE)')
checkImage(3,false)
active.close()
checkImage(3,false)
console.log('PASS · 只读连接、无初始化写入、未提交事务隔离、WAL 重用和截断、私密过滤、授权撤销')
