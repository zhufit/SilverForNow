const assert=require('node:assert/strict');
const {normalize}=require('../public/shared/map/amap-link.js');
for(const url of ['https://surl.amap.com/abc123','https://www.amap.com/place/B000A123','http://uri.amap.com/marker?position=116,40'])assert.equal(normalize(url),url);
assert.equal(normalize(' https://amap.com/ '),'https://amap.com/');
for(const url of [undefined,null,{},'','javascript:alert(1)','https://amap.com.evil.test/','https://evilamap.com/','https://amap.com@evil.test/','https://user@amap.com/','https://amap.com:444/','https://example.com/','高德分享 https://amap.com/','https://amap.com/'+ 'x'.repeat(2048)])assert.equal(normalize(url),'');
console.log('PASS: official Amap links accepted; unsafe, unrelated and malformed links rejected');
