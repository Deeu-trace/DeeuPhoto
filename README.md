# DeeuPhoto

一个可以在自己电脑上管理、导出为静态网页的摄影作品集。用精选轮播展示近期作品，按影集浏览照片，也可以在地图上串起拍摄足迹。另有平面设计、年度回顾、视频和器材页面。

## 在线示例网站

**[https://photo.deeu.cc/](https://photo.deeu.cc/)**

[![DeeuPhoto 首页 · 点击访问在线示例](homepage.png)](https://photo.deeu.cc/)

打开网站，进入「摄影」并点开任意影集，即可体验中文标题与英文题签的书写动画。线上展示的是 Deeu 的真实作品，下载版使用程序生成的示例图。

[下载源码 ZIP](https://github.com/Deeu-trace/DeeuPhoto/archive/refs/heads/main.zip) · [下载静态示例](https://github.com/Deeu-trace/DeeuPhoto/releases/latest/download/DeeuPhoto-demo.zip) · [反馈问题](https://github.com/Deeu-trace/DeeuPhoto/issues)

## 本地运行

安装 Node.js 24 和 npm。解压源码，在能看到 package.json 的文件夹里打开终端。也可以用 Git 获取源码。

~~~sh
git clone https://github.com/Deeu-trace/DeeuPhoto.git
cd DeeuPhoto
~~~

~~~sh
npm ci
npm run dev
~~~

等待终端显示 Ready，然后打开 [前台](http://127.0.0.1:8796/) 或 [本地后台](http://127.0.0.1:8796/admin/)。首次运行会生成 6 本影集、181 张示例图和 6 件示例设计。Wrangler 在本机模拟 D1 和 R2，无需云账号。结束时按 Ctrl+C。

**后台没有登录页，仅供本机使用。** 请保持默认回环地址，不要开启公网转发或把 dist 部署上网。上传的作品和编辑记录保存在 .wrangler 里，升级前请先停服并备份整个目录。源码 ZIP 不包含这些数据。

![摄影页截图，使用程序生成的示例风景](preview.jpg)

## 换成你的作品

1. 在后台新建影集，上传照片，选择要展示的照片，设置封面并发布。到前台确认后，再隐藏或删除示例影集。
2. 在「精选照片」里选择首页轮播图。进入「足迹」给城市关联影集，在「平面设计」和「年度总结」管理设计与视频。
3. 在 index.html 修改站名、描述、页头 SVG 和社交链接，在 app.js 修改页面标题与年度文字。opening.js 的开场动画会读取页头 SVG 的 #e 和 use，替换标志时请同步修改动画或移除对应 script。器材资料在 gear.js，城市资料在 cities.js 和 footprints.js。
4. 年度长图放在 assets/review/2025/，命名为 01.jpg 到 08.jpg。缺图时会生成示例。修改源码或长图后重启开发服务。

## 如何画标题笔迹

[笔迹绘制指南](INK.md) · [下载独立笔迹工具包](https://github.com/Deeu-trace/DeeuPhoto/releases/latest/download/DeeuPhoto-Ink-Kit.zip)

解压后双击打开 **scripts/ink-lab.html**，在字形上点击描出笔画中线，Shift + 点击另起一笔。把生成的键值复制到 title-ink.js，中文按单字存入 song，英文题签按整句存入 autographs。打开 **scripts/ink-preview.html**，输入自己的标题和题签，点击重播检查。缺少路径时对应文字会淡入。指南还包括字体补字、曲线调整、逐帧检查和常见问题。

## 导出与部署

保持开发服务运行，暂停编辑，在同一目录另开终端执行

~~~sh
npm run export
~~~

将生成的 **site 文件夹内的全部内容** 上传到静态托管服务的域名根目录，确保 /index.html 和 /data/catalog.json 可访问。本站使用根路径，部署到子目录需要调整路径。每次更新内容后重新导出并替换旧站文件，清除不再公开的旧资源。上一次导出会移到 .local 下。

只想试用前台？解压静态示例，在包含 index.html 的目录里运行以下命令，打开终端显示的地址。直接双击 HTML 会使浏览器无法加载作品目录。

~~~sh
npx --yes serve .
~~~

导出仅收录公开目录中的作品，不带后台、数据库或照片原始文件。公开的本地视频会按上传文件导出，注意托管商的大小限制。B 站视频保留外链或嵌入播放，静态版略去代理封面。年度长图始终公开。上线前请检查 site 内的文件、图片元数据和作品授权。

## 开发与测试

- npm run build 生成本地编辑站 dist 和初始化 SQL。npm test 运行 Miniflare 集成测试，覆盖上传、排序、可见性、并发修改、删除和视频分段读取等。请在开发服务停止时测试，测试会重建 dist。
- scripts/sample.mjs 绘制示例图。server/schema.sql 定义数据表，server/worker.js 提供本地接口，scripts/export.mjs 负责静态导出。
- 访问统计默认关闭。可选接入 Cloudflare 时，把 server/worker.js 和 admin/admin.js 中的 example.com 换成自己的域名，在本机 .dev.vars 设置 CF_ACCOUNT_ID 和 CF_ANALYTICS_TOKEN 后重启。请勿提交凭证。
- 提交问题时请附操作系统、Node 版本和复现步骤，移除日志中的凭证、联系方式和私人作品。

## 授权

项目代码和示例图生成器使用 [MIT 许可证](LICENSE)，修改和分发时请保留版权与许可声明。首页截图仅用于展示，截图中的摄影作品不在 MIT 授权范围内。仓库不提供原站的照片原片、设计作品或视频。制作个人网站时请换成自己的名称、标志和作品。

内附 Bodoni Moda、Mrs Saint Delafield、Noto Serif SC 字体子集，各自的 OFL 许可见 [assets/fonts](assets/fonts)。海岸线数据来自 [Natural Earth](https://www.naturalearthdata.com/) 公共领域数据。
