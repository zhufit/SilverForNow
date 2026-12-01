// Browser-local edits remain usable when the shared server is unreachable.
(()=>{
  if(location.protocol==='file:')return;
  const metaKey=journalConfig.syncKey;
  const endpoint=journalConfig.endpoint;
  let meta={dirty:false},busy=false,timer,edit=0;
  try{meta=Object.assign(meta,JSON.parse(localStorage.getItem(metaKey)||'{}'))}catch{}
  const bar=document.createElement('div');bar.className='sync-bar';
  const message=document.createElement('span');message.textContent='验证后可同步';message.setAttribute('role','status');
  const retry=document.createElement('button');retry.textContent='同步';retry.type='button';
  const freeze=document.createElement('button');freeze.textContent='冻结';freeze.type='button';
  const restore=document.createElement('button');restore.textContent='恢复';restore.type='button';
  bar.append(message,retry,freeze,restore);document.getElementById('journey').append(bar);
  const persist=()=>{try{localStorage.setItem(metaKey,JSON.stringify(meta))}catch{message.textContent='本地存储不可用，请勿关闭页面'}};
  const localSave=save;
  save=function(){localSave();edit++;meta.dirty=true;persist();message.textContent=navigator.onLine?'修改待同步':'离线编辑中';clearTimeout(timer);timer=setTimeout(sync,700)};
  if (document.querySelector('scroll-guide[data-legacy-beijing]') && !data.guide) {
    try {
      const legacy = JSON.parse(localStorage.getItem('beijing_blank_flow_v1'));
      if (Array.isArray(legacy?.data?.steps)) {
        data.guide = legacy;
        save();
        if (JSON.parse(localStorage.getItem(key))?.guide) localStorage.removeItem('beijing_blank_flow_v1');
      }
    } catch {}
  }
  function apply(remote){const position=scrollY;data=remote.data;localSave();meta.dirty=false;persist();render();scrollTo({top:position,behavior:'instant'})}
  async function sync(){
    if(busy||!window.journalAuth.valid())return;
    busy=true;
    try{
      const response=await fetch(endpoint,{cache:'no-store'});
      if(!response.ok)throw Error('连接失败');
      const remote=await response.json();
      if(remote.data!==null&&!valid(remote.data))throw Error('服务器数据无效');
      if(!meta.dirty&&remote.data){
        if(JSON.stringify(data)!==JSON.stringify(remote.data))apply(remote);
        message.textContent='已与服务器同步';return;
      }
      if(!remote.data){meta.dirty=true;persist()}
      if(meta.dirty){
        const version=edit;
        const result=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({data})});
        if(!result.ok)throw Error('保存失败');
        meta.dirty=edit!==version;persist();
        message.textContent=meta.dirty?'修改待同步':'已保存到服务器';
        if(meta.dirty)timer=setTimeout(sync,700);
      }
    }catch{message.textContent=meta.dirty?'未连接服务器 · 修改保留在本机':'未连接服务器 · 使用本机内容'}
    finally{busy=false}
  }
  async function snapshot(action){
    if(busy||!window.journalAuth.valid()){message.textContent='请等待同步完成后重试';return}
    busy=true;clearTimeout(timer);freeze.disabled=restore.disabled=true;
    const version=edit;
    try{
      const options=action==='freeze'?{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({data})}:{cache:'no-store'};
      const response=await fetch(endpoint+'/snapshot',options);
      if(response.status===404)throw Error('还没有冻结的快照');
      if(!response.ok)throw Error('操作失败，请稍后重试');
      const result=await response.json();
      if(action==='freeze')message.textContent='快照已保存';
      else{
        if(!valid(result.data))throw Error('快照数据无效');
        if(edit!==version)throw Error('操作期间内容已修改，请重新恢复');
        const position=scrollY;data=result.data;save();render();scrollTo({top:position,behavior:'instant'});
        message.textContent='已恢复快照，正在同步';
      }
    }catch(error){message.textContent=error.message==='Failed to fetch'?'无法连接服务器，快照操作未完成':error.message}
    finally{busy=false;freeze.disabled=restore.disabled=false;if(meta.dirty)timer=setTimeout(sync,700)}
  }
  freeze.onclick=()=>snapshot('freeze');restore.onclick=()=>snapshot('restore');
  retry.onclick=sync;addEventListener('online',sync);addEventListener('focus',()=>{if(!document.querySelector('input:focus,.title:focus,.item-details:focus,.calendar-popover,dialog[open]')&&!document.body.classList.contains('sorting'))sync()});
  setInterval(()=>{if(!document.hidden&&!document.querySelector('input:focus,textarea:focus,.calendar-popover,dialog[open]')&&!document.body.classList.contains('sorting'))sync()},30000);
  addEventListener('journal-authenticated',sync);
  // Restore once on entry, before the initial synchronization can replace it.
  async function initialRestore(){
    busy=true;const version=edit;
    try{
      const response=await fetch(endpoint+'/snapshot',{cache:'no-store'});
      if(response.status===404)return;
      if(!response.ok)throw Error();
      const result=await response.json();
      if(!valid(result.data))throw Error();
      if(edit!==version)return;
      const position=scrollY;data=result.data;localSave();edit++;meta.dirty=true;persist();render();scrollTo({top:position,behavior:'instant'});
      message.textContent='已恢复最近的快照';
    }catch{message.textContent='快照恢复失败，保留当前内容'}
    finally{busy=false;sync()}
  }
  initialRestore();
})();
