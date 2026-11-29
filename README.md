# 人生三万天

无构建步骤的多页应用，导航和左右滑动顺序统一为 **首页 → 搬家 → 北京**。运行环境为 Node.js 22 或更新版本。

## 运行与检查

```sh
npm start
npm run check
npm test
```

本地地址：`http://127.0.0.1:3000/`、`/moving/`、`/beijing/`。Docker 部署继续使用 `/livenow/`、`/livenow/moving/`、`/livenow/beijing/`；省略末尾斜杠时自动跳转，旧的 `moving.html` 和 `beijing.html` 书签继续有效。

浏览器回归：安装开发依赖 `npm install` 后运行 `npm run test:browser`。Windows 默认使用已安装的 Edge，也可通过 `BROWSER_PATH` 指定浏览器；其他环境可先运行 `npx playwright install chromium`。覆盖导航顺序、双向滑动、History、直接进入章节、编辑与日期、旧记录、数据隔离、离线缓存及首页跨零点更新。

## 目录

```text
public/                         # 可对外提供的运行文件
  pages/
    home/                       # 首页：index.html、home.js、home.css、assets/
    moving/                     # 搬家：index.html、config.js、theme.css、assets/
    beijing/                    # 北京：index.html、config.js、theme.css、scenes.js、assets/
  shared/
    chapters.js                 # tab 顺序、名称、链接、导航色
    navigation.js               # 公共导航和当前页状态
    navigation.css
    tab-host.js                 # 常驻页面、滑动过渡、历史记录
    journal/                    # 公共事项、日期、排序、背景切换、同步及样式
    precache.js                 # 自动生成的离线资源清单
  sw.js                         # 离线缓存入口，保留根路径以兼容旧注册
server/index.cjs                # HTTP 路由、数据保存、可选访问密码
tests/                          # 服务端、交互逻辑和浏览器回归
scripts/                        # 语法检查、离线清单和搬家插画生成
design/home/                    # 猫咪封面源图、提示词及历史素材，不对外提供
docker/                         # Node 与 Nginx 镜像、Compose 配置
data/                           # 本地运行时数据，不提交；Docker 使用持久卷
```

每个 tab 的页面、配置、主题及图片放在自己的目录内。事项通用逻辑只依赖 `window.journalConfig`，北京与搬家的内容、存储键、同步地址和场景配置在各自的 `config.js` 中。首页的图片加载和日数计算独立位于 `pages/home/home.js`。

公共资源路径通过页面的应用根地址解析，因此切换 tab 后仍支持根路径和 `/livenow/` 部署前缀。服务端只提供 `public/` 中的静态文件，不暴露服务端代码、测试、设计源文件或数据目录。所有页面均通过规范访问地址进入。

## 页面与数据

北京事项支持保存高德地点分享链接：点击“高德地图”，在同一弹框中粘贴完整的 `amap.com` 或其子域名链接并保存；保存后点击“高德地图”在当前页面弹层展示对应地点，电脑居中、手机接近全屏。含地点 ID 或坐标的链接直接转换为官方嵌入地图；分享短链接由服务端解析跳转，无法识别时在弹层中提示更换地点详情链接。点击弹框右上角铅笔图标可修改链接，清空并保存可移除。链接随事项保存到本机并同步到服务器，不自动读取或同步高德收藏夹；展示地图无需高德账号登录。点击“路线”，电脑端会请求当前位置并在新窗口打开高德路线规划；手机端会尝试打开已安装的高德地图 App，以当前位置为起点。电脑端定位需要 HTTPS 和位置权限，且地点链接需包含坐标；部分内置浏览器可能限制唤起 App。

高德收藏独立验证页：本地 `/map-test/`，Docker 部署 `/livenow/map-test/`（无末尾斜杠会自动跳转）。该页不加入正式 tab，使用完整高德网站 iframe 验证账号和收藏，未宣称兼容性通过。上线后请以 HTTPS 在电脑、iPhone/安卓的 Chrome 与微信内置浏览器中按页面步骤测试；登录跳转后需手动返回并重新加载地图。全部环境可在弹层内查看真实收藏后，才接入北京 tab。地图请求直接发往高德，本站不代理登录或读取收藏。

- 首页：米白底、蓝灰猫与狸花白猫的扁平插画，标题为“人生三万天”。桌面与手机使用带内容指纹的透明 WebP，分别约 57 KB 和 30 KB。标题下显示日数和进度：以北京时间 2026年11月13日为第 9,765 天，按自然日递增，跨零点、重新打开及后台恢复时更新，进度条上限为 30,000 天。
- 搬家：2026年11月14日 - 2026年11月17日，左侧红花园事项、右侧紫樾润事项。雾蓝与冰青居家背景，搭配暖阳及斜照光束，无下雪效果。事项背景依次为打包、门口、新居和午后阳光。
- 北京：保留原封面、冬日背景和下雪效果，以及美食与景点事项。

两个事项页共用新增、编辑、详情、日期、完成标记、长按拖动排序及同步能力。页面在同源 iframe 中常驻，切换保留滚动、编辑和展开状态；输入、日期弹层及排序期间不会误触滑动切页。

| 页面 | 本地存储 / 同步状态 | API | 服务端文件 |
| --- | --- | --- | --- |
| 搬家 | `moving-journal-v1` / `moving-sync-v1` | `/api/moving-journal` | `moving-journal.json` |
| 北京 | `beijing-journal-v1` / `beijing-sync-v1` | `/api/journal` | `journal.json` |

接口支持 `/livenow` 前缀，旧章节路径下的 API 也继续可用。存储键、文件名及数据结构不变，已有数据无需迁移。设置 `DATA_DIR` 可指定数据目录，`HOST` 和 `PORT` 可指定监听地址，在项目根目录的 `.env` 中设置 `APP_PASSWORD=六位数字`，才能新增、删除、修改和同步；本地 `npm start` 会自动读取该文件，系统环境变量优先；通过验证的浏览器在三天内无需再次输入密码。Docker Compose 从 `docker/.env` 将密码传入容器。查看内容无需密码；未配置密码或无法连接服务器时不能进行上述操作。Docker 中继续将持久卷挂载到 `/app/data`。

## 修改页面与新增 tab

1. 在 `public/pages/<id>/` 放入页面、配置、主题和资源；复用 `public/shared` 的导航与事项模块。
2. 在 `public/shared/chapters.js` 中添加配置，数组顺序即导航及滑动顺序。
3. 在 `server/index.cjs` 注册规范页面路由；需要事项同步时使用独立存储键、API 和服务端文件。
4. 运行 `npm run cache` 更新离线资源清单，并递增 `public/sw.js` 的缓存版本。
5. 运行语法检查与回归测试。Docker 自动复制 `public/` 和 `server/`，无需逐个维护新增资源文件名。

修改搬家矢量插画后可运行 `npm run assets:moving`，生成桌面与手机插画：`cover*.svg` 为独立的打包启程封面，`room*.svg` 从该页配置生成首张房间背景。新增图片后运行 `npm run cache` 并更新 Service Worker 缓存版本。修改首页图片时使用新的内容指纹文件名，同时更新首页引用和离线清单；生成提示词见 `design/home/home-cats.prompt.md`。

### 在其他章节使用地图

地图弹框组件位于 `public/shared/map/`，与事项数据存储解耦。页面先引入 `shared/map/amap-dialog.css`，再依次引入 `shared/map/amap-link.js` 和 `shared/map/amap-dialog.js`。直接调用：

```js
AmapDialog.open({
  title: '地点名称',
  url: savedUrl, // 可为空
  opener: button, // 关闭后恢复焦点
  onSave(url) { /* 保存规范化链接；空字符串表示移除 */ }
});
```

如果新章节复用事项模块，在章节配置中设置 `amapLinks: true` 并引入上述资源即可；事项模块负责保存 `amapUrl`。短链接解析仍依赖同源 `api/amap-resolve` 服务。

### Docker 部署

1. 将 `docker/.env.example` 复制为 `docker/.env`，设置 `APP_PASSWORD` 为六位数字；按需修改 `NGINX_PORT`。该文件包含密码，不要提交或公开。
2. 在项目根目录执行 `docker compose --env-file docker/.env -f docker/compose.yaml up -d --build`。访问 `http://服务器地址/livenow/`（使用非 80 端口时带上端口）。
3. 修改 `docker/.env` 后重新执行上述命令，以重建读取新配置的容器。持久卷 `journal-data` 保留事项数据；避免执行 `docker compose down -v`。

可用 `curl http://服务器地址/livenow/api/auth-status` 检查返回的 `configured` 是否为 `true`，再用设置的密码验证编辑功能。Compose 的 `env_file` 相对于 `docker/compose.yaml` 定位，显式的 `--env-file` 同时保证端口变量使用 `docker/.env`，无论从哪个目录执行。

北京篇和搬家篇的同步栏提供“冻结”和“恢复”：冻结会将当前内容保存为该篇最近一份服务器快照，再次冻结会覆盖它；恢复会以快照替换当前内容并同步。进入篇章时会自动恢复一次最近的快照，无需登录；手动冻结和恢复需要登录且连接服务器，各篇快照互相独立。
