# 给自己的影集画笔迹

动画用 SVG 遮罩沿手绘中线逐笔显露网页文字。改影集名不会自动生成轨迹。缺少轨迹时，标题和题签可以分别淡入，网站仍可正常使用。

## 五分钟试画

1. 解压完整源码或笔迹工具包，保留目录结构。用桌面浏览器打开本机 scripts/ink-lab.html，点击例字「日」，拖动进度条看笔顺。点击例签 At Ease 对照英文连笔。
2. 换成自己的字，依次点击起笔和转折点，Shift + 点击另起一笔。画完先复制页面下方的键值，再切换文字。
3. 在 [title-ink.js](title-ink.js) 里找到 song（中文单字）或 autographs（英文整句），把键值放在对应对象的左花括号之后，已有同名键时改原值。栏目正体和斜体分别用 roman 和 italic。
4. 打开本机 scripts/ink-preview.html，直接输入新标题和题签，点「重播」。中文和题签分别显示「笔迹」即已匹配。每次修改 JS 后刷新再测。下拉菜单的 16 组样例独立于后台，试映不会修改影集。
5. 使用独立工具包时，把改好的 title-ink.js 和补过字的字体文件同步回自己的项目。重启 npm run dev，在影集详情页复验。只用工具包无需启动服务。

## 1. 哪些元素会写出来

- [app.js](app.js) 的 `title(album)` 把 `name` 放进 `.title`，`caption` 放进 `.signature`。本地服务以 `/api/catalog` 为准，文件开头的六本只供初始数据与离线示范用。在页面控制台执行 `console.table((await (await fetch('/api/catalog')).json()).albums.map(({slug,name,caption})=>({slug,name,caption})))` 可核对公开题名。
- [title-ink.js](title-ink.js) 的 `mount(root)` 处理首页 `.front h1`、首页后两栏 `.chapter-caption h2`、栏目 `.section-head h1` 和详情页 `.identity .title`、`.identity .signature`。首页后两栏进入视口才播放。摄影列表 `.editorial` 有自己的 hover，不会自动播笔迹。测试时必须进入某本影集。
- 中文字典 `song` 按单字复用。`traceLetters` 跳过空白，任一非空字符缺失会让该元素整行淡入。简繁、异体字和标点分别建键。当前循环按 UTF-16 码元索引，遇到扩展区代理对要另行适配 Range 起止位置。
- 题签字典 `autographs` 使用整个 `el.textContent` 精确匹配，区分大小写、空格及标点。中文和题签独立降级。栏目大字的正体与斜体分别查 `roman` 和 `italic`，由每段文字的计算样式决定。不要拿这两套路径拼手写题签。

## 2. 试映样例

试映页包含《昼陽眠》《閒》等 16 组示范。可先切换到《津时》看三点水和英文大写 T 的横画，再对比「时」和「時」的不同路径。

## 3. 先锁定字形

[style.css](style.css) 的 Song 对应 `assets/fonts/notoserifsc.woff2`（Noto Serif SC 子集，wght 450），Ink 对应 `mrssaintdelafield.woff2`（Mrs Saint Delafield），栏目 Display 用 `roman.woff2` 和 `italic.woff2`。检查 Chrome 开发者工具中 Computed → Rendered Fonts，确认实际绘制的字体。只看 font-family 声明或 document.fonts.ready 会漏掉系统回退。**有字形和有笔迹是两件事**。

以后遇到新字，准备原版 Noto Serif SC 可变 TTF。可在独立 Python 环境安装 fonttools、brotli。先用 [extend-song.py](scripts/extend-song.py) 试算，确认无原字变化后再写入。保留字体授权文件，完整 TTF 无需部署。

```powershell
python -m pip install fonttools brotli
python scripts/extend-song.py "你本机的原版字体.ttf" "新增影集标题"
python scripts/extend-song.py "你本机的原版字体.ttf" "新增影集标题" --write
```

脚本会合并旧字符集，遇到缺字或旧轮廓变化就停止。英文出现新符号时另查 Ink 覆盖范围。字形或字体更换后须重测整句连笔位置。

## 4. 画笔走的是中线

保留真实 HTML 文字。临时 SVG mask 以白色圆头笔刷依次扫过字形，黑白主题都由原字颜色决定。笔刷超出字体轮廓的地方不会显色，却可能带出附近还没轮到的笔画。

1. 双击打开 [scripts/ink-lab.html](scripts/ink-lab.html)。先选例字「日」或例签 At Ease，再换成待画字。中文一次输入一个字，题签输入整句。切换前复制下方生成的键值，工具不会自动保存。
2. 灰色为目标，红线为轨迹，黑色为已揭示的笔画。格宽 10 单位，原点是文字起笔侧的基线交点。横坐标向右增加，纵坐标**向上**增加，1 em = 100 单位。移入画布查看坐标。截图以 CSS 像素测量时，`x = (指针横坐标 - 起点横坐标) × 100 / 字号`，`y = (基线纵坐标 - 指针纵坐标) × 100 / 字号`。设备像素截图先除以 DPR 和截图缩放系数。
3. 点击起笔和折点，Shift + 点击另起一笔。文本框里手调曲线。用绝对命令 `M x y` 落笔、`L x y` 直线、`H x` 横、`V y` 竖、`Q cx cy x y` 二次曲线、`C c1x c1y c2x c2y x y` 三次曲线。每次提笔必须写成一个普通空格加大写 M，现有代码按 `/ (?=M)/` 拆笔。不要把整段轮廓闭合，也不要用紧连的 M 或换行替代分隔。
4. 拖进度或慢放，单看每一笔的头尾，关闭底字与中线检查可见结果。100% 仍为灰色的地方尚未覆盖。校样台省去了收尾补白，按路径长度近似慢放，真实缓动和排版在详情页核验。
5. 将下方键值贴入相应对象。在末项后追加时给原末项补逗号。查重后再保存，重复的对象键会覆盖前一条。画错优先修改局部中线，避免为一笔改全站笔宽。

### 中文示例

```js
// 已存在于 song，仅作读图示范
日: 'M23 77V-6 M23 73H77V-6 M23 38H77 M23 3H77',
```

左竖从 (23,77) 到 (23,-6)，横折一笔先向右再向下，随后写中横和底横。「点」要给极短线段，单个 M 没有长度。宋体有三角衬线，横画可略过端点，竖钩沿钩弯回。密集部件逐帧看下一横是否提前露出。不要把整字拆成四块矩形擦除。字盒通常横向 0 至 100、纵向约 -8 至 84，实际以底字为准。

浏览器用 Range 逐字取矩形，用 Canvas 的 fontBoundingBoxAscent 推算基线。绘制时 `translate(x,y) scale(size/100,-size/100)` 已经处理了上下翻转、响应式字号和字间距。不要再次翻转或在路径里加入全行起点。居中点 `'·'` 也按该字符自己的字盒坐标描。

### 英文题签示例

先在源文件看 `autographs['At Ease']`，在校样台点「例签」。大写 A 的摆笔会伸到负 x，后一个词从实际排版位置起笔。用连续的 Q、C 串起有连接的字母，大写花体、独立横线、i 上的点和第二个词可以另起一笔。空格占宽但不画墨迹。拖动检查环形交叉、下伸笔和尾部回锋。题签横坐标允许超过 100，整句不可强行压到一个字格。

详情页题签的局部起点是左内边距和 `offsetHeight / 2 + .144 × fontSize`。CSS 负责 -6° 旋转。按未旋转字形描，保持 padding 和 margin。整句位置确实偏移时再检查 `[data-album="具体slug"]` 的 `--ink-offset`，它只调排版间距，不能修复遮罩内部错位。校样台与实际页存在基线取整和字体渲染差异。

## 5. 动画时序和诊断

|对象|笔刷宽度（百分之一 em）|默认延后|单字或整句时间|名义总时长|
|---|---:|---:|---:|---:|
|详情中文|13|190 ms|470 ms / 字|780 ms|
|详情英文|11|600 ms|1020 ms / 句|1020 ms|
|栏目正斜体|17|95 ms，首页 .front 为 245 ms|370 ms / 字|1320 ms|

上表为未单独设定节奏时的默认值。title-ink.js 中的 scores 以中文标题为键，每项依次指定各字时长数组、题签开始时间、题签时长和速度曲线参数。相邻中文字重叠 65 ms。例如 [425,305,200,370] 的书写时长为 1105 ms。

未设定节奏时，字间启动差为 `(总时长 - 单字时间) / max(1, 字数 - 1)`。单字中文实际写 470 ms。笔画按 `max(20, getTotalLength())` 占比分时。路径 `pathLength=1`、dasharray 为 `1.1 2`，dashoffset 从 1.1 推至 0。总时长结束前 55 ms 开始用 140 ms 白矩形补齐极细衬线，随后删除 mask 和临时 SVG。若最后突然蹦出一大块，说明中线未覆盖，需看补白前的帧。

- 整行淡入约 380 ms，先查字典漏项、空格、大小写、字形度量和元素宽度。只有部分字静止则检查笔长、分隔符和 SVG 命令。
- 直接显示静态字时，检查系统减少动态效果、浏览器 mask-image 和 Web Animations 支持、字体等待 1400 ms 超时，以及测试中途有没有改变窗口宽度。切页和宽度变化会清理旧动画，移动端仅高度变化不会。
- 检查真实动效可在详情页字体加载完成后于控制台运行下段。它只重播当前页，无需改业务源码。通过改变 t 查看不同时间点，测试后刷新页面恢复正常播放。

```js
await document.fonts.ready
titleInk.mount(document.querySelector('main'))
await new Promise(resolve => requestAnimationFrame(resolve))
const inkAnimations = document.getAnimations().filter(a =>
  a.effect?.target?.closest?.('mask[id^="title-pen-"]'))
const seekInk = t => inkAnimations.forEach(a => { a.pause(); a.currentTime = t })
seekInk(400)
```

中文重点看 220、400、640、815 ms，英文看 580、900、1200、1430 ms。先查两个元素的 style.maskImage 都含 title-pen，再做慢放。若中文已播放完毕，先重新执行整段。普通播放约 3 秒后检查本页不留临时 mask，文字仍可选中。

## 6. 在网站上检查

运行 node --check title-ink.js 检查语法。启动本地服务后打开 [昼陽眠](http://127.0.0.1:8796/#photography/daydream) 或自己的影集。分别用手机宽度、桌面宽度、深浅主题和减少动态效果检查。关注笔画交叉处、英文尾部、切换影集后的残留遮罩。确认后重新导出静态站。
