import fs from 'node:fs'
import path from 'node:path'
import https from 'node:https'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const cwd=path.join(import.meta.dirname,'..')
fs.mkdirSync(path.join(cwd,'tmp'),{recursive:true})
const temp=fs.mkdtempSync(path.join(cwd,'tmp','remote-'))
const port=18584
const server=spawn(process.execPath,['--no-warnings','server.mjs'],{cwd,env:{...process.env,TG_DATA:temp,TG_PORT:String(port),TG_TEST:'loopback'},windowsHide:true})
server.stderr.on('data',x=>console.error(String(x)))
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit')])
 let key=fs.readFileSync(path.join(temp,'launch.key'),'utf8')
 const desk=async(op,obj={},secret=key)=>{
  const r=await fetch('http://127.0.0.1:'+port+'/'+op,{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify(obj)})
  const out=await r.json();if(!r.ok)throw Error(out.error||String(r.status));return out
 }
 key=(await desk('desktop')).key
 assert.equal((await desk('state')).rows.length,0)
 const {code,url}=await desk('pair',{address:'127.0.0.1'})
 const ca=fs.readFileSync(path.join(temp,'tls-127.0.0.1.cer')).toString('base64')
 let auth=''
 function phone(op,input={}){
  return new Promise((resolve,reject)=>{
   const req=https.request(url+op,{ca:'-----BEGIN CERTIFICATE-----\n'+ca+'\n-----END CERTIFICATE-----',method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'}},res=>{
    let s='';res.on('data',v=>s+=v);res.on('end',()=>{const value=JSON.parse(s);if(res.statusCode>=400)reject(Error(String(res.statusCode)));else resolve(value)})
   })
   req.on('error',reject);req.end(JSON.stringify(input))
  })
 }
 await assert.rejects(phone('state'),/401/)
 auth=(await phone('pair',{code})).key
 await assert.rejects(phone('pair',{code}),/401/)
 await assert.rejects(phone('info'),/403/)
 await phone('save',{items:[{kind:'memo',day:'2026-12-01',title:'phone input'}],rev:0})
 assert.equal((await desk('state')).rows[0].title,'phone input')
 await desk('save',{items:[{kind:'task',title:'电脑更新',private:true}],rev:1})
 assert.equal((await phone('state')).rows.length,2)
 await assert.rejects(phone('save',{items:[{kind:'task',title:'过期写入'}],rev:1}),/409/)
 assert.equal((await desk('state')).rev,2)
 const {secret}=await desk('apiAdd',{name:'test'})
 const seen=await desk('api/v1/read',{from:'2026-12-01'},secret)
 assert.equal(seen.rows.length,1)
 await desk('api/v1/write',{items:[{kind:'task',title:'API input'}],rev:2},secret)
 assert.equal((await phone('state')).rows.length,3)
 const focus=await desk('focus',{op:'start',seq:0,minutes:10,cat:'study',project:'学习',line:'课程'})
 assert.equal((await phone('state')).focus.id,focus.focus.id)
 await phone('focus',{op:'pause',seq:1})
 assert.equal((await desk('state')).focus.live,null)
 await assert.rejects(phone('focus',{op:'resume',seq:1}),/400/)
 await desk('focus',{op:'cancel',seq:2})
 assert.equal((await phone('poll')).focusSeq,3)
 assert.equal((await phone('state')).focus,null)
 await desk('phoneOff');await assert.rejects(phone('state'))
 const {set,state,commit}=await (async()=>{process.env.TG_DATA=fs.mkdtempSync(path.join(cwd,'tmp','dav-'));return import('../store.mjs')})()
 const {sync,open,seal}=await import('../sync.mjs')
 let remote=null
 globalThis.fetch=async(url,{method,headers,body})=>{
  if(method==='GET')return new Response(remote,{status:remote?200:404,headers:{etag:'"123"'}})
  assert.equal(method,'PUT')
  if(!remote)assert.equal(headers['If-None-Match'],'*')
  else assert.equal(headers['If-Match'],'"123"')
  remote=body;return new Response(null,{status:201})
 }
 const pass='intended test pass'
 await sync({setup:true,pass,password:'test',url:'https://test.invalid/webdav',user:'local'})
 commit({items:[{kind:'task',title:'A'}],rev:0})
 await sync()
 const saved=open(remote,pass);assert(saved.rows[0].title==='A')
 saved.rows.push({...saved.rows[0],id:'rB',title:'B'})
 remote=seal(saved,pass)
 commit({items:[{kind:'task',title:'C'}],rev:1})
 await sync()
 assert.equal(state().rows.length,3)
 assert.equal(open(remote,pass).rows.length,3)
 console.log('PASS · 本机限定 HTTPS 配对、重复码拒绝、手机与 PC 双向刷新、私密隔离、API、撤销及模拟 WebDAV 往返')
}finally{server.kill()}
