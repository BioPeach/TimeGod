(()=>{
 const names=['崩溃','炸毛','低落','疲惫','平静','舒心','愉快','雀跃','心花怒放','闪耀','初代猫神']
 const cat=document.getElementById('cat'),faces=document.getElementById('faces')
 function pick(i){
  cat.src=i===10?'/apple-touch-icon.png?v=classic133':'/cat-'+i+'.png';cat.alt=names[i]
  document.getElementById('original').setAttribute('aria-pressed',String(i===10))
  Array.from(faces.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 }
 names.slice(0,10).forEach((name,i)=>{
  const b=document.createElement('button'),img=new Image()
  img.src='/cat-'+i+'.png';img.alt=''
  b.append(img,name);b.onclick=()=>pick(i);faces.append(b)
 })
 document.getElementById('original').onclick=()=>pick(10)
 pick(10)
 const btn=document.getElementById('copy'),url=document.getElementById('url')
 btn.onclick=async()=>{
  try{await navigator.clipboard.writeText(url.textContent);btn.textContent='已复制 · 打开「快捷指令」'}
  catch{
   const r=document.createRange();r.selectNodeContents(url);getSelection().removeAllRanges();getSelection().addRange(r)
   btn.textContent='请长按上方地址复制'
  }
 }
})()
