const assert=require('node:assert/strict');
const {embed}=require('../public/shared/map/amap-link.js');
const {resolveMap,resolveDetails}=require('../server/amap.cjs');
(async()=>{
 // Actual Location header supplied for https://surl.amap.com/684RAfl2eTY.
 const palace='http://wb.amap.com/?p=B000A8UIN8%2C39.917839%2C116.397029%2C%E6%95%85%E5%AE%AB%E5%8D%9A%E7%89%A9%E9%99%A2%2C%E5%8C%97%E4%BA%AC%E5%B8%82%E4%B8%9C%E5%9F%8E%E5%8C%BA%E6%99%AF%E5%B1%B1%E5%89%8D%E8%A1%974%E5%8F%B7%2C110000&src=pc_sms_poi';
 assert.equal((await resolveDetails('https://surl.amap.com/example',async()=>new Response(null,{status:302,headers:{location:palace}}))).source,palace);
 const palaceTarget='https://www.amap.com/ssr/embed/place?id=B000A8UIN8&platform=pc';
 let palaceRequests=0;
 assert.equal(await resolveMap('https://surl.amap.com/684RAfl2eTY',async url=>{
   palaceRequests++;assert.equal(url.href,'https://surl.amap.com/684RAfl2eTY');
   return new Response(null,{status:302,headers:{location:palace}});
 }),palaceTarget);
 assert.equal(palaceRequests,1,'Extract POI from redirect without fetching landing page or cookie probe');
 assert.equal(embed(palace),palaceTarget);
 assert.equal(embed('https://www.amap.com/?p=B000A8UIN8,39.917839,116.397029,故宫博物院'),palaceTarget);
 const target='https://www.amap.com/ssr/embed/place?id=B000A123&platform=pc';
 assert.equal(embed('https://www.amap.com/place/B000A123'),target);
 assert.equal(embed('https://uri.amap.com/marker?poiid=B000A123'),target);
 assert.equal(embed('https://amap.com/'),'');
 assert.equal(embed('https://uri.amap.com/marker?position=999,40'),'');
 assert.match(embed('https://uri.amap.com/marker?position=116.4,39.9'),/lng=116.4&lat=39.9/);
 let calls=0;
 const redirect=async()=>{calls++;return new Response(null,{status:302,headers:{location:'https://www.amap.com/place/B000A123'}})};
 assert.equal(await resolveMap('https://surl.amap.com/test',redirect),target);assert.equal(calls,1);
 await assert.rejects(resolveMap('https://surl.amap.com/test',async()=>new Response(null,{status:302,headers:{location:'http://127.0.0.1/private'}})),/非高德/);
 await assert.rejects(resolveMap('https://unrecognized.amap.com/test',()=>{throw Error('must not fetch')}),/暂不支持/);
 await assert.rejects(resolveMap('https://surl.amap.com/test',async()=>new Response('no redirect')),/未能识别/);
 let hops=0;await assert.rejects(resolveMap('https://surl.amap.com/test',async()=>{hops++;return new Response(null,{status:302,headers:{location:'/test'}})}),/未能识别/);assert.equal(hops,6);
 console.log('PASS: embedded places, coordinates, short-link redirects, unsupported links and redirect boundaries');
})().catch(error=>{console.error(error);process.exitCode=1});
