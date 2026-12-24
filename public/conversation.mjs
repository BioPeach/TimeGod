import {today,validDay,shift,pad,diff,stamp} from './core.mjs'
import {parse} from './forms.mjs'
import {classify,priorities,spans} from './projects.mjs'
export function planBatch(raw,rows){
 return raw.trim().split(/\r?\n/).filter(x=>x.trim()).map((l,i)=>{
  const pieces=l.split(/[|｜]/).map(x=>x.trim())
  const [project,line,title,prio,span,day]=pieces.length===1?['','',pieces[0]]:pieces.length===2?[pieces[0],'',pieces[1]]:pieces
  const priority=Object.keys(priorities).find(k=>priorities[k]===prio||prio===k)
  if(!title||prio&&!priority||day&&!validDay(day)||span&&!/^(长期|单次)(任务)?$/.test(span)||pieces.length>6)throw Error('请检查第 '+(i+1)+' 行的项目、优先级、类型或日期')
  const x={kind:'task',title,project,line,day:day||'',priority:priority||'normal',span:span?.includes('长期')?'long':'single'}
  return {...x,...classify(x,rows)}
 })
}
export function prepareChat(items,s){
 const index=new Map(),extra=[]
 for(let x of items){
  if(x.kind==='habit'){
   const name=x.title?.trim()||x.habit
   const h=s.config.habits.find(h=>h.name===name||h.id===x.habit)
   const day=x.day
   if(!name||!validDay(day)||day>today()||s.rows.some(r=>r.kind==='habit'&&r.day===day&&r.habit===h?.id)){extra.push((name||'习惯')+' · '+(day||'无日期')+' 已有记录或日期待核对');continue}
   x={kind:'habit',day,habit:h?.id||'',title:name.slice(0,22),newHabit:!h}
  }
  if(['event','memo','task'].includes(x.kind))x={...x,...classify(x,s.rows)}
  const key=JSON.stringify([x.kind,x.start,x.end,x.day,x.at,x.title,x.project,x.line])
  if(x.kind==='event'&&!(x.end>x.start&&diff(x.end,x.start)<=1440*366)){extra.push(x.title);continue}
  index.set(key,x)
 }
 return {items:[...index.values()],extra}
}
export function extractChat(raw,anchor,s,includeAssistant=false){
 if(raw.length>300000)throw Error('一次最多 30 万字，请分段粘贴')
 let base=anchor,day=anchor,bot=false
 const rows=[],unparsed=[]
 const known=s.config.habits.filter(h=>!h.archived)
 for(const original of raw.replace(/\*\*/g,'').split(/\r?\n|[；;。]\s*/)){
  let line=original.trim().replace(/^[#>•\-\s]+/,'').replace(/^\d+[、.]\s+/,'')
  if(!line)continue
  const who=line.match(/^(用户|我说|你说|User|You|我|AI|助手|Dot|ChatGPT|Assistant|Gemini|Claude)(?:(?:\s*说)?\s*[：:]\s*|$)/i)
  if(who){bot=/^(AI|助手|Dot|ChatGPT|Assistant|Gemini|Claude)$/i.test(who[1]);line=line.slice(who[0].length)}
  if(!line)continue
  if(bot&&!includeAssistant){unparsed.push(line);continue}
  const prefix=line.match(/^(?:(\d{4})\s*[-年/]\s*)?(\d{1,2})\s*[月/-]\s*(\d{1,2})\s*日?(?=\s|$|[，,：:])/)
  if(prefix){
   const date=(prefix[1]||anchor.slice(0,4))+'-'+pad(prefix[2])+'-'+pad(prefix[3])
   if(!validDay(date)){unparsed.push(line);continue}
   base=date;day=date;line=line.slice(prefix[0].length).trim()
  }
  day=base
  const rel=line.match(/^(前天|昨天|今天|明天|后天)/)
  if(rel){day=shift(anchor,['前天','昨天','今天','明天','后天'].indexOf(rel[1])-2);line=line.slice(2);if(!line.trim())base=day}
  line=line.replace(/^[：:，,\s]+/,'').replace(/[：]/g,':')
  if(!line||/^周[一二三四五六日]$/.test(line))continue
  if(/取消|没去|没做|不算|撤销|不要|未完成|没有|不想|能不能|[?？]/.test(line)){unparsed.push(original);continue}
  const positive=line.match(/^(?:打卡|习惯|完成打卡)[:\s]+(.{1,22})$/)
  if(positive){for(const title of positive[1].split(/[、，,]/))rows.push({kind:'habit',day,title});continue}
  const todo=line.match(/^(?:待办|任务|记得|还要|需要|计划|提醒我|要做|要|\[ \])[:\s]*(.+)/)
  const rem=line.match(/^(\d{1,2}:\d\d)\s*提醒我?\s*(.+)$/)
  if(todo||rem){
   const val=todo?.[1]||rem[2]
   const time=val.match(/^(\d{1,2}:\d\d)\s*(.+)/),at=(rem?.[1]||time?.[1]||'').padStart(5,'0')
   const title=time?.[2]||val
   rows.push({kind:'task',title:title.slice(0,500),note:title.length>500?title:'',priority:/紧急|加急|尽快/.test(title)?'urgent':'normal',span:/长期/.test(title)?'long':'single',day:prefix||rel||time||rem||line.startsWith('提醒')?day:'',at:time||rem?at:'',remind:!!(rem||time||line.startsWith('提醒'))});continue
  }
  const done=line.match(/^(?:已完成|做完了?|完成了?|\[[xX]\])[:\s]*(.+)/)
  const habits=known.filter(h=>line.includes(h.name)&&!/打算|准备|计划|明天|以后|想去/.test(line)&&(/打卡|完成|了|分钟|小时|结束|坚持/.test(line)||line===h.name||/\d:\d\d/.test(line)))
  for(const h of habits)rows.push({kind:'habit',title:h.name,day,habit:h.id})
  if(done){if(!habits.length)rows.push({kind:'task',day,done:day,title:done[1].slice(0,500)});continue}
  line=line.replace(/^从/,'').replace(/(\d{1,2})\s*点(?:\s*(\d\d?)分|半)?/g,(m,h,n)=>h+':'+(m.endsWith('半')?'30':pad(n||0)))
  const event=line.match(/^(上午|早上|下午|晚上|中午)?\s*(\d{1,2}:\d\d)\s*[-~—–到至]\s*(上午|早上|下午|晚上|中午)?\s*(\d{1,2}:\d\d)\s*[,，:|｜]?\s*(.+)/)
  if(event){
   const hh=(t,part)=>{let [h,m]=t.split(':');return pad(+h+(/下午|晚上|中午/.test(part)&&+h<12?12:0))+':'+m}
   line=hh(event[2],event[1])+'–'+hh(event[4],event[3]||event[1])+' '+event[5]
  }
  if(/^吃到|太好吃|好好吃/.test(line))line='美食：'+line
  if(/^看到了.*(晚霞|日落|美景|彩虹)/.test(line))line='美景：'+line
  if(/^工作日志/.test(line))line=line.replace(/^工作日志/,'日志')
  const hit=parse(line,day).rows
  if(hit.length)rows.push(...hit)
  else if(!habits.length)unparsed.push(original)
  if(rows.length>1500)throw Error('识别到的条目较多，请分段核对')
 }
 const result=prepareChat(rows,s)
 return {items:result.items,extra:[...result.extra,...unparsed]}
}
export function bindHabits(items,s){
 const config=structuredClone(s.config)
 for(const x of items.filter(x=>x.kind==='habit')){
  let h=config.habits.find(h=>h.id===x.habit||h.name===x.title)
  if(!h){h={id:'h'+crypto.randomUUID(),name:x.title,target:3,cycle:'week',color:'#399a91'};config.habits.push(h)}
  x.habit=h.id
 }
 return config.habits.length===s.config.habits.length?null:config
}
