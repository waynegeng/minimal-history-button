<h1 align="center">Minimal History Button</h1>

<p align="center">
  <img src="extension/icons/icon128.png" width="96" height="96" alt="Minimal History Button 图标">
</p>

<p align="center">
  一个极简的 Manifest V3 浏览器扩展：在弹窗里查看浏览历史 —— 按天分栏、实时搜索、
  一键复制，工具栏图标直接使用浏览器自带的历史记录图标，并跟随浅色/深色模式自动切换。
</p>

<p align="center">
  <a href="./README.md">English</a> · <b>简体中文</b>
</p>

<p align="center">
  <img src="docs/screenshot-light-zh.png" width="49%" alt="浅色模式下的弹窗">
  <img src="docs/screenshot-dark-zh.png" width="49%" alt="深色模式下的弹窗">
</p>

## 功能

- **按天分栏** —— 历史记录按 `今天` / `昨天` / 本地化日期分区显示，滚动时分区标题吸顶。
- **实时搜索** —— 输入即筛选，同时匹配标题与网址，并保留结果的分栏结构。
- **单行清爽布局** —— 网站图标与网页标题同一行，不显示原始网址，列表更易读。
- **一键复制** —— 鼠标悬停行时出现「复制标题 / 复制网址」按钮，复制后显示对勾反馈。
- **打开浏览器自带的历史记录页面** —— Brave 下用 `brave://history/`，其他浏览器用
  `chrome://history/`，失败时自动回退。
- **跟随主题的工具栏图标** —— 使用浏览器自带的历史记录图标，分别打包浅色与深色两套，
  切换浏览器主题时自动替换。
- **多语言** —— 简体中文、English、日本語；日期与时间用浏览器界面语言格式化
  （`Intl.DateTimeFormat`）。
- **浅色 / 深色弹窗** —— 自动跟随系统或浏览器的配色方案。
- **打开即用** —— 先渲染最近 20 条，随后在后台静默加载最近 30 天内最多 1000 条。
- **键盘习惯** —— 点击在当前标签页打开，<kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+点击在新标签页打开。

## 安装

### 从源码加载（开发者模式）

```bash
git clone https://github.com/waynegeng/minimal-history-button.git
```

1. 打开 `chrome://extensions`（Chrome/Edge）或 `brave://extensions`（Brave）。
2. 打开右上角的**开发者模式**。
3. 点击**加载已解压的扩展程序**，选择 `extension/` 目录。

### 打包发布

```bash
make zip        # 生成 minimal-history-button.zip
```

## 使用说明

| 操作 | 效果 |
| --- | --- |
| 在搜索框输入 | 按标题与网址筛选历史记录 |
| 点击某一行 | 在当前标签页打开该页面 |
| <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+点击某一行 | 在新标签页打开该页面 |
| 鼠标悬停在某一行 | 显示「复制标题」「复制网址」按钮 |
| 右下角「查看全部历史记录」 | 打开浏览器自带的历史记录页面 |

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `history` | 读取浏览历史，用于展示与搜索 |
| `favicon` | 从浏览器本地图标库（`/_favicon/`）读取网站图标，不向第三方发起请求 |
| `offscreen` | 用一个隐藏文档监听 `prefers-color-scheme`（Service Worker 无法读取媒体查询），从而实现工具栏图标跟随深色模式 |

## 隐私

- 浏览历史只在本机读取并渲染在弹窗内，不会上传；没有统计上报，也没有远程加载的代码。
- 网站图标优先取自浏览器本地图标库；仅当本地没有该图标时，才会回退到 Google 的图标服务，
  最后再回退到内置图标 —— 这是唯一的可能外部请求。

## 目录结构

```
minimal-history-button/
├── extension/                  # 在浏览器中加载这个目录
│   ├── manifest.json           # Manifest V3
│   ├── popup.html              # 弹窗界面（内联 CSS，浅色/深色）
│   ├── popup.js                # 历史加载、按天分栏、搜索、复制
│   ├── background.js           # 根据浏览器主题切换工具栏图标
│   ├── offscreen.html          # 用于 prefers-color-scheme 查询的隐藏文档
│   ├── offscreen.js
│   ├── icons/                  # 浏览器历史记录图标（浅色 + 深色）
│   └── _locales/               # en、ja、zh_CN
├── docs/                       # README 使用的截图
├── design/                     # 原始设计素材
├── Makefile                    # make zip / make clean
└── LICENSE                     # MIT
```

## 实现要点

- **弹窗逻辑**（`popup.js`）—— 先请求 20 条保证秒开，再在后台加载最近 30 天内最多 1000 条；
  按时间倒序、以自然日分区渲染；搜索在内存列表中筛选后按同样的分区重绘。
- **网站图标** —— 走 Manifest V3 的 favicon 接口
  （`chrome.runtime.getURL('/_favicon/?pageUrl=…&size=32')`），读取浏览器本地图标库。
- **跟随主题的图标**（`background.js` + `offscreen.js`）—— 隐藏文档监听
  `prefers-color-scheme` 变化并上报，Service Worker 用 `chrome.action.setIcon()`
  应用对应的一套图标；manifest 的 `default_icon` 是浅色版，用于 Worker 首次上报之前。
- **图标来源** —— 取浏览器自己为 `chrome://history/` 提供的图标，导出 16/32/48/128 四种尺寸，
  并为深色工具栏重新上色。
- **国际化** —— 使用 `chrome.i18n` 与 `_locales/{en,ja,zh_CN}`；连扩展名称与描述都来自语言包，
  完全跟随浏览器语言。

## 开发

### 新增语言

1. 新建 `extension/_locales/<语言代码>/`（例如 `fr/`）。
2. 复制 `en/messages.json`。
3. 翻译 `message` 字段（保留键名与 `$COUNT$` 占位符）。
4. 重新加载扩展即可，语言自动跟随浏览器设置。

### 重新生成图标

浅色图标就是浏览器自带的历史记录图标，深色图标是同一图形的重新上色版本。重新生成深色版：

```bash
magick extension/icons/icon48.png -fill "#E8EAED" -colorize 100 extension/icons/icon48-dark.png
```

## 兼容性

- 已在 Windows 上的 **Brave 1.96（Chromium 154）** 通过 DevTools 协议做无头验证：
  `zh-CN` 语言解析、按天分栏、本地图标读取、`brave://history/` 跳转，
  以及主题变化触发的 `chrome.action.setIcon()` 切换。
- 任何支持 Manifest V3 且提供 `favicon` / `offscreen` 接口的近期 Chromium 内核浏览器
  （Chrome、Brave、Edge、Opera）均可使用；若浏览器不支持 offscreen 接口，弹窗功能不受影响，
  工具栏图标会保持默认的一套。

## 许可证

[MIT](LICENSE) © 2026 waynegeng
