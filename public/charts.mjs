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
 return `<div class="curve"><span class="topTick">${dur(max)}</span><svg viewBox="0 0 900 145" preserveAspectRatio="none" aria-label="各时段已记录时长">
  <defs><linearGradient x1="0" y1="0" x2="0" y2="1" id="timeFill"><stop stop-color="#fb963b" stop-opacity=".58"/><stop offset="1" stop-color="#fb963b" stop-opacity=".06"/></linearGradient></defs>
  <polygon points="${pts[0][0]},145 ${coords} ${pts.at(-1)[0]},145" fill="url(#timeFill)"/>
  <polyline points="${coords}" fill="none" stroke="#f59637" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>
  <div>${buckets.map((v,i)=>btn('reviewDate',buckets.length<15||i%5===0?esc(v.label):'','','',v.day,v.day+'　'+dur(v.total))).join('')}</div></div>`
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
