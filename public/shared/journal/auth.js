(()=>{
  const api=new URL('api/',document.baseURI);
  let expires=0, pending=null, checked=false;
  const dialog=document.createElement('dialog');dialog.className='auth-dialog';dialog.setAttribute('aria-labelledby','auth-title');
  dialog.innerHTML='<div class="auth-lock" aria-hidden="true">⌁</div><h2 id="auth-title">输入密码</h2><div class="auth-dots" aria-hidden="true">'+ '<i></i>'.repeat(6) +'</div><div class="auth-error" role="status"></div><div class="auth-pad"></div><button type="button" class="auth-cancel">取消</button>';
  const pad=dialog.querySelector('.auth-pad'),dots=[...dialog.querySelectorAll('i')],error=dialog.querySelector('.auth-error');
  let value='',resolvePending,submitting=false,closing=false,frameLayer,wrongAttempts=0;
  function raiseFrame(){try{const frame=window.frameElement;if(frame){frameLayer=frame.style.zIndex;frame.style.zIndex='40'}}catch{}}
  function restoreFrame(){try{if(window.frameElement)window.frameElement.style.zIndex=frameLayer||''}catch{}}
  function update(){dots.forEach((dot,i)=>dot.classList.toggle('filled',i<value.length))}
  async function digit(n){
    if(submitting||value.length>=6)return;
    value+=n;error.textContent='';error.classList.remove('auth-error-large');update();
    if(value.length<6)return;
    submitting=true;
    try{
      const response=await fetch(new URL('login',api),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:value})});
      const result=await response.json();
      if(response.ok){expires=result.expires;finish(true);return}
      if(response.status===401){wrongAttempts++;dialog.classList.remove('auth-wrong');void dialog.offsetWidth;dialog.classList.add('auth-wrong')}
      const thirdWrong=response.status===401&&wrongAttempts>=3;
      error.classList.toggle('auth-error-large',thirdWrong);
      error.textContent=thirdWrong?'你到底是谁？':response.status===429?'尝试次数过多，请稍后再试':response.status===503?'请先在服务器配置六位数字密码':'门锁';
    }catch{error.textContent='无法连接服务器，请联网后重试'}
    value='';update();submitting=false;
  }
  for(const label of ['1','2','3','4','5','6','7','8','9','','0','⌫']){
    if(!label){pad.append(document.createElement('span'));continue}
    const button=document.createElement('button');button.type='button';button.textContent=label;button.setAttribute('aria-label',label==='⌫'?'删除一位':label);
    button.onclick=()=>{if(label==='⌫'){value=value.slice(0,-1);update()}else digit(label)};pad.append(button);
  }
  function finish(ok){
    if(!dialog.open||closing)return;closing=true;dialog.classList.add('is-closing');
    const close=()=>{dialog.close();restoreFrame();dialog.classList.remove('is-closing');closing=false;const resolve=resolvePending;resolvePending=null;pending=null;submitting=false;resolve?.(ok);if(ok)window.dispatchEvent(new Event('journal-authenticated'))};
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)close();else setTimeout(close,200);
  }
  dialog.querySelector('.auth-cancel').onclick=()=>finish(false);
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
  dialog.addEventListener('keydown',e=>{
    if(!/^\d$/.test(e.key)&&e.key!=='Backspace')return;
    e.preventDefault();const label=e.key==='Backspace'?'⌫':e.key;const button=[...pad.querySelectorAll('button')].find(b=>b.textContent===label);
    if(button){button.classList.add('is-pressed');setTimeout(()=>button.classList.remove('is-pressed'),160)}
    if(e.key==='Backspace'){value=value.slice(0,-1);update()}else digit(e.key);
  });
  dialog.addEventListener('animationend',event=>{if(event.animationName==='auth-shake')dialog.classList.remove('auth-wrong')});
  document.body.append(dialog);
  async function status(){
    try{const response=await fetch(new URL('auth-status',api),{cache:'no-store'});if(!response.ok)throw Error();const data=await response.json();expires=data.expires||0;checked=true;return data}catch{return null}
  }
  async function requireAuth(){
    if(expires>Date.now())return true;
    const state=await status();if(expires>Date.now())return true;
    if(pending)return pending;
    value='';wrongAttempts=0;error.classList.remove('auth-error-large','auth-wrong');update();error.textContent=state&&!state.configured?'请先在服务器配置六位数字密码':state?'':'无法连接服务器，请联网后重试';
    pending=new Promise(resolve=>{resolvePending=resolve});raiseFrame();dialog.showModal();return pending;
  }
  window.journalAuth={require:requireAuth,valid:()=>expires>Date.now(),status};
  // Intercept before the journal's click, focus and drag handlers can mutate data.
  document.addEventListener('pointerdown',e=>{
    const field=e.target.closest('.title,.item-details');if(!field||expires>Date.now()||e.pointerType==='touch')return;
    e.preventDefault();e.stopImmediatePropagation();requireAuth().then(ok=>{if(ok&&field.isConnected)field.focus()});
  },true);
  document.addEventListener('focusin',e=>{
    const field=e.target.closest('.title,.item-details');if(!field||expires>Date.now())return;
    field.blur();requireAuth().then(ok=>{if(ok&&field.isConnected)field.focus()});
  },true);
  document.addEventListener('beforeinput',e=>{
    const field=e.target.closest('.title,.item-details');if(!field||expires>Date.now())return;
    e.preventDefault();field.blur();requireAuth().then(ok=>{if(ok&&field.isConnected)field.focus()});
  },true);
  document.addEventListener('submit',e=>{
    if(!e.target.matches('.amap-editor')||expires>Date.now())return;
    e.preventDefault();e.stopImmediatePropagation();requireAuth().then(ok=>{if(ok&&e.target.isConnected)e.target.requestSubmit()});
  },true);
  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-add],.check,.calendar-trigger,.actions button:not(.details-toggle):not(.map-toggle),.amap-editor button[type=submit],.calendar-grid button,.calendar-footer button:first-child,.sync-bar button');
    if(!target||expires>Date.now())return;
    e.preventDefault();e.stopImmediatePropagation();requireAuth().then(ok=>{if(ok&&target.isConnected)target.click()});
  },true);
  status().then(()=>{if(expires>Date.now())window.dispatchEvent(new Event('journal-authenticated'))});
})();
