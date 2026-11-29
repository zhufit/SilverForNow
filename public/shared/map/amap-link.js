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
  if(typeof module==='object'&&module.exports)module.exports={normalize,embed,route};
  else root.amapLinks={normalize,embed,route};
})(globalThis);
