(()=>{
 const waiting=new Map(),out=[],settings=window.tgPreferences||{}
 let index=0
 const progress=document.getElementById('tgProgress')
 window.tgNext=()=>out.shift()||''
 window.tgIOS=(op,data)=>new Promise((resolve,reject)=>{
  if(progress?.isConnected)progress.textContent=op==='load'?'正在打开手机日历…':op==='request'?'正在连接电脑…':'正在准备日历…'
  const id=++index
  const timeout=setTimeout(()=>{
   if(!waiting.delete(id))return
   const i=out.findIndex(s=>JSON.parse(s).id===id)
   if(i>=0)out.splice(i,1)
   reject(Error('手机接口等待超时（W2）。请重新打开 TimeGod，核对记录后再操作。'))
  },op==='store'?45000:15000)
  waiting.set(id,{resolve,reject,timeout})
  out.push(JSON.stringify({id,op,data}))
 })
 window.tgAnswer=({id,reply,error,status})=>{
  const p=waiting.get(id)
  if(!p)return
  clearTimeout(p.timeout)
  waiting.delete(id)
  if(error)p.reject(Object.assign(Error(error),{status}))
  else p.resolve(reply)
 }
 const persist=()=>window.tgIOS('prefs',settings).catch(()=>{})
 window.tgLocal={
  getItem:k=>settings[k]??null,
  setItem:(k,v)=>{if(k!=='access'){settings[k]=String(v);persist()}},
  removeItem:k=>{delete settings[k];persist()}
 }
 setTimeout(()=>{
  if(progress?.isConnected)progress.textContent='日历还未打开（W3）。请关闭此页后直接点 TimeGod 重试。'
 },17000)
})()
