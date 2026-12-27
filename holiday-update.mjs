import {get,set} from './store.mjs'
import {readPublished} from './holiday-source.mjs'
import {installNotices,sources} from './public/holidays.mjs'
import {today,len} from './public/core.mjs'

// Public reference data is separate from personal records and their revision.
const key='cnAnnualNotices'
let current
function load(){
 if(!current){
  current=get(key,{extra:{},rev:0})
  installNotices(current.extra)
 }
 return current
}
export const holidayStatus=()=>({holidayRev:load().rev,coverSync:true})
export const holidayData=()=>({...holidayStatus(),holidays:load().extra,holidayChecked:load().checked||''})
let pending
export function checkHolidays(force=false,reader=readPublished,day=today()){
 if(pending)return pending
 const cache=load()
 if(!force&&cache.checked===day)return Promise.resolve(holidayData())
 pending=(async()=>{
  const year=+day.slice(0,4),all=sources()
  // Check at least weekly and daily while next year's announcement is pending in autumn.
  const waiting=!all[year]||!all[year+1]&&+day.slice(5,7)>=9
  if(!force&&!waiting&&cache.checked&&len(cache.checked,day)>=0&&len(cache.checked,day)<7)return holidayData()
  const result=await reader([year,year+1])
  if(!result[year]&&!result[year+1])throw Error('中国政府网未返回可核对的年度通知，保留已确认的日期。')
  const extra={...cache.extra}
  let changed=false
  for(const [y,notice] of Object.entries(result)){
   if(JSON.stringify(all[y])===JSON.stringify(notice))continue
   extra[y]=notice;changed=true
  }
  const next={extra,rev:cache.rev+Number(changed),checked:day}
  set(key,next)
  current=next
  installNotices(extra)
  return holidayData()
 })().finally(()=>{pending=null})
 return pending
}
