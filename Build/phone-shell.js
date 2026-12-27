(()=>{
 let buffer='',failed=false,ready=false
 const el=document.getElementById('tgOpening')
 const label=document.getElementById('tgLabel')
 const status={style:'载入外观',sprite:'载入图标',calendar:'载入日历',lunar:'准备农历',settings:'读取设置',bridge:'连接手机',app:'读取日程'}
 const timeout=setTimeout(()=>{if(!ready)window.tgFail('W4')},18000)
 window.tgFail=code=>{
  failed=true
  el.style.display='grid'
  label.textContent='完整日历未能打开（'+code+'）。请关闭此页，返回日程清单。'
 }
 window.addEventListener('error',()=>{if(!ready)window.tgFail('W5')})
 window.tgPart=(part,name)=>{
  if(failed)return 'failed'
  buffer+=part
  if(!name)return 'ok'
  const text=buffer
  buffer=''
  if(status[name])label.textContent=status[name]+'…'
  if(name==='style'){
   const css=document.createElement('style')
   css.textContent=text;document.head.appendChild(css)
  }else if(name==='sprite'){
   document.body.insertAdjacentHTML('beforeend',text)
  }else if(name==='settings')window.tgPreferences=JSON.parse(text)
  else if(name==='answer')window.tgAnswer(JSON.parse(text))
  else if(['calendar','lunar','bridge','app'].includes(name)){
   const script=document.createElement('script')
   script.textContent=text;document.body.appendChild(script);script.remove()
  }else return 'failed'
  return failed?'failed':'ok'
 }
 window.tgRead=()=>{
  if(failed)return 'failed'
  const grid=document.querySelector('#cal .fc-view-harness')
  if(!ready&&grid&&grid.offsetHeight&&grid.offsetWidth){
   ready=true;clearTimeout(timeout);el.remove()
  }
  return window.tgNext()||(ready?'ready':'idle')
 }
})()
