import {pictures} from './cover-art.mjs'
import {validDay,pad} from './core.mjs'

export const themes={cake:'云上烛光',spring:'花灯迎春',tide:'星海远行',study:'灯下书页',love:'玫瑰星轨'}
// Position the focal subject within a crop without stretching the square original.
export const focusY=key=>key==='cake'?.3:key==='study'?.4:key==='love'?.46:.5
export const widgetPhoto=s=>typeof s==='string'&&s.length<=220000&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(s)?s:''
export const validCover=s=>typeof s==='string'&&(Object.hasOwn(themes,s)||!!widgetPhoto(s))
export function presetFor(r){
 const name=r.title||''
 if(r.lunar&&r.month===1&&r.num===1||/春节|过年|除夕|新年|元宵|团圆/.test(name))return 'spring'
 if(r.kind==='birthday'||/生日|生辰/.test(name))return 'cake'
 if(/结婚|纪念|相遇|恋爱|周年|牵手|表白|领证/.test(name))return 'love'
 if(/考试|毕业|学习|入学|开学|汇报|提交|截止|面试/.test(name))return 'study'
 if(/旅行|出发|飞|旅途|回家|海|假期/.test(name))return 'tide'
 return ['tide','study','love','spring'][Array.from(name).reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0)%4]
}
export const coverOf=r=>validCover(r.cover)?r.cover:presetFor(r)
export const imageFor=key=>Object.hasOwn(themes,key)?pictures[key]:widgetPhoto(key)
export const coverName=key=>Object.hasOwn(themes,key)?themes[key]:widgetPhoto(key)?'自选照片':'自动配图'
// Recover the year only from a dedicated, unambiguous legacy birth-date note.
export function birthYear(r){
 if(r.kind!=='birthday')return ''
 if('birthYear' in r)return r.birthYear||''
 const m=!r.lunar&&/^出生日期[为：:]\s*(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日。?$/.exec((r.note||'').trim())
 return m&&+m[2]===r.month&&+m[3]===r.num&&validDay(m[1]+'-'+pad(r.month)+'-'+pad(r.num))?+m[1]:''
}
export function originLabel(r){
 if(r.kind!=='birthday')return r.day
 const y=birthYear(r)
 if(r.lunar)return '农历'+(y?y+'年':'')+(r.leap?'闰':'')+(r.month===1&&r.num===1?'正月初一':r.month+'月'+r.num+'日')
 return y?y+'.'+pad(r.month)+'.'+pad(r.num):'公历'+r.month+'月'+r.num+'日'
}
export const dateChoice=r=>r.title.slice(0,45)+' · '+originLabel(r)
export const linkedStyle=id=>({target:id,background:'record',ink:'light',opacity:100,photo:''})
export function firstBirthday(rows){
 const solar=(rows||[]).filter(r=>r.kind==='birthday'&&!r.lunar)
 return solar.length===1?solar[0].id:''
}
