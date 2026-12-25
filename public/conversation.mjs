import {today,validDay,shift,pad,diff,stamp,plus,weekday} from './core.mjs'
import {parse} from './forms.mjs'
import {focusMatch,classify,priorities,spans} from './projects.mjs'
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
   x={kind:'habit',day,habit:h?.id||'',title:name.slice(0,22),note:String(x.note||'').slice(0,30000),newHabit:!h}
  }
  if(['event','memo','task'].includes(x.kind)&&!(x.kind==='event'&&!x.project&&focusMatch(x,s.config?.plans)))x={...x,...classify(x,s.rows)}
  const key=JSON.stringify([x.kind,x.start,x.end,x.day,x.at,x.title,x.project,x.line])
  if(x.kind==='event'&&!(x.end>x.start&&diff(x.end,x.start)<=1440*366)){extra.push(x.title);continue}
  index.set(key,x)
 }
 return {items:[...index.values()],extra}
}
// Interpret common Chinese expressions offline. Leave uncertain facts for review.
function cnNumber(x){
 if(/^\d+$/.test(x))return +x
 const n=v=>'零一二三四五六七八九'.indexOf(v.replace('两','二').replace('〇','零'))
 const a=x.split('十')
 if(a.length===2)return (a[0]?n(a[0]):1)*10+(a[1]?n(a[1]):0)
 return Number([...x].map(n).join(''))
}
const cnDigits=/[零〇一二两三四五六七八九十]+(?=\s*(?:月|日|号|点|时|分|刻|个?小时|天后))/g
function tidy(t){
 return t.replace(/[０-９]/g,m=>String.fromCharCode(m.charCodeAt(0)-65248)).replace(/：/g,':')
 .replace(/^(?:(?:麻烦|请)?(?:帮我|给我|替我)?(?:记一下|记下|记录一下|记录|加一下|添加|记一笔|记个|记上|安排一下)[，,:、\s]*)/,'')
 .replace(/^(?:我刚刚|我刚才|我今天|我昨天|我明天|我昨晚|我上午|我下午|我晚上|我从)/,x=>x.slice(1))
 .replace(/个半小时/g,'小时30分钟').replace(/半个?小时/g,'30分钟').replace(cnDigits,cnNumber)
 .replace(/(\d{1,2})\s*(?:点|时(?!间))\s*(?:(半)|([13一三])刻|(\d{1,2})分?(?!\d))?/g,(_,h,half,q,m)=>h+':'+pad(half?30:q?cnNumber(q)*15:m||0))
 .replace(/昨晚/g,'昨天晚上').replace(/^昨早/,'昨天早上').replace(/^今早/,'今天早上').replace(/^明早/,'明天早上').replace(/今晚/g,'今天晚上').replace(/^明晚/,'明天晚上')
 .replace(/礼拜|星期/g,'周').replace(/^\s*还(?=吃|看到|完成|去|打卡|要去)/,'').trim()
}
function civil(t,part){
 const [h,m]=t.split(':').map(Number)
 let hour=h
 if(/下午|中午|晚/.test(part)&&hour<12)hour+=12
 if(hour===12&&part==='凌晨')hour=0
 if(hour>23||m>59)return ''
 return pad(hour)+':'+pad(m)
}
const timePart='(凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|夜里)?\\s*(\\d{1,2}:\\d\\d)'
const interval=new RegExp('^(.{0,80}?)(?:从)?'+timePart+'\\s*(?:一直)?(?:睡|忙|工作)?(?:到|至|[-~–—～])\\s*(当天|今天|明天|次日|第二天)?'+timePart+'[，,：:|｜\\s]*(.*)$')
const point=new RegExp('^'+timePart+'[,，:、\\s]*(.*)$')
function activityTitle(t){return t.replace(/^(?:我|一直在|在做|正在|在|去|做了|用来|忙着|处理了)/,'').replace(/[。！!]+$/,'').trim()}
function localEvent(title,start,end){
 const cat=/睡觉|睡眠|补觉|睡了|午睡/.test(title)?'sleep':/散步|运动|骑行|健身|跑步|游泳|舞蹈|跳舞|滑板|瑜伽|打球|快走|力量训练|晨跑|夜跑|HIIT|高强度间歇/i.test(title)?'sport':/娱乐|游戏|看电影|刷手机|追剧/.test(title)?'fun':/通勤|路上|上班路|地铁/.test(title)?'travel':/英语|外语|听力|背单词/i.test(title)?'english':/创作|剪辑|剪视频|手作|写小说/.test(title)?'create':/社交|约会|陪家人/.test(title)?'emotion':/学习|写作|阅读|复习|读书|上课/i.test(title)?'study':/午饭|早餐|午休|晚餐|午餐|吃饭|休息/.test(title)?'travel':'work'
 return {kind:'event',cat,title:title.slice(0,500),start,end,day:start.slice(0,10),note:title.length>500?title.slice(0,30000):''}
}
function interpret(original,anchor,initial,known,natural){
 let t=tidy(original),day=initial,dated=false
 let notify=/^(?:(?:请)?(?:帮我|给我)?提醒我?|记得到时提醒我)/.test(t)
 if(notify)t=t.replace(/^(?:请)?(?:帮我|给我)?(?:提醒我?|记得到时提醒我)[:\s]*/,'')
 const rel=t.match(/^(前天|昨天|今天|明天|后天)/),wk=t.match(/^(上|下|本|这)?周([一二三四五六日天])/),md=t.match(/^(?:(\d{4})年)?(\d{1,2})月(\d{1,2})[日号]/)
 if(rel){day=shift(anchor,['前天','昨天','今天','明天','后天'].indexOf(rel[1])-2);t=t.slice(2);dated=true}
 else if(wk){
  const delta='一二三四五六日'.indexOf(wk[2]==='天'?'日':wk[2])-weekday(anchor)
  day=shift(anchor,delta+(wk[1]==='下'?7:wk[1]==='上'?-7:!wk[1]&&delta<0?7:0))
  t=t.slice(wk[0].length);dated=true
 }else if(md){
  day=(md[1]||anchor.slice(0,4))+'-'+pad(md[2])+'-'+pad(md[3])
  if(!validDay(day))return []
  t=t.slice(md[0].length);dated=true
 }
 t=t.replace(/^[：:，,\s]+/,'').replace(/^(?:我|帮我|给我|请)(?=提醒|吃|看|跑|健身|完成|阅读|打卡|去|做|刚)/,'')
 if(!t)return null
 const span=t.match(interval),clock=t.match(point)
 const hits=[]
 const tick=(name,note='')=>{
  const habit=known.find(h=>h.name===name)
  if(habit?.id==='fitness'&&hits.some(r=>r.kind==='event'&&r.cat==='sport'))return
  if(day<=today()&&!hits.some(r=>r.kind==='habit'&&r.title===name))hits.push({kind:'habit',day,title:name,habit:habit?.id,note})
 }
 const addHabits=(body,detail='')=>{
  const exact=known.filter(h=>body.includes(h.name))
  for(const h of exact)tick(h.name,detail)
  if(/运动了|跑了|跑步|晨跑|夜跑|骑行|游泳|健身|瑜伽|力量训练|HIIT|高强度间歇|打了.{0,3}球/i.test(body)&&!exact.some(x=>x.id==='fitness')&&known.some(x=>x.id==='fitness'))tick(known.find(x=>x.id==='fitness').name,detail)
 }
 if(span){
  const [,before,p1,a,tom,p2,b,after]=span
  const start=civil(a,p1),end=civil(b,p2||(!tom?p1:''))
  const title=activityTitle([before,after].filter(Boolean).join(' ').replace(/^从$/,'')||(/睡到/.test(t)?'睡眠':''))
  if(!start||!end||!title||start===end&&!tom)return null
  const next=tom==='今天'?anchor:tom&&tom!=='当天'||end<start?shift(day,1):day
  const r=localEvent(title,day+'T'+start,next+'T'+end)
  if(r.end<=r.start)return []
  hits.push(r)
  if(r.end<=stamp())addHabits(title)
  return hits
 }
 let at='',body=t
 if(clock){at=civil(clock[2],clock[1]);body=clock[3];if(!at)return []}
 else body=body.replace(/^(凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|夜里)\s*/,'')
 const ahead=body.match(/(?:提前|前)\s*(\d+)\s*(分钟|小时|天)(?:提醒我?)?/)
 const lead=ahead?+ahead[1]*({分钟:1,小时:60,天:1440})[ahead[2]]:0
 if(ahead)body=body.replace(ahead[0],'').trim()
 if(/^提醒我?|提醒我$/.test(body)||ahead)notify=true
 body=body.replace(/^提醒我?[:\s]*/,'').replace(/提醒我$/,'').trim()
 const duration=body.match(/(?:(\d+)\s*个?小时(?:\s*(\d{1,2})\s*分钟?)?|(\d+)\s*分钟)/)
 const minutes=duration?(+duration[1]||0)*60+(+duration[2]||+duration[3]||0):0
 if(minutes&&minutes<=1440&&(at||/^(?:刚才|刚刚|刚|过去|最近)/.test(body)&&day===today())&&!notify&&day<=today()){
  const title=activityTitle(body.replace(duration[0],'').replace(/^(刚才|刚刚|刚|过去|最近)/,'').replace(/了$/,''))
  if(title){
   const start=at?day+'T'+at:plus(stamp(),-minutes)
   const r=localEvent(title,start,plus(start,minutes))
   hits.push(r);if(r.end<=stamp())addHabits(title)
   return hits
  }
 }
 if(!body)return null
 if(notify||/^(?:待办|任务|记得|还要|需要|计划|打算|别忘了|要做|要去|要|请我|\[ \])/.test(body)||day>today()||at){
  const title=body.replace(/^(?:待办|任务|记得|还要|需要|计划|打算|别忘了|要做|要去|要|请我|\[ \])[:\s]*/,'').trim()
  if(!title)return null
  return [{kind:'task',title:title.slice(0,500),note:title.length>500?title.slice(0,30000):'',day:dated||notify||at||day!==anchor?day:'',at,lead,remind:notify||!!at,priority:/紧急|加急|尽快/.test(title)?'urgent':/优先|重要/.test(title)?'high':'normal',span:/长期/.test(title)?'long':'single'}]
 }
 if(/^日[志记]|^工作日志|^记录[:：]|^习惯[:：]|^打卡[:：]|^完成打卡/.test(body))return null
 const done=body.match(/^(?:已完成|做完了?|完成了?|\[[xX]\])[:\s]*(.+)/)
 const moment=/^(美食[:：]|吃到|吃了.*好吃|喝到|尝到)|太好吃了/.test(body)?'food':/^(美景[:：]|看到|遇见|拍到|看见).*(晚霞|日落|彩虹|风景|美景|日出|星空|花海)|^美景[:：]/.test(body)?'view':/^(成果[:：]|终于完成|成功|搞定了|终于解决)/.test(body)?'win':/^(快乐[:：]|开心[:：]|小确幸[:：])|好开心|很开心|真开心/.test(body)?'joy':''
 if(moment){
  const title=body.replace(/^(美食|美景|快乐|开心|成果|小确幸)[:：]\s*/,'')
  return [{kind:'joy',title:title.slice(0,500),tag:moment,mult:1,day,at:day===today()?stamp().slice(11):'00:00',note:day===today()?'':'未提供具体时刻，仅按日期记录'}]
 }
 if(/了|坚持|打卡|完成|分钟|小时/.test(body)||known.some(h=>body===h.name))addHabits(body,minutes?minutes+' 分钟':'')
 const mark=body.match(/^(?:打卡了?|坚持了?)([^:：，,。]{1,22})$/)||body.match(/^(.{1,22}?)(?:打卡|已打卡)(?:了|成功)?$/)
 if(mark&&!hits.length)tick(mark[1].trim())
 if(hits.length||done)return hits.length?hits:null
 if(natural||/^(?:今天|刚才|我把|我在|已将|开完|处理完|写完)/.test(original)){
  if(/^\d{1,2}:\d{2}/.test(body))return null
  return [{kind:'memo',day,title:body.slice(0,100),note:body.length>100?body.slice(0,30000):''}]
 }
 return null
}
export function extractChat(raw,anchor,s,includeAssistant=false,natural=false){
 if(raw.length>300000)throw Error('一次最多 30 万字，请分段粘贴')
 let base=anchor,day=anchor,bot=false
 const rows=[],unparsed=[]
 const known=s.config.habits.filter(h=>!h.archived)
 for(const original of raw.replace(/\*\*/g,'').split(/\r?\n|[；;。！!]\s*|[，,]\s*(?=(?:然后|另外|还有|还|我)?(?:帮我|请|提醒|明天|明早|明晚|今天|今晚|今早|后天|昨天|昨晚|下周|周[一二三四五六日]|上午|下午|晚上|刚才|刚刚|健身|跑步|打卡|待办|记得|阅读了|吃到|看到了|美食|美景|快乐|成果|完成了|要去|要做|需要|运动了|散步了|喝到|[0-9]{1,2}[:：]))/)){
  let line=original.trim().replace(/^[#>•\-\s]+/,'').replace(/^\d+[、.]\s+/,'')
  if(!line)continue
  const who=line.match(/^(用户|我说|你说|User|You|我|AI|助手|Dot|ChatGPT|Assistant|Gemini|Claude)(?:(?:\s*说)?\s*[：:]\s*|$)/i)
  if(who){bot=/^(AI|助手|Dot|ChatGPT|Assistant|Gemini|Claude)$/i.test(who[1]);line=line.slice(who[0].length)}
  if(!line)continue
  if(bot&&!includeAssistant){unparsed.push(line);continue}
  line=line.replace(/^(?:然后|另外|还有)(?=.{2})/,'').replace(/^还(?=吃到|看到了|喝到|去健身)/,'')
  if(/取消|没去|没做|不算|撤销|不要|未完成|没有|不想|不需要|能不能|可以吗|没[去有]?(?:健身|运动|跑步|阅读|完成)|[?？]/.test(line)){unparsed.push(original);continue}
  if(!/^(?:\d{4}[-/]|\d{1,2}[-/]\d|[昨今明]天$)/.test(line)&&!/^\d{1,2}月\d{1,2}日?$/.test(line)){
   const got=interpret(line,anchor,base,known,natural)
   if(got){
    if(got.length)rows.push(...got);else unparsed.push(original)
    continue
   }
  }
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
 if(rows.length>1500)throw Error('识别到的条目较多，请分段核对')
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
