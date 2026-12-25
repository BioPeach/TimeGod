import {san,sanTier,today,stamp,shift,short,monday,weekday,len,days,week,range,plus,diff,dur,moveMonth} from './core.mjs'
import {fitness,sports,activities,kcal,activeDay,isFit,isWorkout,workoutList} from './fitness.mjs'
import {$,$$,esc,ic,btn,icon,dot,check,field,select,segment,duo,area} from './forms.mjs'


// One scale drives the face, the clock cat, the calendar and the charts.
const moods=[
 ['崩溃','#11121d','#f7f6ff','M14 17l6 6m0-6l-6 6m14-6l6 6m0-6l-6 6','M13 32l5-5 5 4 5-4 6 5'],
 ['炸毛','#344d90','#f6faff','M13 16l7 4-7 3m22-7l-7 4 7 3','M16 33q8-10 16 0'],
 ['低落','#437fd6','#f7fbff','M13 21l6-3m10 0l6 3','M17 32q7-7 14 0'],
 ['疲惫','#81bde8','#193c69','M13 19q3 4 7 0m8 0q4 4 7 0','M21 30a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
 ['平静','#74cfc4','#144944','M17 19v2m14-2v2','M18 30h12'],
 ['舒心','#b3d977','#334c25','M17 18v3m14-3v3','M17 28q7 7 14 0'],
 ['愉快','#ffd061','#733e1d','M14 21q3-6 6 0m8 0q3-6 6 0','M15 27q9 13 18 0'],
 ['雀跃','#ff9d58','#702e23','M13 21l4-4 4 4m6 0 4-4 4 4','M15 26q9 2 18 0c-1 12-17 12-18 0Z'],
 ['心花怒放','#ff89ac','#711f43','','M16 27q8 1 16 0c-2 11-14 11-16 0Z'],
 ['闪耀','#ffca35','#773609','','M14 26q10 2 20 0c-1 13-19 13-20 0Z']
]
const star='M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z'
const heart='M0 9C-16-1-7-14 0-6C7-14 16-1 0 9Z'
const shape=(path,x,y,scale,color)=>`<path transform="translate(${x} ${y}) scale(${scale})" d="${path}" fill="${color}" stroke="none"/>`
function faceSVG(i){
 const [label,,ink,eyes,mouth]=moods[i]
 const extra=i===2?'<path d="M14 23q-7 7 0 7t0-7" stroke="none" fill="#c9f3ff"/>':i>=8?[16,32].map(x=>shape(i===8?heart:star,x,19,.59,ink)).join(''):''
 return `<svg viewBox="0 0 48 48" role="img" aria-label="${label}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="18.5"/><path d="${eyes}"/><path d="${mouth}" fill="${i>=7?ink:'none'}"/>${extra}</svg>`
}
function clockCat(i){
 const accent=moods[i][1],fur='#15131e',gold='#ffda4e',iris=i<4?'#89cbff':gold
 const rim=i===0?'#47455f':i<5?accent:i>=7?'#f89539':'#932cef'
 const spikes=i<2,tilt=[-19,-12,-9,-6,0,0,4,8,-8,1][i]
 const ears=spikes?'M28 60 15 12 57 33Q86 20 114 33L158 12 145 60':'M26 63Q22 28 39 20Q43 18 62 36Q86 29 110 36Q129 18 133 20Q150 28 146 63'
 const outline=spikes?'M25 57 6 47 15 67 2 71 17 82 6 96 25 94 18 113 45 106 48 116H122L146 108 143 95 165 98 153 81 169 67 156 64 164 46 144 57Z':''
 const eyes=[
  '<path d="M-10-10 10 10M-10 10 10-10" stroke="#fff" stroke-width="6"/>',
  '<path fill="#ff765f" d="M-20-10 19 3Q7 21-9 12Q-19 8-20-10"/><ellipse cy="4" rx="4" ry="8"/>',
  '<path fill="#6badf6" d="M-20 2L17-9Q11 13 0 12Q-11 12-20 2"/><ellipse rx="7" ry="9" cy="3"/><circle r="3" fill="white" cx="2"/>',
  '<path d="M-15-1Q-1 11 14-2" fill="none" stroke="#94cefc" stroke-width="5"/><path d="M-14 7l-4 3" stroke="#94cefc" stroke-width="3"/>',
  '<path fill="#95ded8" d="M-18-3H17Q15 11 2 11Q-13 11-18-3"/><ellipse cy="2" rx="6" ry="9"/>',
  `<ellipse rx="17" ry="12" fill="${iris}"/><ellipse cx="3" rx="8.8" ry="12"/><circle cx="6" cy="-6" r="3.3" fill="white"/>`,
  `<ellipse rx="18" ry="15" fill="${iris}"/><ellipse cx="4" rx="11" ry="14"/><circle cx="8" cy="-7" r="4" fill="white"/>${shape(star,-1,5,.32,'#fff')}`,
  '<path d="M-14 3Q0-16 14 3" fill="none" stroke="#ffe271" stroke-width="6"/>',
  shape(heart,0,0,1.66,'#ff81a7'),
  shape('M0-19 6-7 19-6 9 4 12 17 0 11-12 17-9 4-19-6-6-7Z',0,0,.95,'#ffe549')+shape(star,0,0,.65,'white')
 ][i]
 const mouths=['M75 94l5-6 6 5 5-5 6 6','M76 95q10-14 20 0','M78 94q8-9 16 0','M83 92q3-5 6 0q-3 7-6 0','M80 91h12','M77 89q5 6 9-1 4 7 9 1','M75 88q6 9 11 0 5 9 11 0','M76 87q10 3 20 0Q86 109 76 87Z','M76 88q5 8 10-1 5 9 10 1','M74 86q12 5 24 0Q86 110 74 86Z']
 const glow=i>=7?shape(star,15,27,.85,gold)+shape(star,161,45,1.05,accent)+shape(star,48,11,.54,accent)+(i===9?shape(star,148,10,.8,gold)+shape(star,21,117,1.25,gold):''):''
 const whiskers='<path d="M34 80 13 76M34 86 13 89M138 80l21-4m-21 10 21 3" stroke="#8d879e" stroke-width="2.7"/>'
 const crack=spikes?`<path d="M65 123 76 139 68 145 87 154 79 166 96 170 92 190M87 154 102 148 110 154 123 150${i===0?'M87 154 98 135 94 127 100 119M79 166 64 164 53 172':''}" stroke="#352f49" stroke-width="3.2" fill="none"/>`:''
 const extras=i===2?'<path d="M40 78Q26 98 40 98T40 78" fill="#6abafa"/>':i===3?'<path d="M146 32h10l-10 11h10M153 12h13l-13 13h13" fill="none" stroke="#568fdd" stroke-width="4"/>':spikes?'<path d="M148 16l8-10m-3 16 13-5M22 19 10 12" stroke="#ff635d" stroke-width="4"/>':''
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="178" height="206" viewBox="0 0 178 206" fill="${fur}" stroke-linejoin="round" stroke-linecap="round">
 <path d="M116 175Q152 182 159 145Q166 118 148 123Q140 126 147 134" fill="none" stroke="${fur}" stroke-width="13"/>
 <path d="M47 93Q15 160 31 178Q6 205 53 199H119Q165 205 141 178Q157 151 125 93"/>
 <path d="${ears}Z" stroke="${fur}" stroke-width="5"/><path d="M32 51 39 29 55 44M140 51 133 29 117 44" fill="${i<4?'#6e76dc':'#b956fb'}"/>
 <path d="${outline}"/><ellipse cx="86" cy="74" rx="65" ry="41"/>
 <g transform="rotate(${tilt} 86 31)"><path d="M65 35 59 10 74 19 86 3 98 19 113 10 107 35Z" fill="${gold}" stroke="${fur}" stroke-width="3"/>${shape(star,86,24,.7,'#ed8a24')}</g>
 ${shape(star,86,52,.77,gold)}${whiskers}<g transform="translate(57 70)">${eyes}</g><g transform="translate(115 70) scale(-1 1)">${eyes}</g>
 <path fill="#fff" d="M81 80Q86 78 91 80Q86 89 81 80"/><path d="${mouths[i]}" stroke="#fff" stroke-width="2.7" fill="${i>=7?'#ff7293':'none'}"/>
 ${i>=6?'<g fill="#f88c9e"><ellipse cx="47" cy="87" rx="8" ry="3"/><ellipse cx="125" cy="87" rx="8" ry="3"/></g>':''}
 <g fill="none" stroke="${rim}" stroke-width="5"><ellipse cx="86" cy="108" rx="10" ry="6"/><path d="M86 108v11"/></g>
 <circle cx="86" cy="155" r="47" fill="${rim}" stroke="${fur}" stroke-width="2"/><circle cx="86" cy="155" r="39" fill="${i===0?'#c6cbdf':'#fffdf8'}" stroke="${fur}" stroke-width="1.6"/>
 <path d="M62 139 86 155 110 138" stroke="${fur}" fill="none" stroke-width="6"/><circle cx="86" cy="155" r="6.8" fill="${gold}" stroke="${fur}" stroke-width="2"/>${crack}
 <g stroke="#efeef6" stroke-width="2"><path d="M29 115Q34 95 54 102Q71 109 56 124M44 112q9 6 6 14M143 115Q138 95 118 102Q101 109 116 124M128 112q-9 6-6 14M30 194l3-6m4 7 3-6m102 5-3-6m-4 7-3-6"/></g>
 ${glow}${extras}</svg>`
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg).replaceAll("'","%27")
}
const moodCache=new Map()
export function sanMood(score){
 const i=sanTier(score)
 if(!moodCache.has(i)){
  const [name,color,ink]=moods[i]
  moodCache.set(i,{i,name,color,ink,face:faceSVG(i),cat:clockCat(i)})
 }
 return moodCache.get(i)
}
const schemes={'紫藤':['#7254df','#ffffff'],'海盐':['#147c9c','#e97576'],'松林':['#17836d','#ec9458'],'莓果':['#b74a79','#349bac'],'琥珀':['#a86621','#6274d4'],'墨蓝':['#405995','#e38049']}
const narrow=matchMedia('(max-width: 760px)')
const phoneFont=()=>location.protocol==='https:'||narrow.matches
const normal={primary:'#7254df',second:'#ffffff',mark:11,tint:4,contrast:45,size:14,mobileSize:12}
export const prefs=()=>({...normal,...JSON.parse(localStorage.getItem('palette')||'{}')})
const mode=()=>localStorage.getItem('theme')||'light'
const sys=matchMedia('(prefers-color-scheme:dark)')
export const fg=hex=>{
 const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b>.18?'#13131a':'#ffffff'
}
export function theme(change={}){
 const root=document.documentElement,dark=mode()==='dark'||mode()==='system'&&sys.matches
 root.dataset.theme=dark?'dark':'light'
 const t={...prefs(),...change}
 if(Object.keys(change).length)localStorage.setItem('palette',JSON.stringify(t))
 const mix=(a,n,b='var(--bg)')=>'color-mix(in srgb,'+a+' '+n+'%,'+b+')'
 const accent=fg(t.primary)===(dark?'#13131a':'#ffffff')?t.primary:mix(t.primary,56,'var(--ink)')
 for(const [key,value] of Object.entries({primary:t.primary,accent:t.second,buttonInk:fg(t.primary),violet:accent,strong:mix(accent,82,'var(--ink)'),lilac:mix(accent,dark?21:12),wash:mix(accent,dark?11:6),rail:mix(t.primary,+t.tint),paper:mix(t.primary,+t.tint*.55,dark?'#17171b':'#fafafd'),hover:mix(accent,9),opacity:t.mark/100,contrast:t.contrast+'%'}))root.style.setProperty('--'+key,value)
 root.style.fontSize=(phoneFont()?t.mobileSize:t.size)+'px'
 const meta=$('meta[name=theme-color]');if(meta)meta.content=dark?'#1b1b22':'#ffffff'
 for(const input of $$('[data-look]')){input.value=t[input.dataset.look];const out=input.nextElementSibling;if(out)out.textContent=input.value}
}
sys.addEventListener('change',()=>theme())
narrow.addEventListener('change',()=>theme())
export function look(score){
 const m=sanMood(score)
 const t=prefs(),control=(key,label,type='color',min=0,max=100)=>`<label class="appearance">${label}<input data-look="${key}" type="${type}" value="${t[key]}" min="${min}" max="${max}"><output>${t[key]}</output></label>`
 return `<div class="stack"><div class="flex wrap">${segment('theme',{light:'浅色',dark:'深色',system:'跟随系统'},mode())}<div class="grow"></div>${btn('resetLook','恢复默认','rotate-ccw','link')}</div>
 <div class="flex wrap palettes">${Object.entries(schemes).map(([k,[a,b]])=>btn('palette',dot(a)+dot(b)+k,'','outline',k)).join('')}</div>
 ${duo(control('primary','主题色'),control('second','对比色'),control('contrast','对比色比例','range'),control('tint','背景着色','range',0,18),control('mark','猫神底图浓度','range',0,30),phoneFont()?control('mobileSize','手机字号','range',11,18):control('size','电脑字号','range',11,20))}
 <div class="lookSanple"><img src="${m.cat}" width="58" alt="${m.name}的猫神"> <div class="grow"><b>今日 SAN · ${score}　${m.name}</b><span class="meter"><i style="width:100%"></i></span></div><small>实时预览</small></div></div>`
}
export function palette(id){
 const [primary,second]=schemes[id]||schemes['紫藤']
 theme(id?{primary,second}:normal)
}

export function habitGrid(s,d){
 const [a,b]=range(d,'month'),start=monday(a),month=days(a,b),now=today()
 const anchor=now>=a&&now<b?now:d
 const at=stamp(),ticks=s.rows.filter(r=>r.kind==='habit')
 const cards=s.config.habits.filter(h=>!h.archived).map(h=>{
  const fit=h.id==='fitness',monthly=h.cycle==='month'
  const hits=new Set(ticks.filter(t=>t.habit===h.id).map(t=>t.day))
  const notes=new Map(ticks.filter(t=>t.habit===h.id&&t.note).map(t=>[t.day,t.note]))
  const workouts=new Set()
  if(fit)for(const r of s.rows)if(isWorkout(r,at)){hits.add(activeDay(r));workouts.add(activeDay(r))}
  const [from,to]=range(anchor,monthly?'month':'week')
  const total=days(from,to).filter(x=>hits.has(x)).length,pc=Math.min(100,Math.round(total*100/h.target))
  const monthTotal=month.filter(x=>hits.has(x)).length
  const bar=monthly?'本月':short(from)+' – '+short(shift(to,-1))
  return `<article class="habitCard" style="--hc:${h.color};--hcInk:${fg(h.color)}">
  <div class="flex">${dot(h.color)}<h3 class="grow cut">${esc(h.name)}</h3><small>${monthTotal} 天</small>${icon('habitEdit','pencil','编辑目标与颜色',h.id)}</div>
  <div class="hMonth">${week.map(w=>'<small>'+w+'</small>').join('')}${days(start,shift(start,42)).map(q=>q<a||q>=b?'<i></i>':`<button type="button" class="${q===now?'now ':''}${hits.has(q)?'checked':''}" data-act="${workouts.has(q)?'fitnessDay':'tick'}" data-id="${workouts.has(q)?q:h.id+'|'+q}" title="${q} · ${hits.has(q)?'已打卡'+(notes.has(q)?' · '+esc(notes.get(q)):''):'点击打卡'}" aria-pressed="${hits.has(q)}" ${q>now?'disabled':''}>${+q.slice(8)}</button>`).join('')}</div>
  <div class="flex hGoal"><small class="grow">${monthly?'每月':'每周'} ${h.target} 次</small><strong>${total} / ${h.target} ${pc===100?'✓':''}</strong></div><span class="meter"><i style="width:${pc}%"></i></span>
  <div class="flex"><small class="grow">${bar}</small>${fit?btn('workout','记录运动','dumbbell','tiny link'):btn('tick',hits.has(now)?'今天已打卡':'今天打卡',hits.has(now)?'check':'plus','tiny link',h.id+'|'+now)}</div></article>`
 })
 return `<div class="habitGrid">${cards.join('')||'<p>给想培养的习惯定一个小目标吧。</p>'}</div>`
}
export function habitEditor(x){
 return '<form class="stack" id="habitForm">'+field('name','习惯',x?.name,'text','required maxlength="22"')+duo(select('cycle','目标周期',x?.cycle||'week',{week:'每周',month:'每月'}),field('target','打卡次数',x?.target||3,'number','min="1" max="'+(x?.cycle==='month'?31:7)+'" required'))+field('color','打卡颜色',x?.color||'#7750df','color')+'<small>同一天计一次，点日历中的日期可以补记或取消。</small>'+(x?check('archived','停用并保留历史',x.archived):'')+'</form>'
}

export function coach(s,d=today()){
 const f=fitness(s.rows,s.config,d),mood=sanMood(san(s.rows,s.config,d,stamp(),f).value)
 return `<div class="coach flex"><img src="${mood.cat}" width="58" alt="${mood.name}的猫神"><div class="grow"><b>${f.first?'猫神夸夸':f.rest?'今日休息':'猫神说'}</b><div>${f.message}</div></div>${f.delta?'<strong class="'+(f.delta>0?'good':'danger')+'">'+(f.delta>0?'+':'')+f.delta+' SAN</strong>':''}</div>`
}
export function fitnessPage(s,d){
 const [a,b]=range(d,'week'),f=fitness(s.rows,s.config,d)
 const at=stamp(),list=workoutList(s.rows,s.config,at).filter(r=>activeDay(r)>=a&&activeDay(r)<b)
 const minutes=list.reduce((m,r)=>m+r.minutes,0),withWeight=list.filter(r=>r.energy!=null)
 const dayCount=new Set(s.rows.filter(r=>isFit(r,at)&&activeDay(r)>=a&&activeDay(r)<b).map(activeDay)).size
 const target=s.config.habits.find(h=>h.id==='fitness'&&!h.archived&&h.cycle!=='month')?.target
 const quick=s.rows.filter(x=>x.kind==='habit'&&x.habit==='fitness'&&x.day>=a&&x.day<b&&x.note)
 const bars=days(a,b).map(x=>list.filter(y=>activeDay(y)===x).reduce((m,r)=>m+r.minutes,0))
 return `${coach(s,d)}
 <section class="box fitBoard"><div class="fitRing" style="--angle:${Math.min(100,dayCount*100/(target||7))}%"><div><strong>${dayCount}</strong><small> / ${target||7} 天</small></div></div>
 <div class="grow"><small>本周运动 · ${list.length} 次</small><h2>${dur(minutes)}</h2><small>活动热量 · ${withWeight.length?withWeight.reduce((m,r)=>m+r.energy,0)+' 千卡'+(list.length===withWeight.length?'':'（部分）'):'暂无估算'}</small><div>连续打卡 ${f.streak} 天</div></div>
 <div class="fitWeek">${bars.map((n,i)=>btn('pick',`<small>${n||'·'}</small><i style="height:${Math.max(4,n*64/Math.max(1,...bars))}px;opacity:${n?1:.2}"></i>周${week[i]}`,'',d===shift(a,i)?'chosen':'',shift(a,i))).join('')}</div></section>
 <section class="box"><div class="flex wrap"><h3 class="grow">本周训练</h3>${!f.first&&d<=today()?btn('rest',f.rest?'取消休息日':'设为休息日','moon','link'):''}</div>
 ${list.map(r=>`<button class="row" data-act="edit" data-id="${r.id}">${ic('dumbbell')}<span class="grow">${esc(r.title)}<small>${r.training?'':'来自日历 · '}${short(r.day)} · ${r.start.slice(11)} – ${r.day===activeDay(r)?'':short(activeDay(r))+' '}${r.end.slice(11)} · ${r.minutes<diff(r.end,r.start)?'去重后 ':''}${dur(r.minutes)}</small></span>${r.energy==null?'':r.energy+' 千卡'}${ic('chevron-right')}</button>`).join('')||'<p class="sub">记录一段运动，自动同步到日历与健身打卡。只点亮日期也可以。</p>'}${quick.map(x=>'<p class="note">'+x.day+' · 快捷打卡 · '+esc(x.note)+'</p>').join('')}</section>
 <small>日历中「运动」时段结束后自动打卡，点记录可修改原时段。重叠分钟只算一次，快捷打卡只记天数。跨夜运动按结束日打卡，日历仍按实际时间拆分。当天健身 +${f.rules.bonus} SAN。${f.rules.at} 未打卡，首日扣 ${f.rules.cost} 分，此后每连续一天多扣 ${f.rules.step} 分。补记会重算，休息日清零连续天数。</small>`
}

export function workoutForm(s,r={},day=today()){
 const t=r.training,at=stamp(),end=day===today()?at:day+'T18:30'
 const opts=Object.entries(sports).map(([group,items])=>'<optgroup label="'+group+'">'+items.map(([key,name])=>'<option value="'+key+'" '+(t?.type===key?'selected':'')+'>'+name+'</option>').join('')+'</optgroup>').join('')
 return `<form class="stack" id="sportForm" autocomplete="off"><label class="field"><span>运动类型</span><select name="type">${opts}</select></label>${duo(field('end','结束时间',r.end||end,'datetime-local','required max="'+at+'"'),field('minutes','运动时长（分钟）',r.id?diff(r.end,r.start):30,'number','min="1" max="1440" required'))}
 ${duo(field('kg','体重（kg，可空）',t?t.kg:s.config.exercise.kg,'number','min="1" max="600" step="0.1"'),field('met','强度（MET，可调整）',t?.met||activities.walk.met,'number','required min="1" max="30" step="0.1"'))}
 <div class="lookSanple" id="estimate"></div>${area('note','训练笔记',r.note,'placeholder="今天有什么进步？"')}
 <small>按（MET − 1）× 体重 × 小时估算活动热量，已扣除静息部分。强度为参考值，并非手表实测。体重只随私密运动记录保存，助手不可读。</small></form>`
}
export function estimate(){
 const form=$('#sportForm')
 if(!form)return
 const x=Object.fromEntries(new FormData(form))
 const valid=form.checkValidity()
 $('#estimate').textContent=valid?'从 '+plus(x.end,-x.minutes).replace('T',' ')+' 开始 · '+(x.kg?'约 '+kcal(+x.met,+x.kg,+x.minutes)+' 千卡':'填体重可估算活动热量'):'请检查运动时间、强度和体重'
}
export function workoutData(x,r={}){
 const training={type:x.type,kg:x.kg?+x.kg:null,met:+x.met}
 return {...r,kind:'event',cat:'sport',private:true,title:activities[x.type].name,start:plus(x.end,-x.minutes),end:x.end,training,note:x.note}
}
export function exerciseExample(x){
 const series=[0,1,2,3,4].map(i=>'−'+Number((x.cost+i*x.step).toFixed(1))).join('、')
 return '健身 +'+x.bonus+' 分，每天一次。健身后重新计数，连续未健身的前五天分别为 '+series+' 分。'
}
export function coachForm(x){
 const pts='min="0" max="1000" step="0.1" required'
 return '<form class="stack" id="coachForm">'+duo(
  field('bonus','健身当日加分',x.bonus,'number',pts),field('cost','未健身首日扣分',x.cost,'number',pts),
  field('step','每多一天增加的扣分',x.step,'number',pts),select('cutoff','每天结算',x.at==='24:00'?'end':'pick',{end:'24:00 · 当天结束',pick:'自定义时间'}))+
  '<div id="customCutoff" '+(x.at==='24:00'?'hidden':'')+'>'+field('at','自定义结算时间',x.at==='24:00'?'':x.at,'time',x.at==='24:00'?'disabled':'required')+'</div>'+
  '<div id="exerciseExample" class="note">'+exerciseExample(x)+'</div><small>健身或休息当天未健身天数归零。次日没健身才算第 1 天。补记后自动重算。递增值填 0 可固定每天的扣分。</small>'+
  duo(field('days','连续几天未健身才提醒',x.days,'number','min="1" max="365" required'),
  field('kg','常用体重（kg，选填）',x.kg,'number','min="1" max="600" step="0.1"'))+check('notify','电脑托盘提醒，每天最多一次',x.notify)+'</form>'
}
document.addEventListener('input',e=>{
 const el=e.target
 if(el.dataset.look)theme({[el.dataset.look]:el.value})
 if(el.closest('#habitForm')&&el.name==='cycle'){
  const n=$('#habitForm [name=target]');n.max=el.value==='month'?31:7;n.value=Math.min(n.value,n.max)
 }
 if(el.closest('#sportForm')){
  if(el.name==='type')$('#sportForm [name=met]').value=activities[el.value].met
  estimate()
 }
})
