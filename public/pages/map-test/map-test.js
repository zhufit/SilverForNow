(() => {
  const dialog = document.querySelector('#map-dialog');
  const status = document.querySelector('#map-status');
  const container = document.querySelector('#map-container');
  let frame;
  let timer;
  document.querySelector('#environment').textContent = location.protocol === 'https:'
    ? '当前为 HTTPS。请在电脑，以及 iPhone、安卓的 Chrome 和微信中分别验证。'
    : '当前不是 HTTPS；可测试弹层，但最终兼容性请在上线后的 HTTPS 地址验证。';
  function loadMap() {
    clearTimeout(timer);
    status.textContent = '正在请求高德网页；若空白或提示拒绝连接，请记录为失败。';
    frame = document.createElement('iframe');
    frame.title = '高德完整网页：登录和收藏兼容性验证';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.amap.com/';
    frame.addEventListener('load', () => {
      clearTimeout(timer);
      status.textContent = '加载事件已结束，请手动检查地图、登录和收藏；空白或报错仍算失败。';
    });
    container.replaceChildren(frame);
    timer = setTimeout(() => {
      status.textContent = '已等待 20 秒。若仍无地图，请记录现象；可尝试重新加载。';
    }, 20000);
  }
  document.querySelector('#open-map').addEventListener('click', () => {
    dialog.showModal();
    document.body.classList.add('map-open');
    if (!frame) loadMap();
  });
  document.querySelector('#close-map').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.body.classList.remove('map-open');
    document.querySelector('#open-map').focus();
  });
  document.querySelector('#reload-map').addEventListener('click', loadMap);
})();
