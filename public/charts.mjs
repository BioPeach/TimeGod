import {esc,dot,btn} from './forms.mjs'
import {hm,len,days,dur,shift,short,week,weekday} from './core.mjs'
const pct=(n,d)=>d?Math.round(1000*n/d)/10:0
export function ring(entries,total,label='总时长'){
 let from=0
 const stops=entries.filter(x=>x.total>0).map(x=>{
  const start=from
  from+=x.total/total*360
  const gap=entries.length>1?Math.min(.7,(from-start)*.1):0
  return 'var(--bg) '+start+'deg,'+x.color+' '+(start+gap)+'deg '+(from-gap)+'deg,var(--bg) '+from+'deg'
 }).join(',')
 return `<div class="donut" style="background:${total?'conic-gradient('+stops+')':'var(--thin)'}"><div><small>${label}</small><strong>${total?(total/60).toFixed(1):'0'}</strong><small>小时</small></div></div>`
}
export function hourCells(slices){
 const map=new Map()
 for(const {day,start,to,r} of slices)for(let h=Math.floor(start/60);h*60<to;h++){
  const id=day+'|'+h,row=map.get(id)||new Map()
  row.set(r.cat,(row.get(r.cat)||0)+Math.min(to,(h+1)*60)-Math.max(start,h*60))
  map.set(id,row)
 }
 return map
}
export function hoursTable(list,slices,cats,vertical=false,act='inspectSlot'){
 const map=hourCells(slices),colors=new Map(cats.map(x=>[x.id,x]))
 const hours=Array.from({length:24},(_,i)=>i)
 const cell=(day,h)=>{
  const key=day+'|'+h,parts=[...(map.get(key)||[])].sort((x,y)=>y[1]-x[1])
  const label=short(day)+' '+hm(h*60)+'　'+parts.map(([id,m])=>(colors.get(id)?.name||'其他')+' '+dur(m)).join('，')
  return parts.length?btn(act,'','','hourCell',key,label).replace('<button','<button style="--cell:'+colors.get(parts[0][0])?.color+'"'):'<i class="hourCell"></i>'
 }
 if(vertical)return `<div class="hourMatrix verticalHours"><i></i>${list.map(q=>'<b>周'+week[weekday(q)]+'<small>'+short(q)+'</small></b>').join('')}${hours.map(h=>'<span>'+hm(h*60)+'</span>'+list.map(q=>cell(q,h)).join('')).join('')}</div>`
 const row=(slot,mid)=>hours.slice(0,12).map(slot).join('')+mid+hours.slice(12).map(slot).join('')
 return `<div class="hourMatrix"><b class="am">上午</b><b class="pm">下午</b>${row(h=>'<span>'+h+'</span>','<span>日</span>')}${list.map(q=>row(h=>cell(q,h),'<b title="'+q+'">'+ +q.slice(-2)+'</b>')).join('')}</div>`
}
const legend=groups=>'<div class="colorKey">'+groups.map(c=>'<span>'+dot(c.color)+esc(c.name)+'</span>').join('')+'</div>'
export function stacked(buckets,cats,action='reviewDate'){
 const max=Math.max(1,...buckets.map(x=>x.total)),mini=buckets.length>15
 return `<div class="stackGraph ${mini?'miniGraph':''}">${buckets.map(({day,label,minutes,total},i)=>{
  const title=day+'　'+dur(total)+'　'+cats.filter(c=>minutes[c.id]).map(c=>c.name+' '+dur(minutes[c.id])).join('，')
  const parts=cats.filter(c=>minutes[c.id]).map(c=>'<i style="height:'+minutes[c.id]*100/max+'%;background:'+c.color+'"></i>').join('')
  return btn(action,parts+'<small>'+(!mini||i%5===0?esc(label):'')+'</small>','','barPick',day,title)
 }).join('')}<span class="topTick">${dur(max)}</span></div>`
}
function trend(buckets){
 const max=Math.max(1,...buckets.map(x=>x.total))
 const pts=buckets.map((o,i)=>[900*(i+.5)/buckets.length,145-o.total/max*135])
 const coords=pts.map(p=>p.join(',')).join(' ')
 return `<div class="timeViewport"><div class="curve" style="--n:${buckets.length}"><svg viewBox="0 0 900 145" preserveAspectRatio="none" aria-label="各时段已记录时长">
  <defs><linearGradient x1="0" y1="0" x2="0" y2="1" id="timeFill"><stop stop-color="#fb963b" stop-opacity=".58"/><stop offset="1" stop-color="#fb963b" stop-opacity=".06"/></linearGradient></defs>
  <polygon points="${pts[0][0]},145 ${coords} ${pts.at(-1)[0]},145" fill="url(#timeFill)"/>
  <polyline points="${coords}" fill="none" stroke="#f59637" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>
  <div>${buckets.map((v,i)=>{
   const point=`<i style="top:${pts[i][1]/145*100}%"></i><small>${esc(v.label)}</small>`
   return btn('reviewDate',point,'','',v.day,v.day+'　'+dur(v.total))
  }).join('')}</div></div></div>`
}
export function plots(o,groups,a,b,view,prior){
 const cats=groups.filter(c=>o.cats[c.id]).map(c=>({...c,total:o.cats[c.id]})).sort((x,y)=>y.total-x.total)
 const list=days(a,b),buckets=new Map(),detail=view==='day'
 const put=(day,label)=>{if(!buckets.has(day))buckets.set(day,{day,label,minutes:{},total:0})}
 const key=d=>view==='year'?d.slice(0,7)+'-01':d
 if(detail)for(let h=0;h<24;h++)put(a+'|'+h,h+'时')
 else for(const q of list)put(key(q),view==='week'?'周'+week[weekday(q)]:view==='year'?+q.slice(5,7)+'月':+q.slice(8)+'日')
 function count(k,id,m){const v=buckets.get(k);v.minutes[id]=(v.minutes[id]||0)+m;v.total+=m}
 if(detail){for(const [k,row] of hourCells(o.slices))for(const [id,m] of row)count(k,id,m)}
 else for(const x of o.slices)count(key(x.day),x.r.cat,x.m)
 const data=[...buckets.values()],unit=({day:'小时',week:'天',month:'天',year:'月'})[view]
 const shares=cats.map(c=>btn('reviewCat',`<div class="flex">${dot(c.color)}<b>${pct(c.total,o.total).toFixed(1)}%</b><span class="grow">${esc(c.name)}</span><small>${dur(c.total)}</small> ›</div><span class="meter"><i style="width:${100*c.total/o.total}%;background:${c.color}"></i></span>`,'','statline',c.id)).join('')
 const compare=groups.filter(c=>o.cats[c.id]||prior.cats[c.id]).sort((x,y)=>(o.cats[y.id]||0)-(o.cats[x.id]||0)).map(c=>{
  const old=prior.cats[c.id]||0,cur=o.cats[c.id]||0
  const change=!old?'新增':old===cur?'持平':(cur>old?'▲ +':'▼ −')+Math.abs((cur-old)*100/old).toFixed(1)+'%'
  return `<div class="deltaRow">${dot(c.color)}<b>${esc(c.name)}</b><span>${dur(old)} → ${dur(cur)}</span><strong class="${cur>old?'up':cur<old?'down':''}">${change}</strong></div>`
 }).join('')
 return `<section class="box"><h3>日历占比</h3><div class="plot shares">${ring(cats,o.total)}<div class="grow">${shares||'<small>本期尚无工时</small>'}</div></div></section>
 <section class="box"><h3>活跃趋势</h3><small>每${unit}已记录时长</small>${trend(data)}</section>
 <section class="box"><h3>时间分布</h3><small>每${unit}各分类累计用时，点击柱形查看明细</small>${stacked(data,cats)+legend(cats)}</section>
 ${view==='year'?'':`<section class="box"><h3>${view==='month'?+a.slice(5,7)+'月的':''}时间块</h3><small>每格一小时，采用这一小时占时最长的分类色，点击查看明细。</small>${hoursTable(list,o.slices,cats,view==='week')+legend(cats.map(c=>({...c,name:c.name+' '+dur(c.total)})))}</section>`}
 <section class="box"><h3>与${({day:'前一天',week:'上周',month:'上月',year:'上年'})[view]}对比</h3><small>上一完整周期 → 当前所选周期，未结束的周期统计至此刻</small><div class="plot shares">${ring(cats,o.total,'本期合计')}<div class="grow">${compare}</div></div></section>`
}
// Work in pixels for all responsive charts. Test the
// whole text box, not just its centre, against the line on either side of a dot.
function plotLabelPositions(points,width,grid,gap){
 const placed=[]
 const overlaps=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+gap/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2+gap/2
 function crosses(box){
  const left=box.x-box.w/2-gap,right=box.x+box.w/2+gap
  const top=box.y-box.h/2-gap,bottom=box.y+box.h/2+gap
  return points.some((p,i)=>{
   if(!p)return false
   if(p.x+p.r>left&&p.x-p.r<right&&p.y+p.r>top&&p.y-p.r<bottom)return true
   const q=points[i+1]
   if(!q||q.x<left||p.x>right)return false
   const slope=(q.y-p.y)/(q.x-p.x)
   const a=p.y+slope*(Math.max(p.x,left)-p.x),b=p.y+slope*(Math.min(q.x,right)-p.x)
   return Math.min(a,b)<=bottom&&Math.max(a,b)>=top
  })
 }
 return points.map((p,i)=>{
  if(!p?.w)return null
  const {w,h,r}=p
  const near=[points[i-1],points[i+1]].filter(Boolean)
  const trough=near.length&&near.every(q=>q.y<p.y)
  const preferred=trough?1:-1
  let best=null,cost=Infinity
  for(const side of [preferred,-preferred]){
   for(const extra of [0,gap,2*gap]){
    const y=p.y+side*(r+gap+1+h/2+extra)
    const onGrid=grid.some(t=>Math.abs(t-y)<h/2+1)
    for(const dx of [0,-w/4,w/4,-w/2-gap,w/2+gap]){
     const x=Math.max(w/2,Math.min(width-w/2,p.x+dx))
     const score=Math.abs(x-p.x)+extra+(side===preferred?0:gap)+(onGrid?gap*3:0)
     if(score>=cost)continue
     const box={x,y,w,h}
     if(placed.some(b=>overlaps(box,b))||crosses(box))continue
     best=box;cost=score
    }
   }
  }
  if(best)placed.push(best)
  return best
 })
}
export function layoutPlotLabels(viewport){
 const root=viewport.firstElementChild
 const rect=root.getBoundingClientRect()
 if(!rect.width)return
 const css=getComputedStyle(root)
 const available=viewport.clientWidth-parseFloat(css.marginLeft)-parseFloat(css.marginRight)
 const grid=Array.from(root.querySelectorAll('.sanTick,svg>line'),el=>el.getBoundingClientRect().top-rect.top)
 const points=Array.from(root.querySelectorAll('button'),el=>{
  const mark=el.querySelector('.pointMark,i'),text=el.querySelector('b')
  if(!mark||!text)return null
  const m=mark.getBoundingClientRect(),t=text.getBoundingClientRect()
  return {y:m.top+m.height/2-rect.top,r:m.width/2,w:t.width,h:t.height,text,
   anchor:text.parentElement.getBoundingClientRect().top-rect.top}
 })
 // Dense monthly and hourly plots can scroll. Widen only as much as
 // necessary, so a label is never dropped to fit a narrow viewport.
 const minStep=Math.ceil(Math.max(30,...points.map(p=>p?Math.max(p.w+6,2*p.r+5):0)))
 let width=Math.max(available,minStep*points.length),labels
 for(;;){
  points.forEach((p,i)=>{if(p)p.x=width*(i+.5)/points.length})
  labels=plotLabelPositions(points,width,grid,4)
  if(points.every((p,i)=>!p||labels[i])||width>=points.length*(minStep*2+32))break
  width+=points.length*8
 }
 root.style.minWidth=width>available?width+'px':''
 points.forEach((p,i)=>{
  if(!p)return
  const b=labels[i],style=p.text.style
  style.visibility=b?'visible':'hidden'
  if(b){
   style.left='calc(50% + '+(b.x-p.x)+'px)'
   style.top=(b.y-p.anchor)+'px'
  }
 })
}
