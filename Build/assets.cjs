const fs=require('node:fs'),sharp=require('sharp')
async function build(){
 const png=n=>sharp('public/cat.png').resize(n,n,{fit:'contain',background:'#00000000'}).png().toBuffer()
 fs.writeFileSync('public/icon.png',await png(256))

 const sizes=[16,20,24,32,48,64,128,256],blocks=await Promise.all(sizes.map(png))
 const head=Buffer.alloc(6+16*sizes.length)
 head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4)
 let at=head.length
 sizes.forEach((n,i)=>{
  const start=6+i*16
  head[start]=head[start+1]=n%256
  head.writeUInt16LE(1,start+4);head.writeUInt16LE(32,start+6)
  head.writeUInt32LE(blocks[i].length,start+8);head.writeUInt32LE(at,start+12)
  at+=blocks[i].length
 })
 fs.writeFileSync('Build/clock.ico',Buffer.concat([head,...blocks]))
}
build()
