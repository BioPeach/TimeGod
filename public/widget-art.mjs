import {holiday} from './holidays.mjs'
import {week,weekday,len,mday,validDay} from './core.mjs'

// One layout in points. The settings preview, Windows layered windows
// and the Scriptable drawing context consume the same display list.
export const widgetColor=(s,fallback='#7254df')=>/^#[a-f0-9]{6}$/i.test(s)?s:fallback
import {widgetPhoto,imageFor,themes,focusY} from './covers.mjs'
export {widgetPhoto}
export function widgetStyle(x={}){
 if(!x||typeof x!=='object')x={}
 const background=['plain','theme','solid','photo','record','preset'].includes(x.background)?x.background:'plain'
 const opacity=Number.isInteger(x.opacity)?Math.max(0,Math.min(100,x.opacity)):100
 const photo=background==='photo'?widgetPhoto(x.photo):''
 return {background,opacity,photo,squarePhoto:!!photo&&x.squarePhoto===true,preset:Object.hasOwn(themes,x.preset)?x.preset:'cake',color:widgetColor(x.color,'#edf3ff'),
  titles:typeof x.titles==='boolean'?x.titles:null,
  lunar:x.lunar!==false,clock24:x.clock24===true,hideScore:x.hideScore===true,
  showDate:x.showDate!==false,marks:x.marks!==false,
  limit:Number.isInteger(x.limit)?Math.min(8,Math.max(0,x.limit)):0,
  feed:['events','tasks'].includes(x.feed)?x.feed:'all',
  align:['center','right'].includes(x.align)?x.align:'left',
  weight:['normal','bold'].includes(x.weight)?x.weight:'auto',
  ink:['light','dark'].includes(x.ink)?x.ink:'auto',
  target:typeof x.target==='string'&&/^[a-zA-Z][\w-]{0,60}$/.test(x.target)?x.target:'',
  day:validDay(x.day)?x.day:'',label:typeof x.label==='string'?x.label.trim().slice(0,48):''}
}
const rgb=c=>c.slice(1).match(/../g).map(x=>parseInt(x,16))
function mix(a,b,t){
 const right=rgb(b)
 return '#'+rgb(a).map((x,i)=>Math.round(x*(1-t)+right[i]*t).toString(16).padStart(2,'0')).join('')
}
function luminance(hex){
 const [r,g,b]=rgb(hex).map(x=>x/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4))
 return .2126*r+.7152*g+.0722*b
}
const tints=['#ececf1','#edf0fb','#ebf3ff','#edf7ff','#e8fbfa','#f4fbea','#fff8e7','#fff1e6','#fff0f6','#fff6db']
const moods=['崩溃','炸毛','低落','疲惫','平静','舒心','愉快','雀跃','心花怒放','闪耀']
const weekdayIndex=weekday
const dow=d=>'星期'+week[weekday(d)]
const trim=(value,max)=>{
 let s='',n=0
 for(const c of String(value??'').replace(/\s+/g,' ')){
  n+=c===' '?0.32:/[ -~]/.test(c)?0.61:1.02
  if(n>max)return Array.from(s).slice(0,-1).join('')+'…'
  s+=c
 }
 return s
}
function timeLabel(t){
 if(!t||!t.includes(':'))return t||''
 if(t.startsWith('次日 '))return t
 const h=+t.slice(0,2)
 return (h<6?'凌晨 ':h<12?'上午 ':h===12?'中午 ':h<18?'下午 ':'晚上 ')+(h%12||12)+t.slice(2)
}
export function widgetArt(v,size,mode=v.widgets[size],header){
 const opt=widgetStyle(v.widgets.styles?.[size]),small=size==='small',large=size==='large'
 const w=small?164:352,h=large?366:164,margin=small?13:17,right=w-margin,span=right-margin
 const theme=widgetColor(v.widgets.theme),follow=opt.background==='theme'
 const bg=follow?theme:opt.background==='solid'?opt.color:mode==='cat'?tints[v.tier]:'#ffffff'
 const linked=mode==='days'&&opt.target!=='manual'?(opt.target?v.dates.find(x=>x.id===opt.target):v.dates[0]):null
 const photo=opt.background==='record'?imageFor(linked?.cover):opt.background==='preset'?imageFor(opt.preset):opt.photo
 const light=opt.ink==='light'||(opt.ink==='auto'&&(photo||luminance(bg)<.32))
 const ink=light?'#ffffff':'#191926',canvas=light?'#151424':'#ffffff'
 const sub=light?'#ebebf6':'#646474',accent=light?'#fff0c5':follow?mix(theme,'#160530',.5):'#6742cc'
 const red=light?'#fff1d9':follow?accent:'#e0394b'
 const picture=!!photo
 const elements=[]
 const box=(x,y,width,height,r,color,a=1)=>elements.push({kind:'box',x,y,width,height,r,color,a})
 const text=(value,x,y,width,font,color=ink,bold=false,align='left')=>{
  const str=trim(value,width/font)
  if(str)elements.push({kind:'text',x,y,width,height:Math.ceil(font*1.32),font,color,bold:opt.weight==='auto'?bold:opt.weight==='bold',align,text:str,a:1})
 }
 const cat=(x,y,n)=>elements.push({kind:'cat',x,y,width:n,height:n,tier:v.tier})
 const line=(x,y,width,color)=>box(x,y,width,1,0,color,.24)
 if(picture){
  // Legacy uploads already match their original widget. Preserve that crop.
  const fy=focusY(opt.background==='record'?linked?.cover:opt.background==='preset'?opt.preset:null)
  const edge=Math.max(w,h)
  elements.push(opt.background==='photo'&&!opt.squarePhoto?{kind:'photo',x:0,y:0,width:w,height:h}:
   {kind:'photo',x:(w-edge)/2,y:(h-edge)*fy,width:edge,height:edge})
  if(opt.opacity<100)box(0,0,w,h,0,canvas,1-opt.opacity/100)
 }else box(0,0,w,h,0,bg,opt.opacity/100)
 const date=v.date,weekday=dow(date),heading=mday(date)+' '+weekday
 const filter=row=>opt.feed==='all'||(row.kind==='task')===(opt.feed==='tasks')
 const time=t=>opt.clock24?t:timeLabel(t)
 function schedule(){
  let y=14,n=0
  for(const [i,day] of v.schedule.entries()){
   const list=day.list.filter(filter)
   if(i&&!list.length)continue
   if(opt.limit&&n>=opt.limit)break
   const dayWidth=day.label==='明天'?29:small?0:74+(day.label.match(/\d/g)||[]).length*7.5
   const firstHeader=i===0&&!small&&header
   const bar=firstHeader?.interactive?28:small?18:large?22:20
   if(y+bar+(list[0]?.end?39:25)>h-9)break
   if(!small){
    text(day.label,margin,y,dayWidth+4,12.5,i===0?red:sub,true)
    if(opt.lunar&&day.lunar){
     box(margin+dayWidth+5,y+3,1,12,0,sub,.4)
     text(day.lunar,margin+dayWidth+12,y,span-dayWidth-12,12.5,sub,true)
    }
   }else{
    text(i===0?mday(date)+' 周'+week[weekdayIndex(date)]:day.label==='明天'?'明天':mday(day.day),margin,y,83,11,i===0?red:sub,true)
    if(opt.lunar)text(day.lunar,right-58,y,58,10,sub,false,'right')
   }
   const hd=holiday(day.day)
   if(hd){
    const shade=hd.work?(light?'#d8e9ff':'#215ca6'):red
    if(small)text(hd.mark,margin+80,y,14,10,shade,true)
    else if(firstHeader?.interactive)text(hd.mark,right-97,y,20,11,shade,true,'right')
    else text(hd.name+' · '+hd.mark,right-105,y,105,11,shade,true,'right')
   }else if(firstHeader){
    // Last local render, independent of the desktop's most recent sync.
    const edge=right-(firstHeader.interactive?69:0)
    text(firstHeader.interactive?firstHeader.at:'读取 '+firstHeader.at,edge-77,y+1,77,10,sub,false,'right')
   }
   y+=bar
   if(!list.length){
    text(opt.feed==='tasks'?'今天无待办':'今天无日程',margin,y+2,span,small?12:15,sub)
    y+=large?30:23
   }
   for(const entry of list){
    if(opt.limit&&n>=opt.limit)return
    n++
    const task=entry.kind==='task',whole=entry.allDay
    const depth=(task&&entry.time||entry.end)?(small?34:large?40:37):(small?22:large?26:23)
    if(y+depth>h-9)return
    const c=widgetColor(entry.color),labelColor=light?mix(c,'#ffffff',.75):mix(c,'#17131e',.45)
    const stripe=light?mix(c,'#ffffff',.35):c
    box(margin,y,span,depth,6,task?ink:light?canvas:c,task?.07:light?.32:.095)
    if(task){
     box(margin+6,y+7,12,12,6,stripe)
     box(margin+8,y+9,8,8,4,canvas)
     text(entry.title,margin+23,y+4,span-28,small?11:13,ink,true)
     if(entry.time)text('◷  '+time(entry.time),margin+23,y+(small?18:21),span-28,small?10:12,sub)
    }else{
     if(whole){
      box(margin+5,y+(depth-16)/2,16,16,8,stripe)
      text(entry.kind==='birthday'?'日':'★',margin+5,y+(depth-14)/2,16,10,'#ffffff',true,'center')
     }else box(margin+5,y+5,3,depth-10,1.5,stripe)
     const clearance=whole?26:13,tw=whole?32:small?39:82
     text(entry.title,margin+clearance,y+4,span-clearance-tw-7,small?11:13,labelColor,true)
     text(whole?'全天':small?entry.time:time(entry.time),right-tw-5,y+4,tw,small?10:12.5,labelColor,false,'right')
     if(entry.end)text(small?entry.end.replace('次日 ','+'):time(entry.end),right-tw-5,y+(small?18:20),tw,small?10:12.5,labelColor,false,'right')
     if(entry.continued)text('跨日',margin+13,y+20,55,10,sub)
    }
    y+=depth+4
   }
   y+=large?9:3
  }
 }
 function rows(list,x,y,width,limit,task=false){
  if(!task)list=list.filter(filter)
  if(opt.limit)limit=Math.min(limit,opt.limit)
  if(!list.length){text(task?'待办已清空':'暂无安排',x,y+8,width,13,sub);return}
  for(const entry of list.slice(0,limit)){
   const dt=entry.day&&entry.day!==date?entry.day.slice(5).replace('-','/')+' ':''
   const t=(dt+entry.time).trim()||'未定时间'
   box(x,y+1,3,29,1.5,widgetColor(entry.color))
   if(width>230){
    text(t,x+10,y+6,90,12,sub)
    text(entry.title,x+107,y+5,width-108,14,ink,true)
   }else{
    text(entry.title,x+8,y-1,width-8,12,ink,true)
    text(t,x+8,y+15,width-8,10.5,sub)
   }
   y+=38
  }
 }
 function countdown(){
  const choice=opt.target==='manual'?opt.day&&{title:v.widgets.titles&&opt.label||'纪念日',day:opt.day,delta:len(date,opt.day)}
   :linked
  if(!choice){
   text('纪念日',margin,23,span,17,ink,true)
   text('请在组件设置中',margin,69,span,13,sub)
   text('选择或填写日期',margin,89,span,13,sub)
   return
  }
  const {title,delta,day}=choice,digits=String(Math.abs(delta)),start=large?70:0
  const label=delta>0?'还有':delta<0?'已经':'就是今天'
  const fs=small?14:large?23:18,lw=label.length*(fs-2)+5
  const bw=Math.min(span-lw-8,Math.ceil(Array.from(title).length*fs*1.04)+2)
  const position=width=>opt.align==='right'?right-width:opt.align==='center'?(w-width)/2:margin
  const headX=position(bw+lw+6)
  text(title,headX,start+16,bw,fs,ink,true)
  text(label,headX+bw+6,start+18,lw,fs-2,sub)
  const big=Math.min(large?103:small?53:65,Math.floor(((picture&&opt.align==='left'?span*(small?.57:.72):span)-(small?22:54))/(digits.length*.66)))
  const y=start+(large?62:43)
  const nw=Math.ceil(big*.66*digits.length),unit=small?18:48
  const numX=position(nw+unit+4)
  text(digits,numX-2,y+(large?103:small?53:65)-big,nw+4,big,ink,true)
  text(small?'天':'DAYS',numX+nw+4,y+(large?73:small?35:41),unit,small?13:15,sub,true)
  if(!opt.showDate)return
  const bottom=large?h-62:h-38
  if(large)line(margin,bottom-14,span,sub)
  const footer=choice.origin||day.replaceAll('-','.')+'  '+dow(day)
  text(footer,margin,bottom,span,small?11:15,ink,true,opt.align)
  if(large&&choice.origin)text('下次生日  '+day.replaceAll('-','.')+'  '+dow(day),margin,bottom+23,span,12,sub,false,opt.align)
 }
 if(mode==='schedule')schedule()
 else if(mode==='days')countdown()
 else if(mode==='cat'){
  if(opt.hideScore){
   const side=Math.min(w,h)*.88
   cat((w-side)/2,(h-side)/2,side)
  }else if(small){
   cat(38,9,88)
   text('SAN '+v.score,6,100,w-12,19,ink,true,'center')
   text(moods[v.tier]+' · 周'+week[weekdayIndex(date)],7,130,w-14,12,accent,true,'center')
  }else{
   cat(16,13,133)
   text(heading,164,26,175,14,sub,true)
   text('SAN '+v.score,164,55,175,26,ink,true)
   text(moods[v.tier],164,102,175,17,accent,true)
   if(large)rows(v.agenda,margin,185,span,4)
  }
 }else if(mode==='month'){
  text(+date.slice(0,4)+' 年 '+ +date.slice(5,7)+' 月',margin,10,span,14,red,true)
  const year=+date.slice(0,4),month=+date.slice(5,7),first=date.slice(0,8)
  const offset=weekdayIndex(first+'01'),last=new Date(Date.UTC(year,month,0)).getUTCDate()
  const dx=(large?span:small?span:157)/7,dy=large?26:17
  for(let i=0;i<7;i++)text(week[i],margin+i*dx,33,dx,10,sub,false,'center')
  for(let i=1;i<=last;i++){
   const k=i+offset-1,x=margin+(k%7)*dx,y=49+Math.floor(k/7)*dy,active=i===+date.slice(8)
   if(active)box(x+(dx-dy+1)/2,y-1,dy-1,dy-1,(dy-1)/2,light?'#e13951':red)
   else if(opt.marks&&v.marks.includes(first+String(i).padStart(2,'0')))box(x+dx/2-1.5,y+dy-4,3,3,1.5,accent)
   const hd=holiday(first+String(i).padStart(2,'0'))
   const shade=hd?.work?(light?'#c4e5ff':'#215ca6'):red
   if(hd&&!large){
    box(x+.5,y-1,dx-1,15,4,active?'#644dc1':shade,active?1:.14)
    text(i,x,y+1,dx-6,8,active?'#ffffff':shade,true,'center')
    text(hd.mark,x+dx-7,y+2,7,6.5,active?'#ffffff':shade,true,'center')
   }else{
    text(i,x,y+(large?2:0),dx,large?14:10,active?'#ffffff':ink,active,'center')
    if(hd)text(hd.mark,x+dx-11,y,11,9,shade,true,'center')
   }
  }
  if(large)rows(v.agenda,margin,229,span,3)
  else if(!small)rows(v.agenda,190,26,144,3)
 }else if(mode==='today'){
  const hd=holiday(date)
  text(weekday+(hd?' · '+hd.mark:''),margin,12,95,14,red,true)
  text(+date.slice(8),margin,30,80,36,ink,true)
  cat(82,10,67)
  text('待办 '+v.count+' 项',margin,small?82:101,124,14,accent,true)
  if(small)rows(v.agenda,margin,115,span,1)
  else{rows(v.agenda,171,13,164,4);if(large)rows(v.tasks,margin,186,span,4,true)}
 }else{
  const task=mode==='tasks'
  text(task?'待办 · '+v.count:'接下来',margin,12,span-48,15,task?accent:red,true)
  text('周'+week[weekdayIndex(date)],right-40,15,40,12,sub,true,'right')
  rows(task?v.tasks:v.agenda,margin,43,span,large?8:3,task)
 }
 return {w,h,elements,photo}
}
