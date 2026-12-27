(()=>{
 const button=document.querySelector('[data-act="copyIOS"]')
 const notice=document.querySelector('#copyNote')
 const status=document.querySelector('#status')
 const save=document.querySelector('#saveFile')
 const box=document.querySelector('textarea')
 let code
 async function prepare(){
  button.disabled=true
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000)
  try{
   const response=await fetch('/TimeGod.js?build=1.3.7',{cache:'no-store',signal:abort.signal})
   if(!response.ok)throw Error()
   const src=await response.text()
   if(!src.slice(0,200).includes('手机 1.3.7')||!src.includes('async function nativeHome(')||!src.trimEnd().endsWith('Script.complete()'))throw Error()
   code=src
   if(navigator.share&&navigator.canShare){
    try{
     const files=[new File([src],'TimeGod.js',{type:'application/octet-stream'})]
     if(navigator.canShare({files})){
      save.hidden=false
      save.onclick=async()=>{
       try{
        await navigator.share({files})
        status.textContent='请确认已替换原文件，再打开 TimeGod 核对 1.3.7。'
       }catch(error){
        if(error.name==='AbortError')return
        save.hidden=true
        status.textContent='请改用「下载 TimeGod.js」，再将文件移到原目录。'
       }
      }
     }
    }catch{}
   }
   notice.textContent='已载入 1.3.7，点上方按钮复制。'
   button.textContent='复制新版脚本'
  }catch{
   status.textContent='请先检查电脑连接。'
   notice.textContent='没有读到完整的 1.3.7 脚本，请检查电脑连接后重试。'
   button.textContent='重新读取'
  }finally{clearTimeout(timer);button.disabled=false}
 }
 button.onclick=async()=>{
  if(!code)return prepare()
  try{
   await navigator.clipboard.writeText(code)
   button.textContent='✓ 已复制 1.3.7'
   button.classList.add('done')
   box.hidden=true
   notice.textContent='已复制，点下方「打开原 TimeGod 编辑器」。'
  }catch{
   box.value=code;box.hidden=false;box.focus();box.select()
   box.setSelectionRange(0,code.length)
   notice.textContent='浏览器未能自动复制。长按代码框，点「全选 → 复制」。'
  }
 }
 prepare()
})()
