// Present a tiny, self-contained document first. Only start FullCalendar
// after the WebView has a live viewport, then send assets in limited chunks.
async function openCalendar(){
 const web=new WebView()
 const shell=__SHELL__
 const pack=__PACK__
 let closed=false,visible=false,phase='W0'
 const back=()=>visible?'':'已返回日程清单。日历未就绪（'+phase+'）'
 let end
 async function evaluate(source){
  if(closed)throw Error('closed')
  const value=await Promise.race([end,web.evaluateJavaScript(source,false)])
  if(closed)throw Error('closed')
  return value
 }
 const quote=x=>JSON.stringify(x).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
 async function deliver(name,value){
  const chunk=48*1024
  const text=typeof value==='string'?value:JSON.stringify(value)
  for(let i=0;i<text.length;i+=chunk){
   const last=i+chunk>=text.length?name:''
   const result=await evaluate('window.tgPart('+quote(text.slice(i,i+chunk))+','+quote(last)+')')
   if(result!=='ok')throw Error('incomplete')
  }
 }
 try{
  await web.loadHTML(shell)
  web.shouldAllowRequest=r=>/^(about:blank$|data:image\/|blob:)/.test(r.url)
  end=web.present(false).then(()=>{closed=true},()=>{closed=true})
  await waitMS(350)
  phase='W1'
  const start=Date.now()
  while(!closed&&!await evaluate('typeof window.tgPart==="function" && innerWidth>0 && innerHeight>0')){
   if(Date.now()-start>6000)throw Error('viewport')
   await waitMS(150)
  }
  if(closed)return back()
  phase='W2'
  for(const name of ['style','sprite','calendar','lunar'])await deliver(name,pack[name])
  await deliver('settings',read('prefs')||{})
  await deliver('bridge',pack.bridge)
  phase='W3'
  await deliver('app',pack.app)
  let idle=0
  while(!closed){
   const value=await evaluate('window.tgRead()')
   if(value==='ready'||value==='idle'){
    if(value==='ready')visible=true
    await waitMS(++idle>25?300:100)
    continue
   }
   if(value==='failed')throw Error('render')
   idle=0
   const {id,op,data}=JSON.parse(value)
   let output
   try{output={id,reply:await act(op,data)}}
   catch(e){output={id,error:e.message||String(e),status:e.status}}
   if(!closed)await deliver('answer',output)
  }
 }catch(e){
  if(!closed&&end){
   visible=false
   try{await evaluate('window.tgFail('+quote(phase)+');1')}catch{}
   await end
  }
 }
 return back()
}
