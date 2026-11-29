// Accept official map links only; never execute pasted URLs as script.
(function(root){
  function normalize(value){
    if(typeof value!=='string'||value.length>2048)return '';
    try{
      const url=new URL(value.trim());
      if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return '';
      if(url.hostname!=='amap.com'&&!url.hostname.endsWith('.amap.com'))return '';
      return url.href;
    }catch{return ''}
  }
  function embed(value){
    const normalized=normalize(value);if(!normalized)return '';
    const url=new URL(normalized);
    // Shared links encode p as POI ID, latitude, longitude, name, address, city.
    const sharedId=url.searchParams.get('p')?.split(',')[0];
    const id=url.searchParams.get('id')||sharedId||url.searchParams.get('poiid')||url.searchParams.get('poiId')||url.pathname.match(/\/place\/([A-Za-z0-9]+)\/?$/)?.[1];
    const result=new URL('https://www.amap.com/ssr/embed/place');
    if(id&&/^B[A-Za-z0-9]{5,30}$/.test(id))result.searchParams.set('id',id);
    else{
      const position=url.searchParams.get('position')?.split(',');
      const lng=position?.[0]||url.searchParams.get('lng')||url.searchParams.get('lon');
      const lat=position?.[1]||url.searchParams.get('lat');
      if(!lng||!lat||!Number.isFinite(Number(lng))||!Number.isFinite(Number(lat))||Math.abs(Number(lng))>180||Math.abs(Number(lat))>90)return '';
      result.searchParams.set('lng',lng);result.searchParams.set('lat',lat);
      result.searchParams.set('name',url.searchParams.get('name')||'事项地点');
    }
    result.searchParams.set('platform','pc');return result.href;
  }
  function route(value,title){
    const normalized=normalize(value);if(!normalized)return '';
    const url=new URL(normalized), shared=url.searchParams.get('p')?.split(',');
    const position=url.searchParams.get('position')?.split(',');
    const lng=shared?.[2]||position?.[0]||url.searchParams.get('lng')||url.searchParams.get('lon');
    const lat=shared?.[1]||position?.[1]||url.searchParams.get('lat');
    if(!lng||!lat||!Number.isFinite(Number(lng))||!Number.isFinite(Number(lat))||Math.abs(Number(lng))>180||Math.abs(Number(lat))>90)return '';
    const result=new URL('https://uri.amap.com/navigation');
    result.searchParams.set('to',[lng,lat,shared?.[3]||url.searchParams.get('name')||title||'目的地'].join(','));
    result.searchParams.set('mode','car');result.searchParams.set('callnative','0');result.searchParams.set('src','silverfornow');
    return result.href;
  }
  // Browser geolocation is WGS-84; Amap routes use GCJ-02 coordinates in mainland China.
  function amapPosition(lng,lat){
    if(lng<72.004||lng>137.8347||lat<0.8293||lat>55.8271)return [lng,lat];
    const x=lng-105,y=lat-35,pi=Math.PI;
    let dlat=-100+2*x+3*y+.2*y*y+.1*x*y+.2*Math.sqrt(Math.abs(x));
    dlat+=(20*Math.sin(6*x*pi)+20*Math.sin(2*x*pi))*2/3;
    dlat+=(20*Math.sin(y*pi)+40*Math.sin(y*pi/3))*2/3;
    dlat+=(160*Math.sin(y*pi/12)+320*Math.sin(y*pi/30))*2/3;
    let dlng=300+x+2*y+.1*x*x+.1*x*y+.1*Math.sqrt(Math.abs(x));
    dlng+=(20*Math.sin(6*x*pi)+20*Math.sin(2*x*pi))*2/3;
    dlng+=(20*Math.sin(x*pi)+40*Math.sin(x*pi/3))*2/3;
    dlng+=(150*Math.sin(x*pi/12)+300*Math.sin(x*pi/30))*2/3;
    const rad=lat/180*pi,magic=1-0.00669342162296594323*Math.sin(rad)**2,root=Math.sqrt(magic);
    return [lng+dlng*180/(6378245/root*Math.cos(rad)*pi),lat+dlat*180/((6378245*(1-0.00669342162296594323))/(magic*root)*pi)];
  }
  function mobileRoute(value,title){
    const normalized=normalize(value);if(!normalized)return '';
    const url=new URL(normalized),shared=url.searchParams.get('p')?.split(',');
    const id=url.searchParams.get('id')||shared?.[0]||url.searchParams.get('poiid')||url.searchParams.get('poiId')||url.pathname.match(/\/place\/([A-Za-z0-9]+)\/?$/)?.[1];
    const web=route(value,title),to=web&&new URL(web).searchParams.get('to').split(',');
    if(!to&&!/^B[A-Za-z0-9]{5,30}$/.test(id||''))return '';
    const result=new URL('amapuri://route/plan/');
    if(/^B[A-Za-z0-9]{5,30}$/.test(id||''))result.searchParams.set('did',id);
    if(to){result.searchParams.set('dlon',to[0]);result.searchParams.set('dlat',to[1])}
    result.searchParams.set('dname',shared?.[3]||url.searchParams.get('name')||title||'目的地');
    result.searchParams.set('dev','0');result.searchParams.set('t','0');
    return result.href;
  }
  if(typeof module==='object'&&module.exports)module.exports={normalize,embed,route,mobileRoute,amapPosition};
  else root.amapLinks={normalize,embed,route,mobileRoute,amapPosition};
})(globalThis);
