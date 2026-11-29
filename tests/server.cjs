const {spawn}=require('node:child_process');const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(__dirname,'.server-test-'));
const env={...process.env,PORT:'31879',DATA_DIR:dir,APP_PASSWORD:'123456'};
let child;
async function start(){child=spawn(process.execPath,['server/index.cjs'],{env,stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',code=>reject(Error('early exit '+code)))})}
async function stop(){if(child){const p=new Promise(resolve=>child.once('exit',resolve));child.kill();await p;child=null}}
const endpoint='http://127.0.0.1:31879/livenow/beijing';
async function run(){
 await start();
 const redirect=await fetch(endpoint,{redirect:'manual'});assert.equal(redirect.status,308);
 const page=await fetch(endpoint+'/');assert.equal(page.status,200);assert.match(await page.text(),/sync.js/);
 for(const prefix of ['', '/livenow']){
   const origin='http://127.0.0.1:31879'+prefix;
   const mapTest=await fetch(origin+'/map-test/');assert.equal(mapTest.status,200);
   const mapHTML=await mapTest.text();assert.match(mapHTML,/id="map-dialog"/);
   assert.equal((await fetch(origin+'/map-test',{redirect:'manual'})).headers.get('location'),prefix+'/map-test/');
   for(const asset of ['pages/map-test/map-test.js','pages/map-test/map-test.css'])assert.equal((await fetch(origin+'/'+asset)).status,200);
   if(prefix){const entry=await fetch(origin,{redirect:'manual'});assert.equal(entry.status,308);assert.equal(entry.headers.get('location'),prefix+'/')}
   const home=await fetch(origin+'/');assert.equal(home.status,200);
   const cover=await home.text();assert.match(cover,/id="portal-title"><span>人生三万天<\/span><\/h1>/);assert.doesNotMatch(cover,/chapter-grid|<footer|home-cover-next|home-cover\.png|href="style.css"/);
   const coverAsset=cover.match(/pages\/home\/assets\/home-cover\.[a-f0-9]{10}\.webp/)[0];
   const mobileAsset=cover.match(/pages\/home\/assets\/home-cover-mobile\.[a-f0-9]{10}\.webp/)[0];
   assert.match(cover,/<source media="\(max-width: 600px\)" srcset="pages\/home\/assets\/home-cover-mobile\./);
   const chapter=await fetch(origin+'/beijing/');assert.equal(chapter.status,200);
   for(const asset of ['palace-gate-v3.png','palace-gate-mobile-v3.png']){const beijingCover=await fetch(origin+'/pages/beijing/'+asset);assert.equal(beijingCover.status,200);assert.equal(beijingCover.headers.get('content-type'),'image/png')}
   const html=await chapter.text();assert.match(html,/<base href="\.\.\/">/);assert.match(html,/id="food"/);assert.match(html,/navigation.js/);
   const redirect=await fetch(origin+'/beijing',{redirect:'manual'});assert.equal(redirect.headers.get('location'),prefix+'/beijing/');
   const moving=await fetch(origin+'/moving/');assert.equal(moving.status,200);
   const movingHTML=await moving.text();assert.match(movingHTML,/2026年11月14日/);assert.match(movingHTML,/2026年11月17日/);assert.match(movingHTML,/红花园/);assert.match(movingHTML,/紫樾润/);
   for(const route of ['/moving','/moving.html'])assert.equal((await fetch(origin+route,{redirect:'manual'})).headers.get('location'),prefix+'/moving/');
   for(const asset of ['pages/moving/config.js','pages/moving/theme.css','pages/moving/assets/cover.svg','pages/moving/assets/cover-mobile.svg'])assert.equal((await fetch(origin+'/'+asset)).status,200);
   for(const asset of ['shared/navigation.js','shared/navigation.css','shared/journal/journal.js','sw.js','pages/beijing/assets/mobile/palace.svg',coverAsset])assert.equal((await fetch(origin+'/'+asset)).status,200);
   const image=await fetch(origin+'/'+coverAsset);assert.equal(image.headers.get('content-type'),'image/webp');assert.match(image.headers.get('cache-control'),/immutable/);
   const bytes=await image.arrayBuffer();assert.ok(bytes.byteLength>0&&bytes.byteLength<100000,'cover should stay below 100 KB');assert.equal(Number(image.headers.get('content-length')),bytes.byteLength);
   const mobile=await fetch(origin+'/'+mobileAsset);assert.equal(mobile.status,200);assert.equal(mobile.headers.get('content-type'),'image/webp');assert.match(mobile.headers.get('cache-control'),/immutable/);
   const mobileBytes=await mobile.arrayBuffer();assert.ok(mobileBytes.byteLength>0&&mobileBytes.byteLength<100000,'portrait cover should stay below 100 KB');
   for(const asset of [coverAsset,mobileAsset,'shared/navigation.css']){
     const assetResponse=await fetch(origin+'/'+asset);const tag=assetResponse.headers.get('etag');assert.ok(tag);
     const cached=await fetch(origin+'/'+asset,{headers:{'If-None-Match':tag}});assert.equal(cached.status,304);assert.equal((await cached.arrayBuffer()).byteLength,0);
   }
   const remote=await (await fetch(origin+'/api/journal')).json();assert.equal(remote.data,null);
   // Every offline URL and HTML/CSS dependency must survive the directory move.
   const manifest=await (await fetch(origin+'/shared/precache.js')).text();
   const urls=JSON.parse(manifest.slice(manifest.indexOf('['),manifest.lastIndexOf(']')+1));
   for(const asset of urls)assert.equal((await fetch(origin+'/'+asset.replace(/^\.\//,''))).status,200,asset);
   for(const route of ['/','/moving/','/beijing/']){
     const markup=await (await fetch(origin+route)).text();
     const base=new URL(route==='/'?'./':'../',origin+route);
     for(const match of markup.matchAll(/(?:src|href)="([^"#]+)"/g)){
       if(match[1]==='../')continue;
       assert.equal((await fetch(new URL(match[1],base))).status,200,match[1]);
     }
   }
   for(const file of ['server/index.cjs','tests/server.cjs','design/home/home-cats.png','data/journal.json','package.json'])assert.equal((await fetch(origin+'/'+file)).status,404,file);
   assert.equal((await fetch(origin+'/moving/sw.js')).status,200);
   assert.equal((await fetch(origin+'/beijing/sw.js')).status,200);
 }
 assert.equal((await fetch(endpoint+'/server.cjs')).status,404);
 const empty=await (await fetch(endpoint+'/api/journal')).json();assert.equal(empty.data,null);
 const login=await fetch('http://127.0.0.1:31879/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'123456'})});
 assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];assert.match(login.headers.get('set-cookie'),/Max-Age=259200/);
 assert.equal((await fetch('http://127.0.0.1:31879/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'000000'})})).status,401);
 assert.equal((await fetch('http://127.0.0.1:31879/api/journal',{method:'PUT',headers:{'Content-Type':'application/json'},body:'{}'})).status,401);
 const data={food:[{title:'测试',done:false,date:'2026-12-30',details:'详情'}],place:[]};
 const put=value=>fetch(endpoint+'/api/journal',{method:'PUT',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({data:value})});
 assert.equal((await put(data)).status,200);
 const latest={food:[{title:'最后一次保存',done:true}],place:[]};
 assert.equal((await put(latest)).status,200);
 const movingData={food:[{title:'红花园打包',done:true,date:'2026-11-14',details:'厨房'}],place:[{title:'紫樾润收纳',done:false}]};
 const movingEndpoint='http://127.0.0.1:31879/livenow/api/moving-journal';
 assert.equal((await fetch(movingEndpoint,{method:'PUT',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({data:movingData})})).status,200);
 assert.deepEqual((await (await fetch(endpoint+'/api/journal')).json()).data,latest);
 await stop();await start();
 assert.equal((await (await fetch('http://127.0.0.1:31879/api/auth-status',{headers:{Cookie:cookie}})).json()).authenticated,true);
 const saved=await (await fetch(endpoint+'/api/journal')).json();assert.deepEqual(saved.data,latest);
 assert.deepEqual((await (await fetch(movingEndpoint)).json()).data,movingData);
 assert.deepEqual((await (await fetch('http://127.0.0.1:31879/moving/api/moving-journal')).json()).data,movingData);
 assert.equal((await fetch(movingEndpoint,{method:'PUT',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({data:{food:[{title:'invalid'}],place:[]}})})).status,400);
 assert.equal((await put(data)).status,200);assert.ok(fs.existsSync(path.join(dir,'journal.json.bak')));
 console.log('PASS: routing, optimized WebP under 100 KB, immutable caching, ETag revalidation, file isolation, persistence, backup');
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await stop();for(const name of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,name));fs.rmdirSync(dir)});
