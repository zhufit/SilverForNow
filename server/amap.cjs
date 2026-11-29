const {normalize,embed}=require('../public/shared/map/amap-link.js');
const hosts=new Set(['surl.amap.com','uri.amap.com','www.amap.com','amap.com','m.amap.com','ditu.amap.com']);
async function resolveDetails(value,request=fetch){
  let current=normalize(value);
  if(!current)throw Error('请使用有效的高德地点链接');
  for(let hop=0;hop<6;hop++){
    const direct=embed(current);if(direct)return {url:direct,source:current};
    const url=new URL(current);
    if(!hosts.has(url.hostname))throw Error('此链接暂不支持解析，请复制高德地点详情页链接');
    url.protocol='https:';
    const response=await request(url,{redirect:'manual',signal:AbortSignal.timeout(8000)});
    await response.body?.cancel();
    const location=response.headers.get('location');
    if(response.status<300||response.status>=400||!location)break;
    current=normalize(new URL(location,url).href);
    if(!current)throw Error('分享链接跳转到了非高德地址');
  }
  throw Error('未能识别地点，请换用高德地点详情页链接（含地点 ID 或坐标）');
}
async function resolveMap(value,request=fetch){return (await resolveDetails(value,request)).url}
module.exports={resolveMap,resolveDetails};
