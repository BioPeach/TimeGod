// Shared validation keeps invalid offline records out of the upload queue.
import {validCover} from './covers.mjs'
import {priorities,spans} from './projects.mjs'
import {activities} from './fitness.mjs'
import {validDay,validTime,validStamp,stamp,today,diff,joys,validDeduction} from './core.mjs'
export const legacy=x=>x.cat==='life'?{...x,cat:'travel'}:x
export function need(ok,msg='请检查输入'){if(!ok)throw Error(msg)}
export function str(x,n=120){need(x==null||typeof x==='string','请输入文本');need(!x||x.length<=n,'最多 '+n+' 字');return (x||'').trim()}
export function number(x,max,min=0,int=false){need(Number.isFinite(x)&&x>=min&&x<=max&&(!int||Number.isInteger(x)),'数值范围为 '+min+' 至 '+max);return x}
export function key(k){need(typeof k==='string'&&/^[a-zA-Z][\w-]{0,60}$/.test(k)&&!Object.hasOwn(Object.prototype,k)&&k!=='hidden','编号无效');return k}
export function clean(x,c,old,now=stamp()){
 const kind=x.kind
 need(['event','task','memo','birthday','count','habit','rest','joy','review'].includes(kind),'记录类型无效')
 need(!old||old.kind===kind,'请新建另一种类型的记录')
 const r={id:old?.id||'r'+globalThis.crypto.randomUUID(),kind,title:str(x.title,500),note:str(x.note,30000),project:str(x.project),private:!!x.private}
 if(!['habit','rest','review'].includes(kind))need(r.title,'请填写名称或内容')
 if(['event','memo','task'].includes(kind))r.line=str(x.line)
 if(kind==='event'){
  if(['work','break'].includes(x.shiftMode))r.shiftMode=x.shiftMode
  need(validStamp(x.start),'开始日期或时间不正确')
  if(x.excludeFocus)r.excludeFocus=true
  if(x.focusId||old?.focusId){
   r.focusId=key(old?.focusId||x.focusId)
   r.focusMs=number(old?.focusMs??x.focusMs,366*86400000,1,true)
   if(old?.focusLink||x.focusLink)r.focusLink=key(old?.focusLink||x.focusLink)
   r.private=true
  }
  r.cat=c.categories.find(o=>o.id===legacy(x).cat)?.id||'study'
  r.start=x.start;r.running=!!x.running;r.allDay=!!x.allDay;r.win=!!x.win
  if(r.running){
   need(!r.allDay&&x.start<=now,'计时须从现在或过去开始')
   r.end=null
  }else{
   need(validStamp(x.end)&&x.end>r.start,'结束时间需要晚于开始时间')
   need(diff(x.end,r.start)<=1440*366,'一次活动最多记录 366 天')
   r.end=x.end
  }
  r.day=x.start.slice(0,10)
  if(x.training||old?.training){
   const t=x.training||old.training
   need(Object.hasOwn(activities,t.type)&&!r.allDay&&!r.running&&r.end<=now&&diff(r.end,r.start)<=1440,'请选择运动类型，结束时间不能晚于现在，时长最多 24 小时')
   r.training={type:t.type,kg:t.kg==null?null:number(t.kg,600,1),met:number(t.met,30,1)}
   r.private=true;r.cat='sport';r.win=false
  }
  if(x.importRef||old?.importRef){
   r.private=true;r.importRef=str(x.importRef||old.importRef,64);need(/^[a-f0-9]{64}$/.test(r.importRef))
  }
  if(x.taskId)r.taskId=key(x.taskId)
 }else if(kind==='birthday'){
  r.month=number(x.month,12,1,true);r.num=number(x.num,x.lunar?30:31,1,true)
  r.lunar=!!x.lunar;r.leap=r.lunar&&!!x.leap
  need(x.lunar||validDay('2000-'+String(x.month).padStart(2,0)+'-'+String(x.num).padStart(2,0)),'请检查生日月份和日期')
  r.private=true
 }else{
  r.day=x.day||''
  need((kind==='task'&&!r.day)||validDay(r.day),'请设置日期')
  if(kind==='task'){
   r.priority=Object.hasOwn(priorities,x.priority)?x.priority:'normal'
   r.span=Object.hasOwn(spans,x.span)?x.span:'single'
   r.active=!!x.active;r.done=x.done===true?(old?.done||today()):x.done||''
   need(!r.done||validDay(r.done),'完成日期不正确')
  }else if(kind==='joy'){
   need(typeof x.tag==='string'&&Object.hasOwn(joys,x.tag),'请选择心情类型')
   r.tag=x.tag
   if(r.tag==='bad'){
    need(validDeduction(x.deduct),'请填写本次扣分，范围 0.1 至 10000，最多一位小数')
    r.deduct=x.deduct
   }else r.mult=number(x.mult??1,100)
   need(validTime(x.at),'请填写时间')
  }else if(kind==='rest'){
   need(r.day<=today(),'请勿提前打卡');r.private=true
  }else if(kind==='habit'){
   need(r.day<=today(),'请勿提前打卡')
   need(c.habits.some(h=>h.id===x.habit),'未找到习惯');r.habit=x.habit
  }else if(kind==='review'){need(['day','week','month','year'].includes(x.view));r.view=x.view;r.private=true}
 }
 if(kind==='birthday'||kind==='count'){
  const cover='cover' in x?x.cover:old?.cover
  if(cover){need(validCover(cover),'背景图无效，请重新选择');r.cover=cover}
  else if(cover==='')r.cover='' // explicit reset, distinct from an older client omitting the field
 }
 if(kind==='birthday'){
  const year='birthYear' in x?x.birthYear:old?.birthYear
  if(year!=null&&year!==''){
   r.birthYear=number(year,+today().slice(0,4),1900,true)
   need(r.lunar||validDay(year+'-'+String(r.month).padStart(2,0)+'-'+String(r.num).padStart(2,0)),'出生年份与日期不匹配')
  }else if(year===null)r.birthYear=null
 }
 if(x.at){need(validTime(x.at));r.at=x.at}
 if(['task','count','birthday','event'].includes(kind)){
  r.remind=!!x.remind
  need(!r.remind||r.day||kind==='birthday','提醒需要日期')
  r.lead=number(x.lead??0,525600,0,true)
 }
 return r
}
export function verify(rows,c){
 need(new Set(rows.map(x=>x.id)).size===rows.length,'重复编号')
 need(rows.filter(x=>x.running).length<=1,'已有计时，请先暂停或结束')
 const sessions=rows.filter(x=>x.training).sort((a,b)=>a.start.localeCompare(b.start))
 for(let i=1;i<sessions.length;i++)need(sessions[i].start>=sessions[i-1].end,'这段时间已有运动记录，请调整起止时间')
 const ticks=new Set()
 for(const x of rows){
  need(c.categories.some(k=>k.id===x.cat)||x.kind!=='event','请保留已用的分类')
  if(x.kind==='habit'||x.kind==='rest'||x.kind==='review'){
   const k=x.kind+':'+(x.habit||x.view||'')+':'+x.day
   need(!ticks.has(k),'这一天已有同一条记录');ticks.add(k)
   if(x.habit)need(c.habits.some(k=>k.id===x.habit),'仍有习惯记录')
  }
 }
}
export const fingerprint=r=>JSON.stringify(r.kind==='event'?[r.kind,r.start,r.end,r.title]:[r.kind,r.day,r.title,r.at,r.project,r.line,r.tag,r.habit,r.view,r.month,r.num])
