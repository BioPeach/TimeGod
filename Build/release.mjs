import {files,version} from '../update.mjs'
import {generateKeyPairSync,sign} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
if(process.argv[2]==='init'){
 const {publicKey,privateKey}=generateKeyPairSync('ed25519')
 writeFileSync('tmp/owner.pem',privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx'})
 writeFileSync('release.pub',publicKey.export({type:'spki',format:'pem'}),{flag:'wx'})
}else{
 const body=gzipSync(JSON.stringify({app:'TimeGod-Community-v2',version,files:Object.fromEntries(files.map(k=>[k,readFileSync(k).toString('base64')]))}))
 writeFileSync('tmp/TimeGod-v2.tgu',Buffer.concat([sign(null,body,readFileSync('tmp/owner.pem')),body]))
}
