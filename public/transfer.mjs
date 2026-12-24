import {today,validDay} from './core.mjs'
import {$,$$,esc,btn,icon,field,area,select,check,duo} from './forms.mjs'
let batch=null
export function calendarBox(modal){
 modal('从 Apple 日历迁入',`<form class="stack" id="calendarBox"><details open><summary>怎么拿到旧记录？</summary><p><b>iPhone</b> 　快捷指令里「查找日历日程」，按日期筛选并关闭数量限制。重复每一项，把开始和结束分别格式化为 yyyy-MM-dd HH:mm，按下方示例拼成文本。用换行合并后复制到这里。建议先试一周。</p><p><b>Mac</b> 　日历侧栏选中一个日历，选「文件 → 导出 → 导出」。<br><b>Windows</b> 　经典 Outlook 同步 iCloud 后，在「文件 → 保存日历 → 更多选项」选择日期范围。每个分类各存一份 .ics。</p></details>
 <input name="files" type="file" multiple accept=".ics,.txt,text/calendar,text/plain">
 ${area('text','也可以直接粘贴快捷指令结果或 iCalendar 文本','','placeholder="2026-01-02 09:00|2026-01-02 10:00|工作|整理计划"')}
 ${duo(field('from','开始日期','2010-01-01','date','required'),field('until','结束日期（含当天）',today(),'date','required'))}
 ${check('notes','同时读入备注（可能含隐私）')}<small>按北京时间预览。不会导入参与人、附件、位置和闹钟。所有导入项默认为私密。无需公开分享日历。</small></form>`,btn('close','取消')+btn('calendarRead','生成预览','calendar-days','primary'),'wide')
}
const key=r=>JSON.stringify([r.title,r.start,r.end])
export async function previewFiles(s,modal){
 const form=$('#calendarBox')
 if(!form.reportValidity())return
 const {from,until,text,notes}=Object.fromEntries(new FormData(form)),files=[]
 if(!validDay(from)||!validDay(until)||until<from)throw Error('请检查日期范围')
 const selected=[...form.elements.files.files]
 if(selected.reduce((n,f)=>n+f.size,0)+text.length>40000000)throw Error('一次最多 40 MB，请分批处理')
 for(const file of selected)files.push({name:file.name,raw:await file.text()})
 if(text.trim())files.push({name:'日历',raw:text})
 if(!files.length)throw Error('请选择文件或粘贴日历记录')
 const job=new Worker('/ical-import.mjs',{type:'module'})
 const btnRead=$('[data-act=calendarRead]');btnRead.textContent='正在解析…'
 const result=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('解析超时，建议按年分批导入')),35000)
  job.onmessage=e=>{clearTimeout(timer);resolve(e.data)}
  job.onerror=()=>{clearTimeout(timer);reject(Error('日历解析失败，请检查文件'))}
  job.postMessage({files,options:{from,until,notes:!!notes,categories:s.config.categories}})
 }).finally(()=>{job.terminate();btnRead.textContent='生成预览'})
 if(result.error)throw Error(result.error)
 const {rows,counts,warnings}=result
 if(!rows.length)throw Error('范围内没有可导入的日程。'+warnings.join(' / '))
 const refs=new Set(s.rows.map(x=>x.importRef).filter(Boolean)),matches=new Set(s.rows.filter(x=>x.kind==='event').map(key))
 const map=new Map()
 for(const r of rows){
  if(refs.has(r.importRef)||matches.has(key(r)))r.skip=true
  refs.add(r.importRef);matches.add(key(r));map.set(r.label,r.cat)
  r.on=!r.skip
 }
 batch={map,rows,counts,warnings,rev:s.rev,page:0,cats:s.config.categories}
 showFiles(modal)
}
export function showFiles(modal,act,id){
 const {map,rows,counts,warnings,cats}=batch
 if(act==='calendarPage')batch.page+=Number(id)
 if(act==='calendarAll')for(const r of rows)r.on=!r.skip&&id==='yes'
 const p=batch.page,n=45,start=p*n
 modal('核对日历 · '+rows.length+' 条',`<div class="stack"><div class="note">已标出重复项 ${rows.filter(r=>r.skip).length} 条，范围外或取消 ${counts.ignored} 条，异常 ${counts.failed} 条。${counts.short?'无时长事件采用 5 分钟。':''}${esc(warnings.join(' / '))}</div>
 <div class="duo">${[...map].map(([k,v],i)=>select('map'+i,esc(k),v,Object.fromEntries(cats.map(c=>[c.id,c.name])))).join('')}</div>
 <div class="flex wrap">${btn('calendarAll','全部选中','','link','yes')+btn('calendarAll','全不选','','link','no')}<div class="grow"></div>${p?icon('calendarPage','chevron-left','上一页','-1'):''}${p+1} / ${Math.ceil(rows.length/n)}${start+n<rows.length?icon('calendarPage','chevron-right','下一页','1'):''}</div>
 <div>${rows.slice(start,start+n).map((r,i)=>`<label class="row flex"><input type="checkbox" data-file-row="${start+i}" ${r.on?'checked':''} ${r.skip?'disabled':''}><span class="grow">${r.skip?'[重复] ':''}${esc(r.title)}<small>${esc(r.label)} · ${r.start.replace('T',' ')} 至 ${r.end.replace('T',' ')} ${r.allDay?' · 全天（结束日不含）':''}</small></span></label>`).join('')}</div></div>`,
 '<small class="grow" id="selectedCount">已选 '+rows.filter(x=>x.on).length+' 条</small>'+btn('close','取消')+btn('calendarSave','确认导入','check','primary'),'wide')
 const form=$('#selectedCount').closest('dialog')
 $$('select',form).forEach((el,i)=>el.onchange=()=>map.set([...map.keys()][i],el.value))
 for(const el of $$('[data-file-row]',form))el.onchange=()=>{rows[+el.dataset.fileRow].on=el.checked;$('#selectedCount').textContent='已选 '+rows.filter(x=>x.on).length+' 条'}
}
export function releaseFiles(){batch=null}
export async function saveFiles(save){
 const {map,rows,rev}=batch
 const selected=rows.filter(x=>x.on).map(({label,on,...r})=>({...r,cat:map.get(label)}))
 if(!selected.length)throw Error('请勾选要导入的日程')
 if(new Blob([JSON.stringify(selected)]).size>15000000)throw Error('请分批导入或取消备注')
 await save(selected,{dedupe:true},'已导入 '+selected.length+' 条私密日程',rev)
 batch=null
}
