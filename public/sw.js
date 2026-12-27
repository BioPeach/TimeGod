const cacheName='timegod-shell-1.3.6'
const assets=['/','/icon.png?v=cat12','/apple-touch-icon.png','/cat.png','/icons.svg','/manifest.webmanifest','/lib/calendar.js','/lib/qr.js','/lib/lunar.js','/lib/ical.mjs','/styles.css','/life.css','/pocket.css',
 ...Array.from({length:10},(_,i)=>'/cat-'+i+'.png'),
 '/studio.css',...['app','charts','conversation','core','fitness','forms','ical-import','life','moods','phone','pocket','pocket-ui','projects','records','transfer','widget-art','widget-studio','covers','cover-art','cover-ui','holidays','holiday-seed'].map(k=>'/'+k+'.mjs')]
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('timegod-shell-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin||!assets.includes(u.pathname+u.search))return
 e.respondWith(caches.open(cacheName).then(async c=>(await c.match(r))||fetch(r)))
})
