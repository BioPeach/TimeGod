import {themes,focusY,coverOf,coverName,imageFor,originLabel} from './covers.mjs'
import {esc,btn,ic} from './forms.mjs'
import {cropWidget} from './pocket-ui.mjs'
import {len} from './core.mjs'

export function dateCard(r,day,now,dur){
 const birth=r.kind==='birthday',n=day?len(now,day):null
 const metric=n===null?'近期无对应日期':n===0?'就是今天':(n>0?'还有 ':'已过 ')+'<b>'+Math.abs(n)+'</b> 天'
 const alarm=r.remind?(r.lead?'提前 '+(r.lead%1440===0?r.lead/1440+' 天':dur(r.lead))+'提醒':'准时提醒'):''
 const detail=[birth?'每年 · 下次 '+(day||'待定'):r.at,alarm].filter(Boolean).join(' · ')
 return `<article class="dateCard">
  <button type="button" class="coverHero" data-act="edit" data-id="${esc(r.id)}" aria-label="编辑${esc(r.title)}">
  <img loading="lazy" alt="" style="object-position:50% ${100*focusY(coverOf(r))}%" src="${imageFor(coverOf(r))}">
  <strong>${ic(birth?'cake':'flag')} ${esc(r.title)}</strong>
  <span>${metric}</span><span>${esc(originLabel(r))}</span></button>
  <div class="flex"><small class="grow">${esc(detail||'纪念日')}</small>${btn('edit','编辑','','link',r.id)}${btn('widgetStudio','选作组件','','soft',r.id)}</div>
 </article>`
}

export function coverEditor(form,record,notify){
 const panel=document.createElement('section')
 panel.className='coverEditor'
 panel.innerHTML=`<input type="hidden" name="cover">
 <div class="flex"><b class="grow">纪念日封面</b><small>随记录同步</small></div>
 <div class="coverSample"><img alt="方形组件"><img alt="横向组件"></div>
 <div class="coverChoices"><button type="button" data-cover="">自动</button>${Object.entries(themes).map(([key,label])=>`<button type="button" data-cover="${key}"><img src="${imageFor(key)}" alt="">${label}</button>`).join('')}</div>
 <label class="wsPhoto">${ic('image')} 从相册或文件选择<input type="file" accept="image/*"></label>
 <small role="status"></small>`
 form.append(panel)
 const f=form.elements,value=f.namedItem('cover'),status=panel.querySelector('[role=status]')
 value.value=record.cover||''
 function redraw(){
  const key=coverOf({cover:value.value,title:f.namedItem('title').value,kind:record.kind,lunar:f.calendar?.value==='lunar',month:+f.month?.value,num:+f.num?.value})
  for(const img of panel.querySelectorAll('.coverSample img')){img.src=imageFor(key);img.style.objectPosition='50% '+(focusY(key)*100)+'%'}
  for(const el of panel.querySelectorAll('[data-cover]'))el.setAttribute('aria-pressed',String(el.dataset.cover===value.value))
  status.textContent=(value.value?'已选':'自动匹配')+' · '+coverName(key)+'。方形与横幅按比例裁切。'
 }
 form.addEventListener('input',e=>{if(['title','calendar','month','num'].includes(e.target.name)&&!value.value)redraw()})
 panel.onclick=e=>{
  const b=e.target.closest('[data-cover]')
  if(b&&!form.photoBusy){value.value=b.dataset.cover;redraw()}
 }
 const upload=panel.querySelector('[type=file]')
 upload.onchange=async()=>{
  if(!upload.files[0]||form.photoBusy)return
  form.photoBusy=true;status.textContent='正在压缩照片…'
  try{value.value=await cropWidget(upload.files[0],'cover')}
  catch{notify('未更换封面，请选择可读取的照片。')}
  finally{form.photoBusy=false;upload.value='';redraw()}
 }
 redraw()
}
