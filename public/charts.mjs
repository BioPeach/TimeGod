import {esc,dot} from './forms.mjs'
import {hm,len,days,dur,shift,short,week,weekday} from './core.mjs'
const pct=(n,d)=>d?Math.round(1000*n/d)/10:0
export function plots(o,groups,a,b,view){
 const cats=groups.filter(c=>o.cats[c.id]).sort((x,y)=>o.cats[y.id]-o.cats[x.id])
 let angle=0
 const gradient=cats.map(c=>{const prev=angle;angle+=o.cats[c.id]/o.total*360;return c.color+' '+prev+'deg '+angle+'deg'}).join(',')
 const buckets={}
 for(const d of days(a,b)){
  const label=view==='week'?'周'+week[weekday(d)]:view==='year'?+d.slice(5,7)+'月':+d.slice(8)
  const obj=buckets[label]??={minutes:{},count:0}
  obj.count++
  for(const [k,m] of Object.entries(o.daily[d]||{}))obj.minutes[k]=(obj.minutes[k]||0)+m
 }
 return `<section class="box"><h3>时间占比</h3><div class="plot"><div class="donut" style="background:conic-gradient(${gradient})"><div><strong>${(Math.round(o.total/6)/10).toFixed(1)}</strong><small>小时</small></div></div><div class="grow">${cats.map(c=>`<div class="statline"><div class="flex">${dot(c.color)}<b class="grow">${esc(c.name)}</b><span>${pct(o.cats[c.id],o.total)}%</span><small>${dur(o.cats[c.id])}</small></div><span class="meter"><i style="width:${100*o.cats[c.id]/o.total}%;background:${c.color}"></i></span></div>`).join('')}</div></div></section>
 <section class="box"><h3>${view==='year'?'每月日均时长':'每天的时间分布'}</h3><small>纵向为 24 小时，空白部分没有记录。</small><div class="bars">${Object.entries(buckets).map(([label,{minutes,count}])=>`<div class="bar">${cats.map(c=>`<i title="${esc(c.name)} · ${dur(Math.round((minutes[c.id]||0)/count))}" style="background:${c.color};height:${100*(minutes[c.id]||0)/count/1440}%"></i>`).join('')}<small>${label}</small></div>`).join('')}</div></section>`
}
