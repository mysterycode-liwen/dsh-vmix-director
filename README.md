# DSH vMix 导播插件

一个带左侧栏入口的 [DeepSeek Harness](https://github.com/dlang/tools) 导播插件，参考 vMix 软件设计。在 DSH 侧边栏打开「导播台」面板，即可进行多输入源切换、转场、叠加、画面变换，并把节目画面输出到扩展屏。

## 功能

- **节目 / 预览总线**：vMix 风格的 PGM / PVW 双总线，支持 CUT（硬切）与 AUTO（自动转场）。
- **5 种转场动画**：淡入（fade）、溶解（dissolve）、擦除（wipe）、缩放（zoom）、滑动（slide）。
- **多输入源**：摄像机 / 图片 / 视频 / 字幕（TITLE）等类型，可增删、改名、设置颜色。
- **叠加通道**：4 路 vMix 风格叠加通道，Sources 可发送到任意通道，每路独立上屏 / 下屏与进出动画。
- **画面变换与裁剪**：每源独立的缩放、X / Y 位移、透明度，以及四边裁剪。
- **音频混音**：音量、静音、独奏；输出窗口音量 / 静音跟随节目混音台。
- **本地媒体导入**：支持拖入文件；原路径方式直接引用本地文件（不复制），失败时回退流式上传；支持 Range 断点播放。
- **扩展屏输出**：调用 Edge 应用模式（kiosk），自动定位到第二块显示器全屏播放节目画面。
- **配置持久化**：布局与源设置保存到磁盘（localStorage + Host 双写），支持导出 / 导入 JSON。
- **播放控制**：预览与节目播放控制栏（播放 / 暂停 / 停止 / 重播 / 进度 / 循环 / 清除），每源可单独设置「切换后自动播放 / 从头重播」。
- **快捷键与帮助**：顶栏帮助弹窗说明操作方式。

## 安装

在 DSH 中通过插件管理器安装本 Bundle：

```bash
# 从 npm 安装（推荐；请务必使用 1.0.1 及以上版本，1.0.0 存在启动问题）
plugin_manager install_bundle dsh-vmix-director@1.0.1

# 以源码目录方式安装（开发 / 本地）
plugin_manager install_bundle <本目录路径>
```

Bundle 包名 `dsh-vmix-director`，行 id `vmix-director`。安装后按界面刷新即可在左侧栏看到「导播台」入口。

## 结构

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host 端：本地 HTTP 服务（127.0.0.1:18760）、状态管理、SSE 推送、媒体文件服务、扩展屏输出窗口、输出页 HTML |
| `client.js` | 面板端：侧边栏 UI（Preact/Cordis）、导播交互、状态推送、配置持久化 |
| `cordis.patch.yml` | DSH Bundle 注册（侧边栏 panellist + main slot） |
| `locale/zh.json` / `locale/en.json` | 中英文文案 |
| `icon.svg` | 侧边栏图标 |

## 输出窗口

点击面板中的「输出到扩展屏」，Host 会用 Edge 应用模式启动一个 kiosk 窗口，自动放到第二块显示器（默认全屏）。若只有一块显示器，则回退到主屏。输出窗口右下角「全屏」按钮可切换全屏。

> 输出窗口依赖本机已安装 Microsoft Edge。

## 许可

MIT
