// Only published annual notices from the State Council. Fail closed on
// unexpected prose or missing clauses, never fill gaps from a weekend rule.
import {pad,validDay,shift,len,weekday} from './public/core.mjs'

export const indexURL='https://www.gov.cn/zhengce/zuixin/ZUIXINZHENGCE.json'
const official=/^https:\/\/www\.gov\.cn\/zhengce\/(?:content|zhengceku)\/\d{6}\/content_\d+\.htm$/
const title=year=>'国务院办公厅关于'+year+'年部分节假日安排的通知'
const requireFact=(ok,why)=>{if(!ok)throw Error('放假通知未通过校验 · '+why)}
const labels=['元旦','春节','清明节','劳动节','端午节','中秋节','国庆节']
const cleanText=t=>t.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<[^>]+>/g,'').replace(/\s|&(?:nbsp|emsp|ensp|#160);/g,'')
export function parseNotice(html,year,url){
 requireFact(official.test(url)&&Number.isInteger(year),'来源')
 const text=cleanText(html)
 const number=text.match(/国办发明电〔(\d{4})〕\d+号/)
 requireFact(text.includes(title(year))&&+number?.[1]===year-1&&text.includes('国务院批准')&&text.includes('现将'+year+'年元旦'),'发文机构、年份或发文字号')
 const start=text.indexOf('一、元旦：'),end=text.indexOf('节假日期间，',start)
 requireFact(start>0&&end>start&&text.slice(end).includes('国务院办公厅'+(year-1)+'年'),'正文与落款')
 const body=text.slice(start,end).split('鼓励单位和个人')[0]
 const clauses=body.split(/[一二三四五六七八九十]、(?=[^。]{1,16}：)/).filter(Boolean)
 const days={},seen=new Set()
 for(const part of clauses){
  const [heading,detail]=part.split('：')
  requireFact(detail,'分段')
  const names=heading.split(/[、和]/)
  for(const name of names){
   requireFact(labels.includes(name)&&!seen.has(name),'节日名称')
   seen.add(name)
  }
  const add=(date,prefix)=>{
   requireFact(!days[date],'日期冲突')
   days[date]=prefix+names.join('、')
  }
  const date=(s,defaultMonth)=>{
   const match=s.match(/^(?:(\d{4})年)?(?:(\d{1,2})月)?(\d{1,2})日(?:（([^）]*)）)?$/)
   requireFact(match,'日期格式')
   const month=+(match[2]||defaultMonth),y=year-(heading==='元旦'&&month===12?1:0)
   const day=y+'-'+pad(month)+'-'+pad(+match[3])
   requireFact(validDay(day)&&(!match[1]||+match[1]===y),'无效日期')
   const dow=match[4]?.match(/(?:周|星期)([一二三四五六日天])/)
   if(dow)requireFact('一二三四五六日'[weekday(day)]===dow[1].replace('天','日'),'星期与日期不符')
   return day
  }
  const [off,...rest]=detail.split('。').filter(Boolean)
  const range=off.match(/^(.+?)放假(?:调休)?(?:，?共?(\d+)天)?(?:，不调休|，与周末连休)?$/)
  requireFact(range,'放假天数')
  const [from,to,...more]=range[1].split('至')
  const a=date(from),b=to?date(to,a.slice(5,7)):a,n=len(a,b)+1
  requireFact(!more.length&&n>=1&&n<=15&&(!range[2]?n===1:n===+range[2]),'跨月日数')
  for(let i=0;i<n;i++)add(shift(a,i),'休')
  for(const sentence of rest){
   if(sentence.startsWith('鼓励')&&!sentence.includes('上班'))continue
   requireFact(sentence.endsWith('上班'),'补班说明')
   const items=sentence.slice(0,-2).replace(/（[^）]+）/g,v=>v.replaceAll('、','，')).split('、')
   for(const s of items){
    const day=date(s)
    requireFact(Math.min(Math.abs(len(a,day)),Math.abs(len(b,day)))<=21,'补班范围')
    add(day,'班')
   }
  }
 }
 requireFact(seen.size===labels.length,'节日不完整')
 return {number:number[0],url,days}
}

export async function getText(url){
 requireFact(url===indexURL||official.test(url),'仅允许中国政府网原文')
 const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Accept:'text/html,application/json'}})
 requireFact(res.ok,'政府网暂不可用')
 const chunks=[];let size=0
 for await(const chunk of res.body){
  size+=chunk.length
  requireFact(size<3000000,'文件过大')
  chunks.push(chunk)
 }
 return Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/,'')
}
export async function readPublished(years,read=getText){
 const index=JSON.parse(await read(indexURL)),result={}
 for(const year of years){
  const sources=index.filter(x=>typeof x.TITLE==='string'&&cleanText(x.TITLE)===title(year))
  if(!sources.length)continue
  const url=sources[0].URL
  requireFact(sources.length===1&&typeof url==='string'&&official.test(url),'通知链接')
  result[year]=parseNotice(await read(url),year,url)
 }
 return result
}
