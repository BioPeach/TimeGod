import {birthYear} from './covers.mjs'
import {priorities,spans} from './projects.mjs'
import {today,stamp,pad,hm,shift,plus,validDay,validTime,joys,monday,defaults} from './core.mjs'
export const $=(s,p=document)=>p.querySelector(s)
export const $$=(s,p=document)=>[...p.querySelectorAll(s)]
export const esc=(x='')=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]))
export const ic=n=>n?`<svg class="i" aria-hidden="true"><use href="/icons.svg#${n}"></use></svg>`:''
export const btn=(a,label,icon='',cls='',id='',title='')=>`<button type="button" class="${cls}" data-act="${a}" data-id="${esc(id)}" ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}>${ic(icon)}${label}</button>`
export const icon=(a,i,title,id='')=>btn(a,'',i,'icon',id,title)
export const dot=c=>`<i class="dot" style="--dot:${c}"></i>`
export const check=(k,title,v=false)=>`<label class="check"><input type="checkbox" name="${k}" ${v?'checked':''}>${title}</label>`
export const field=(k,label,value='',type='text',more='')=>`<label class="field">${label?'<span>'+label+'</span>':''}<input name="${k}" type="${type}" value="${esc(value)}" ${more}></label>`
export const area=(k,label,val='',more='')=>`<label class="field"><span>${label}</span><textarea rows="4" name="${k}" ${more}>${esc(val)}</textarea></label>`
export const select=(k,name,val,options)=>`<label class="field">${name?'<span>'+name+'</span>':''}<select name="${k}">${Object.entries(options).map(([key,value])=>`<option value="${esc(key)}" ${String(val)===key?'selected':''}>${esc(value)}</option>`).join('')}</select></label>`
export const segment=(act,items,selected)=>`<div class="segment">${Object.entries(items).map(([k,v])=>btn(act,v,'',selected===k?'chosen':'',k)).join('')}</div>`
export const duo=(...v)=>'<div class="duo">'+v.join('')+'</div>'
export const titles={event:'日历事件',task:'待办与提醒',memo:'详细日志',timer:'开始计时',joy:'心情与成果',birthday:'生日',count:'重要日',habit:'习惯打卡',review:'复盘笔记'}

// Use only local categories and completed dates. Never quote titles or notes.
export function comfortChoices(rows,when,id,now=stamp()){
 const soft=[
  '遇上这样的事，你已经够辛苦了。先让猫神在这儿陪你坐会儿。',
  '今天可以先照顾自己的感受。想歇一会儿，就歇一会儿吧。',
  '不必马上想通。你可以慢慢来，也可以晚一点再处理。',
  '猫神把软垫分你一半。这里不用解释，也不用假装开心。'
 ]
 const gentle=[
  '辛苦了。那些暂时顾不上的事，先放一放也没关系。',
  '有些事就是很让人泄气。想叹口气的话，我陪你。',
  '今天有让你糟心的事，也还可以有一小段只属于自己的时间。',
  '给你留了个安静的位置。要不要在这儿停一小会儿？'
 ]
 const until=when&&validDay(when.slice(0,10))&&validTime(when.slice(11))&&when<=now?when:now
 const start=shift(until.slice(0,10),-6)
 const kinds=new Set()
 for(const x of rows){
  if((id&&x.id===id)||x.private||x.importRef||x.running)continue
  const at=x.kind==='task'?x.done:x.kind==='event'?x.end:x.kind==='joy'?x.day+'T'+x.at:x.day
  if(!at||at<start||at>until)continue
  if(x.kind==='task')kinds.add('done')
  if(x.kind==='habit')kinds.add('habit')
  if(x.kind==='event'&&(x.training||x.cat==='sport'))kinds.add('sport')
  if(x.kind==='joy')kinds.add(x.tag)
 }
 const lines={
  bad:'这几天已经有让你糟心的事了。接连碰上这些，真的很累。先抱抱你。',
  done:'这几天你已经完成了一些事。现在，轮到你自己被好好照顾了。',
  habit:'这几天你有为习惯打卡。偶尔慢一点，也不会抹掉那些坚持。',
  sport:'最近你给运动留过时间。今天也可以给休息留个位置。',
  food:'最近你记下过喜欢的食物。想起那一口的滋味，或许能让这一刻柔软一点。',
  view:'这几天你留意过好看的风景。难过的时候，也可以只是静静看看窗外。',
  joy:'最近有过小确幸，今天也可以难过。两种感受都值得被记下来。',
  win:'你最近记过一件做成的事。这次的不顺不会把那份努力抹掉。'
 }
 const related=Object.entries(lines).filter(([k])=>kinds.has(k)).map(([,v])=>v)
 const rotate=a=>{const i=Math.floor(Math.random()*a.length);return a.slice(i).concat(a.slice(0,i))}
 return {related:rotate(related),soft:rotate(soft),gentle:rotate(gentle)}
}
export function setupFeeling(form,r,rows){
 const {tag,mult,deduct,day,at}=form.elements
 const box=form.querySelector('.comfort'),text=box.querySelector('p'),next=box.querySelector('button')
 let index=0,last='',lines=[]
 const refresh=()=>{
  const bad=tag.value==='bad',score=deduct.valueAsNumber
  for(const [input,on] of [[mult,!bad],[deduct,bad]]){
   input.disabled=!on
   input.closest('label').hidden=!on
  }
  box.hidden=!(bad&&score>=10&&deduct.validity.valid)
  if(box.hidden)return
  const high=score>=30,when=day.value+'T'+at.value
  if(last!==when+high){
   last=when+high;index=0
   const {related,soft,gentle}=comfortChoices(rows,when,r.id)
   lines=high?[soft[0],...related,...soft.slice(1),...gentle]:[...related,...gentle,...soft]
  }
  text.textContent=lines[index]
 }
 for(const input of [tag,deduct,day,at]){
  input.addEventListener('input',refresh)
  input.addEventListener('change',refresh)
 }
 next.onclick=()=>{index=(index+1)%lines.length;refresh()}
 refresh()
}
export function inputs(kind,r,config,date,projects){
 const d=r.day||date,t=stamp().slice(11),cat=select('cat','时间分类',r.cat==='life'?'travel':r.cat||'study',Object.fromEntries(config.categories.map(o=>[o.id,o.name])))
 const project=field('project','大项目',r.project,'text','list="projectList" placeholder="可选，支持新建"')+`<datalist id="projectList">${projects.map(p=>'<option value="'+esc(p)+'"></option>').join('')}</datalist>`
 const group=duo(project,field('line','小项目',r.line,'text','maxlength="120" list="lineList" placeholder="按标题智能建议"'))+'<datalist id="lineList"></datalist><div class="flex"><small class="grow" id="suggestion"></small>'+btn('guess','智能归类','sparkles','link tiny')+'</div>'
 const dateField=(val,optional=false)=>field('day',optional?'安排日期（可空）':'日期',val,'date',optional?'':'required')
 const timeField=(val,label='时间')=>field('at',label,val,'time')
 const title=field('title',kind==='birthday'?'姓名':'',r.title,'text','class="biginput" placeholder="'+({task:'要做什么？',memo:'日志标题',joy:'想记下什么事？',timer:'正在做什么？',birthday:'谁的生日？',count:'要记住的日子'}[kind]||'事件名称')+'" required maxlength="500"')
 const lead=r.lead||0,unit=lead&&lead%1440===0?1440:lead&&lead%60===0?60:1
 const reminder=`<div class="alarm">${check('remind','设置提醒',r.remind??kind==='birthday')}<div class="duo delay">${field('lead','提前',lead/unit,'number','min="0" max="525600" required')}${select('unit','单位',unit,{1:'分钟',60:'小时',1440:'天'})}</div><small>提前 0 分钟即准时提醒，未指定时刻按 09:00。</small></div>`
 const notes=area('note',kind==='review'?'我的总结':'详细记录',r.note,'placeholder="补充过程、想法或遗留问题…"')
 const privacy=r.importRef?'<small>从日历迁入的记录保持私密，助手不可读取。</small>':check('private','私密 · 对助手隐藏',r.private)
 if(kind==='habit')return field('title','习惯名称',r.title,'text','maxlength="22" required')+field('day','打卡日期',d,'date','required max="'+today()+'"')+area('note','本次打卡备注',r.note)+'<small>新习惯会在确认后创建，默认目标每周三次，可在习惯页调整。</small>'
 if(kind==='review')return notes
 if(kind==='birthday')return title+field('birthYear','出生年份（选填）',birthYear({...r,kind}),'number','min="1900" max="'+today().slice(0,4)+'" placeholder="留空只记月和日"')+select('calendar','历法',r.lunar?'lunar':'solar',{solar:'公历（阳历）',lunar:'农历（阴历）'})+duo(field('month','月',r.month||+d.slice(5,7),'number','required min="1" max="12"'),field('num','日',r.num||+d.slice(8),'number','required min="1" max="31"'))+check('leap','仅在对应闰月过生日（农历）',r.leap)+timeField(r.at||'09:00','当日基准时刻')+reminder+notes+'<small>每年换算。遇无对应日期的年份会跳过。</small>'
 if(kind==='count')return title+duo(dateField(d),timeField(r.at||'09:00'))+'<small>未来显示倒计时，过去自动转为已过天数。</small>'+reminder+notes
 if(kind==='joy'){
  const choices=Object.fromEntries(Object.entries(joys).map(([k,n])=>[k,k==='bad'?n:n+' +'+config.san[k]]))
  const points=field('deduct','扣多少分（填正数）',r.deduct??'','number','placeholder="例如 5" inputmode="decimal" min="0.1" max="10000" step="0.1" required')
  const factor=field('mult','快乐倍数',r.mult??1,'number','step="0.1" min="0" max="100" required')
  const comfort='<div class="comfort" hidden><img width="44" height="44" src="/apple-touch-icon.png" alt="猫神"><p aria-live="polite"></p><button class="link tiny" type="button">换一句</button></div>'
  return title+duo(select('tag','类型',r.tag||'joy',choices),factor,points)+comfort+duo(dateField(d),timeField(r.at||t))+notes+privacy
 }
 if(kind==='task')return title+group+duo(select('span','任务类型',r.span||'single',spans),select('priority','紧急程度',r.priority||'normal',priorities))+duo(dateField(r.day||'',true),timeField(r.at||'','截止时间'))+reminder+'<div class="flex wrap">'+check('active','进行中',r.active)+check('done','已完成',r.done)+'</div>'+notes+privacy
 if(kind==='memo')return title+dateField(d)+group+notes+privacy
 const start=r.start||d+'T'+t.slice(0,3)+'00',end=r.end||plus(start,60)
 if(kind==='timer')return title+cat+group+field('start','开始时间',r.start||stamp(),'datetime-local','required max="'+stamp()+'"')+notes+privacy
 return title+cat+group+check('excludeFocus','不计入专注项目',r.excludeFocus)+check('allDay','全天',r.allDay)+duo(field('start','开始',start,'datetime-local','required'),field('end','结束',r.running?stamp():end,'datetime-local','required'))+(r.running?check('running','保持计时中',true):'')+check('win','记作一次工作成果（+'+config.san.win+' SAN）',r.win)+notes+reminder+privacy
}
export function valueOf(form,r,kind){
 const o=Object.fromEntries(new FormData(form))
 for(const i of $$('input[type="checkbox"]',form))o[i.name]=i.checked
 for(const i of $$('input[type="number"]',form))o[i.name]=i.valueAsNumber
 if(kind==='birthday'&&!Number.isFinite(o.birthYear))o.birthYear=null
 if(o.unit)o.lead*=Number(o.unit)
 if(o.calendar)o.lunar=o.calendar==='lunar'
 if(o.allDay){o.start=o.start.slice(0,10)+'T00:00';o.end=(o.end.slice(0,10)>o.start.slice(0,10)?o.end.slice(0,10):shift(o.start.slice(0,10),1))+'T00:00'}
 if(kind==='task'&&o.done)o.done=r.done||today()
 const record={...r,...o,kind,autoLine:false}
 if(kind==='joy')delete record[o.tag==='bad'?'mult':'deduct']
 return record
}
function suggest(t){
 if(/睡觉|睡眠|午睡|补觉|睡了/.test(t))return 'sleep'
 if(/通勤|路上|地铁|开车|公交/.test(t))return 'travel'
 if(/游戏|刷手机|娱乐|追剧|电影/.test(t))return 'fun'
 if(/运动|健身|散步|跑步|游泳|跳舞|舞蹈|瑜伽|滑板|HIIT|高强度间歇/i.test(t))return 'sport'
 if(/午休|午饭|吃饭|晚饭|早餐/.test(t))return 'travel'
 if(/英语|外语|背单词|听力/i.test(t))return 'english'
 if(/创作|剪视频|剪辑|写小说|写公众号|手作/.test(t))return 'create'
 if(/社交|约会|陪家人/.test(t))return 'emotion'
 if(/邮件|汇报|日常工作|开会|周会/.test(t))return 'work'
 return 'study'
}
// Parse explicit statements only. The result always goes through the review form.
export function parse(raw,anchor=today()){
 const rows=[],unparsed=[]
 let day=anchor,project='',line='',mode=''
 for(let original of raw.trim().split(/\r?\n/)){
  let t=original.replace(/^[#>*\s-]+/,'').trim()
  if(!t)continue
  const section=t.match(/^([^|｜]{1,55})[|｜]\s*(DDL|待办|截止)/i)
  if(section){project=section[1].trim();line='';mode='task';continue}
  if(/^[A-Z]\s*线[｜|]/.test(t)){line=t;continue}
  if(/^(其他)?(工作)?提醒[：:｜|]?(\s*北京时间)?$/.test(t)){mode='remind';project=line='';continue}
  if(/^(今天|昨天|明天|后天|前天)/.test(t)){
   const m=t.slice(0,2);day=shift(anchor,['前天','昨天','今天','明天','后天'].indexOf(m)-2);t=t.slice(2).trim()
  }
  const date=/^\d{1,2}-\d{1,2}(?!\d)(?=[^\s周:：]|$)/.test(t)?null:t.match(/^(?:(\d{4})\s*[-年/]\s*)?(\d{1,2})\s*[月/-]\s*(\d{1,2})\s*日?(?:\s*[(（]?(?:周|星期)[一二三四五六日天][）)]?)?/)
  if(date){
   let y=Number(date[1]||anchor.slice(0,4))
   if(!date[1]&&mode==='remind'&&+anchor.slice(5,7)===12&&+date[2]===1)y++
   day=y+'-'+pad(date[2])+'-'+pad(date[3]);t=t.slice(date[0].length).trim()
   if(!validDay(day)){unparsed.push(original);day=anchor;continue}
   if(!t||/^([|｜]|工作日志|日报|日志)/.test(t)){mode='';project=line='';continue}
  }
  const span=t.match(/^(\d{1,2})(?:[:：.](\d{2}))?\s*[-—–~至到]\s*(次日)?\s*(\d{1,2})(?:[:：.](\d\d))?\s*[|｜]?\s*(.+)/)
  if(span){
   const a=pad(span[1])+':'+(span[2]||'00'),b=pad(span[4])+':'+(span[5]||'00')
   if(!validTime(a)||!validTime(b)&&b!=='24:00'){unparsed.push(original);continue}
   const end=span[3]||b<=a||b==='24:00'?shift(day,1):day
   const s=span[6],p=s.match(/^([^，,：:]{1,50})[，,][^：:]*[：:](.+)$/)
   const title=p?p[2]:s
   rows.push({kind:'event',day,start:day+'T'+a,end:end+'T'+(b==='24:00'?'00:00':b),title:title.slice(0,90),note:title.length>90?title:'',project:p?p[1]:'',cat:suggest(s)});continue
  }
  const reminder=t.match(/^(?:(上午|下午|晚上|早上)\s*)?(\d{1,2})[:：](\d\d)\s*(?:提醒我?|[：:])\s*(.+)$/)
  if(reminder){
   const hour=+reminder[2]
   rows.push({kind:'task',day,at:pad(hour+(hour<12&&/下午|晚上/.test(reminder[1])?12:0))+':'+reminder[3],title:reminder[4],remind:true,project});continue
  }
  const joy=t.match(/^(快乐|美食|美景|成果|小确幸)[\s：:]+(.+)$/)
  if(joy){rows.push({kind:'joy',day,at:stamp().slice(11),title:joy[2],tag:({'美食':'food','美景':'view','成果':'win'})[joy[1]]||'joy',mult:1});continue}
  const task=t.match(/^(待办|提醒|日志)[\s：:]+(.+)$/)
  if(task||mode){
   const remind=task?task[1]==='提醒':mode==='remind'
   const memo=task?.[1]==='日志'
   rows.push({kind:memo?'memo':'task',day:memo||remind||date?day:'',title:task?task[2]:t.replace(/^[:：]\s*/,''),project,line,remind,active:t.includes('进行中')});continue
  }
  unparsed.push(original)
 }
 return {rows,unparsed}
}
