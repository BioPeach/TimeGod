import {stamp,shift,len,diff} from './core.mjs'
// Reference intensities in MET. Only used for a rough, net energy estimate.
export const sports={
 '步行与跑步':[['walk','户外步行',3.8],['walkIn','室内步行',3.8],['brisk','快走',4.8],['hike','徒步',5.3],['stairs','爬楼梯',6.8],['jog','慢跑',7.5],['run','户外跑步',8.5],['tread','室内跑步',8.5]],
 '骑行与器械':[['bike','户外骑行',6.8],['cycle','室内单车',6],['row','划船机',5],['ellipse','椭圆机',5],['step','踏步机',6]],
 '体能训练':[['weight','传统力量训练',3.5],['body','功能性力量训练',3],['core','核心训练',2.8],['hiit','高强度间歇训练',7],['rope','跳绳',11],['mixed','混合有氧',4.8],['boxing','拳击训练',5.5]],
 '柔韧与身心':[['yoga','瑜伽',2.3],['pilates','普拉提',2.8],['stretch','拉伸与放松',2.3],['tai','太极',3],['dance','舞蹈',4.8]],
 '游泳与水上运动':[['pool','泳池游泳',5.8],['open','开放水域游泳',6],['aqua','水中健身',5.5]],
 '球类与户外':[['badminton','羽毛球',5.5],['tennis','网球',7.3],['table','乒乓球',4],['basket','篮球',6],['soccer','足球',7],['volley','排球',4],['climb','攀岩',5.8],['ski','滑雪',5.3],['skate','滑冰',5.5],['other','其他运动',3.5]]
}
export const activities=Object.fromEntries(Object.values(sports).flat().map(([id,name,met])=>[id,{name,met}]))
export const coachDefaults={kg:null,days:3,at:'24:00',bonus:10,cost:2,step:2,notify:true}
export const kcal=(met,kg,minutes)=>kg?Math.round(Math.max(0,met-1)*kg*minutes/60):null
// A completed calendar block is itself the check-in. Never persist a shadow habit or change the event editor.
export const isWorkout=(r,now=stamp())=>!!(r.kind==='event'&&(r.training||r.cat==='sport')&&!r.allDay&&!r.running&&r.start&&r.end&&r.start<r.end&&r.end<=now)
export const activeDay=r=>r.kind==='event'?r.end.slice(0,10):r.day
export const isFit=(r,now=stamp())=>isWorkout(r,now)||r.kind==='habit'&&r.habit==='fitness'&&r.day<=now.slice(0,10)

// Attribute each elapsed minute once, preferring an explicit workout over a
// calendar block and the calendar block over a simultaneous focus session.
export function workoutList(rows,c,now=stamp()){
 const edges=[]
 for(const r of rows){
  if(!isWorkout(r,now))continue
  const row={...r,minutes:0}
  edges.push({at:r.start,row,begin:true},{at:r.end,row,begin:false})
 }
 edges.sort((a,b)=>a.at.localeCompare(b.at))
 const active=new Set(),rank=r=>r.training?2:r.focusId?0:1
 let prev
 for(const {at,row,begin} of edges){
  if(prev<at&&active.size){
   let best
   for(const item of active)if(!best||rank(item)>rank(best))best=item
   best.minutes+=diff(at,prev)
  }
  if(begin)active.add(row)
  else active.delete(row)
  prev=at
 }
 return edges.filter(x=>!x.begin&&x.row.minutes).reverse().map(({row})=>{
  const match=/hiit|高强度间歇/i.test(row.title)?activities.hiit:Object.values(activities).find(x=>x.name===row.title)
  const t=row.training
  row.energy=t?kcal(t.met,t.kg,row.minutes):match?kcal(match.met,c.exercise?.kg,row.minutes):null
  return row
 })
}
export function fitness(rows,c,d,now=stamp()){
 const rules={...coachDefaults,...c.exercise}
 const done=new Set(),rests=new Set()
 let last='',first=null
 for(const r of rows){
  if(r.kind==='rest'&&r.day<=d){rests.add(r.day);if(last<r.day)last=r.day}
  if(!isFit(r,now))continue
  const day=activeDay(r)
  if(day>d)continue
  done.add(day)
  if(last<day)last=day
  if(day===d&&(!first||r.kind==='event'&&first.kind!=='event'))first=r
 }
 const since=rules.since||now.slice(0,10)
 // A workout or rest resets the counter even when backfilled before installation.
 // Before the first entry, count from first use, never from an arbitrary date in history.
 const idle=d>now.slice(0,10)?0:last?len(last,d):Math.max(0,len(since,d)+1)
 const rest=rests.has(d)&&!first
 const cutoff=rules.at==='24:00'?shift(d,1)+'T00:00':d+'T'+rules.at
 const settled=idle>0&&!first&&!rest&&cutoff<=now
 const overdue=settled&&idle>=rules.days
 const penalty=settled?Number((rules.cost+(idle-1)*rules.step).toFixed(1)):0
 let streak=0
 for(let j=d;done.has(j);j=shift(j,-1))streak++
 const praise=streak>=30?'连续 '+streak+' 天！本喵把金冠借你戴一戴。':streak>=7?'连续 '+streak+' 天，已经把运动变成了日常。真了不起！':streak>=2?'连续 '+streak+' 天啦！你又兑现了和自己的约定。':first?.kind==='event'?'这 '+diff(first.end,first.start)+' 分钟，是你认真给自己的礼物。做得漂亮！':'今天的运动打卡成功，给你盖一枚猫爪印！'
 const message=first?praise:rest?'今天安心休息吧。猫神也要晒晒太阳。':overdue?'已经 '+idle+' 天没有运动打卡了。要一起伸个懒腰吗？累了就选休息日。':'今天想怎么动一动？散个步，也值得记上一笔。'
 return {first,rest,overdue,idle,message,streak,done,rules,delta:first?rules.bonus:penalty?-penalty:0}
}
// At midnight the settled score belongs to yesterday. Suppress reminders after today's check-in.
export function fitnessReminder(rows,c,now=stamp()){
 const day=now.slice(0,10),current=fitness(rows,c,day,now)
 if(current.rules.at!=='24:00'||current.first||current.rest||!current.rules.notify)return current
 return fitness(rows,c,shift(day,-1),now)
}
