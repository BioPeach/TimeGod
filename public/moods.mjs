import {sanTier} from './core.mjs'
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
function clockCat(i,iconSize=0){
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
 // At taskbar scale, keep this cat's own eyes, ears and smile. A keyline
 // separates the black fur from a dark Windows taskbar. No extra image files.
 if(iconSize){
  const narrow=iconSize<30,edge=narrow?9:6
  const head=`${ears}C163 112 126 126 86 126S9 112 26 63Z`
  const crown='M57 34 52 8 71 18 86 0 101 18 120 8 114 34Z'
  const face=eyes.replaceAll('stroke-width="6"','stroke-width="10"').replaceAll('stroke-width="5"','stroke-width="9"')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="4 -8 164 164" fill="${fur}" stroke-linejoin="round" stroke-linecap="round">
   <g stroke="#fff8eb" stroke-width="${edge+4}"><path d="${head}"/><path d="${crown}"/></g>
   <path d="${head}" stroke="${fur}" stroke-width="5"/>
   <path d="M32 55 38 28 58 46M140 55 134 28 114 46" fill="${i<4?'#94a9ff':'#d079ff'}"/>
   <path d="${crown}" stroke="${fur}" stroke-width="4" fill="${gold}"/>
   ${shape(star,86,51,narrow?1.12:.88,gold)}
   <g transform="translate(55 73) scale(1.13)">${face}</g><g transform="translate(117 73) scale(-1.13 1.13)">${face}</g>
   <g transform="translate(-17 -15) scale(1.2)"><path d="${mouths[i]}" stroke="#fff" stroke-width="${narrow?5:3.5}" fill="${i>=7?'#ff7293':'none'}"/></g>
   ${i>=6?'<ellipse fill="#ff8ca1" cx="46" cy="95" rx="10" ry="4"/>':''}
   <circle cx="125" cy="117" r="32" fill="${i===0?'#a7a6c3':i<5?accent:'#ffa62e'}" stroke="#fff8eb" stroke-width="${edge}"/>
   <circle cx="125" cy="117" r="32" fill="none" stroke="${fur}" stroke-width="3.5"/>
   <circle cx="125" cy="117" r="24" fill="#fffefa"/>
   <path d="M111 110 125 119 140 104" fill="none" stroke="${fur}" stroke-width="${narrow?10:7}"/>
  </svg>`
 }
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
export const taskbarCat=(tier,pixels)=>clockCat(tier,pixels)
const moodCache=new Map()
export function sanMood(score){
 const i=sanTier(score)
 if(!moodCache.has(i)){
  const [name,color,ink]=moods[i]
  moodCache.set(i,{i,name,color,ink,face:faceSVG(i),cat:clockCat(i)})
 }
 return moodCache.get(i)
}
