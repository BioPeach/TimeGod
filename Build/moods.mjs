import {sanMood,taskbarCat} from '../public/moods.mjs'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const sharp=createRequire(import.meta.url)('sharp')
process.chdir(path.join(import.meta.dirname,'..'))
const colors=['#ececf0','#e9edfb','#e4f0ff','#edf7ff','#daf8f1','#f3f9e4','#fff5de','#fff0de','#ffe6ee','#fff5c9']
fs.mkdirSync('moods',{recursive:true})
for(let i=0;i<10;i++){
 const cat=sanMood(i*20-40)
 const svg=decodeURIComponent(cat.cat.split(',')[1])
 const img=(size,bg=false)=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 224 224">${bg?'<rect width="224" height="224" fill="'+colors[i]+'"/>':''}<g transform="translate(23 9)">${svg}</g></svg>`)).png().toBuffer()
 const icon=await img(180,true)
 fs.writeFileSync('public/cat-'+i+'.png',icon)
 // .NET Framework's tray uses uncompressed 32-bit DIB frames at small sizes.
 const sizes=[16,20,24,28,30,32,36,40,42,44,48,56,60,64,72,80,96,128,256],frames=await Promise.all(sizes.map(async s=>{
  const png=s<=96?await sharp(Buffer.from(taskbarCat(i,s))).png().toBuffer():await img(s)
  if(s>64)return png
  const dib=Buffer.alloc(40),rgba=await sharp(png).ensureAlpha().flip().raw().toBuffer()
  dib.writeUInt32LE(40);dib.writeInt32LE(s,4);dib.writeInt32LE(s*2,8)
  dib.writeUInt16LE(1,12);dib.writeUInt16LE(32,14);dib.writeUInt32LE(rgba.length,20)
  const stride=Math.ceil(s/32)*4,mask=Buffer.alloc(s*stride)
  for(let i=0;i<s*s;i++){
   const offset=i*4,red=rgba[offset];rgba[offset]=rgba[offset+2];rgba[offset+2]=red
   if(!rgba[offset+3])mask[Math.floor(i/s)*stride+Math.floor((i%s)/8)]|=128>>((i%s)%8)
  }
  return Buffer.concat([dib,rgba,mask])
 }))
 const head=Buffer.alloc(6+16*sizes.length)
 head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4)
 let offset=head.length
 for(const [j,b] of frames.entries()){
  const p=6+16*j
  head[p]=head[p+1]=sizes[j]%256
  head.writeUInt16LE(1,p+4);head.writeUInt16LE(32,p+6)
  head.writeUInt32LE(b.length,p+8);head.writeUInt32LE(offset,p+12)
  offset+=b.length
 }
 fs.writeFileSync('moods/cat-'+i+'.ico',Buffer.concat([head,...frames]))
}
