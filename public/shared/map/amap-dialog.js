(() => {
  let dialog,frame,status,controller,opener,editor,input,editButton,currentUrl,persist,routeButton,routeUrl,mobileRouteUrl,currentTitle;
  const pencil='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/></svg>';
  function message(text){status.textContent=text;status.hidden=!text;dialog.querySelector('.amap-toolbar').classList.toggle('has-message',Boolean(text))}
  let closeTimer=0,closing=false,navigationState;
  function hideNavigation(){
    if(navigationState)return;
    try{
      const doc=window.parent===window?document:window.parent.document;
      const header=doc.querySelector('.portal-header');if(!header)return;
      navigationState={header,visibility:header.style.visibility,inert:header.inert,aria:header.getAttribute('aria-hidden')};
      header.style.visibility='hidden';header.inert=true;header.setAttribute('aria-hidden','true');
    }catch{}
  }
  function restoreNavigation(){
    if(!navigationState)return;
    const {header,visibility,inert,aria}=navigationState;navigationState=null;
    header.style.visibility=visibility;header.inert=inert;
    if(aria===null)header.removeAttribute('aria-hidden');else header.setAttribute('aria-hidden',aria);
  }
  function closeAnimated(){
    if(!dialog?.open||closing)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){dialog.close();return}
    closing=true;dialog.classList.add('is-closing');
    clearTimeout(closeTimer);closeTimer=setTimeout(()=>dialog.close(),220);
  }
  function editing(open,focus=true){
    editor.hidden=!open;dialog?.querySelector('.amap-toolbar')?.classList.toggle('is-editing',open);editButton.setAttribute('aria-expanded',String(open));
    if(open){input.value=currentUrl||'';input.removeAttribute('aria-invalid');if(focus)input.focus()}
  }
  async function loadMap(){
    controller?.abort();controller=new AbortController();const requestController=controller;
    frame.hidden=true;frame.removeAttribute('src');dialog.classList.remove('has-map');routeUrl='';mobileRouteUrl='';routeButton.disabled=true;
    const value=currentUrl;
    if(!value){message('');editing(true,false);return}
    message('正在加载…');
    try{
      let src=window.amapLinks.embed(value),source=value;
      if(!src){
        const endpoint=new URL('./api/amap-resolve',document.baseURI);endpoint.searchParams.set('url',value);
        const response=await fetch(endpoint,{signal:controller.signal,cache:'no-store'});
        const result=await response.json();if(!response.ok)throw Error(result.error||'地点解析失败');src=result.url;source=result.source||value;
      }
      if(requestController.signal.aborted)return;
      const safe=window.amapLinks.embed(src);if(!safe)throw Error('未能识别地点地图');
      routeUrl=window.amapLinks.route(source,currentTitle);mobileRouteUrl=window.amapLinks.mobileRoute(source,currentTitle);routeButton.disabled=false;
      frame.src=safe;frame.hidden=false;dialog.classList.add('has-map');message('');
    }catch(error){if(!requestController.signal.aborted)message(error.message==='Failed to fetch'?'网络连接失败，请稍后重试。':error.message)}
  }
  window.AmapDialog={open({title,url,opener:button,onSave}){
    if(!dialog){
      dialog=document.createElement('dialog');dialog.className='amap-dialog';dialog.setAttribute('aria-label','事项地点地图');
      const header=document.createElement('div');header.className='amap-toolbar-row';
      const heading=document.createElement('h2');
      editButton=document.createElement('button');editButton.type='button';editButton.className='amap-icon';editButton.innerHTML=pencil;editButton.title='修改地点';editButton.setAttribute('aria-label','修改地点');editButton.setAttribute('aria-controls','amap-editor');
      editButton.onclick=()=>editing(editor.hidden);
      routeButton=document.createElement('button');routeButton.type='button';routeButton.className='amap-route';routeButton.textContent='路线';routeButton.disabled=true;routeButton.onclick=()=>{
        if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1){
          if(/MicroMessenger/i.test(navigator.userAgent)){
            if(routeUrl){
              const target=new URL(routeUrl);target.searchParams.set('callnative','1');
              message('微信可能阻止打开高德 App。请先打开路线页面，再通过右上角“在浏览器中打开”。 ');
              const link=document.createElement('a');link.href=target.href;link.textContent='打开路线页面';link.target='_blank';link.rel='noopener noreferrer';status.append(link);
            }else message('微信可能阻止打开高德 App。请通过右上角“在浏览器中打开”，再点击路线。');
          }else if(mobileRouteUrl){message('正在打开高德地图，请确保已安装 App。');location.href=mobileRouteUrl}
          else message('此链接缺少目的地信息，请更换高德地点分享链接。');
          return;
        }
        if(!routeUrl){message('此链接不含坐标，请更换包含坐标的高德分享链接。');return}
        if(!navigator.geolocation){message('当前浏览器无法定位，请使用 HTTPS 访问并允许位置权限。');return}
        const destination=routeUrl;const popup=window.open('','_blank');if(!popup){message('请允许浏览器打开新窗口后重试。');return}
        popup.opener=null;popup.document.title='正在获取位置';popup.document.body.textContent='正在获取当前位置，请允许浏览器定位…';
        navigator.geolocation.getCurrentPosition(position=>{
          const [lng,lat]=window.amapLinks.amapPosition(position.coords.longitude,position.coords.latitude);
          const target=new URL(destination);target.searchParams.set('from',[lng.toFixed(6),lat.toFixed(6),'当前位置'].join(','));popup.location.href=target.href;
        },()=>{popup.close();message('无法获取当前位置，请在 HTTPS 页面允许定位后重试。')},{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
      };
      const close=document.createElement('button');close.type='button';close.className='amap-icon';close.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';close.setAttribute('aria-label','关闭地图');close.title='关闭';close.autofocus=true;close.onclick=closeAnimated;
      editor=document.createElement('form');editor.id='amap-editor';editor.className='amap-editor';editor.hidden=true;editor.noValidate=true;
      input=document.createElement('input');input.type='url';input.maxLength=2048;input.placeholder='粘贴高德地点链接';input.setAttribute('aria-label','高德地点链接，清空后保存可移除');input.autocomplete='off';
      const submit=document.createElement('button');submit.type='submit';submit.textContent='保存';
      const cancel=document.createElement('button');cancel.type='button';cancel.textContent='取消';cancel.onclick=()=>{editing(false);message('');editButton.focus()};
      editor.append(input,submit,cancel);
      editor.onsubmit=event=>{
        event.preventDefault();const value=input.value.trim(),url=window.amapLinks.normalize(value);
        if(value&&!url){input.setAttribute('aria-invalid','true');message('请粘贴完整的高德地点链接');input.focus();return}
        currentUrl=url;persist(url);editing(false);editButton.focus();loadMap();
      };
      status=document.createElement('p');status.setAttribute('role','status');status.hidden=true;
      frame=document.createElement('iframe');frame.title='事项地点高德地图';frame.referrerPolicy='strict-origin-when-cross-origin';
      const toolbar=document.createElement('div');toolbar.className='amap-toolbar';
      header.append(heading,routeButton,editButton,close);toolbar.append(header,editor,status);dialog.append(frame,toolbar);document.body.append(dialog);
      dialog.addEventListener('close',()=>{closing=false;clearTimeout(closeTimer);dialog.classList.remove('is-closing');controller?.abort();frame.removeAttribute('src');document.body.classList.remove('amap-open');restoreNavigation();opener?.focus()});
      dialog.addEventListener('cancel',event=>{event.preventDefault();closeAnimated()});
    }
    currentTitle=title||'目的地';currentUrl=url||'';persist=onSave||(()=>{});opener=button;clearTimeout(closeTimer);closing=false;dialog.classList.remove('is-closing');
    dialog.querySelector('h2').textContent=title||'高德地图';
    editing(false);if(!dialog.open)dialog.showModal();hideNavigation();document.body.classList.add('amap-open');loadMap();
  }};
})();
