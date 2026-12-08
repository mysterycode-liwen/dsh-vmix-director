window.__ModuleLoader__.load({
  id: 'dsh-vmix-director',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback } = React;
    const NS = 'dsh-vmix-director';
    const PANEL = 'vmix-director';
    let t = (key) => key;

    const zh = {
      label: '导播台', title: '模拟切换台',
      program: '节目', preview: '预览', cut: '切换', auto: '过渡',
      duration: '转场时长',
      input: '输入', playing: '播放中', stopped: '已停止', durationUnit: '秒',
      noInputs: 'No inputs configured.',
      hint: '点击输入源切换预览，用「切换/过渡」把预览送上节目。', reset: '重置',
      output: '输出到扩展屏', closeOutput: '关闭输出', fullscreen: '全屏输出',
      outputOn: '已输出', outputOff: '输出关闭',
      outputHint: '点击「输出到扩展屏」，Host 会用 Edge 应用模式把独立节目窗口自动放到扩展屏；点击窗口右下角「全屏」即可作为导播监视器。',
      fullscreenHint: '输出窗口会自动落在扩展屏；点击窗口右下角「全屏」即可铺满该屏。',
      outputTag: '节目输出',
      outputInfo: '已在扩展屏打开独立输出窗口；点击窗口右下角「全屏」即可作为导播监视器。',
      outputInfoPrimary: '未检测到扩展屏，输出窗口已放在主屏；点击窗口右下角「全屏」即可作为导播监视器。',
      hostUnreachable: '无法连接本地输出服务，请稍后重试。',
      outputOpenError: '打开失败，请检查浏览器是否可用（输出到扩展屏依赖 Chromium 系浏览器）。',
      outputOpenErrorDetail: '打开失败：{err}。若自动检测不到浏览器，可在 Host 环境设置 DSH_VMIX_BROWSER 指向浏览器可执行文件后重试。',
      rendererNeedInstall: '未检测到可用浏览器（常见于 deepin/UOS 等系统）。可一键安装专用画面引擎（约 200MB），安装后输出窗口不再依赖系统浏览器。',
      rendererInstall: '安装专用画面引擎', rendererCancel: '取消安装', rendererRetry: '重试打开输出',
      rendererStarting: '正在启动下载…', rendererDownloading: '正在下载引擎…', rendererExtracting: '正在解压安装…',
      rendererReady: '引擎已就绪，正在打开输出…', rendererInstallFailed: '引擎安装失败：{err}',
      rendererProgress: '已下载 {pct}%（{mb} MB）', rendererUnsupported: '当前系统/架构暂不支持专用引擎。',
      waylandWarn: '检测到 Wayland 会话：未能把窗口定位到扩展屏。请改用 X11 会话登录（或在设置中关闭 Wayland）后重试。',
      secondaryManualWarn: '已走 Xwayland，但未能自动获取扩展屏位置：窗口可能留在主屏。请设置环境变量 DSH_VMIX_TARGET_GEO=x,y,w,h 指定副屏坐标后重试。',
      durationDown: '缩短转场时长', durationUp: '延长转场时长', closedText: '输出已关闭',
      // 新增：转场效果
      transition: '转场效果', transFade: '淡入淡出', transWipe: '划入',
      transZoom: '缩放', transSlide: '滑动', transDissolve: '溶解',
      // 新增：输入源管理
      addInput: '添加输入源', edit: '改名', remove: '删除',
      moveUp: '上移', moveDown: '下移', save: '保存', cancel: '取消',
      // 新增：混音台
      mixer: '音频混音台', volume: '音量', mute: '静音', solo: '独奏',
      masterVolume: '主音量', masterMute: '主静音', afv: '音频跟随视频', vu: '电平', db: '分贝', muteAll: '全部静音', clearSolo: '清除 Solo',
      // 字幕源文字
      overlayTitle: '标题文字', overlaySubtitle: '副标题文字',
      livePreview: '实时预览', playback: '播放设置',
      titleStyle: '标题样式', titleFontFamily: '字体', titleFontSize: '字号', titleColor: '标题颜色', titleStroke: '描边宽度', titleStrokeColor: '描边颜色', titleBg: '背景颜色', titleBgOpacity: '背景不透明度', titleBold: '粗体', titleAlign: '对齐', titleLineHeight: '行距', titlePreview: '预览文字', titleStyleHint: '背景为整框共享；颜色为 CSS 值（如 #fff、rgba(0,0,0,.6)）。', subStyle: '副标题样式', subStyleHint: '留空则继承标题的对应样式；背景色与标题共享。', subFontFamily: '字体', subFontSize: '字号', subColor: '副标题颜色', subStroke: '描边宽度', subStrokeColor: '描边颜色', subBold: '粗体', subAlign: '对齐', subLineHeight: '行距',
      // 新增：快捷键
      shortcuts: '快捷键', shortcutHint: '空格=切换 · 回车=过渡 · 1-9=选预览',
      // 新增：媒体（图片/视频）
      media: '媒体', addMedia: '添加图片/视频', uploadMedia: '导入文件',
      uploadFail: '导入失败，请重试。', unsupportedFormat: '不支持该文件格式，请导入图片或常见视频文件。', noMedia: '该输入源暂无媒体。',
      mediaImage: '图片', mediaVideo: '视频', mediaNone: '无媒体',
      play: '播放', pause: '暂停', loop: '循环', clearMedia: '清除媒体',
      slideShow: '图片轮播', slideInterval: '轮播间隔（秒）', slideStart: '开始轮播', slideStop: '停止轮播',
      mediaLoading: '导入中…', selectMedia: '选择本地图片或视频文件',
      programTransport: '节目播放控制', noPgmVideo: '节目源暂无视频，点 📁 导入', stop: '停止', seek: '播放进度', replay: '重播',
      previewTransport: '预览播放控制', noPvVideo: '预览源暂无视频，点 📁 导入',
      settings: '源设置', autoPlay: '切换后自动播放', autoReplay: '切换后从头重播', settingsHint: '仅对该源生效',
      // 新增：字幕输入源
      addTitle: '添加字幕源', titleSource: '字幕', titleHint: '点字幕源卡片下方的通道按钮（1-4）即可把字幕投到该通道上屏。',
      // 配置保存 / 导入导出
      config: '配置', exportConfig: '导出配置', importConfig: '导入配置',
      configSaved: '配置已导出为文件', configLoaded: '配置已导入', configInvalid: '配置文件无效或格式错误。', configMigrated: '已把旧字幕叠加配置迁移到叠加通道。',
      configHint: '配置包含所有输入源与设置，不含媒体文件本体；导入后请重新导入各源的媒体。',
      mediaMissing: '以下源的媒体在输出服务上不存在，请重新导入：',
      dropHint: '也可直接把图片/视频文件拖入本面板，自动生成输入源。', dropAdded: '已添加输入源', dropOver: '松开以添加输入源', kindImage: '图片', kindVideo: '视频',
      close: '关闭', settingsFor: '设置对象', help: '帮助',
      // vMix 通道式叠层
      ovChannels: '叠加通道', channel: '通道', selectSource: '选择输入源', noSource: '（无）',
      chOn: '上屏', chOff: '下屏', chAnim: '进出动画',
      ovFade: '淡入淡出', ovSlide: '滑动', ovZoom: '缩放',
      ovAssign: '叠层通道', chNone: '不占用通道',
      channelHint: '每个源下方有 4 个通道按钮，点它把该源投到对应通道上屏/下屏（通道 4 最上层）。',
      ovAnim: '投屏动画',
      transform: '画面变换', scale: '缩放', posX: '水平位置', posY: '垂直位置', opacity: '不透明度',
      transformHint: '缩放/位置/不透明度/裁剪会同时作用于该源作为节目播出和作为叠加层上屏时的画面。字幕源作为节目时，这些值作用于它下面的底图画面。',
      crop: '裁剪', cropL: '左裁', cropR: '右裁', cropT: '上裁', cropB: '下裁', resetOne: '重置此条',
      // 列表播放（vMix Playlist）
      playlist: '列表播放', playlistHint: '按顺序把条目送上节目；可设每个条目的停留时长与转场，视频播完后自动进入下一条。',
      playlistAdd: '加入当前源', playlistAddPreview: '加入预览源', playlistEmpty: '列表为空，点「加入当前源」添加条目。',
      playlistPlay: '播放列表', playlistStop: '停止列表', playlistNext: '下一条', playlistPrev: '上一条',
      playlistLoop: '列表循环', playlistClear: '清空列表', playlistDuration: '停留(秒)',
      playlistTrans: '转场', playlistInherit: '跟随全局', playlistNow: '正在播放', playlistStatus: '列表状态',
      playlistIdle: '未播放', playlistPlaying: '播放中', playlistEnded: '已播完', playlistNoSource: '源已删除',
      playlistUseVideo: '用视频时长', playlistShort: '缩短停留', playlistLong: '延长停留',
      playlistAddSource: '加入列表', playlistAddAll: '加入全部源',
      playlistDup: '该源已在列表中', playlistAdded: '已加入列表', playlistAddedAll: '已加入 {n} 个源',
      playlistDropHint: '把源卡片拖到这里即可加入，或点源卡片上的「▤ 加入列表」',
    };
    const en = {
      label: 'vMix director', title: 'Simulated switcher',
      program: 'PROGRAM', preview: 'PREVIEW', cut: 'CUT', auto: 'AUTO',
      duration: 'Duration',
      input: 'Input', playing: 'Playing', stopped: 'Stopped', durationUnit: 's',
      noInputs: 'No inputs configured.',
      hint: 'Click an input to set preview; use CUT/AUTO to send it to program.', reset: 'Reset',
      output: 'Output to display', closeOutput: 'Close output', fullscreen: 'Fullscreen',
      outputOn: 'On air output', outputOff: 'Output off',
      outputHint: 'Click "Output to display" to auto-open a dedicated program window on the extended display. Click fullscreen in its lower-right corner to use it as a monitor.',
      fullscreenHint: 'The output window is auto-placed on the extended display; click fullscreen in its lower-right corner to fill it.',
      outputTag: 'PROGRAM OUTPUT',
      outputInfo: 'Opened a dedicated output window on the extended screen. Click fullscreen in its lower-right corner to use it as a program monitor.',
      outputInfoPrimary: 'No extended display detected; the output window was placed on the primary screen. Click fullscreen in its lower-right corner to use it as a program monitor.',
      hostUnreachable: 'Cannot reach the local output service. Please retry shortly.',
      outputOpenError: 'Could not open the output window. Check that a Chromium-based browser is available.',
      outputOpenErrorDetail: 'Failed to open: {err}. If no browser was detected, set DSH_VMIX_BROWSER on the Host to your browser executable and retry.',
      rendererNeedInstall: 'No usable browser detected (common on deepin/UOS). Install the dedicated renderer (~200 MB) so the output window no longer depends on a system browser.',
      rendererInstall: 'Install renderer', rendererCancel: 'Cancel install', rendererRetry: 'Retry opening output',
      rendererStarting: 'Starting download…', rendererDownloading: 'Downloading renderer…', rendererExtracting: 'Extracting and installing…',
      rendererReady: 'Renderer ready, opening output…', rendererInstallFailed: 'Renderer install failed: {err}',
      rendererProgress: 'Downloaded {pct}% ({mb} MB)', rendererUnsupported: 'Dedicated renderer is not available for this OS/architecture.',
      waylandWarn: 'Wayland session detected: could not position the output window on the extended display. Please log in with an X11 session (or disable Wayland) and retry.',
      secondaryManualWarn: 'Running through Xwayland but the extended display geometry could not be detected: the window may stay on the primary screen. Set DSH_VMIX_TARGET_GEO=x,y,w,h on the Host and retry.',
      durationDown: 'Decrease transition duration', durationUp: 'Increase transition duration', closedText: 'Output closed',
      transition: 'Transition', transFade: 'Fade', transWipe: 'Wipe',
      transZoom: 'Zoom', transSlide: 'Slide', transDissolve: 'Dissolve',
      addInput: 'Add input', edit: 'Rename', remove: 'Remove',
      moveUp: 'Move up', moveDown: 'Move down', save: 'Save', cancel: 'Cancel',
      mixer: 'Audio mixer', volume: 'Volume', mute: 'Mute', solo: 'Solo',
      masterVolume: 'Master volume', masterMute: 'Master mute', afv: 'Audio follow video', vu: 'Level', db: 'dB', muteAll: 'Mute all', clearSolo: 'Clear solo',
      overlayTitle: 'Title text', overlaySubtitle: 'Subtitle text',
      livePreview: 'Live preview', playback: 'Playback',
      titleStyle: 'Title style', titleFontFamily: 'Font family', titleFontSize: 'Font size', titleColor: 'Title color', titleStroke: 'Stroke width', titleStrokeColor: 'Stroke color', titleBg: 'Background color', titleBgOpacity: 'Background opacity', titleBold: 'Bold', titleAlign: 'Alignment', titleLineHeight: 'Line height', titlePreview: 'Preview text', titleStyleHint: 'Background is shared by the whole box. Colors are CSS values (e.g. #fff, rgba(0,0,0,.6)).', subStyle: 'Subtitle style', subStyleHint: 'Leave blank to inherit the matching title style; background is shared.', subFontFamily: 'Font family', subFontSize: 'Font size', subColor: 'Subtitle color', subStroke: 'Stroke width', subStrokeColor: 'Stroke color', subBold: 'Bold', subAlign: 'Alignment', subLineHeight: 'Line height',
      shortcuts: 'Shortcuts', shortcutHint: 'Space=CUT · Enter=AUTO · 1-9=preview',
      // Media (image/video)
      media: 'Media', addMedia: 'Image / video', uploadMedia: 'Import file',
      uploadFail: 'Import failed. Please retry.', unsupportedFormat: 'Unsupported file type. Import an image or a common video file.', noMedia: 'No media on this input.',
      mediaImage: 'Image', mediaVideo: 'Video', mediaNone: 'No media',
      play: 'Play', pause: 'Pause', loop: 'Loop', clearMedia: 'Clear media',
      slideShow: 'Slideshow', slideInterval: 'Interval (s)', slideStart: 'Start slideshow', slideStop: 'Stop slideshow',
      mediaLoading: 'Importing…', selectMedia: 'Select a local image or video file',
      programTransport: 'Program playback', noPgmVideo: 'No video on the program source. Click 📁 to import.', stop: 'Stop', seek: 'Seek', replay: 'Replay',
      previewTransport: 'Preview playback', noPvVideo: 'No video on the preview source. Click 📁 to import.',
      settings: 'Source settings', autoPlay: 'Auto-play when switched', autoReplay: 'Replay from start when switched', settingsHint: 'Applies to this source only',
      // Title input sources
      addTitle: 'Add title', titleSource: 'Title', titleHint: 'Click a channel button (1-4) under the title card to send it on air.',
      config: 'Configuration', exportConfig: 'Export config', importConfig: 'Import config',
      configSaved: 'Configuration exported to file', configLoaded: 'Configuration imported', configInvalid: 'Invalid or malformed configuration file.', configMigrated: 'Migrated legacy title overlay settings into overlay channels.',
      configHint: 'Config includes all inputs and settings, not the media files themselves; re-import each source media after importing.',
      mediaMissing: 'Media missing on the output service for these sources, please re-import:',
      dropHint: 'You can also drag image/video files onto this panel to create inputs.', dropAdded: 'Added input', dropOver: 'Release to add inputs', kindImage: 'Image', kindVideo: 'Video',
      // Layer order
      close: 'Close', settingsFor: 'Settings for', help: 'Help',
      // vMix-style overlay channels
      ovChannels: 'Overlay channels', channel: 'CH', selectSource: 'Select input', noSource: '(none)',
      chOn: 'ON AIR', chOff: 'OFF', chAnim: 'Animation',
      ovFade: 'Fade', ovSlide: 'Slide', ovZoom: 'Zoom',
      ovAssign: 'Overlay channel', chNone: 'No channel',
      channelHint: 'Each source has 4 channel buttons below it; click to send that source to the channel on/off (CH 4 is topmost).',
      ovAnim: 'Overlay animation',
      transform: 'Picture transform', scale: 'Zoom', posX: 'Horizontal position', posY: 'Vertical position', opacity: 'Opacity',
      transformHint: 'Zoom / position / opacity / crop apply both when this source is on PROGRAM and when it is on air as an overlay. For a title on PROGRAM, they apply to the underlying background source.',
      crop: 'Crop', cropL: 'Crop left', cropR: 'Crop right', cropT: 'Crop top', cropB: 'Crop bottom', resetOne: 'Reset this',
      // Playlist (vMix-style)
      playlist: 'Playlist', playlistHint: 'Send entries to PROGRAM in order. Set per-entry duration and transition; videos advance on end.',
      playlistAdd: 'Add current', playlistAddPreview: 'Add preview', playlistEmpty: 'Playlist is empty. Click \"Add current\" to add an entry.',
      playlistPlay: 'Play list', playlistStop: 'Stop list', playlistNext: 'Next', playlistPrev: 'Previous',
      playlistLoop: 'Loop list', playlistClear: 'Clear list', playlistDuration: 'Duration (s)',
      playlistTrans: 'Transition', playlistInherit: 'Follow global', playlistNow: 'Now playing', playlistStatus: 'Playlist status',
      playlistIdle: 'Idle', playlistPlaying: 'Playing', playlistEnded: 'Ended', playlistNoSource: 'Source removed',
      playlistUseVideo: 'Use video length', playlistShort: 'Shorter stay', playlistLong: 'Longer stay',
      playlistAddSource: 'Add to list', playlistAddAll: 'Add all sources',
      playlistDup: 'Source already in list', playlistAdded: 'Added to list', playlistAddedAll: 'Added {n} sources',
      playlistDropHint: 'Drag source cards here, or click Add to list (▤) on a source card',
    };

    const PALETTE = ['#3f6fd8', '#2f9e77', '#b07a35', '#8e5bb5', '#c0455f', '#2f8fa8', '#7a8b2f', '#a85f2f'];
    function colorAt(i) { return PALETTE[i % PALETTE.length]; }
    const INITIAL_SOURCES = [
      { id: 1, name: 'CAM 1', kind: 'CAM', color: '#3f6fd8', volume: 80, muted: false, solo: false, afv: false, autoPlay: false, autoReplay: false, overlayEnabled: false, overlayZ: 10, transformScale: 1, transformX: 0, transformY: 0, transformOpacity: 100, transformCropL: 0, transformCropR: 0, transformCropT: 0, transformCropB: 0, ovAnim: 'fade' },
      { id: 2, name: 'CAM 2', kind: 'CAM', color: '#2f9e77', volume: 80, muted: false, solo: false, afv: false, autoPlay: false, autoReplay: false, overlayEnabled: false, overlayZ: 10, transformScale: 1, transformX: 0, transformY: 0, transformOpacity: 100, transformCropL: 0, transformCropR: 0, transformCropT: 0, transformCropB: 0, ovAnim: 'fade' },
      { id: 3, name: 'SCREEN', kind: 'SCREEN', color: '#b07a35', volume: 80, muted: false, solo: false, afv: false, autoPlay: false, autoReplay: false, overlayEnabled: false, overlayZ: 10, transformScale: 1, transformX: 0, transformY: 0, transformOpacity: 100, transformCropL: 0, transformCropR: 0, transformCropT: 0, transformCropB: 0, ovAnim: 'fade' },
      { id: 4, name: 'VIDEO', kind: 'VIDEO', color: '#8e5bb5', volume: 80, muted: false, solo: false, afv: false, autoPlay: false, autoReplay: false, overlayEnabled: false, overlayZ: 10, transformScale: 1, transformX: 0, transformY: 0, transformOpacity: 100, transformCropL: 0, transformCropR: 0, transformCropT: 0, transformCropB: 0, ovAnim: 'fade' },
    ];
    // 0-100 线性音量 -> dB 显示（vMix 风格推子读数）；0 视作 -∞。
    function formatDb(v) { const n = Number(v) || 0; return n <= 0 ? '-\u221e dB' : (20 * Math.log10(n / 100)).toFixed(1) + ' dB'; }
    const TRANSITIONS = ['fade', 'wipe', 'zoom', 'slide', 'dissolve'];
    let nextSourceId = 5;
    let nextPlaylistId = 1;

    // DSH 桌面主进程会 deny 所有 window.open；输出页由 Host 本地 HTTP 服务提供。
    const OUTPUT_ORIGIN = 'http://127.0.0.1:18760';
    // 所有状态写入走同一条串行 Promise 队列，并附单调序号，避免关闭/重开竞态。
    let stateSeq = Date.now();
    let postQueue = Promise.resolve();
    const postStateHTTP = (patch) => {
      const payload = JSON.stringify(Object.assign({}, patch, { seq: ++stateSeq }));
      postQueue = postQueue.then(() =>
        fetch(OUTPUT_ORIGIN + '/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        }).catch(() => { /* host may not be ready */ })
      );
      return postQueue;
    };

    // 配置序列化：保存到 localStorage / 导出为 JSON。媒体文件本体不写入配置，仅保留引用。
    const OV_ANIMS = ['fade', 'slide', 'zoom'];
    const OV_CH_COUNT = 4;
    function defaultOvChannels() {
      return Array.from({ length: OV_CH_COUNT }, (_, i) => ({ id: i + 1, sourceId: null, on: false, anim: 'fade', ver: 0 }));
    }
    function normalizeOvChannels(v) {
      const base = defaultOvChannels();
      if (!Array.isArray(v)) return base;
      return base.map((d, i) => {
        const x = v[i] || {};
        return {
          id: i + 1,
          sourceId: (typeof x.sourceId === 'number' && x.sourceId > 0) ? x.sourceId : null,
          on: !!x.on,
          anim: OV_ANIMS.indexOf(x.anim) >= 0 ? x.anim : 'fade',
          ver: (typeof x.ver === 'number' && x.ver >= 0) ? x.ver : 0,
        };
      });
    }
    // 旧配置（无 ovChannels，字幕源靠 overlayEnabled 自动叠加）迁移到通道模型（P1-3）
    function migrateOvChannels(cfg, channels) {
      if (!cfg || Array.isArray(cfg.ovChannels)) return { channels, migrated: false };
      const titleSrc = (cfg.sources || []).find((s) => s && s.kind === 'TITLE' && s.overlayEnabled !== false);
      if (!titleSrc) return { channels, migrated: false };
      const free = channels.find((ch) => ch.sourceId === null) || channels[channels.length - 1];
      return { channels: channels.map((ch) => (ch.id === free.id ? Object.assign({}, ch, { sourceId: titleSrc.id, on: true, anim: 'fade' }) : ch)), migrated: true };
    }
    const CONFIG_KEY = 'vmix-director-config-v1';
    function serializeConfig(c) {
      return {
        version: 1, savedAt: Date.now(),
        nextSourceId: c.nextSourceId,
        sources: c.sources,
        masterVolume: (typeof c.masterVolume === 'number' ? c.masterVolume : 100),
        masterMute: !!c.masterMute,
        program: c.program, preview: c.preview,
        duration: c.duration, transition: c.transition,
        slideEnabled: c.slideEnabled, slideInterval: c.slideInterval,
        ovChannels: c.ovChannels || defaultOvChannels(),
        playlist: (c.playlist || []).map((x) => ({ id: x.id, sourceId: x.sourceId, duration: x.duration, transition: x.transition })),
        playlistLoop: !!c.playlistLoop,
        // 后台运行：视频真实时长与列表 id 计数器需落盘，Host 接管后才能继续推进。
        mediaDurations: c.mediaDurations || {},
        nextPlaylistId: c.nextPlaylistId || 1,
      };
    }
    function validConfig(c) {
      if (!c || typeof c !== 'object' || !Array.isArray(c.sources) || c.sources.length === 0) return false;
      const ids = new Set();
      for (const x of c.sources) {
        if (!x || typeof x !== 'object') return false;
        if (!Number.isInteger(x.id) || x.id <= 0 || ids.has(x.id)) return false;
        ids.add(x.id);
        if (typeof x.name !== 'string' || !x.name.trim()) return false;
        if (x.kind !== undefined && typeof x.kind !== 'string') return false;
        if (x.color !== undefined && typeof x.color !== 'string') return false;
        if (x.volume !== undefined && (typeof x.volume !== 'number' || !isFinite(x.volume) || x.volume < 0 || x.volume > 100)) return false;
        if (x.mediaKind !== undefined && typeof x.mediaKind !== 'string') return false;
        if (x.mediaUrl !== undefined && typeof x.mediaUrl !== 'string') return false;
        if (x.mediaTime !== undefined && (typeof x.mediaTime !== 'number' || !isFinite(x.mediaTime) || x.mediaTime < 0)) return false;
        if (x.titleText !== undefined && typeof x.titleText !== 'string') return false;
        if (x.subtitleText !== undefined && typeof x.subtitleText !== 'string') return false;
        for (const k of ['titleFontFamily', 'titleColor', 'titleStrokeColor', 'titleBg', 'subFontFamily', 'subColor', 'subStrokeColor', 'subAlign']) {
          if (x[k] !== undefined && typeof x[k] !== 'string') return false;
        }
        if (x.titleFontSize !== undefined && (typeof x.titleFontSize !== 'number' || !isFinite(x.titleFontSize) || x.titleFontSize < 8 || x.titleFontSize > 200)) return false;
        if (x.titleStroke !== undefined && (typeof x.titleStroke !== 'number' || !isFinite(x.titleStroke) || x.titleStroke < 0 || x.titleStroke > 20)) return false;
        if (x.titleBgOpacity !== undefined && (typeof x.titleBgOpacity !== 'number' || !isFinite(x.titleBgOpacity) || x.titleBgOpacity < 0 || x.titleBgOpacity > 100)) return false;
        if (x.titleLineHeight !== undefined && (typeof x.titleLineHeight !== 'number' || !isFinite(x.titleLineHeight) || x.titleLineHeight < 0.8 || x.titleLineHeight > 3)) return false;
        if (x.titleBold !== undefined && typeof x.titleBold !== 'boolean') return false;
        if (x.titleAlign !== undefined && ['left', 'center', 'right'].indexOf(x.titleAlign) < 0) return false;
        if (x.subFontSize !== undefined && (typeof x.subFontSize !== 'number' || !isFinite(x.subFontSize) || x.subFontSize < 8 || x.subFontSize > 200)) return false;
        if (x.subStroke !== undefined && (typeof x.subStroke !== 'number' || !isFinite(x.subStroke) || x.subStroke < 0 || x.subStroke > 20)) return false;
        if (x.subLineHeight !== undefined && (typeof x.subLineHeight !== 'number' || !isFinite(x.subLineHeight) || x.subLineHeight < 0.8 || x.subLineHeight > 3)) return false;
        if (x.subBold !== undefined && typeof x.subBold !== 'boolean') return false;
        if (x.subAlign !== undefined && ['left', 'center', 'right'].indexOf(x.subAlign) < 0) return false;
        for (const b of ['muted', 'solo', 'afv', 'autoPlay', 'autoReplay', 'mediaPlaying', 'mediaLoop', 'overlayEnabled']) {
          if (x[b] !== undefined && typeof x[b] !== 'boolean') return false;
        }
        if (x.overlayZ !== undefined && (typeof x.overlayZ !== 'number' || !isFinite(x.overlayZ) || x.overlayZ < 0 || x.overlayZ > 999)) return false;
        for (const [tk, tmin, tmax] of [['transformScale', 0.2, 3], ['transformX', -100, 100], ['transformY', -100, 100], ['transformOpacity', 0, 100], ['transformCropL', 0, 50], ['transformCropR', 0, 50], ['transformCropT', 0, 50], ['transformCropB', 0, 50]]) {
          if (x[tk] !== undefined && (typeof x[tk] !== 'number' || !isFinite(x[tk]) || x[tk] < tmin || x[tk] > tmax)) return false;
        }
        if (x.ovAnim !== undefined && OV_ANIMS.indexOf(x.ovAnim) < 0) return false;
      }
      if (c.program !== undefined && typeof c.program !== 'number') return false;
      if (c.preview !== undefined && typeof c.preview !== 'number') return false;
      if (c.duration !== undefined && (typeof c.duration !== 'number' || !isFinite(c.duration) || c.duration < 1 || c.duration > 30)) return false;
      if (c.transition !== undefined && TRANSITIONS.indexOf(c.transition) < 0) return false;
      if (c.slideEnabled !== undefined && typeof c.slideEnabled !== 'boolean') return false;
      if (c.slideInterval !== undefined && (typeof c.slideInterval !== 'number' || !isFinite(c.slideInterval) || c.slideInterval < 1 || c.slideInterval > 60)) return false;
      if (c.nextSourceId !== undefined && (!Number.isInteger(c.nextSourceId) || c.nextSourceId <= 0)) return false;
      if (c.ovChannels !== undefined) {
        if (!Array.isArray(c.ovChannels) || c.ovChannels.length !== 4) return false;
        for (const ch of c.ovChannels) {
          if (!ch || typeof ch !== 'object') return false;
          if (ch.sourceId !== null && (!Number.isInteger(ch.sourceId) || ch.sourceId <= 0)) return false;
          if (typeof ch.on !== 'boolean') return false;
          if (OV_ANIMS.indexOf(ch.anim) < 0) return false;
          if (ch.ver !== undefined && (typeof ch.ver !== 'number' || ch.ver < 0)) return false;
        }
      }
      if (c.playlist !== undefined) {
        if (!Array.isArray(c.playlist)) return false;
        const pids = new Set();
        for (const pl of c.playlist) {
          if (!pl || typeof pl !== 'object') return false;
          if (!Number.isInteger(pl.id) || pl.id <= 0 || pids.has(pl.id)) return false;
          pids.add(pl.id);
          if (!Number.isInteger(pl.sourceId) || pl.sourceId <= 0) return false;
          if (pl.duration !== undefined && (typeof pl.duration !== 'number' || !isFinite(pl.duration) || pl.duration < 0 || pl.duration > 3600)) return false;
          if (pl.transition !== undefined && pl.transition !== '' && TRANSITIONS.indexOf(pl.transition) < 0) return false;
        }
      }
      if (c.playlistLoop !== undefined && typeof c.playlistLoop !== 'boolean') return false;
      if (c.masterVolume !== undefined && (typeof c.masterVolume !== 'number' || !isFinite(c.masterVolume) || c.masterVolume < 0 || c.masterVolume > 100)) return false;
      if (c.masterMute !== undefined && typeof c.masterMute !== 'boolean') return false;
      if (c.mediaDurations !== undefined && (typeof c.mediaDurations !== 'object' || c.mediaDurations === null || Array.isArray(c.mediaDurations))) return false;
      if (c.nextPlaylistId !== undefined && (!Number.isInteger(c.nextPlaylistId) || c.nextPlaylistId <= 0)) return false;
      return true;
    }

    const STYLES = `
.vd-root{position:relative;--vd-bg:var(--dsw-alias-bg-layer-2,#202126);--vd-bg2:var(--dsw-alias-bg-layer-3,#18191d);--vd-line:var(--dsw-alias-border-l2,#36373b);--vd-line2:var(--dsw-alias-border-l1,rgba(127,127,127,.24));--vd-fg:var(--dsw-alias-label-primary,#e6e6e6);--vd-fg2:var(--dsw-alias-label-secondary,#c6c9d0);--vd-fg3:var(--dsw-alias-label-tertiary,#9aa0a6);--vd-brand:var(--dsw-alias-brand-primary,#5686fe);--vd-ok:var(--dsw-alias-state-success-primary,#22a06b);--vd-bad:var(--dsw-alias-state-error-primary,#ef4444);--vd-warn:var(--dsw-alias-state-warn-primary,#f59e0b);box-sizing:border-box;container-type:inline-size;container-name:vdroot;display:flex;flex-direction:column;gap:14px;height:100%;min-height:520px;padding:16px 18px 20px;overflow:auto;background:var(--vd-bg);color:var(--vd-fg);font:13px/1.5 inherit}
.vd-root *{box-sizing:border-box}
.vd-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid var(--vd-line2)}
.vd-title{font-size:16px;font-weight:650;letter-spacing:.2px;color:var(--vd-fg)}
.vd-title small{display:block;font-size:11px;font-weight:500;color:var(--vd-fg3);letter-spacing:.6px;text-transform:uppercase}
.vd-spacer{flex:1}
.vd-buses{display:grid;grid-template-columns:minmax(0,1fr) 200px minmax(0,1fr);gap:12px;align-items:stretch}
.vd-bus,.vd-ctl{min-width:0;border:1px solid var(--vd-line);border-radius:12px;background:var(--vd-bg2);overflow:hidden}
.vd-bus-head{display:flex;align-items:center;gap:7px;padding:8px 11px;font-size:11px;font-weight:700;letter-spacing:1.1px;color:var(--vd-fg2);border-bottom:1px solid var(--vd-line2)}
.vd-bus.pgm .vd-bus-head{color:var(--vd-bad)}
.vd-bus.pvw .vd-bus-head{color:var(--vd-ok)}
.vd-dot{width:7px;height:7px;border-radius:50%;background:currentColor}
.vd-bus-body{padding:8px}
.vd-thumb{position:relative;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:#0a0b0e;border:1px solid rgba(255,255,255,.08)}
.vd-thumb::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.03) 0 1px,transparent 1px 4px);pointer-events:none}
.vd-thumb-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:33% 33%;opacity:.5}
.vd-thumb-fallback{position:absolute;inset:0;z-index:0;pointer-events:none}
.vd-thumb-name{position:absolute;left:9px;bottom:8px;z-index:1;font-size:12px;font-weight:700;letter-spacing:.8px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.vd-thumb-badge{position:absolute;right:8px;top:7px;z-index:1;padding:2px 6px;border-radius:4px;background:rgba(0,0,0,.42);font-size:10px;font-weight:700;letter-spacing:.5px;color:#fff}
.vd-bus.pgm .vd-src-foot b{color:var(--vd-bad)}
.vd-bus.pvw .vd-src-foot b{color:var(--vd-ok)}
.vd-src-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 3px 2px;font-size:11px;color:var(--vd-fg3)}
.vd-src-foot b{font-size:11px;letter-spacing:.6px}
.vd-ctl{display:flex;flex-direction:column;gap:9px;padding:10px}
.vd-ctl-label{font-size:11px;font-weight:700;letter-spacing:1px;color:var(--vd-fg3)}
.vd-dur{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:3px;border:1px solid var(--vd-line);border-radius:8px;background:var(--vd-bg)}
.vd-ctl-ov{display:flex;gap:5px;justify-content:space-between}
.vd-ctl-ov .vd-mini{flex:1;min-width:0;text-align:center}
.vd-dur button{width:26px;height:24px;border:0;border-radius:5px;background:transparent;color:var(--vd-fg2);font-size:16px;line-height:1;cursor:pointer}
.vd-dur button:hover{background:color-mix(in srgb,var(--vd-fg) 8%,transparent);color:var(--vd-fg)}
.vd-dur span{font-size:12px;font-variant-numeric:tabular-nums;color:var(--vd-fg)}
.vd-select{width:100%;min-height:30px;padding:4px 8px;border:1px solid var(--vd-line);border-radius:8px;background:var(--vd-bg);color:var(--vd-fg);font:inherit;font-size:12px;cursor:pointer}
.vd-btn{appearance:none;width:100%;min-height:36px;border:1px solid var(--vd-line);border-radius:8px;background:var(--vd-bg);color:var(--vd-fg);font:inherit;font-size:13px;font-weight:700;letter-spacing:.8px;cursor:pointer;transition:background .14s,border-color .14s,color .14s}
.vd-btn:hover:not(:disabled){background:color-mix(in srgb,var(--vd-fg) 7%,transparent);border-color:var(--vd-fg3)}
.vd-btn:focus-visible{outline:2px solid var(--vd-brand);outline-offset:1px}
.vd-btn:disabled{opacity:.45;cursor:not-allowed}
.vd-btn-cut{border-color:rgba(245,158,11,.5);color:var(--vd-warn)}
.vd-btn-cut:hover:not(:disabled){background:rgba(245,158,11,.13);border-color:var(--vd-warn)}
.vd-btn-auto{border-color:var(--vd-brand);background:color-mix(in srgb,var(--vd-brand) 68%,#000);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45)}
.vd-btn-auto:hover:not(:disabled){filter:brightness(1.08)}
.vd-btn-auto.is-busy{opacity:.75;cursor:progress}
.vd-btn-output{border-color:var(--vd-ok);color:var(--vd-ok)}
.vd-btn-output:hover:not(:disabled){background:rgba(34,160,107,.13)}
.vd-btn-output.is-on{background:var(--vd-ok);color:#fff}
.vd-output-row{display:flex;gap:8px}
.vd-output-row .vd-btn{min-height:30px;font-size:12px}
.vd-output-hint{font-size:11px;line-height:1.45;color:var(--vd-fg3)}
.vd-output-hint.is-error{color:var(--vd-bad)}
.vd-output-hint.is-ok{color:var(--vd-ok)}
.vd-progress{height:3px;border-radius:2px;background:var(--vd-line);overflow:hidden}
.vd-progress i{display:block;height:100%;background:var(--vd-brand);animation:vd-fill linear forwards}
@keyframes vd-fill{from{width:0}to{width:100%}}
.vd-hint{font-size:11px;line-height:1.45;color:var(--vd-fg3)}
.vd-kbd-hint{font-size:10.5px;line-height:1.4;color:var(--vd-fg3);padding:5px 8px;border:1px dashed var(--vd-line);border-radius:6px}
.vd-section{margin-top:2px;border:1px solid var(--vd-line);border-radius:12px;background:var(--vd-bg2);padding:12px}
.vd-grid-label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 2px -2px;font-size:11px;font-weight:700;letter-spacing:1.1px;color:var(--vd-fg3)}
.vd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
.vd-src{appearance:none;display:block;min-width:0;padding:8px;text-align:left;border:1px solid var(--vd-line);border-radius:12px;background:var(--vd-bg2);color:var(--vd-fg);font:inherit;cursor:pointer;transition:border-color .14s,background .14s,transform .14s}
.vd-src:hover{border-color:var(--vd-fg3);background:var(--vd-bg)}
.vd-src:focus-visible{outline:2px solid var(--vd-brand);outline-offset:1px}
.vd-src.is-preview{border-color:var(--vd-ok)}
.vd-src.is-program{border-color:var(--vd-bad)}
.vd-src-foot .vd-tally{padding:1px 6px;border-radius:4px;border:1px solid var(--vd-line);font-size:10px;font-weight:700;color:var(--vd-fg3)}
.vd-src.is-preview .vd-tally{color:var(--vd-ok);border-color:rgba(34,160,107,.5)}
.vd-src.is-program .vd-tally{color:var(--vd-bad);border-color:rgba(239,68,68,.5)}
.vd-src-name{display:flex;align-items:center;justify-content:space-between;gap:4px;margin:5px 0 1px}
.vd-src-name b{font-size:12px;font-weight:700;letter-spacing:.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vd-edit-input{width:120px;min-height:24px;padding:2px 6px;border:1px solid var(--vd-brand);border-radius:5px;background:var(--vd-bg);color:var(--vd-fg);font:inherit;font-size:12px}
.vd-mini-btns{display:flex;gap:3px}
.vd-mini{width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:1px solid var(--vd-line);border-radius:5px;background:transparent;color:var(--vd-fg3);font-size:12px;line-height:1;cursor:pointer}
.vd-mini:hover:not(:disabled){border-color:var(--vd-fg3);color:var(--vd-fg)}
.vd-mini:disabled{opacity:.35;cursor:not-allowed}
.vd-mini.is-active{border-color:var(--vd-bad);color:var(--vd-bad)}
.vd-mini.is-solo{border-color:var(--vd-warn);color:var(--vd-warn)}
.vd-mixer{display:flex;align-items:center;gap:7px;margin-top:6px;padding:5px 7px;border:1px solid var(--vd-line2);border-radius:8px;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(0,0,0,.14))}
.vd-fader{flex:1;min-width:0;height:5px;appearance:none;-webkit-appearance:none;border-radius:3px;background:var(--vd-line);background-image:repeating-linear-gradient(90deg,transparent 0,transparent 9px,rgba(255,255,255,.18) 9px,rgba(255,255,255,.18) 10px);accent-color:var(--vd-brand);cursor:pointer}
.vd-fader::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:12px;height:18px;border-radius:3px;background:linear-gradient(180deg,#eceff5,#8f96a2);border:1px solid rgba(0,0,0,.55);box-shadow:0 1px 3px rgba(0,0,0,.55);cursor:pointer}
.vd-fader::-moz-range-track{height:5px;border-radius:3px;background:repeating-linear-gradient(90deg,var(--vd-line) 0,var(--vd-line) 9px,rgba(255,255,255,.18) 9px,rgba(255,255,255,.18) 10px)}
.vd-fader::-moz-range-thumb{width:12px;height:18px;border-radius:3px;background:linear-gradient(180deg,#eceff5,#8f96a2);border:1px solid rgba(0,0,0,.55);cursor:pointer}
.vd-vol-num{min-width:26px;text-align:right;font-size:10.5px;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--vd-fg3)}
.vd-mini.is-afv{border-color:var(--vd-brand);color:var(--vd-brand)}
.vd-mini.is-muteall{border-color:var(--vd-bad);color:var(--vd-bad)}
.vd-vu{width:11px;min-width:11px;height:28px;border:1px solid var(--vd-line);border-radius:3px;background:var(--vd-bg2);position:relative;overflow:hidden;display:block}
.vd-vu i{position:absolute;left:0;right:0;bottom:0;height:0%;background:linear-gradient(to top,#22a06b 0%,#22a06b 55%,#f59e0b 78%,#ef4444 100%);transition:height 60ms linear}
.vd-vu i::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent 0,transparent 2px,rgba(0,0,0,.42) 2px,rgba(0,0,0,.42) 3px)}
.vd-vu-peak{position:absolute;left:0;right:0;bottom:0;height:2px;background:#fff;box-shadow:0 0 2px #fff;pointer-events:none;transition:bottom 80ms linear}
.vd-vu-clip{position:absolute;top:0;left:0;right:0;height:4px;background:var(--vd-bad);opacity:0;pointer-events:none}
.vd-vu.is-clip .vd-vu-clip{opacity:1;animation:vd-clip-blink .5s steps(2,end) infinite}
@keyframes vd-clip-blink{0%,100%{opacity:1}50%{opacity:.3}}
.vd-vu.master{width:15px;min-width:15px;height:34px}
.vd-vol-num.dB{min-width:44px}
.vd-mix-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,320px);gap:10px;align-items:start}
.vd-mix-panel{min-width:0;display:flex;flex-direction:column;gap:5px;padding:8px;border:1px solid var(--vd-line);border-radius:10px;background:var(--vd-bg)}
.vd-mix-panel-head{padding:2px 2px 6px;border-bottom:1px solid var(--vd-line2);font-size:10.5px;font-weight:700;letter-spacing:1px;color:var(--vd-fg3)}
.vd-mix-row{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}
.vd-mix-row.is-master{margin-top:4px;padding-top:8px;border-top:1px solid var(--vd-line2)}
.vd-mix-name{width:52px;min-width:52px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--vd-fg2)}
.vd-mix-row .vd-mixer{flex:1 1 170px;min-width:0;margin-top:0;gap:4px;flex-wrap:nowrap}
.vd-mix-row .vd-mixer .vd-mini{width:20px;height:20px;flex:0 0 20px}
.vd-mix-row .vd-mixer .vd-vu{width:9px;min-width:9px;height:24px;flex:0 0 9px}
.vd-mix-row .vd-mixer .vd-vu.master{width:12px;min-width:12px;flex-basis:12px;height:28px}
.vd-mix-row .vd-mixer .vd-fader{flex:1 1 40px;min-width:40px}
.vd-mix-row .vd-vol-num.dB{min-width:42px;flex:0 0 42px}
@container vdroot (max-width:820px){.vd-mix-layout{grid-template-columns:1fr}}
@container vdroot (max-width:340px){
  .vd-mix-row{gap:4px}
  .vd-mix-name{width:100%;min-width:100%}
  .vd-mix-row .vd-mixer{flex:1 1 100%;min-width:0}
}
@container vdroot (max-width:360px){
  .vd-mix-row .vd-mixer{gap:3px}
  .vd-mix-row .vd-mixer .vd-mini{width:18px;height:20px;flex-basis:18px;font-size:11px}
  .vd-mix-row .vd-vol-num.dB{min-width:36px;flex-basis:36px;font-size:10px}
}
.vd-section-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.vd-add{border-color:var(--vd-ok);color:var(--vd-ok)}
.vd-add:hover:not(:disabled){background:rgba(34,160,107,.13);border-color:var(--vd-ok)}
.vd-field{width:100%;min-height:30px;margin-top:6px;padding:5px 8px;border:1px solid var(--vd-line);border-radius:7px;background:var(--vd-bg);color:var(--vd-fg);font:inherit;font-size:12px}
.vd-check{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--vd-fg2);cursor:pointer}
.vd-empty{padding:20px;text-align:center;color:var(--vd-fg3);font-size:12px}
.vd-media{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;display:none;z-index:1}
.vd-media.on{display:block}
.vd-thumb.hasmedia .vd-thumb-grid,.vd-thumb.hasmedia .vd-thumb-name{display:none}
.vd-media-tag{position:absolute;left:6px;top:6px;z-index:2;padding:1px 5px;border-radius:4px;background:rgba(0,0,0,.55);font-size:9px;font-weight:700;letter-spacing:.5px;color:#fff}
.vd-set-title{display:flex;align-items:baseline;gap:6px;font-size:12px;font-weight:700;color:var(--vd-fg)}
.vd-set-title small{font-size:10px;font-weight:400;color:var(--vd-fg3)}
.vd-set-row{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--vd-fg2);cursor:pointer}
.vd-set-row input{accent-color:var(--vd-brand);cursor:pointer}
.vd-media-bar{display:flex;align-items:center;gap:5px;margin-top:5px}
.vd-media-bar .vd-fader{flex:1}
.vd-mini.is-on{border-color:var(--vd-brand);color:var(--vd-brand);background:color-mix(in srgb,var(--vd-brand) 14%,transparent)}
.vd-src-ovbar{display:flex;align-items:center;gap:6px;padding:5px 8px;border-top:1px solid var(--vd-line);background:color-mix(in srgb,var(--vd-fg3) 6%,transparent)}
.vd-ovch-tag{font-size:11px;color:var(--vd-fg3);letter-spacing:.5px;min-width:42px}
.vd-set-row .vd-select{flex:1;min-width:0;max-width:170px}
.vd-tf-row{display:flex;align-items:center;gap:6px}
.vd-tf-row>span:first-child{min-width:64px;color:var(--vd-fg3);font-size:12px}
.vd-tf-range{flex:1;min-width:0;accent-color:var(--vd-brand)}
.vd-tf-val{width:58px;min-width:58px;text-align:right;font-size:11px;color:var(--vd-fg2);font-variant-numeric:tabular-nums;border:1px solid var(--vd-line);border-radius:5px;background:var(--vd-bg);padding:2px 3px}
.vd-tf-reset{flex:none;min-width:24px;height:24px;padding:0;border:1px solid var(--vd-line);border-radius:5px;background:var(--vd-bg);color:var(--vd-fg2);font-size:13px;line-height:1;cursor:pointer}
.vd-tf-reset:hover{border-color:var(--vd-brand);color:var(--vd-brand)}
.vd-modal-backdrop{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:16px}
.vd-modal{width:100%;max-width:420px;max-height:88vh;overflow:auto;padding:16px 18px;border:1px solid var(--vd-line);border-radius:12px;background:var(--vd-bg);box-shadow:0 12px 40px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:10px}
.vd-modal-head{display:flex;align-items:center;gap:8px}
.vd-modal-head h3{margin:0;font-size:15px;font-weight:700;color:var(--vd-fg)}
.vd-modal-head .vd-spacer{flex:1}
.vd-modal-close{padding:2px 10px;border:1px solid var(--vd-line);border-radius:6px;background:var(--vd-bg2);color:var(--vd-fg2);cursor:pointer;font-size:14px;line-height:1.6}
.vd-modal-close:hover{border-color:var(--vd-brand);color:var(--vd-brand)}
.vd-modal-body{display:flex;flex-direction:column;gap:9px;padding-top:2px}
.vd-modal-target{font-size:12px;color:var(--vd-fg3)}
.vd-modal-divider{height:1px;background:var(--vd-line);margin:2px 0}
.vd-upload{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}
.vd-slide-set{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:11px;color:var(--vd-fg3)}
.vd-slide-set input{width:52px;min-height:24px;padding:2px 5px;border:1px solid var(--vd-line);border-radius:5px;background:var(--vd-bg);color:var(--vd-fg);font:inherit;font-size:12px}
.vd-transport{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px;padding:7px 8px;border:1px solid var(--vd-line);border-radius:8px;background:var(--vd-bg)}
.vd-transport-label{font-size:10.5px;font-weight:700;letter-spacing:1px;color:var(--vd-fg3);width:100%}
.vd-transport .vd-mini{width:28px;height:26px;font-size:13px}
.vd-transport .vd-time{font-size:10.5px;font-variant-numeric:tabular-nums;color:var(--vd-fg2);min-width:34px;text-align:center}
.vd-transport .vd-fader{flex:1;min-width:60px}
.vd-transport-empty{font-size:10.5px;color:var(--vd-fg3);line-height:1.4}
.vd-config-msg{color:var(--vd-fg2);font-size:11px;padding:5px 8px;border:1px solid var(--vd-line);border-radius:4px;background:var(--vd-bg2);word-break:break-all}
.vd-thumb.istitle .vd-thumb-name{display:none}
.vd-root.vd-dragover{outline:2px dashed var(--vd-brand);outline-offset:-4px}
.vd-drop-overlay{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;pointer-events:none;background:color-mix(in srgb,var(--vd-brand) 12%,transparent);border:2px dashed var(--vd-brand);border-radius:8px}
.vd-drop-overlay span{padding:10px 18px;border-radius:8px;background:var(--vd-bg2);color:var(--vd-fg);font-size:14px;font-weight:700;box-shadow:0 4px 18px rgba(0,0,0,.4)}
.vd-title-preview{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 14px;text-align:center;pointer-events:none}
.vd-title-preview .ttp-t{font-size:15px;font-weight:800;letter-spacing:.5px;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.75)}
.vd-title-preview .ttp-s{font-size:11px;font-weight:600;color:#e8e8e8;text-shadow:0 2px 5px rgba(0,0,0,.75)}
.vd-title-fields{display:flex;flex-direction:column;gap:5px;margin-top:6px}
.vd-title-fields input{width:100%;min-height:26px;padding:3px 7px;border:1px solid var(--vd-line);border-radius:6px;background:var(--vd-bg);color:var(--vd-fg);font:inherit;font-size:11px}
.vd-text-input{flex:1;min-width:0;min-height:26px;padding:3px 7px;border:1px solid var(--vd-line);border-radius:6px;background:var(--vd-bg);color:var(--vd-fg);font:inherit;font-size:11px}
.vd-color-input{width:34px;height:26px;padding:1px;border:1px solid var(--vd-line);border-radius:6px;background:var(--vd-bg);cursor:pointer}
.vd-modal-tabs{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid var(--vd-line);padding-bottom:4px}
.vd-modal-tab{flex:1;min-width:62px;padding:5px 6px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--vd-fg3);font:inherit;font-size:11px;cursor:pointer}
.vd-modal-tab:hover{color:var(--vd-fg);background:var(--vd-bg2)}
.vd-modal-tab.is-on{border-color:var(--vd-brand);color:var(--vd-brand);background:color-mix(in srgb,var(--vd-brand) 14%,transparent);font-weight:700}
.vd-modal-pane{display:flex;flex-direction:column;gap:9px}
.vd-live-preview{position:relative;min-height:88px;border:1px solid var(--vd-line);border-radius:8px;background:#0a0b0e;overflow:hidden;display:flex;align-items:center;justify-content:center}
.vd-lp-label{position:absolute;left:6px;top:4px;z-index:2;font-size:9px;font-weight:700;letter-spacing:.5px;color:var(--vd-fg3)}
.vd-lp-caption{width:100%;padding:16px 12px;text-align:inherit;word-break:break-word}
.vd-lp-t{font-size:28px;font-weight:750;letter-spacing:1px;text-shadow:0 2px 6px rgba(0,0,0,.75)}
.vd-lp-s{font-size:16px;margin-top:4px;opacity:.82;text-shadow:0 2px 5px rgba(0,0,0,.75)}
.vd-pgm-preview{position:relative;border-radius:8px;overflow:hidden}
.vd-pgm-ovs{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}
.vd-pgm-ov{position:absolute;left:4%;bottom:20%;max-width:62%}
.vd-pgm-ov.title .ovtf{padding:6px 9px;background:rgba(0,0,0,.66);border-left:3px solid var(--vd-brand);border-radius:3px;word-break:break-word}
.vd-pgm-ov .ott{font-size:13px;font-weight:800;line-height:1.25;text-shadow:0 1px 4px rgba(0,0,0,.8)}
.vd-pgm-ov .ots{font-size:10px;margin-top:2px;opacity:.85;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.vd-pgm-ov.media{left:0;right:0;top:0;bottom:0;max-width:none;width:100%;height:100%;display:flex;align-items:center;justify-content:center}
.vd-pgm-ov.media .ovtf{display:flex;align-items:center;justify-content:center;width:100%;height:100%}
.vd-pgm-ov .ovm{max-width:42%;max-height:42%;object-fit:contain;background:transparent}
/* ===== 列表播放 Playlist ===== */
.vd-playlist{display:flex;flex-direction:column;gap:6px}
.vd-pl-ctl{display:flex;flex-wrap:wrap;align-items:center;gap:5px}
.vd-pl-group{display:flex;align-items:center;gap:4px;padding:2px 5px;border:1px solid var(--vd-line2);border-radius:7px;background:color-mix(in srgb,var(--vd-bg) 55%,transparent)}
.vd-pl-ctl .vd-mini{width:26px;height:26px}
.vd-pl-ctl .vd-mini.is-play{border-color:var(--vd-ok);color:var(--vd-ok)}
.vd-pl-ctl .vd-mini.is-play.is-on{background:var(--vd-ok);color:#fff;border-color:var(--vd-ok)}
.vd-pl-ctl .vd-mini.vd-pl-add{width:auto;padding:0 7px;font-size:11px;font-weight:600}
.vd-pl-loop{margin-left:auto;font-size:11px;color:var(--vd-fg3)}
.vd-pl-status{display:flex;align-items:center;gap:6px;width:100%;font-size:11px;color:var(--vd-fg3);padding:5px 8px;border:1px solid var(--vd-line2);border-radius:7px;background:color-mix(in srgb,var(--vd-bg) 60%,transparent)}
.vd-pl-status-dot{width:7px;height:7px;min-width:7px;border-radius:50%;background:var(--vd-fg3)}
.vd-pl-status b{color:var(--vd-fg);font-variant-numeric:tabular-nums}
.vd-pl-status.is-playing{color:var(--vd-ok);border-color:color-mix(in srgb,var(--vd-ok) 35%,var(--vd-line))}
.vd-pl-status.is-playing .vd-pl-status-dot{background:var(--vd-ok);box-shadow:0 0 0 3px color-mix(in srgb,var(--vd-ok) 22%,transparent);animation:vd-pl-pulse 1.4s ease-in-out infinite}
@keyframes vd-pl-pulse{0%,100%{opacity:1}50%{opacity:.35}}
.vd-pl-msg{width:100%;font-size:10.5px;color:var(--vd-ok);padding:3px 8px;border:1px solid color-mix(in srgb,var(--vd-ok) 30%,transparent);border-radius:6px;background:color-mix(in srgb,var(--vd-ok) 12%,transparent)}
.vd-pl-dropzone{min-height:52px;border:1px dashed var(--vd-line);border-radius:9px;padding:4px;display:flex;flex-direction:column;gap:5px;transition:border-color .15s,background .15s,box-shadow .15s}
.vd-pl-dropzone.pl-dragover{border-color:var(--vd-ok);background:color-mix(in srgb,var(--vd-ok) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--vd-ok) 25%,transparent)}
.vd-pl-drop-hint{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:56px;font-size:11px;color:var(--vd-fg3);text-align:center;padding:8px}
.vd-pl-drop-icon{font-size:20px;line-height:1;opacity:.6}
.vd-pl-row{position:relative;display:flex;align-items:center;gap:6px;padding:5px 7px 5px 6px;border:1px solid var(--vd-line);border-radius:8px;background:var(--vd-bg2);transition:border-color .14s,background .14s,box-shadow .14s}
.vd-pl-row:hover{border-color:var(--vd-fg3);background:var(--vd-bg)}
.vd-pl-row.is-current{border-color:var(--vd-brand);background:color-mix(in srgb,var(--vd-brand) 13%,var(--vd-bg2));box-shadow:0 0 0 1px color-mix(in srgb,var(--vd-brand) 22%,transparent)}
.vd-pl-row.is-current::before{content:"";position:absolute;left:0;top:4px;bottom:4px;width:3px;border-radius:0 3px 3px 0;background:var(--vd-brand)}
.vd-pl-num{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;min-width:20px;border-radius:6px;background:color-mix(in srgb,var(--vd-fg3) 14%,transparent);font-size:10.5px;font-weight:700;color:var(--vd-fg3);font-variant-numeric:tabular-nums}
.vd-pl-row.is-current .vd-pl-num{background:var(--vd-brand);color:#fff}
.vd-pl-dot{width:9px;height:9px;min-width:9px;border-radius:50%;flex:none;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.vd-pl-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:600;color:var(--vd-fg);cursor:pointer}
.vd-pl-name:hover{color:var(--vd-brand)}
.vd-pl-missing{color:var(--vd-bad);font-style:italic;cursor:default}
.vd-pl-dur,.vd-pl-trans{min-height:24px;padding:2px 4px;border:1px solid var(--vd-line);border-radius:5px;background:var(--vd-bg);color:var(--vd-fg);font:inherit;font-size:11px;transition:border-color .14s}
.vd-pl-dur:focus,.vd-pl-trans:focus{outline:none;border-color:var(--vd-brand)}
.vd-pl-dur{width:54px;min-width:54px;text-align:center;font-variant-numeric:tabular-nums}
.vd-pl-trans{width:80px;min-width:80px;cursor:pointer}
.vd-pl-ops{display:flex;gap:2px;opacity:.5;transition:opacity .14s}
.vd-pl-row:hover .vd-pl-ops,.vd-pl-row.is-current .vd-pl-ops{opacity:1}
/* ===== vMix 专业控制台视觉增强（纯 CSS 覆盖，不动结构/ref/字典） ===== */
.vd-root{gap:10px;padding:12px 14px 16px}
.vd-section{padding:10px;position:relative;box-shadow:0 3px 14px rgba(0,0,0,.16)}
.vd-section::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:0 3px 3px 0;background:linear-gradient(180deg,var(--vd-brand),transparent 78%);opacity:.5}
.vd-top{padding-bottom:9px;position:relative}
.vd-top::before{content:"";position:absolute;left:0;top:0;right:0;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--vd-bad),var(--vd-warn) 34%,var(--vd-brand) 67%,var(--vd-ok));opacity:.6}
.vd-top .vd-btn{min-height:30px;font-size:12px}
.vd-ctl .vd-btn-output{border-color:var(--vd-ok);color:#fff;background:color-mix(in srgb,var(--vd-ok) 78%,#000);font-weight:800;box-shadow:0 2px 10px color-mix(in srgb,var(--vd-ok) 25%,transparent)}
.vd-ctl .vd-btn-output.is-on{background:var(--vd-bad);border-color:var(--vd-bad);box-shadow:0 2px 12px color-mix(in srgb,var(--vd-bad) 42%,transparent)}
.vd-ctl .vd-btn-output:hover:not(:disabled){filter:brightness(1.12)}
.vd-bus.pgm{border-color:color-mix(in srgb,var(--vd-bad) 52%,var(--vd-line));box-shadow:0 0 0 1px color-mix(in srgb,var(--vd-bad) 12%,transparent),0 6px 18px rgba(0,0,0,.24)}
.vd-bus.pgm .vd-bus-head{background:linear-gradient(90deg,color-mix(in srgb,var(--vd-bad) 18%,transparent),transparent);border-bottom-color:color-mix(in srgb,var(--vd-bad) 32%,var(--vd-line2))}
.vd-bus.pgm .vd-bus-head::after{content:"ON AIR";flex:none;white-space:nowrap;margin-left:auto;font-size:9px;font-weight:800;letter-spacing:1px;padding:1px 5px;border-radius:4px;background:var(--vd-bad);color:#fff}
.vd-bus.pgm .vd-bus-head .vd-dot{box-shadow:0 0 9px var(--vd-bad);animation:vd-tally-pulse 1.6s ease-in-out infinite}
.vd-bus.pvw .vd-bus-head{background:linear-gradient(90deg,color-mix(in srgb,var(--vd-ok) 14%,transparent),transparent)}
.vd-bus.pvw .vd-bus-head::after{content:"PVW";flex:none;white-space:nowrap;margin-left:auto;font-size:9px;font-weight:800;letter-spacing:1px;padding:1px 5px;border-radius:4px;background:color-mix(in srgb,var(--vd-ok) 55%,#000);color:#fff}
.vd-bus.pvw .vd-bus-head .vd-dot{box-shadow:0 0 8px var(--vd-ok)}
@keyframes vd-tally-pulse{0%,100%{opacity:1}50%{opacity:.38}}
@media (prefers-reduced-motion:reduce){.vd-bus.pgm .vd-bus-head .vd-dot{animation:none}}
.vd-bus.pgm .vd-thumb{border:1px solid color-mix(in srgb,var(--vd-bad) 55%,transparent);box-shadow:inset 0 0 30px color-mix(in srgb,var(--vd-bad) 8%,transparent)}
.vd-bus.pvw .vd-thumb{border:1px solid color-mix(in srgb,var(--vd-ok) 40%,transparent)}
.vd-bus-body{padding:6px}
.vd-ctl{padding:8px;gap:7px;background:linear-gradient(180deg,var(--vd-bg2),color-mix(in srgb,var(--vd-bg) 55%,var(--vd-bg2)))}
.vd-btn-auto{font-size:14px;letter-spacing:1.4px;padding:7px}
.vd-btn-cut{font-size:13px}
.vd-ctl-ov .vd-mini{height:28px}
.vd-src{padding:7px;border-radius:10px}
.vd-src.is-program{box-shadow:0 0 0 1px color-mix(in srgb,var(--vd-bad) 24%,transparent),0 3px 12px rgba(0,0,0,.2)}
.vd-src.is-preview{box-shadow:0 0 0 1px color-mix(in srgb,var(--vd-ok) 22%,transparent)}
.vd-mix-panel{box-shadow:inset 0 1px 0 rgba(255,255,255,.035)}
.vd-mix-row.is-master .vd-mix-name{color:var(--vd-brand);font-weight:700}
.vd-transport{background:color-mix(in srgb,var(--vd-bg2) 70%,transparent)}
@container vdroot (max-width:560px){.vd-buses{grid-template-columns:minmax(0,1fr) 128px minmax(0,1fr);gap:8px}}
@container vdroot (max-width:380px){.vd-buses{grid-template-columns:1fr}}
`;


    function Icon({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': true, style: { display: 'block' },
      },
        h('rect', { x: 2.5, y: 4.5, width: 8, height: 11, rx: 1.6, stroke: 'currentColor', 'stroke-width': 1.7 }),
        h('rect', { x: 13.5, y: 4.5, width: 8, height: 11, rx: 1.6, fill: 'currentColor', opacity: 0.55 }),
        h('path', {
          d: 'M11 10h2M12 10l-1.6-1.6M12 10l-1.6 1.6', stroke: 'currentColor',
          'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }),
        h('rect', { x: 3, y: 18, width: 18, height: 1.6, rx: .8, fill: 'currentColor', opacity: .45 }),
      );
    }

    // 画面变换单行滑块：拖动 + 可键入数值 + 单项重置。
    // 数值框用 number input：既能显示三位小数，也能直接键入精确值（键盘微调不再依赖滑块 step）。
    function tfRow(t, src, patch, key, label, min, max, step, def, dec) {
      const v = typeof src[key] === 'number' ? src[key] : def;
      const shown = dec ? Number(v.toFixed(dec)) : v;
      const numStep = dec ? Math.pow(10, -dec) : step;
      return h('div', { className: 'vd-tf-row' },
        h('span', null, label),
        h('input', { type: 'range', className: 'vd-tf-range', min, max, step,
          value: v, 'aria-label': label,
          onChange: (e) => patch(src.id, { [key]: Number(e.target.value) }) }),
        h('input', { type: 'number', className: 'vd-tf-val', min, max, step: numStep,
          value: shown, 'aria-label': label,
          onChange: (e) => {
            const nv = e.target.value === '' ? def : Number(e.target.value);
            if (!isNaN(nv)) patch(src.id, { [key]: Math.max(min, Math.min(max, nv)) });
          } }),
        h('button', { type: 'button', className: 'vd-tf-reset', title: t('resetOne') + ' ' + label,
          'aria-label': t('resetOne') + ' ' + label,
          onClick: () => patch(src.id, { [key]: def }) }, '↺'));
    }

    // 面板内实时预览：模拟输出页 applyStyle 的字幕样式计算，只画在弹窗里，绝不推送到输出页。
    function hexToRgbaLocal(hex, op) {
      const m = /^#([0-9a-fA-F]{6})$/.exec(String(hex || '').trim());
      if (m) {
        const h = m[1];
        return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + op + ')';
      }
      return hex; // 非 hex 的 CSS 颜色直接透传（预览不计算其透明度）
    }
    function previewTextStyle(src, isSub) {
      const pick = (a, b, f) => (a !== undefined && a !== null && a !== '') ? a : ((b !== undefined && b !== null && b !== '') ? b : f);
      const ff = (typeof src.titleFontFamily === 'string' && src.titleFontFamily.trim()) ? src.titleFontFamily.trim() : '';
      const fs = (typeof src.titleFontSize === 'number' && src.titleFontSize >= 8) ? src.titleFontSize : null;
      const tc = (typeof src.titleColor === 'string' && src.titleColor) ? src.titleColor : '';
      const sw = (typeof src.titleStroke === 'number' && src.titleStroke >= 0) ? src.titleStroke : null;
      const sc = (typeof src.titleStrokeColor === 'string' && src.titleStrokeColor) ? src.titleStrokeColor : '';
      const lh = (typeof src.titleLineHeight === 'number' && src.titleLineHeight >= 0.8) ? src.titleLineHeight : null;
      const bold = src.titleBold === true;
      const ta = (['left', 'center', 'right'].indexOf(src.titleAlign) >= 0) ? src.titleAlign : 'center';
      let f, z, c, w, k, l, b, a;
      if (isSub) {
        f = pick(src.subFontFamily, ff, '');
        z = (typeof src.subFontSize === 'number' && src.subFontSize >= 8) ? src.subFontSize : fs;
        c = pick(src.subColor, tc, '');
        w = (typeof src.subStroke === 'number' && src.subStroke >= 0) ? src.subStroke : sw;
        k = pick(src.subStrokeColor, sc, '');
        l = (typeof src.subLineHeight === 'number' && src.subLineHeight >= 0.8) ? src.subLineHeight : lh;
        b = (typeof src.subBold === 'boolean') ? src.subBold : bold;
        a = (['left', 'center', 'right'].indexOf(src.subAlign) >= 0) ? src.subAlign : ta;
      } else { f = ff; z = fs; c = tc; w = sw; k = sc; l = lh; b = bold; a = ta; }
      const st = { textAlign: a };
      if (f) st.fontFamily = f;
      if (z !== null) st.fontSize = z + 'px';
      if (c) st.color = c;
      if (w !== null && k) st.WebkitTextStroke = w + 'px ' + k;
      if (l !== null) st.lineHeight = String(l);
      if (b) st.fontWeight = '800';
      return st;
    }
    function previewBoxStyle(src) {
      const st = {};
      const ta = (['left', 'center', 'right'].indexOf(src.titleAlign) >= 0) ? src.titleAlign : 'center';
      st.textAlign = ta;
      if (typeof src.titleBg === 'string' && src.titleBg) {
        const op = (typeof src.titleBgOpacity === 'number') ? Math.max(0, Math.min(100, src.titleBgOpacity)) / 100 : 0.66;
        st.backgroundColor = hexToRgbaLocal(src.titleBg, op);
      }
      return st;
    }
    function Thumb({ source, badge, playing, mediaTime, loop, onDuration, onEnded, muted, volume, onVideo }) {
      if (!source) return h('div', { className: 'vd-thumb' });
      const kind = source.mediaKind || '';
      // 面板缩略图也实时反映变换+裁剪（输出页同样应用），让编辑时即刻可见。
      var tsc = (typeof source.transformScale === 'number' && source.transformScale > 0) ? source.transformScale : 1;
      var tx = (typeof source.transformX === 'number') ? source.transformX : 0;
      var ty = (typeof source.transformY === 'number') ? source.transformY : 0;
      var top = (typeof source.transformOpacity === 'number') ? source.transformOpacity : 100;
      var cl = (typeof source.transformCropL === 'number') ? source.transformCropL : 0;
      var cr = (typeof source.transformCropR === 'number') ? source.transformCropR : 0;
      var ct = (typeof source.transformCropT === 'number') ? source.transformCropT : 0;
      var cb = (typeof source.transformCropB === 'number') ? source.transformCropB : 0;
      var cap = function (v) { return Math.max(0, Math.min(50, v)); };
      var tfStyle = {
        transform: 'translate(' + (tx / 4) + '%,' + (ty / 4) + '%) scale(' + tsc + ')',
        opacity: String(Math.max(0, Math.min(100, top)) / 100),
        clipPath: 'inset(' + cap(ct) + '% ' + cap(cr) + '% ' + cap(cb) + '% ' + cap(cl) + '%)',
        transition: 'transform 130ms linear,opacity 130ms linear,clip-path 130ms linear'
      };
      // 面板运行在 DSH Web GUI 的 origin，媒体文件由本地服务(18760)提供，必须拼成绝对地址。
      const url = source.mediaUrl ? OUTPUT_ORIGIN + source.mediaUrl : '';
      const hasMedia = (kind === 'image' || kind === 'video') && !!url;
      const cls = 'vd-thumb' + (hasMedia ? ' hasmedia' : '') + (source.kind === 'TITLE' ? ' istitle' : '');
      const mediaTag = kind === 'image' ? t('mediaImage') : kind === 'video' ? t('mediaVideo') : '';
      return h('div', { className: cls, style: { '--vd-src': source.color } },
        source.kind !== 'TITLE'
          ? h('div', { className: 'vd-thumb-fallback', style: Object.assign({ background: 'linear-gradient(145deg,color-mix(in srgb,' + (source.color || '#3f6fd8') + ' 58%,#101114),#101114 78%)' }, tfStyle) })
          : null,
        h('div', { className: 'vd-thumb-grid' }),
        hasMedia && kind === 'image'
          ? h('img', { className: 'vd-media on', src: url, alt: '', style: tfStyle })
          : hasMedia && kind === 'video'
            ? h('video', {
              className: 'vd-media on', crossOrigin: 'anonymous', src: url, style: tfStyle,
              muted: muted !== false, // 默认静音（预览/源卡片）；节目总线未输出时可传 false 发声
              volume: (typeof volume === 'number' && volume >= 0 && volume <= 1) ? volume : 1,
              playsInline: true,
              loop: !!loop,
              onLoadedMetadata: onDuration ? (e) => onDuration(e.target.duration) : undefined,
              onEnded: onEnded && !loop ? () => onEnded() : undefined,
              ref: (node) => {
                if (onVideo) { try { onVideo(node, source.id); } catch (_) {} }
                if (!node) return;
                try {
                  // 主动同步静音/音量（React 对 volume 这类 DOM property 更新不可靠），须在 play 前设好。
                  if (node.__vdAudioConnected && node.__vdAudioUnlocked) {
                    // 已接入 Web Audio 且音频已解锁：元素保持非静音，由 gain 节点控制音量，VU 才有信号。
                    node.muted = false;
                    node.volume = 1;
                  } else {
                    node.muted = muted !== false;
                    if (typeof volume === 'number' && volume >= 0 && volume <= 1) node.volume = volume;
                  }
                  if (typeof mediaTime === 'number' && Math.abs(node.currentTime - mediaTime) > 0.6) node.currentTime = mediaTime;
                  if (playing) { const p = node.play(); if (p && p.catch) p.catch(() => {}); }
                  else node.pause();
                } catch (_) { /* ignore */ }
              },
            })
            : null,
        hasMedia ? h('div', { className: 'vd-media-tag' }, mediaTag) : null,
        source.kind === 'TITLE' ? h('div', { className: 'vd-title-preview', style: previewBoxStyle(source) },
          h('div', { className: 'ttp-t', style: previewTextStyle(source, false) }, source.titleText || t('titleSource')),
          h('div', { className: 'ttp-s', style: previewTextStyle(source, true) }, source.subtitleText || ''),
        ) : null,
        badge ? h('div', { className: 'vd-thumb-badge' }, badge) : null,
        h('div', { className: 'vd-thumb-name' }, source.name),
      );
    }

    // 缩略图尺寸的通道叠加预览：按输出页同样的规则合成节目底图 + 已上屏通道。
    // 缩放真实字幕字号以适配小尺寸预览（输出页用真实字号/视口单位）。
    function ovPreviewTextStyle(o, isSub) {
      const st = previewTextStyle(o, isSub);
      if (st.fontSize) {
        const px = parseFloat(st.fontSize);
        if (!isNaN(px)) st.fontSize = Math.max(6, Math.round(px * 0.42)) + 'px';
      }
      if (st.WebkitTextStroke) {
        st.WebkitTextStroke = st.WebkitTextStroke.replace(/^([\d.]+)px/, function (m, w) {
          return Math.max(0.5, parseFloat(w) * 0.42).toFixed(1) + 'px';
        });
      }
      return st;
    }
    function ChannelOverlays({ overlays, t }) {
      if (!overlays || !overlays.length) return null;
      const cap = function (v) { return Math.max(0, Math.min(50, typeof v === 'number' ? v : 0)); };
      const list = overlays.filter(function (o) { return o && o.on && o.kind !== 'none'; });
      if (!list.length) return null;
      return h('div', { className: 'vd-pgm-ovs' }, list.map(function (o) {
        const tfStyle = {
          transform: 'translate(' + ((o.transformX || 0) / 4) + '%,' + ((o.transformY || 0) / 4) + '%) scale(' + (typeof o.transformScale === 'number' ? o.transformScale : 1) + ')',
          opacity: String(Math.max(0, Math.min(100, typeof o.transformOpacity === 'number' ? o.transformOpacity : 100)) / 100),
          clipPath: 'inset(' + cap(o.transformCropT) + '% ' + cap(o.transformCropR) + '% ' + cap(o.transformCropB) + '% ' + cap(o.transformCropL) + '%)',
        };
        const boxStyle = { zIndex: o.z || o.ch };
        if (o.kind === 'title') {
          return h('div', { key: o.ch, className: 'vd-pgm-ov title', style: boxStyle },
            h('div', { className: 'ovtf', style: Object.assign({}, tfStyle, previewBoxStyle(o)) },
              h('div', { className: 'ott', style: ovPreviewTextStyle(o, false) }, o.title || t('titleSource')),
              h('div', { className: 'ots', style: ovPreviewTextStyle(o, true) }, o.subtitle || ''),
            ),
          );
        }
        if (o.kind === 'image' || o.kind === 'video') {
          const url = o.url ? OUTPUT_ORIGIN + o.url : '';
          if (!url) return null;
          return h('div', { key: o.ch, className: 'vd-pgm-ov media', style: boxStyle },
            h('div', { className: 'ovtf', style: tfStyle },
              o.kind === 'image'
                ? h('img', { className: 'ovm', src: url, alt: '' })
                : h('video', {
                    className: 'ovm', crossOrigin: 'anonymous', src: url, muted: true,
                    playsInline: true, loop: !!o.mediaLoop,
                    ref: function (node) {
                      if (!node) return;
                      try {
                        if (typeof o.mediaTime === 'number' && Math.abs(node.currentTime - o.mediaTime) > 0.6) node.currentTime = o.mediaTime;
                        if (o.mediaPlaying) { const p = node.play(); if (p && p.catch) p.catch(function () {}); }
                        else node.pause();
                      } catch (_) {}
                    },
                  }),
            ),
          );
        }
        return null;
      }));
    }
    function SourceFoot({ source, tally, hotkey }) {
      return h('div', { className: 'vd-src-foot' },
        h('b', null, tally),
        h('span', null, (hotkey ? '[' + hotkey + '] ' : '') + t('input') + ' ' + source.id),
      );
    }

    function pad2(n) { return n < 10 ? '0' + n : String(n); }
    function fmtTime(sec) {
      const total = Math.max(0, Math.floor(Number(sec) || 0));
      const m = Math.floor(total / 60);
      const s = total % 60;
      return pad2(m) + ':' + pad2(s);
    }
    function transLabel(key) {
      return t('trans' + key.charAt(0).toUpperCase() + key.slice(1));
    }

    function DirectorPanel() {
      const initialCfgRef = useRef('unset');
      if (initialCfgRef.current === 'unset') {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null'); } catch (e) { saved = null; }
        initialCfgRef.current = validConfig(saved) ? saved : null;
      }
      const initCfg = initialCfgRef.current;
      if (initCfg) {
        const maxId = initCfg.sources.reduce((m, x) => Math.max(m, x.id), 0);
        if (maxId + 1 > nextSourceId) nextSourceId = maxId + 1;
        if ((Number(initCfg.nextSourceId) || 0) > nextSourceId) nextSourceId = Number(initCfg.nextSourceId);
        if (Array.isArray(initCfg.playlist)) {
          for (const pl of initCfg.playlist) if (Number(pl.id) >= nextPlaylistId) nextPlaylistId = Number(pl.id) + 1;
        }
      }
      const [sources, setSources] = useState(() => initCfg
        ? initCfg.sources.map((s) => Object.assign({}, s))
        : INITIAL_SOURCES.map((s) => Object.assign({}, s)));
      const [program, setProgram] = useState(() => initCfg
        ? (initCfg.sources.some((s) => s.id === initCfg.program) ? initCfg.program : initCfg.sources[0].id)
        : 1);
      const [preview, setPreview] = useState(() => initCfg
        ? (initCfg.sources.some((s) => s.id === initCfg.preview)
            ? initCfg.preview
            : (initCfg.sources.find((s) => s.id !== program) || initCfg.sources[0]).id)
        : 2);
      const [duration, setDuration] = useState(() => initCfg && typeof initCfg.duration === 'number' ? initCfg.duration : 3);
      const [transition, setTransition] = useState(() => initCfg && TRANSITIONS.indexOf(initCfg.transition) >= 0 ? initCfg.transition : 'fade');
      const [transitionId, setTransitionId] = useState(0);
      const [transitioning, setTransitioning] = useState(false);
      const [editingId, setEditingId] = useState(null);
      const [editValue, setEditValue] = useState('');
      const [outputOpen, setOutputOpen] = useState(false);
      // 面板 WebView 无自动播放豁免：首次用户交互前，PGM 视频静音播放（保证画面/进度正常），
      // 首次交互后解锁有声，避免浏览器拦截有声自动播放导致静默无声。
      const [audioUnlocked, setAudioUnlocked] = useState(false);
      // 独立 Master 主输出总线：全局增益 + 一键静音（vMix 风格，与单个源音量独立）。
      const [masterVolume, setMasterVolume] = useState(() => initCfg && typeof initCfg.masterVolume === 'number' ? initCfg.masterVolume : 100);
      const [masterMute, setMasterMute] = useState(() => !!(initCfg && initCfg.masterMute));
      const [outputOpening, setOutputOpening] = useState(false);
      const [rendererState, setRendererState] = useState(null); // {status, progress, bytes, total, error, ...}
      const rendererPollRef = useRef(null);
      const rendererAutoRetryRef = useRef(false);
      const rendererRetryTimerRef = useRef(null);
      const [outputInfo, setOutputInfo] = useState('');
      const [outputError, setOutputError] = useState(false);
      // 媒体：上传中标记 / 轮播设置
      const [mediaBusy, setMediaBusy] = useState(false);
      const [mediaStatus, setMediaStatus] = useState('');
      const [mediaStatusIsError, setMediaStatusIsError] = useState(false);
      const dropBusyRef = useRef(0); // 并发拖入：正在注册的文件数，归零才解除 busy
      const [slideEnabled, setSlideEnabled] = useState(() => !!(initCfg && initCfg.slideEnabled));
      const [slideInterval, setSlideInterval] = useState(() => initCfg && typeof initCfg.slideInterval === 'number' ? initCfg.slideInterval : 5);
      const [configMsg, setConfigMsg] = useState('');
      // Host 磁盘校正完成前不自动写 Host，避免首屏默认配置覆盖磁盘上已保存的配置。
      const hostInitRef = useRef(false);
      // 后台运行握手：完成前不推送，避免旧序号被 Host 单调序号拒绝 / 覆盖 Host 权威状态。
      const hostHandshakeDoneRef = useRef(false);
      const syncOutputRef = useRef(null);
      const [pgmDuration, setPgmDuration] = useState(0);
      const [pvDuration, setPvDuration] = useState(0);
      const [settingsId, setSettingsId] = useState(null);
      const [settingsTab, setSettingsTab] = useState('title'); // 设置弹窗当前标签页: title/sub/play/transform/crop
      const [helpOpen, setHelpOpen] = useState(false);
      const [ovChannels, setOvChannels] = useState(() => normalizeOvChannels(initCfg && initCfg.ovChannels));
      const [dragOver, setDragOver] = useState(false);
      // 列表播放（vMix Playlist）：条目 {id, sourceId, duration(0=用视频时长), transition(''=全局)}
      const [playlist, setPlaylist] = useState(() => (initCfg && Array.isArray(initCfg.playlist) ? initCfg.playlist.map((x) => Object.assign({}, x)) : []));
      const [playlistLoop, setPlaylistLoop] = useState(() => !!(initCfg && initCfg.playlistLoop));
      const [playlistActive, setPlaylistActive] = useState(false);
      const [playlistIndex, setPlaylistIndex] = useState(-1);
      const [plMsg, setPlMsg] = useState('');
      const [plDragOver, setPlDragOver] = useState(false);

      const fileInputRef = useRef(null);
      const configFileRef = useRef(null);
      const targetSourceRef = useRef(null);
      const slideTimerRef = useRef(null);
      const timerRef = useRef(null);
      const durationMapRef = useRef({}); // 每个视频源的真实时长，供循环取模与 seek 使用
      const openedRef = useRef(false);
      const openingRef = useRef(false);
      const panelRef = useRef(null);
      const sourcesRef = useRef(sources); sourcesRef.current = sources;
      const programRef = useRef(program); programRef.current = program;
      const previewRef = useRef(preview); previewRef.current = preview;
      const durationRef = useRef(duration); durationRef.current = duration;
      const settingsIdRef = useRef(settingsId); settingsIdRef.current = settingsId;
      const helpOpenRef = useRef(helpOpen); helpOpenRef.current = helpOpen;
      const ovChannelsRef = useRef(ovChannels); ovChannelsRef.current = ovChannels;
      const transitioningRef = useRef(transitioning); transitioningRef.current = transitioning;
      const transitionIdRef = useRef(0); transitionIdRef.current = transitionId;
      const playlistRef = useRef(playlist); playlistRef.current = playlist;
      const playlistIndexRef = useRef(-1); playlistIndexRef.current = playlistIndex;
      const playlistActiveRef = useRef(false); playlistActiveRef.current = playlistActive;
      const playlistLoopRef = useRef(false); playlistLoopRef.current = playlistLoop;
      const playlistTimerRef = useRef(null);
      const playlistDurRef = useRef(duration); playlistDurRef.current = duration;
      const playlistTransRef = useRef(transition); playlistTransRef.current = transition;
      const sourcesVerRef = useRef(0); sourcesVerRef.current = sources;
      // 音频混音台：所有实时值走 ref，避免 rAF / ref 回调拿到过期闭包。
      const masterVolumeRef = useRef(masterVolume); masterVolumeRef.current = masterVolume;
      const masterMuteRef = useRef(masterMute); masterMuteRef.current = masterMute;
      const audioUnlockedRef = useRef(audioUnlocked); audioUnlockedRef.current = audioUnlocked;
      const outputOpenRef = useRef(outputOpen); outputOpenRef.current = outputOpen;
      const audioRef = useRef({ ctx: null, master: null, nodes: new Map(), levels: new Map(), peaks: new Map(), peakVal: new Map(), peakAt: new Map(), clips: new Map(), srcCache: new WeakMap(), frame: 0, lastPaint: 0 });
      // 字幕源占用节目通道时，底层画面保持上一次的普通节目源，继续播放。
      const lastNonTitleProgramRef = useRef(initCfg
        ? (initCfg.sources.some((s) => s.id === initCfg.program && s.kind !== 'TITLE') ? initCfg.program
          : (initCfg.sources.find((s) => s.kind !== 'TITLE') || initCfg.sources[0]).id)
        : 1);

      // 列表播放条目的源名查找：必须在 DirectorPanel 内部，才能访问 sourcesRef。
      function sourceName(id) {
        const s = sourcesRef.current.find((x) => x.id === id);
        return s ? s.name : t('playlistNoSource');
      }

      // ===== 音频混音台引擎（Web Audio）=====
      // 每个视频元素只建一次 MediaElementAudioSourceNode：
      //   src → meterGain → analyser → 静音 sink → destination（仅供 VU 取电平，不发声）
      //   src → outGain → masterGain → destination（面板监听，只有 PGM 元素且输出未开时才出声）
      // 输出窗口是独立进程，音频由它自己承担；面板只做监视，避免所有源同时发声。
      function audibleLevel(src) {
        if (!src || src.kind === 'TITLE') return 0;
        const anySolo = sourcesRef.current.some((x) => x.solo);
        const afvOn = !src.afv || src.id === programRef.current
          || (ovChannelsRef.current || []).some((ch) => ch.on && ch.sourceId === src.id);
        if (!afvOn || src.muted || (anySolo && !src.solo)) return 0;
        return Math.max(0, Math.min(100, Number(src.volume) || 0)) / 100;
      }
      function ensureAudio() {
        const a = audioRef.current;
        if (a.ctx) { if (a.ctx.state === 'suspended') a.ctx.resume().catch(() => {}); return a; }
        try {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          if (!Ctor) return a;
          const ctx = new Ctor();
          const master = ctx.createGain();
          master.gain.value = masterMuteRef.current ? 0 : masterVolumeRef.current / 100;
          master.connect(ctx.destination);
          a.ctx = ctx; a.master = master;
        } catch (_) {}
        return a;
      }
      function registerVideo(el, id, role) {
        const a = audioRef.current;
        const key = id + ':' + role;
        // 只摘下游支路并可断开源节点的输出边；MediaElementAudioSourceNode 本身保持有效，
        // 同一个 <video> 元素只能 createMediaElementSource 一次（第二次必抛 InvalidStateError）。
        const detach = (n) => {
          try { n.src.disconnect(); n.meter.disconnect(); n.out.disconnect(); n.an.disconnect(); n.sink.disconnect(); } catch (_) {}
          try { if (n.el) n.el.__vdAudioConnected = false; } catch (_) {}
        };
        if (!el) {
          // React 的 inline ref 每次渲染都会先用 null 调用旧 ref 再用节点调用新 ref。
          // 这里绝不能销毁源节点，只需摘掉下游并允许下一次以同一元素重新接线。
          const n = a.nodes.get(key);
          if (n) { detach(n); a.nodes.delete(key); }
          return;
        }
        if (typeof el.play !== 'function') return;
        const aa = ensureAudio();
        if (!aa.ctx) return;
        const n0 = a.nodes.get(key);
        if (n0 && n0.el === el) {
          // 同一元素同一槽位：仅更新元数据，避免重建图
          n0.id = id; n0.role = role;
          syncGains();
          return;
        }
        // 元素级缓存：同一 <video> 的源节点只创建一次，跨 ref 重绑/换源复用
        let cached = a.srcCache.get(el);
        if (!cached || cached.ctx !== aa.ctx) {
          try {
            const src = aa.ctx.createMediaElementSource(el);
            cached = { ctx: aa.ctx, src: src };
            a.srcCache.set(el, cached);
          } catch (_) { return; }
        }
        if (n0) { detach(n0); a.nodes.delete(key); }
        // 同一 DOM 元素被 React 复用到别的槽位（如 PGM 换源）时，先摘掉旧下游
        a.nodes.forEach((m, k) => { if (m.el === el) { detach(m); a.nodes.delete(k); } });
        try {
          const meter = aa.ctx.createGain(); meter.gain.value = 0;
          const an = aa.ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.55;
          const sink = aa.ctx.createGain(); sink.gain.value = 0; // 保持图被拉取，但不发声
          const out = aa.ctx.createGain(); out.gain.value = 0;
          cached.src.connect(meter); meter.connect(an); an.connect(sink); sink.connect(aa.ctx.destination);
          cached.src.connect(out); out.connect(aa.master);
          a.nodes.set(key, { el: el, id: id, role: role, src: cached.src, meter: meter, an: an, out: out, sink: sink,
            data: new Float32Array(an.fftSize) });
          // 音频已接入 Web Audio 图。analyser 要取到真实信号，元素必须取消静音并把音量归一；
          // 但首次交互前若强行 unmute，Chromium 自动播放策略会暂停视频，因此仅解锁后执行。
          try {
            el.__vdAudioConnected = true;
            el.__vdAudioUnlocked = !!audioUnlockedRef.current;
            if (el.__vdAudioUnlocked) { el.muted = false; el.volume = 1; }
          } catch (_) {}
          syncGains();
        } catch (_) {}
      }
      // 一键混音操作：全部静音/取消、清除所有 Solo（标题源无音频，跳过）
      function muteAllSources() {
        setSources((list) => {
          const anyOn = list.some((s) => s.kind !== 'TITLE' && !s.muted);
          return list.map((s) => s.kind === 'TITLE' ? s : (s.muted === anyOn ? s : { ...s, muted: anyOn }));
        });
      }
      function clearAllSolo() {
        setSources((list) => list.map((s) => s.solo ? { ...s, solo: false } : s));
      }
      function syncGains() {
        const a = audioRef.current;
        if (!a.ctx) return;
        const mv = masterMuteRef.current ? 0 : masterVolumeRef.current / 100;
        try { a.master.gain.value = mv; } catch (_) {}
        a.nodes.forEach((n) => {
          const src = sourcesRef.current.find((x) => x.id === n.id);
          const lv = audibleLevel(src);
          try {
            n.meter.gain.value = lv * mv;
            n.out.gain.value = (n.role === 'pgm' && !outputOpenRef.current && audioUnlockedRef.current) ? lv : 0;
          } catch (_) {}
        });
      }

      useEffect(() => () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        // 修复崩溃：卸载时清理所有长时效定时器，避免闭包持有整个面板 state 累积。
        if (rendererPollRef.current) { clearInterval(rendererPollRef.current); rendererPollRef.current = null; }
        if (rendererRetryTimerRef.current) { clearTimeout(rendererRetryTimerRef.current); rendererRetryTimerRef.current = null; }
        if (playlistTimerRef.current) { clearTimeout(playlistTimerRef.current); playlistTimerRef.current = null; }
        if (slideTimerRef.current) { clearInterval(slideTimerRef.current); slideTimerRef.current = null; }
        // 输出窗口是独立 Edge kiosk 进程，不应随面板刷新/卸载而关闭。
        // 只有顶栏「关闭输出」按钮（closeOutput）才真正关闭它；面板重新挂载时
        // 由 /status 恢复 openedRef。这样刷新面板不会中断导播输出。
      }, []);

      // 首次用户交互解锁面板音频：在此之前 PGM 静音播放（规避 Chromium 有声自动播放拦截）。
      useEffect(() => {
        if (audioUnlocked) return undefined;
        const unlock = () => {
          setAudioUnlocked(true);
          // 用户手势上下文内取消所有已接入 Web Audio 元素的静音并恢复播放：
          // 既让 VU 电平开始跳动，也不会触发 Chromium 自动播放拦截。
          const a = audioRef.current;
          if (a.ctx && a.ctx.state === 'suspended') a.ctx.resume().catch(() => {});
          a.nodes.forEach((n) => {
            n.el.__vdAudioUnlocked = true;
            try { n.el.muted = false; n.el.volume = 1; const pr = n.el.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (_) {}
          });
        };
        const opts = { capture: true, once: true };
        window.addEventListener('pointerdown', unlock, opts);
        window.addEventListener('keydown', unlock, opts);
        return () => {
          window.removeEventListener('pointerdown', unlock, opts);
          window.removeEventListener('keydown', unlock, opts);
        };
      }, [audioUnlocked]);

      // 推子/静音/Solo/AFV/Master/输出开关变化时重算 Web Audio 增益。
      useEffect(() => { ensureAudio(); syncGains(); },
        [audioUnlocked, masterVolume, masterMute, sources, ovChannels, program, outputOpen]);

      // VU 电平表：rAF 采集 analyser，50ms 直写 DOM（不触发 React 重渲染）。
      useEffect(() => {
        const a = audioRef.current;
        let live = true;
        function frame() {
          if (!live) return;
          const ctx = a.ctx;
          if (ctx && ctx.state === 'running') {
            let masterSq = 0, masterMx = 0;
            const tNow = performance.now();
            a.nodes.forEach((n) => {
              let sum = 0, mx = 0;
              try { n.an.getFloatTimeDomainData(n.data); } catch (_) { return; }
              for (let i = 0; i < n.data.length; i++) {
                const v = n.data[i]; sum += v * v;
                const av = v < 0 ? -v : v; if (av > mx) mx = av;
              }
              const rms = Math.sqrt(sum / n.data.length);
              const pct = rms < 0.002 ? 0 : Math.min(100, Math.round(rms * 320));
              const key = n.id + ':' + n.role;
              const prev = a.levels.get(key) || 0;
              a.levels.set(key, pct > prev ? pct : Math.max(pct, prev * 0.86));
              // 峰值保持：上升立即跟随，保持 900ms 后缓慢回落
              const prevPeak = a.peaks.get(key) || 0;
              if (pct >= prevPeak) { a.peaks.set(key, pct); a.peakVal.set(key, pct); a.peakAt.set(key, tNow); }
              else {
                const held = tNow - (a.peakAt.get(key) || 0);
                const anchor = a.peakVal.get(key) || prevPeak;
                a.peaks.set(key, held < 900 ? anchor : Math.max(pct, anchor - (held - 900) * 0.08));
              }
              // 削波：采样峰值接近满刻度点亮 CLIP 灯（保持 1200ms，由 DOM 写入判断）
              if (mx > masterMx) masterMx = mx;
              if (mx >= 0.97) a.clips.set(key, tNow);
            });
            // 主电平：每个源只计一次（优先 PGM 槽位），避免同一源的多份监看节点
            // 电平平方累加造成约 +4.8dB 虚高
            const counted = new Set();
            const countNode = (n) => {
              if (counted.has(n.id)) return;
              counted.add(n.id);
              const lv = a.levels.get(n.id + ':' + n.role) || 0;
              masterSq += lv * lv / 10000;
            };
            a.nodes.forEach((n) => { if (n.role === 'pgm') countNode(n); });
            a.nodes.forEach((n) => countNode(n));
            a.levels.set('master', Math.min(100, Math.round(Math.sqrt(masterSq) * 100)));
             const mp = a.levels.get('master'), mpk = a.peaks.get('master') || 0;
             if (mp >= mpk) { a.peaks.set('master', mp); a.peakVal.set('master', mp); a.peakAt.set('master', tNow); }
             else { const held = tNow - (a.peakAt.get('master') || 0); const anchor = a.peakVal.get('master') || mpk; a.peaks.set('master', held < 900 ? anchor : Math.max(mp, anchor - (held - 900) * 0.08)); }
             if (masterMx >= 0.97) a.clips.set('master', tNow);
            const now = performance.now();
            if (now - a.lastPaint > 50) {
              a.lastPaint = now;
              const bars = (panelRef.current || document).querySelectorAll('.vd-vu[data-src]');
              for (let i = 0; i < bars.length; i++) {
                const bar = bars[i], src = bar.getAttribute('data-src'), kids = bar.children;
                if (kids[0]) kids[0].style.height = (a.levels.get(src) || 0) + '%';
                if (kids[1]) kids[1].style.bottom = Math.min(98, a.peaks.get(src) || 0) + '%';
                if (kids[2]) {
                  const ct = a.clips.get(src) || 0;
                  const clipped = ct > 0 && (now - ct < 1200);
                  if (clipped !== bar.classList.contains('is-clip')) bar.classList.toggle('is-clip', clipped);
                }
              }
            }
          }
          a.frame = requestAnimationFrame(frame);
        }
        a.frame = requestAnimationFrame(frame);
        return () => {
          live = false;
          if (a.frame) cancelAnimationFrame(a.frame);
          a.nodes.forEach((n) => { try { n.src.disconnect(); n.meter.disconnect(); n.out.disconnect(); n.an.disconnect(); n.sink.disconnect(); } catch (_) {} });
          a.nodes.clear();
          a.levels.clear(); a.peaks.clear(); a.peakVal.clear(); a.peakAt.clear(); a.clips.clear();
          a.srcCache = new WeakMap();
          if (a.ctx) { try { a.ctx.close(); } catch (_) {} a.ctx = null; a.master = null; }
        };
      }, []);

      // 配置自动保存：localStorage + Host 磁盘双写（媒体文件本体由 Host 保存，不写入配置）。
      useEffect(() => {
        const cfg = serializeConfig({
          sources, program, preview, duration, transition,
          slideEnabled, slideInterval, nextSourceId, ovChannels, playlist, playlistLoop,
          masterVolume, masterMute, mediaDurations: durationMapRef.current, nextPlaylistId,
        });
        try { localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg)); } catch (e) { /* storage unavailable or full */ }
        if (hostInitRef.current) {
          fetch(OUTPUT_ORIGIN + '/config', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cfg),
          }).catch(() => {});
        }
      }, [sources, program, preview, duration, transition, slideEnabled, slideInterval, ovChannels, playlist, playlistLoop, masterVolume, masterMute]);

      // Host 接管握手：面板重挂后拉回 Host 的权威状态。必须抬高本地序号，
      // 否则 Host 接管期间推的 seq 更高，面板自己的 POST 会被单调序号拒绝。
      function applyHostSnapshot() {
        fetch(OUTPUT_ORIGIN + '/automation/sync')
          .then((r) => (r.ok ? r.json() : null))
          .then((info) => {
            if (info) {
              const st = info.state || {};
              const au = info.automation || {};
              if (typeof st.seq === 'number' && st.seq > stateSeq) stateSeq = st.seq;
              // 仅当 Host 确实接管过（或列表仍在播放）时才覆盖本地状态；
              // 首次打开面板时 Host 状态与配置一致，无需覆盖。
              if (info.hostAuthoritative || (au.playlistActive && au.playlistIndex >= 0)) {
                if (typeof au.program === 'number') { setProgram(au.program); programRef.current = au.program; }
                if (typeof au.preview === 'number') { setPreview(au.preview); previewRef.current = au.preview; }
                if (typeof au.playlistActive === 'boolean') { setPlaylistActive(au.playlistActive); playlistActiveRef.current = au.playlistActive; }
                if (typeof au.playlistIndex === 'number') { setPlaylistIndex(au.playlistIndex); playlistIndexRef.current = au.playlistIndex; }
                if (typeof au.transitionId === 'number') { setTransitionId(au.transitionId); transitionIdRef.current = au.transitionId; }
                if (typeof au.mediaId === 'number' && typeof st.mediaTime === 'number') {
                  patchSource(au.mediaId, { mediaTime: st.mediaTime });
                }
                if (au.mediaDurations && typeof au.mediaDurations === 'object') {
                  durationMapRef.current = Object.assign({}, au.mediaDurations);
                }
                // 后台接管期间列表可能已推进到新条目；面板重挂后必须按当前条目重建定时器，
                // 否则图片/无真实时长的条目会因 timer=null 永久卡死（视频条目靠 250ms 时钟仍可推进）。
                if (playlistActiveRef.current && playlistIndexRef.current >= 0) {
                  clearPlaylistTimer();
                  const curEntry = playlistRef.current[playlistIndexRef.current];
                  if (curEntry) {
                    const dur = playlistEntryDuration(curEntry);
                    playlistTimerRef.current = setTimeout(() => advancePlaylist(playlistIndexRef.current, 'timer'), Math.max(0.2, dur) * 1000);
                  }
                }
              }
            }
            hostHandshakeDoneRef.current = true;
            if (syncOutputRef.current) syncOutputRef.current();
          })
          .catch(() => {
            hostHandshakeDoneRef.current = true;
            if (syncOutputRef.current) syncOutputRef.current();
          });
      }

      // 启动异步校正：从 Host 磁盘恢复（localStorage 在 dsh-app://app 下可能不持久）。
      // 用 initCfg.savedAt（首屏捕获、尚未被自动保存 effect 覆盖）比较，谁新用谁。
      useEffect(() => {
        let cancelled = false;
        fetch(OUTPUT_ORIGIN + '/config')
          .then((r) => (r.ok ? r.json() : null))
          .then((cfg) => {
            if (cancelled) return;
            const localSavedAt = (initCfg && typeof initCfg.savedAt === 'number') ? initCfg.savedAt : -1;
            const hostNewer = cfg && validConfig(cfg) && typeof cfg.savedAt === 'number' && cfg.savedAt > localSavedAt;
            if (hostNewer) {
              const maxId = cfg.sources.reduce((m, x) => Math.max(m, x.id), 0);
              if (maxId + 1 > nextSourceId) nextSourceId = maxId + 1;
              if ((Number(cfg.nextSourceId) || 0) > nextSourceId) nextSourceId = Number(cfg.nextSourceId);
              setSources(cfg.sources.map((x) => Object.assign({}, x)));
              setProgram(cfg.sources.some((x) => x.id === cfg.program) ? cfg.program : cfg.sources[0].id);
              const restoredPreviewHost = cfg.sources.some((x) => x.id === cfg.preview) ? cfg.preview : (cfg.sources.find((x) => x.id !== cfg.program) || cfg.sources[0]).id;
              setPreview(restoredPreviewHost);
              prevPreviewIdRef.current = restoredPreviewHost;
              setDuration(typeof cfg.duration === 'number' ? cfg.duration : 3);
              setTransition(TRANSITIONS.indexOf(cfg.transition) >= 0 ? cfg.transition : 'fade');
              setMasterVolume(typeof cfg.masterVolume === 'number' ? cfg.masterVolume : 100);
              setMasterMute(!!cfg.masterMute);
              if (cfg.mediaDurations && typeof cfg.mediaDurations === 'object') {
                durationMapRef.current = Object.assign({}, cfg.mediaDurations);
              }
              if (Number(cfg.nextPlaylistId) > 0) nextPlaylistId = Number(cfg.nextPlaylistId);
              setSlideEnabled(!!cfg.slideEnabled);
              setSlideInterval(typeof cfg.slideInterval === 'number' ? cfg.slideInterval : 5);
              if (Array.isArray(cfg.playlist)) {
                setPlaylist(cfg.playlist.map((x) => Object.assign({}, x)));
                for (const pl of cfg.playlist) if (Number(pl.id) >= nextPlaylistId) nextPlaylistId = Number(pl.id) + 1;
              }
              setPlaylistLoop(!!cfg.playlistLoop);
              const migrated = migrateOvChannels(cfg, normalizeOvChannels(cfg.ovChannels));
              setOvChannels(migrated.channels);
              if (migrated.migrated) setConfigMsg(t('configMigrated'));
              const nonTitle = cfg.sources.find((x) => x.id === cfg.program && x.kind !== 'TITLE')
                || cfg.sources.find((x) => x.kind !== 'TITLE') || cfg.sources[0];
              lastNonTitleProgramRef.current = nonTitle.id;
              setConfigMsg(t('configLoaded'));
            }
            hostInitRef.current = true;
            const finalCfg = hostNewer ? cfg : serializeConfig({
              sources, program, preview, duration, transition,
              slideEnabled, slideInterval, nextSourceId, ovChannels, playlist, playlistLoop,
              masterVolume, masterMute, mediaDurations: durationMapRef.current, nextPlaylistId,
            });
            fetch(OUTPUT_ORIGIN + '/config', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(finalCfg),
            }).catch(() => {});
          })
          // 去重：只在外层调用一次 applyHostSnapshot，避免内层 fetch 未 return 导致双调用
          // （与心跳抢跑叠加时两次都拿 false，无法恢复到 Host 权威状态）。
          .catch(() => { hostInitRef.current = true; }).then(() => applyHostSnapshot());
        return () => { cancelled = true; };
      }, []);

      // 配置提示几秒后自动消失，避免旧消息误导。
      useEffect(() => {
        if (!configMsg) return;
        const id = setTimeout(() => setConfigMsg(''), 5000);
        return () => clearTimeout(id);
      }, [configMsg]);
      useEffect(() => {
        if (!plMsg) return;
        const id = setTimeout(() => setPlMsg(''), 2500);
        return () => clearTimeout(id);
      }, [plMsg]);

      // 媒体/拖入反馈几秒后自动消失（错误提示保留久一点，便于用户看清）。
      useEffect(() => {
        if (!mediaStatus) return;
        const id = setTimeout(() => setMediaStatus(''), mediaStatusIsError ? 6000 : 4000);
        return () => clearTimeout(id);
      }, [mediaStatus, mediaStatusIsError]);

      const programSource = sources.find((s) => s.id === program) || null;
      const previewSource = sources.find((s) => s.id === preview) || null;
      const settingsSource = settingsId === null ? null : (sources.find((s) => s.id === settingsId) || null);
      const pvHasVideo = !!(previewSource && previewSource.kind !== 'TITLE' && previewSource.mediaKind === 'video' && previewSource.mediaUrl);
      const programIsTitle = !!(programSource && programSource.kind === 'TITLE');
      const baseProgramSource = programIsTitle
        ? (sources.find((s) => s.id === lastNonTitleProgramRef.current) || null)
        : programSource;
      const anySolo = sources.some((s) => s.solo);
      // 面板发声同样经过 Master 总线（与输出页音量一致），静音/ Solo / Master 任一生效即静音。
      const pgmBaseMuted = !baseProgramSource || baseProgramSource.muted || (anySolo && !baseProgramSource.solo) || masterMute;
      const pgmVolume = pgmBaseMuted ? 0 : Math.round((baseProgramSource ? baseProgramSource.volume : 0) * masterVolume / 100);
      const pgmMuted = pgmVolume <= 0;
      // 记录最近一个非字幕的节目源：字幕源切到节目时底层画面保持它继续播放。
      useEffect(() => {
        const src = sourcesRef.current.find((s) => s.id === program);
        if (src && src.kind !== 'TITLE') lastNonTitleProgramRef.current = program;
      }, [program]);
      // 切换节目源/媒体后先清零时长，等待新视频 onLoadedMetadata 回填，避免进度条沿用上一个视频的时长。
      // 字幕源占用节目时，监视器/控制栏跟随底层画面源，时长也应随底图重置。
      useEffect(() => { setPgmDuration(0); }, [baseProgramSource && baseProgramSource.id, baseProgramSource && baseProgramSource.mediaUrl]);
      useEffect(() => { setPvDuration(0); }, [previewSource && previewSource.id, previewSource && previewSource.mediaUrl]);

      // 每个源可单独设置：切到节目后自动播放 / 从头重播。
      // 目标源是视频且带媒体时，按该源设置决定 mediaPlaying / mediaTime。
      useEffect(() => {
        const src = sourcesRef.current.find((s) => s.id === program);
        if (!src || src.mediaKind !== 'video' || !src.mediaUrl) return;
        const patch = {};
        if (src.autoReplay) { patch.mediaTime = 0; patch.mediaPlaying = true; }
        else if (src.autoPlay) { patch.mediaPlaying = true; }
        if (Object.keys(patch).length) patchSource(src.id, patch);
      }, [program]);

      // 源变成预览时自动停止播放：CUT/AUTO 后从节目退到预览的源、以及手动点选成为预览的源，
      // 都定格画面并停声。首次挂载（含从配置恢复）跳过，避免误停初始预览源。
      const prevPreviewIdRef = useRef(preview);
      useEffect(() => {
        if (prevPreviewIdRef.current === preview) return;
        prevPreviewIdRef.current = preview;
        // 数字键可能把当前节目源选成预览（p===v）；节目源必须继续播，绝不停它。
        if (preview === programRef.current) return;
        const src = sourcesRef.current.find((s) => s.id === preview);
        // 字幕源占用节目时，底图源虽退到预览，仍要继续为字幕画面播放，不能停。
        if (programRef.current !== null && sourcesRef.current.find((s) => s.id === programRef.current)) {
          const pgm = sourcesRef.current.find((s) => s.id === programRef.current);
          if (pgm && pgm.kind === 'TITLE' && src && src.id === lastNonTitleProgramRef.current) return;
        }
        if (src && src.mediaKind === 'video' && src.mediaPlaying) {
          patchSource(src.id, { mediaPlaying: false });
        }
      }, [preview]);

      // 计算真正推送给输出页的状态：节目是字幕源时，画面用底层源 + 叠加字幕文字。
      function effectiveOutput(src) {
        const isTitle = !!(src && src.kind === 'TITLE');
        const base = isTitle
          ? (sourcesRef.current.find((s) => s.id === lastNonTitleProgramRef.current) || null)
          : src;
        const anySoloNow = sourcesRef.current.some((s) => s.solo);
        // AFV：开启后仅当该源处于节目或任一叠加通道上屏时才出声；未开启则常开。
        const afvOn = !base || !base.afv || (base.id === programRef.current)
          || (ovChannelsRef.current || []).some((ch) => ch.on && ch.sourceId === base.id);
        const audibleNow = !!base && afvOn && !base.muted && (!anySoloNow || base.solo) && !masterMute;
        const outVol = audibleNow ? Math.round((base.volume || 0) * (masterVolume / 100)) : 0;
        const muted = outVol <= 0;
        return {
          base,
          id: base ? base.id : 0,
          name: base ? base.name : '',
          color: base ? base.color : '#3f6fd8',
          overlayEnabled: isTitle,
          overlayTitle: isTitle ? (src.titleText || '') : '',
          overlaySubtitle: isTitle ? (src.subtitleText || '') : '',
          titleFontFamily: isTitle ? (src.titleFontFamily || '') : '',
          titleFontSize: isTitle ? src.titleFontSize : undefined,
          titleColor: isTitle ? (src.titleColor || '') : '',
          titleStroke: isTitle ? src.titleStroke : undefined,
          titleStrokeColor: isTitle ? (src.titleStrokeColor || '') : '',
          titleBg: isTitle ? (src.titleBg || '') : '',
          titleBgOpacity: isTitle ? src.titleBgOpacity : undefined,
          titleBold: isTitle ? !!src.titleBold : false,
          titleAlign: isTitle ? (src.titleAlign || '') : '',
          titleLineHeight: isTitle ? src.titleLineHeight : undefined,
          subFontFamily: isTitle ? (src.subFontFamily || '') : '',
          subFontSize: isTitle ? src.subFontSize : undefined,
          subColor: isTitle ? (src.subColor || '') : '',
          subStroke: isTitle ? src.subStroke : undefined,
          subStrokeColor: isTitle ? (src.subStrokeColor || '') : '',
          subBold: isTitle && typeof src.subBold === 'boolean' ? src.subBold : undefined,
          subAlign: isTitle ? (src.subAlign || '') : '',
          subLineHeight: isTitle ? src.subLineHeight : undefined,
          volume: outVol,
          muted,
          mediaKind: base ? base.mediaKind || '' : '',
          mediaUrl: base ? base.mediaUrl || '' : '',
          mediaTime: base ? base.mediaTime || 0 : 0,
          mediaPlaying: base ? !!base.mediaPlaying : false,
          mediaLoop: base ? !!base.mediaLoop : false,
          transformScale: base && typeof base.transformScale === 'number' ? base.transformScale : 1,
          transformX: base && typeof base.transformX === 'number' ? base.transformX : 0,
          transformY: base && typeof base.transformY === 'number' ? base.transformY : 0,
          transformOpacity: base && typeof base.transformOpacity === 'number' ? base.transformOpacity : 100,
          transformCropL: base && typeof base.transformCropL === 'number' ? base.transformCropL : 0,
          transformCropR: base && typeof base.transformCropR === 'number' ? base.transformCropR : 0,
          transformCropT: base && typeof base.transformCropT === 'number' ? base.transformCropT : 0,
          transformCropB: base && typeof base.transformCropB === 'number' ? base.transformCropB : 0,
        };
      }

      // 随 /state 推送给 Host 的运行时字段（不写磁盘配置）。Host 在面板卸载后
      // 依据这些字段建立自动化基线，继续推进列表/图片轮播/转场收尾。
      function hostRuntimeFields() {
        return {
          program: programRef.current, preview: previewRef.current,
          duration: durationRef.current, transition: transition,
          transitionId: transitionIdRef.current,
          masterVolume: masterVolumeRef.current, masterMute: masterMuteRef.current,
          playlistActive: playlistActiveRef.current, playlistIndex: playlistIndexRef.current,
          playlistLoop: playlistLoopRef.current, transitioning: transitioningRef.current,
          lastNonTitleProgram: lastNonTitleProgramRef.current,
          mediaDurations: durationMapRef.current,
        };
      }

      // 叠加层：所有启用叠加的源（含字幕源）按序号排好序，铺在节目底图之上。
      function buildChannelOverlays() {
        const cur = sourcesRef.current || [];
        const byId = {};
        cur.forEach((s) => { byId[s.id] = s; });
        return (ovChannelsRef.current || []).map((ch) => {
          const src = byId[ch.sourceId] || null;
          const kind = !src ? 'none'
            : (src.kind === 'TITLE' ? 'title' : (src.mediaKind === 'image' ? 'image' : src.mediaKind === 'video' ? 'video' : 'none'));
          return {
            ch: ch.id, on: !!ch.on && !!src, ver: ch.ver || 0, anim: ch.anim || 'fade',
            kind,
            title: src && src.kind === 'TITLE' ? (src.titleText || '') : '',
            subtitle: src && src.kind === 'TITLE' ? (src.subtitleText || '') : '',
            titleFontFamily: src && src.kind === 'TITLE' ? (src.titleFontFamily || '') : '',
            titleFontSize: src && src.kind === 'TITLE' ? src.titleFontSize : undefined,
            titleColor: src && src.kind === 'TITLE' ? (src.titleColor || '') : '',
            titleStroke: src && src.kind === 'TITLE' ? src.titleStroke : undefined,
            titleStrokeColor: src && src.kind === 'TITLE' ? (src.titleStrokeColor || '') : '',
            titleBg: src && src.kind === 'TITLE' ? (src.titleBg || '') : '',
            titleBgOpacity: src && src.kind === 'TITLE' ? src.titleBgOpacity : undefined,
            titleBold: src && src.kind === 'TITLE' ? !!src.titleBold : false,
            titleAlign: src && src.kind === 'TITLE' ? (src.titleAlign || '') : '',
            titleLineHeight: src && src.kind === 'TITLE' ? src.titleLineHeight : undefined,
            subFontFamily: src && src.kind === 'TITLE' ? (src.subFontFamily || '') : '',
            subFontSize: src && src.kind === 'TITLE' ? src.subFontSize : undefined,
            subColor: src && src.kind === 'TITLE' ? (src.subColor || '') : '',
            subStroke: src && src.kind === 'TITLE' ? src.subStroke : undefined,
            subStrokeColor: src && src.kind === 'TITLE' ? (src.subStrokeColor || '') : '',
            subBold: src && src.kind === 'TITLE' && typeof src.subBold === 'boolean' ? src.subBold : undefined,
            subAlign: src && src.kind === 'TITLE' ? (src.subAlign || '') : '',
            subLineHeight: src && src.kind === 'TITLE' ? src.subLineHeight : undefined,
            url: src ? (src.mediaUrl || '') : '',
            mediaTime: src ? (src.mediaTime || 0) : 0,
            mediaPlaying: src ? !!src.mediaPlaying : false,
            mediaLoop: src ? !!src.mediaLoop : false,
            transformScale: src && typeof src.transformScale === 'number' ? src.transformScale : 1,
            transformX: src && typeof src.transformX === 'number' ? src.transformX : 0,
            transformY: src && typeof src.transformY === 'number' ? src.transformY : 0,
            transformOpacity: src && typeof src.transformOpacity === 'number' ? src.transformOpacity : 100,
            transformCropL: src && typeof src.transformCropL === 'number' ? src.transformCropL : 0,
            transformCropR: src && typeof src.transformCropR === 'number' ? src.transformCropR : 0,
            transformCropT: src && typeof src.transformCropT === 'number' ? src.transformCropT : 0,
            transformCropB: src && typeof src.transformCropB === 'number' ? src.transformCropB : 0,
            z: ch.id,
          };
        });
      }
      // 通道变化轻推送：绕开 syncOutput 的转场守卫，保证上屏/下屏即时生效（P1-1）。
      function pushOverlaysNow(nextList) {
        if (!openedRef.current) return;
        const byId = {};
        const cur = sourcesRef.current || [];
        cur.forEach((s) => { byId[s.id] = s; });
        const overlays = (nextList || []).map((ch) => {
          const src = byId[ch.sourceId] || null;
          const kind = !src ? 'none' : (src.kind === 'TITLE' ? 'title' : (src.mediaKind === 'image' ? 'image' : src.mediaKind === 'video' ? 'video' : 'none'));
          return { ch: ch.id, on: !!ch.on && !!src, ver: ch.ver || 0, anim: ch.anim || 'fade', kind,
            title: src && src.kind === 'TITLE' ? (src.titleText || '') : '',
            subtitle: src && src.kind === 'TITLE' ? (src.subtitleText || '') : '',
            titleFontFamily: src && src.kind === 'TITLE' ? (src.titleFontFamily || '') : '',
            titleFontSize: src && src.kind === 'TITLE' ? src.titleFontSize : undefined,
            titleColor: src && src.kind === 'TITLE' ? (src.titleColor || '') : '',
            titleStroke: src && src.kind === 'TITLE' ? src.titleStroke : undefined,
            titleStrokeColor: src && src.kind === 'TITLE' ? (src.titleStrokeColor || '') : '',
            titleBg: src && src.kind === 'TITLE' ? (src.titleBg || '') : '',
            titleBgOpacity: src && src.kind === 'TITLE' ? src.titleBgOpacity : undefined,
            titleBold: src && src.kind === 'TITLE' ? !!src.titleBold : false,
            titleAlign: src && src.kind === 'TITLE' ? (src.titleAlign || '') : '',
            titleLineHeight: src && src.kind === 'TITLE' ? src.titleLineHeight : undefined,
            subFontFamily: src && src.kind === 'TITLE' ? (src.subFontFamily || '') : '',
            subFontSize: src && src.kind === 'TITLE' ? src.subFontSize : undefined,
            subColor: src && src.kind === 'TITLE' ? (src.subColor || '') : '',
            subStroke: src && src.kind === 'TITLE' ? src.subStroke : undefined,
            subStrokeColor: src && src.kind === 'TITLE' ? (src.subStrokeColor || '') : '',
            subBold: src && src.kind === 'TITLE' && typeof src.subBold === 'boolean' ? src.subBold : undefined,
            subAlign: src && src.kind === 'TITLE' ? (src.subAlign || '') : '',
            subLineHeight: src && src.kind === 'TITLE' ? src.subLineHeight : undefined,
            url: src ? (src.mediaUrl || '') : '', mediaTime: src ? (src.mediaTime || 0) : 0,
            mediaPlaying: src ? !!src.mediaPlaying : false, mediaLoop: src ? !!src.mediaLoop : false, z: ch.id,
            transformScale: src && typeof src.transformScale === 'number' ? src.transformScale : 1,
            transformX: src && typeof src.transformX === 'number' ? src.transformX : 0,
            transformY: src && typeof src.transformY === 'number' ? src.transformY : 0,
            transformOpacity: src && typeof src.transformOpacity === 'number' ? src.transformOpacity : 100,
            transformCropL: src && typeof src.transformCropL === 'number' ? src.transformCropL : 0,
            transformCropR: src && typeof src.transformCropR === 'number' ? src.transformCropR : 0,
            transformCropT: src && typeof src.transformCropT === 'number' ? src.transformCropT : 0,
            transformCropB: src && typeof src.transformCropB === 'number' ? src.transformCropB : 0 };
        });
        postStateHTTP({ overlays });
      }
      // 每个源卡片下方的通道按钮：点它把该源投到对应通道；该通道已是该源且上屏则下屏。
      // 一个源可同时上屏到多个通道（通道之间互不影响）。
      function sendSourceToChannel(sourceId, chId) {
        setOvChannels((list) => {
          const src = sourcesRef.current.find((s) => s.id === sourceId);
          const anim = (src && OV_ANIMS.indexOf(src.ovAnim) >= 0) ? src.ovAnim : 'fade';
          const next = list.map((c) => {
            if (c.id !== chId) return c;
            if (c.sourceId === sourceId) return Object.assign({}, c, { on: !c.on, ver: (c.ver || 0) + 1 });
            return Object.assign({}, c, { sourceId: sourceId, on: true, anim: anim, ver: (c.ver || 0) + 1 });
          });
          pushOverlaysNow(next);
          return next;
        });
      }
      // 转场模块里的通道按钮：切换某通道的上屏/下屏（仅对已指定源的通道生效）。
      function toggleChannelOn(chId) {
        setOvChannels((list) => {
          const next = list.map((c) => {
            if (c.id !== chId || !c.sourceId) return c;
            return Object.assign({}, c, { on: !c.on, ver: (c.ver || 0) + 1 });
          });
          pushOverlaysNow(next);
          return next;
        });
      }

      // 把当前完整导播状态推送到输出页（输出页每 500ms 轮询 /state）。
      const syncOutput = useCallback(() => {
        // 后台运行握手完成前不推送：Host 接管时 seq 更高，旧序号会被单调守卫拒绝。
        if (!hostHandshakeDoneRef.current) return;
        // 关键：不再用 openedRef / transitioningRef 当推送守卫。输出窗口是独立 kiosk 进程，
        // 面板刷新/重载后 openedRef 会归零，但窗口仍开着；转场期间也必须持续推送媒体/音量，
        // 否则转场 1-3 秒内节目进度/音量变化被冻结，输出与节目失步。
        // 推送到 Host /state 本身无害——窗口开着就会通过轮询/SSE 读到最新。
        const out = effectiveOutput(programSource);
        postStateHTTP({
          id: out.id, name: out.name, color: out.color,
          fs: t('fullscreen'), tag: t('outputTag'),
          transition, transitionId, transitionDur: duration * 1000,
          overlayEnabled: false, overlayTitle: '', overlaySubtitle: '',
          overlays: buildChannelOverlays(),
          volume: out.volume, muted: out.muted,
          mediaKind: out.mediaKind, mediaUrl: out.mediaUrl,
          mediaTime: out.mediaTime, mediaPlaying: out.mediaPlaying, mediaLoop: out.mediaLoop,
          transformScale: out.transformScale, transformX: out.transformX, transformY: out.transformY, transformOpacity: out.transformOpacity,
          transformCropL: out.transformCropL, transformCropR: out.transformCropR, transformCropT: out.transformCropT, transformCropB: out.transformCropB,
          ...hostRuntimeFields(),
        });
      }, [
        programSource && programSource.id, programSource && programSource.kind,
        programSource && programSource.name, programSource && programSource.titleText,
        programSource && programSource.subtitleText, programSource && programSource.color, t,
        transition, transitionId, duration,
        baseProgramSource && baseProgramSource.id, baseProgramSource && baseProgramSource.name,
        baseProgramSource && baseProgramSource.volume,
        baseProgramSource && baseProgramSource.muted, baseProgramSource && baseProgramSource.mediaKind,
        baseProgramSource && baseProgramSource.mediaUrl, baseProgramSource && baseProgramSource.mediaTime,
        baseProgramSource && baseProgramSource.mediaPlaying, baseProgramSource && baseProgramSource.mediaLoop,
        baseProgramSource && baseProgramSource.transformScale, baseProgramSource && baseProgramSource.transformX,
        baseProgramSource && baseProgramSource.transformY, baseProgramSource && baseProgramSource.transformOpacity,
        baseProgramSource && baseProgramSource.transformCropL, baseProgramSource && baseProgramSource.transformCropR,
        baseProgramSource && baseProgramSource.transformCropT, baseProgramSource && baseProgramSource.transformCropB,
        anySolo, masterVolume, masterMute,
        sources, ovChannels, // 叠加通道的上屏/下屏/源/动画变化需要重推
      ]);
      syncOutputRef.current = syncOutput;
      useEffect(() => { syncOutput(); }, [syncOutput]);

      // 在线心跳：即便画面静止（没有视频/没有状态变化）也持续告知 Host 面板在线，
      // 否则 4 秒后 Host 会误判面板离线而接管。心跳只带 presence，输出页忽略该字段。
      useEffect(() => {
        // 握手完成前不发心跳：否则慢路径下心跳先到 Host，会把 hostAuthoritative 提前交还，
        // 使 applyHostSnapshot 拿不到权威状态而丢失 Host 接管期间的推进结果。
        const id = setInterval(() => {
          if (!hostHandshakeDoneRef.current) return;
          postStateHTTP({ presence: { at: Date.now() } });
        }, 1000);
        return () => clearInterval(id);
      }, []);

      // 面板刷新后 openedRef 归零，但输出窗口是独立 Edge kiosk 进程，刷新不影响它。
      // 挂载时查询 Host 的真实开关状态并恢复；否则 syncOutput 的守卫会跳过所有状态推送
      // （含裁剪/变换/叠加通道），表现为"调了没反应"。
      useEffect(() => {
        let cancelled = false;
        let timer = null;
        const check = () => {
          if (cancelled) return;
          fetch(OUTPUT_ORIGIN + '/status').then((r) => r.json()).then((info) => {
            if (cancelled) return;
            if (openedRef.current) { if (timer) clearInterval(timer); return; }
            if (info && info.open === true) {
              openedRef.current = true;
              setOutputOpen(true);
              setOutputError(false);
              if (timer) clearInterval(timer);
              syncOutput();
            }
          }).catch(() => {});
        };
        check();
        // 服务可能在面板挂载时还没起来；持续重试直到检测到输出窗口或卸载
        timer = setInterval(check, 2000);
        return () => { cancelled = true; if (timer) clearInterval(timer); };
      }, []);

      async function openOutput() {
        if (openedRef.current || openingRef.current) return;
        openingRef.current = true;
        setOutputOpening(true);
        let launched = false, target = 'primary', infoWayland = false, detailShown = false;
        try {
          try {
            const r = await fetch(OUTPUT_ORIGIN + '/ping');
            if (!r.ok) throw new Error('ping failed');
          } catch (_) {
            setOutputError(true);
            setOutputInfo(t('hostUnreachable'));
            return;
          }
          const out = effectiveOutput(programSource);
          await postStateHTTP({
            closed: false,
            id: out.id, name: out.name, color: out.color,
            fs: t('fullscreen'), tag: t('outputTag'), closedText: t('closedText'),
            transition, transitionId, transitionDur: duration * 1000,
            overlayEnabled: false, overlayTitle: '', overlaySubtitle: '',
            overlays: buildChannelOverlays(),
            volume: out.volume, muted: out.muted,
            mediaKind: out.mediaKind, mediaUrl: out.mediaUrl,
            mediaTime: out.mediaTime, mediaPlaying: out.mediaPlaying, mediaLoop: out.mediaLoop,
            transformScale: out.transformScale, transformX: out.transformX, transformY: out.transformY, transformOpacity: out.transformOpacity,
            transformCropL: out.transformCropL, transformCropR: out.transformCropR, transformCropT: out.transformCropT, transformCropB: out.transformCropB,
          });
          const lang = navigator.language || 'zh-CN';
          try {
            const r = await fetch(OUTPUT_ORIGIN + '/open?lang=' + encodeURIComponent(lang), { method: 'POST' });
            if (r.ok) {
              const info = await r.json().catch(() => ({}));
              launched = info.ok === true;
              target = info.target || 'primary';
              if (!launched && info.error) {
                detailShown = true;
                setOutputInfo(t('outputOpenErrorDetail').replace('{err}', info.error));
              }
              if (!launched && info.needRenderer) {
                detailShown = true;
                setOutputInfo(t('rendererNeedInstall'));
                setRendererState({ status: 'need-install', progress: 0, bytes: 0, total: 0, error: '' });
              }
              if (launched && info.warning) {
                // /open 明确回报无法保证定位到扩展屏时，才给出警告；
                // Wayland+Xwayland+副屏几何已知时 target='secondary'、无 warning，表示已成功定位。
                infoWayland = true;
                if (info.warning === 'secondary-unknown-on-wayland') setOutputInfo(t('secondaryManualWarn'));
                else setOutputInfo(t('waylandWarn'));
              }
            }
          } catch (_) { /* handled below */ }
          if (!launched) {
            setOutputError(true);
            if (!detailShown) setOutputInfo(t('outputOpenError'));
            await postStateHTTP({ closed: true });
            return;
          }
          resetRendererPrompt();
          openedRef.current = true;
          setOutputOpen(true);
          setOutputError(false);
          if (!infoWayland) {
            setOutputInfo(target === 'secondary' ? t('outputInfo') : t('outputInfoPrimary'));
          }
        } finally {
          openingRef.current = false;
          setOutputOpening(false);
        }
      }

      function resetRendererPrompt() {
        if (rendererPollRef.current) { clearInterval(rendererPollRef.current); rendererPollRef.current = null; }
        if (rendererRetryTimerRef.current) { clearTimeout(rendererRetryTimerRef.current); rendererRetryTimerRef.current = null; }
        rendererAutoRetryRef.current = false;
        setRendererState(null);
      }
      async function pollRenderer() {
        try {
          const r = await fetch(OUTPUT_ORIGIN + '/renderer/status');
          if (!r.ok) return;
          const st = await r.json();
          // 审查 P2-c：idle 是“无安装任务”，不是就绪；cancel 后的在途轮询不得显示“已就绪”。
          if (st.status !== 'idle') setRendererState(st);
          if (st.status === 'ready') {
            if (rendererPollRef.current) { clearInterval(rendererPollRef.current); rendererPollRef.current = null; }
            if (rendererRetryTimerRef.current) { clearTimeout(rendererRetryTimerRef.current); rendererRetryTimerRef.current = null; }
            setOutputInfo(t('rendererReady'));
            if (!rendererAutoRetryRef.current) {
              rendererAutoRetryRef.current = true;
              if (rendererRetryTimerRef.current) clearTimeout(rendererRetryTimerRef.current);
              rendererRetryTimerRef.current = setTimeout(() => { rendererRetryTimerRef.current = null; openOutput(); }, 400);
            }
          } else if (st.status === 'error') {
            if (rendererPollRef.current) { clearInterval(rendererPollRef.current); rendererPollRef.current = null; }
            if (rendererRetryTimerRef.current) { clearTimeout(rendererRetryTimerRef.current); rendererRetryTimerRef.current = null; }
          }
        } catch (_) { /* 服务暂时不可达，下一轮继续 */ }
      }
      async function installRendererEngine() {
        if (rendererPollRef.current) clearInterval(rendererPollRef.current);
        if (rendererRetryTimerRef.current) { clearTimeout(rendererRetryTimerRef.current); rendererRetryTimerRef.current = null; }
        rendererAutoRetryRef.current = false;
        setRendererState({ status: 'starting', progress: 0, bytes: 0, total: 0, error: '', binary: '' });
        setOutputInfo(t('rendererStarting'));
        try {
          // 鉴权只依赖服务端 Origin 白名单（token 不再经无鉴权 GET 下发）。
          const r = await fetch(OUTPUT_ORIGIN + '/renderer/install', { method: 'POST' });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const st = await r.json().catch(() => ({}));
          setRendererState(st.status ? st : { status: 'downloading', progress: 0, bytes: 0, total: 0, error: '' });
          rendererPollRef.current = setInterval(pollRenderer, 700);
          pollRenderer();
        } catch (e) {
          setRendererState({ status: 'error', error: String(e && e.message || e), progress: 0, bytes: 0, total: 0 });
        }
      }
      async function cancelRendererEngine() {
        if (rendererPollRef.current) { clearInterval(rendererPollRef.current); rendererPollRef.current = null; }
        if (rendererRetryTimerRef.current) { clearTimeout(rendererRetryTimerRef.current); rendererRetryTimerRef.current = null; }
        try { await fetch(OUTPUT_ORIGIN + '/renderer/cancel', { method: 'POST' }); } catch (_) {}
        setRendererState(null);
        setOutputInfo('');
      }
      function closeOutput() {
        fetch(OUTPUT_ORIGIN + '/close', { method: 'POST' }).catch(() => {});
        const out = effectiveOutput(programSource);
        postStateHTTP({
          closed: true, overlayEnabled: false, overlays: [],
          mediaKind: out.mediaKind, mediaUrl: out.mediaUrl,
          mediaTime: out.mediaTime, mediaPlaying: out.mediaPlaying, mediaLoop: out.mediaLoop,
        });
        openedRef.current = false;
        setOutputOpen(false);
        setOutputInfo('');
      }

      // ---- 导播动作（用 ref 读取最新值，供快捷键稳定调用）----
      function performCut() {
        if (transitioningRef.current) return;
        const p = programRef.current, v = previewRef.current;
        if (p === v) return;
        // 手动硬切抢占列表播放，避免列表下一条定时器随后覆盖节目。
        if (playlistActiveRef.current) stopPlaylist();
        // 立即同步 ref：输出页收到 changed=true 且 tid 不变 → 走硬切分支并取消进行中的动画。
        setProgram(v); programRef.current = v;
        setPreview(p); previewRef.current = p;
      }

      function performAuto() {
        if (transitioningRef.current) return;
        const p = programRef.current, v = previewRef.current;
        if (p === v) return;
        // 手动转场抢占列表播放，避免列表下一条定时器在转场途中覆盖节目。
        if (playlistActiveRef.current) stopPlaylist();
        const nextId = transitionIdRef.current + 1;
        let target = sourcesRef.current.find((s) => s.id === v) || null;
        // P1：目标源从预览切成节目后，autoReplay/autoPlay 的补丁由 [program] effect 应用，
        // 但 effect 在 render 之后才跑——启动 POST 会带上预览期被停播的旧 mediaPlaying/mediaTime
        // （例如停在 95s 的帧），输出页切入层先显示旧帧，下一 POST 才跳回 0 并播放，表现为失步。
        // 这里按同一规则同步应用补丁并写回 ref，确保启动 POST 与后续 syncOutput 都拿到真值。
        // effect 之后会再打一次同样的补丁，幂等无害。
        if (target && target.mediaKind === 'video' && target.mediaUrl) {
          const mp = {};
          if (target.autoReplay) { mp.mediaTime = 0; mp.mediaPlaying = true; }
          else if (target.autoPlay) { mp.mediaPlaying = true; }
          if (Object.keys(mp).length) {
            const nextTarget = Object.assign({}, target, mp);
            sourcesRef.current = sourcesRef.current.map((s) => (s.id === target.id ? nextTarget : s));
            patchSource(target.id, mp);
            target = nextTarget;
          }
        }
        // 立即把节目/预览 ref 切到目标：转场期间 program 已是 v，syncOutput 持续推 v 的
        // 真实媒体/音量，输出页切入层与节目监视器严格同步；转场结束只清动画状态。
        setProgram(v); programRef.current = v;
        setPreview(p); previewRef.current = p;
        setTransitioning(true);
        transitioningRef.current = true;
        setTransitionId(nextId);
        transitionIdRef.current = nextId;
        // 转场一开始就通知输出页：目标节目已画到切入层并播放动画。
        // 不能用 openedRef 守卫：输出窗口是独立 kiosk 进程，面板刷新后 openedRef 归零但窗口仍在。
        if (target) {
          const out = effectiveOutput(target);
          postStateHTTP({
            id: out.id, name: out.name, color: out.color,
            transition, transitionId: nextId, transitionDur: durationRef.current * 1000,
            overlayEnabled: false, overlayTitle: '', overlaySubtitle: '',
            overlays: buildChannelOverlays(),
            volume: out.volume, muted: out.muted,
            mediaKind: out.mediaKind, mediaUrl: out.mediaUrl,
            mediaTime: out.mediaTime || 0,
            mediaPlaying: !!out.mediaPlaying,
            mediaLoop: out.mediaLoop,
            transformScale: out.transformScale, transformX: out.transformX, transformY: out.transformY, transformOpacity: out.transformOpacity,
            transformCropL: out.transformCropL, transformCropR: out.transformCropR, transformCropT: out.transformCropT, transformCropB: out.transformCropB,
          });
        }
        timerRef.current = setTimeout(() => {
          // 节目/预览已在启动时切换；这里只收尾动画状态。
          setTransitioning(false);
          transitioningRef.current = false;
          timerRef.current = null;
        }, durationRef.current * 1000);
      }

      function performSelect(index) {
        const list = sourcesRef.current;
        if (list[index]) setPreview(list[index].id);
      }

      const actionsRef = useRef({});
      actionsRef.current = { cut: performCut, auto: performAuto, select: performSelect };

      useEffect(() => {
        function onKey(e) {
          if (e.key === 'Escape') {
            if (helpOpenRef.current) setHelpOpen(false);
            if (settingsIdRef.current !== null) setSettingsId(null);
            return;
          }
          if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.repeat) return;
          if (settingsIdRef.current !== null) return; // 设置弹窗打开时不触发切换快捷键
          if (helpOpenRef.current) return; // 帮助弹窗打开时不触发切换快捷键
          const target = e.target;
          const tag = (target && target.tagName || '').toLowerCase();
          if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;
          // 焦点在按钮/链接/标签等可交互元素上时，交给元素自身处理（空格/回车应激活按钮）。
          if (target && target.closest && target.closest('button,a,label,[role=button]')) return;
          const active = document.activeElement;
          if (active && active !== document.body && active !== panelRef.current
            && panelRef.current && !panelRef.current.contains(active)) return;
          if (active && active !== document.body && active !== panelRef.current
            && active.closest && active.closest('button,a,label,[role=button]')) return;
          if (!panelRef.current || panelRef.current.offsetParent === null) return;
          if (e.code === 'Space') { e.preventDefault(); actionsRef.current.cut(); return; }
          if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); actionsRef.current.auto(); return; }
          const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || '');
          if (m) { e.preventDefault(); actionsRef.current.select(Number(m[1]) - 1); return; }
        }
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
      }, []);

      // ---- 输入源管理 ----
      function addSource(kind) {
        setSources((list) => {
          const id = nextSourceId++;
          const isTitle = kind === 'TITLE';
          const src = {
            id, name: (isTitle ? t('titleSource') + ' ' : 'INPUT ') + id, kind: isTitle ? 'TITLE' : 'CAM',
            color: colorAt(list.length), volume: 80, muted: false, solo: false, afv: false, autoPlay: false, autoReplay: false,
            overlayEnabled: isTitle, overlayZ: isTitle ? 100 : 10,
            transformScale: 1, transformX: 0, transformY: 0, transformOpacity: 100, ovAnim: 'fade',
            transformCropL: 0, transformCropR: 0, transformCropT: 0, transformCropB: 0,
          };
          if (isTitle) {
            src.titleText = t('overlayTitle'); src.subtitleText = '';
            src.titleFontFamily = ''; src.titleFontSize = 34; src.titleColor = '#ffffff';
            src.titleStroke = 2; src.titleStrokeColor = 'rgba(0,0,0,.75)';
            src.titleBg = '#000000'; src.titleBgOpacity = 66;
            src.titleBold = true; src.titleAlign = 'center'; src.titleLineHeight = 1.25;
            src.subFontFamily = ''; src.subFontSize = 34; src.subColor = '#ffffff';
            src.subStroke = 2; src.subStrokeColor = 'rgba(0,0,0,.75)';
            src.subBold = true; src.subAlign = 'center'; src.subLineHeight = 1.25;
          }
          return list.concat([src]);
        });
      }

      function removeSource(id) {
        const cur = sourcesRef.current;
        if (cur.length <= 1) return;
        // 删除参与 AUTO 的源时先取消转场，避免回调把已删除 id 写回 program。
        if (transitioningRef.current) {
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = null;
          setTransitioning(false);
          transitioningRef.current = false;
        }
        const removed = cur.find((s) => s.id === id);
        if (removed && removed.mediaUrl) fetch(OUTPUT_ORIGIN + removed.mediaUrl, { method: 'DELETE' }).catch(() => {});
        delete durationMapRef.current[id];
        const next = cur.filter((s) => s.id !== id);
        // 字幕源占用节目时，底层画面用 lastNonTitle 指向的源；删掉它必须换底图，否则输出黑屏。
        if (lastNonTitleProgramRef.current === id) {
          const fallback = next.find((s) => s.kind !== 'TITLE') || next[0];
          lastNonTitleProgramRef.current = fallback ? fallback.id : 1;
        }
        setSources(next);
        setOvChannels((list) => list.map((c) => (c.sourceId === id ? Object.assign({}, c, { sourceId: null, on: false, ver: (c.ver || 0) + 1 }) : c)));
        // 列表播放：只在被删源确属列表时处理，避免误清定时器导致"播放中卡死"。
        const plIdx = playlistRef.current.findIndex((x) => x.sourceId === id);
        if (plIdx >= 0) {
          const curIdx = playlistIndexRef.current;
          if (plIdx === curIdx) stopPlaylist();               // 当前条目被删：干净停止
          else if (plIdx < curIdx) {                           // 前序条目被删：索引前移并重挂定时器
            const ni = curIdx - 1;
            setPlaylistIndex(ni); playlistIndexRef.current = ni;
            clearPlaylistTimer();
            const curEntry = playlistRef.current[ni];
            if (curEntry) {
              const dur = playlistEntryDuration(curEntry);
              playlistTimerRef.current = setTimeout(() => advancePlaylist(ni, 'timer'), Math.max(0.2, dur) * 1000);
            }
          }                                                    // 后序条目被删：索引与定时器都不变
        }
        setPlaylist((list) => list.filter((x) => x.sourceId !== id));
        if (settingsId === id) setSettingsId(null);
        const wasProgram = programRef.current === id;
        const wasPreview = previewRef.current === id;
        if (wasProgram) setProgram(next[0].id);
        if (wasPreview) {
          const cand = next.find((s) => s.id !== (wasProgram ? next[0].id : programRef.current));
          setPreview((cand || next[0]).id);
        }
      }

      function moveSource(id, delta) {
        setSources((list) => {
          const i = list.findIndex((s) => s.id === id);
          const j = i + delta;
          if (i < 0 || j < 0 || j >= list.length) return list;
          const copy = list.slice();
          const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
          return copy;
        });
      }

      function startEdit(src) {
        setEditingId(src.id);
        setEditValue(src.name);
      }

      function commitRename(id) {
        const name = editValue.trim();
        if (name) setSources((list) => list.map((s) => (s.id === id ? Object.assign({}, s, { name }) : s)));
        setEditingId(null); setSettingsId(null);
      }

      function patchSource(id, patch) {
        setSources((list) => list.map((s) => (s.id === id ? Object.assign({}, s, patch) : s)));
      }
      // 改源的投屏动画：同步更新该源已占用的所有通道，让已上屏画面立即用新动画。
      function setSourceAnim(id, anim) {
        const a = OV_ANIMS.indexOf(anim) >= 0 ? anim : 'fade';
        patchSource(id, { ovAnim: a });
        setOvChannels((list) => {
          let changed = false;
          const next = list.map((c) => {
            if (c.sourceId !== id || c.anim === a) return c;
            changed = true;
            return Object.assign({}, c, { anim: a, ver: (c.ver || 0) + 1 });
          });
          if (changed) pushOverlaysNow(next);
          return next;
        });
      }

      // ---- 媒体（图片/视频）----
      function pickMedia(id) {
        targetSourceRef.current = id;
        if (fileInputRef.current) { fileInputRef.current.value = ''; fileInputRef.current.click(); }
      }

      // 把一个本地文件注册到 Host 媒体服务，返回 { kind, info }；不支持的格式抛 code='unsupported'。
      // 文件选择与拖入添加共用，保证原路径直连/大文件流式上传的行为一致。
      async function registerMedia(file) {
        const ext = String(file.name || '').toLowerCase().split('.').pop();
        const mimeGuess = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml',
          mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime', mkv: 'video/x-matroska', avi: 'video/x-msvideo' };
        let mime = file.type || '';
        let kind = mime.indexOf('image/') === 0 ? 'image' : mime.indexOf('video/') === 0 ? 'video' : '';
        if (!kind && mimeGuess[ext]) { kind = mimeGuess[ext].indexOf('image/') === 0 ? 'image' : 'video'; mime = mimeGuess[ext]; }
        if (!kind) { const err = new Error('unsupported'); err.code = 'unsupported'; throw err; }
        // 本地使用：优先用文件原始磁盘路径，不复制文件。
        // DSH preload 暴露 __DSH_HOST_PATHS__.pathFor(file)（Electron webUtils.getPathForFile）。
        let info;
        let originalPath = '';
        try {
          const hp = window.__DSH_HOST_PATHS__;
          if (hp && typeof hp.pathFor === 'function') originalPath = hp.pathFor(file) || '';
        } catch (_) { /* 不可用则回退上传 */ }
        if (originalPath) {
          try {
            const pr = await fetch(OUTPUT_ORIGIN + '/media/path', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ path: originalPath, mime }),
            });
            const pj = await pr.json().catch(() => ({}));
            if (pj.ok) info = pj; // 原路径直连成功
          } catch (_) { /* 注册失败则回退上传 */ }
        }
        if (!info) {
          // 兜底：拿不到原始路径时流式上传（File 直接交给 fetch，不 arrayBuffer，避免大文件 OOM）。
          const r = await fetch(OUTPUT_ORIGIN + '/media/upload?name=' + encodeURIComponent(file.name) + '&mime=' + encodeURIComponent(mime), {
            method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file,
          });
          info = await r.json().catch(() => ({}));
        }
        if (!info.ok) throw new Error('upload failed');
        return { kind, info };
      }

      async function onMediaChosen(e) {
        const file = e.target.files && e.target.files[0];
        const id = targetSourceRef.current;
        e.target.value = '';
        if (!file || !id) { targetSourceRef.current = null; return; }
        setMediaBusy(true);
        setMediaStatus(t('mediaLoading'));
        setMediaStatusIsError(false);
        try {
          const { kind, info } = await registerMedia(file);
          const src = sourcesRef.current.find((x) => x.id === id);
          if (src && src.mediaUrl) fetch(OUTPUT_ORIGIN + src.mediaUrl, { method: 'DELETE' }).catch(() => {});
          patchSource(id, {
            mediaKind: kind, mediaUrl: info.url, mediaName: file.name,
            mediaPlaying: false, mediaTime: 0, mediaLoop: false,
          });
          setMediaStatus('');
        } catch (err) { setMediaStatus(err && err.code === 'unsupported' ? t('unsupportedFormat') : t('uploadFail')); setMediaStatusIsError(true); }
        finally { setMediaBusy(false); }
      }

      // 拖入文件：每个文件新建一个输入源（图片/视频），不覆盖现有源。
      async function addSourceFromFile(file) {
        dropBusyRef.current++;
        setMediaBusy(true);
        setMediaStatus(t('mediaLoading'));
        setMediaStatusIsError(false);
        try {
          const { kind, info } = await registerMedia(file);
          const id = nextSourceId++;
          // 文件名去扩展名并 trim；用 Array.from 避免截断 Unicode 代理对。
          let name = Array.from(String(file.name || '').replace(/\.[^.]+$/, '').trim()).slice(0, 40).join('');
          if (!name) name = t('input') + ' ' + id;
          const src = {
            id, name, kind: kind === 'image' ? 'IMAGE' : 'VIDEO',
            color: colorAt(Math.max(0, id - 5)), volume: 80, muted: false, solo: false, afv: false,
            autoPlay: false, autoReplay: false, overlayEnabled: false, overlayZ: 10,
            transformScale: 1, transformX: 0, transformY: 0, transformOpacity: 100, ovAnim: 'fade',
            transformCropL: 0, transformCropR: 0, transformCropT: 0, transformCropB: 0,
            mediaKind: kind, mediaUrl: info.url, mediaName: file.name,
            mediaPlaying: false, mediaTime: 0, mediaLoop: false,
          };
          setSources((list) => list.concat([src]));
          setMediaStatus(t('dropAdded') + ': ' + name);
        } catch (err) {
          setMediaStatus(err && err.code === 'unsupported' ? t('unsupportedFormat') : t('uploadFail'));
          setMediaStatusIsError(true);
        } finally {
          dropBusyRef.current--;
          if (dropBusyRef.current <= 0) { dropBusyRef.current = 0; setMediaBusy(false); }
        }
      }

      function onDragOver(e) {
        if (!e.dataTransfer) return;
        if (e.dataTransfer.types && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') < 0) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        setDragOver(true);
      }
      function onDragLeave(e) {
        // 只有当指针真正离开面板根元素时才清除高亮（忽略子元素间移动）。
        if (panelRef.current && e.relatedTarget && panelRef.current.contains(e.relatedTarget)) return;
        setDragOver(false);
      }
      function onDrop(e) {
        if (!e.dataTransfer) return;
        targetSourceRef.current = null;
        const files = e.dataTransfer.files;
        if (!files || !files.length) { setDragOver(false); return; }
        e.preventDefault();
        setDragOver(false);
        Array.prototype.forEach.call(files, (f) => { addSourceFromFile(f); });
      }

      function togglePlay(id) {
        const s = sourcesRef.current.find((x) => x.id === id);
        if (!s || s.mediaKind !== 'video') return;
        patchSource(id, { mediaPlaying: !s.mediaPlaying });
      }

      function toggleLoop(id) {
        const s = sourcesRef.current.find((x) => x.id === id);
        if (!s) return;
        patchSource(id, { mediaLoop: !s.mediaLoop });
      }

      function clearMedia(id) {
        const s = sourcesRef.current.find((x) => x.id === id);
        if (s && s.mediaUrl) fetch(OUTPUT_ORIGIN + s.mediaUrl, { method: 'DELETE' }).catch(() => {});
        delete durationMapRef.current[id];
        setPgmDuration(0); setPvDuration(0);
        patchSource(id, { mediaKind: '', mediaUrl: '', mediaName: '', mediaPlaying: false, mediaTime: 0, mediaLoop: false });
      }

      function stopMedia(id) {
        patchSource(id, { mediaPlaying: false, mediaTime: 0 });
      }

      function replayMedia(id) {
        // 从头播放：进度归零并保持播放状态。
        patchSource(id, { mediaTime: 0, mediaPlaying: true });
      }

      function seekMedia(id, value) {
        patchSource(id, { mediaTime: Math.max(0, Number(value) || 0) });
      }

      function endMedia(id) {
        const s = sourcesRef.current.find((x) => x.id === id);
        const dur = durationMapRef.current[id];
        patchSource(id, { mediaPlaying: false, mediaTime: (typeof dur === 'number' && dur > 0) ? dur : (s ? s.mediaTime : 0) });
      }

      // 视频播放进度：每 250ms 累加所有正在播放的视频源时间。
      const lastTickRef = useRef(Date.now());
      useEffect(() => {
        const id = setInterval(() => {
          const now = Date.now();
          const dt = (now - lastTickRef.current) / 1000;
          lastTickRef.current = now;
          setSources((list) => {
            let changed = false;
            const next = list.map((s) => {
              if (s.mediaKind === 'video' && s.mediaPlaying) {
                changed = true;
                var mt = (s.mediaTime || 0) + dt;
                var dur = durationMapRef.current[s.id];
                if (s.mediaLoop && typeof dur === 'number' && dur > 0) mt = mt % dur;
                return Object.assign({}, s, { mediaTime: mt });
              }
              return s;
            });
            return changed ? next : list;
          });
        }, 250);
        return () => clearInterval(id);
      }, []);

      // 显示某路源为节目（供轮播调用）。
      function showAsProgram(id) {
        const cur = programRef.current;
        if (id === cur) return;
        // 立即同步 ref，消除 React 批处理窗口：同 tick 内后续读取 programRef/previewRef
        // 能拿到最新值，避免列表播放/转场预判基于旧节目。
        setProgram(id); programRef.current = id;
        setPreview(cur); previewRef.current = cur;
      }

      // 图片轮播：定时把节目切到下一张图片源。
      useEffect(() => {
        if (slideTimerRef.current) { clearInterval(slideTimerRef.current); slideTimerRef.current = null; }
        if (!slideEnabled) return;
        const tick = () => {
          const list = sourcesRef.current.filter((s) => s.mediaKind === 'image' && s.mediaUrl);
          if (list.length < 2) return;
          const cur = programRef.current;
          const i = list.findIndex((s) => s.id === cur);
          showAsProgram(list[(i + 1) % list.length].id);
        };
        slideTimerRef.current = setInterval(tick, Math.max(1, slideInterval) * 1000);
        return () => { if (slideTimerRef.current) { clearInterval(slideTimerRef.current); slideTimerRef.current = null; } };
      }, [slideEnabled, slideInterval]);

      // ---- 列表播放（vMix Playlist）----
      // 按条目顺序把源送上节目；条目可设停留秒数（0=用视频真实时长）与转场（空=全局）。
      // 列表循环开启时播完末尾从头再来；否则播完自动停止。
      function clearPlaylistTimer() {
        if (playlistTimerRef.current) { clearTimeout(playlistTimerRef.current); playlistTimerRef.current = null; }
      }

      function addPlaylistEntry(sourceId) {
        if (!Number.isInteger(sourceId)) return false;
        if (!sourcesRef.current.some((x) => x.id === sourceId)) return false;
        // 判重与写入放进同一个 updater，避免同批次事件里对快照重复判重导致重复添加。
        let added = false;
        const newId = nextPlaylistId++;
        setPlaylist((list) => {
          if (list.some((x) => x.sourceId === sourceId)) return list;
          added = true;
          return list.concat([{ id: newId, sourceId: sourceId, duration: 0, transition: '' }]);
        });
        const src = sourcesRef.current.find((x) => x.id === sourceId);
        // 提示用 ref 快照判断（离散点击场景下与 updater 结论一致；极端同批次下最多提示略有偏差）。
        const dup = playlistRef.current.some((x) => x.sourceId === sourceId);
        setPlMsg(dup ? t('playlistDup') : t('playlistAdded') + (src ? ': ' + src.name : ''));
        return !dup;
      }
      function addAllPlaylistEntries() {
        const srcs = sourcesRef.current.slice();
        const have = {};
        playlistRef.current.forEach((x) => { have[x.sourceId] = true; });
        const missing = srcs.filter((src) => !have[src.id]);
        // 一次性生成 ID，updater 内只做纯追加，避免副作用与快照判重问题。
        const adds = missing.map((src) => ({ id: nextPlaylistId++, sourceId: src.id, duration: 0, transition: '' }));
        if (adds.length) setPlaylist((list) => list.concat(adds));
        setPlMsg(adds.length ? t('playlistAddedAll').replace('{n}', String(adds.length)) : t('playlistDup'));
      }

      function removePlaylistEntry(id) {
        setPlaylist((list) => list.filter((x) => x.id !== id));
      }

      function movePlaylistEntry(id, delta) {
        setPlaylist((list) => {
          const i = list.findIndex((x) => x.id === id);
          const j = i + delta;
          if (i < 0 || j < 0 || j >= list.length) return list;
          const next = list.slice();
          const tmp = next[i]; next[i] = next[j]; next[j] = tmp;
          return next;
        });
      }

      function patchPlaylistEntry(id, patch) {
        setPlaylist((list) => list.map((x) => x.id === id ? Object.assign({}, x, patch) : x));
      }

      function playlistEntryDuration(entry) {
        if (entry.duration > 0) return entry.duration;
        const src = sourcesRef.current.find((s) => s.id === entry.sourceId);
        const real = src && src.mediaKind === 'video' ? Number(durationMapRef.current[src.id]) : 0;
        return real > 0 ? real : Math.max(1, playlistDurRef.current);
      }

      const playlistLastAdvanceRef = useRef({ index: -1, at: 0 });

      // 列表切换走硬切：节目立即完全替换，输出页 changed=true 且 transitionId 不变 →
      // 走硬切分支 stopAnim()+paint(layerA) 直接画新源，旧内容绝不残留。
      // 条目的停留时长 dur 只控制"何时切下一条"，绝不拿它当转场动画时长——
      // 曾误用 dur（视频真实时长可达数十秒）当淡出动画时长，导致旧内容长期留在扩展屏。
      function playlistSwitchTo(src, entry, dur) {
        const cur = programRef.current;
        if (cur !== src.id) showAsProgram(src.id);
        // transitionId 不递增：输出页据此判定为硬切而非转场，避免任何旧画面淡出残留。
        // 推完整当前状态到输出页：src 已是同步写回 sourcesRef 的最新对象，媒体真值正确。
        const out = effectiveOutput(src);
        postStateHTTP({
          id: out.id, name: out.name, color: out.color,
          fs: t('fullscreen'), tag: t('outputTag'),
          transition: transition,
          transitionId: transitionIdRef.current, transitionDur: duration * 1000,
          overlayEnabled: false, overlayTitle: '', overlaySubtitle: '',
          overlays: buildChannelOverlays(),
          volume: out.volume, muted: out.muted,
          mediaKind: out.mediaKind, mediaUrl: out.mediaUrl,
          mediaTime: out.mediaTime || 0,
          mediaPlaying: !!out.mediaPlaying,
          mediaLoop: out.mediaLoop,
          transformScale: out.transformScale, transformX: out.transformX, transformY: out.transformY, transformOpacity: out.transformOpacity,
          transformCropL: out.transformCropL, transformCropR: out.transformCropR, transformCropT: out.transformCropT, transformCropB: out.transformCropB,
          ...hostRuntimeFields(),
        });
      }

      function advancePlaylist(currentIndex, reason) {
        // 只接受当前条目的推进：定时器与 video-end 可能同 tick 触发，旧 index 的调用一律丢弃，
        // 防止连跳两条；stopPlaylist 后 index=-1，同样被拦住。
        if (currentIndex !== playlistIndexRef.current) return;
        const list = playlistRef.current;
        clearPlaylistTimer();
        // 切镜时如果外面有未收尾的转场（performAuto 状态机），强制复位，
        // 防止其收尾定时器稍后覆盖本列表切好的 program/preview。
        if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
        if (transitioningRef.current) { setTransitioning(false); transitioningRef.current = false; }
        if (!list.length) { stopPlaylist(); return; }
        let next = currentIndex + 1;
        if (next >= list.length) {
          if (playlistLoopRef.current) next = 0;
          else { stopPlaylist(); return; }
        }
        playPlaylistIndex(next);
      }

      function playPlaylistIndex(index) {
        const list = playlistRef.current;
        const entry = list[index];
        if (!entry) { stopPlaylist(); return; }
        clearPlaylistTimer();
        setPlaylistActive(true); playlistActiveRef.current = true;
        setPlaylistIndex(index); playlistIndexRef.current = index;
        const src = sourcesRef.current.find((s) => s.id === entry.sourceId);
        // 源被删则跳过：index 已就位，advancePlaylist 的 index 校验能放行。
        if (!src) { advancePlaylist(index, 'missing'); return; }
        const dur = playlistEntryDuration(entry);
        // 视频条目从头播放。构造目标源的最新对象并同步写回 sourcesRef，
        // 消除 React 批处理窗口——playlistSwitchTo/effectiveOutput 立即读到正确媒体状态。
        const mediaPatch = src.mediaKind === 'video' ? { mediaTime: 0, mediaPlaying: true } : {};
        const nextSrc = Object.assign({}, src, mediaPatch);
        sourcesRef.current = sourcesRef.current.map((s) => (s.id === src.id ? nextSrc : s));
        if (Object.keys(mediaPatch).length) patchSource(src.id, mediaPatch);
        playlistSwitchTo(nextSrc, entry, dur);
        playlistTimerRef.current = setTimeout(() => advancePlaylist(index, 'timer'), Math.max(0.2, dur) * 1000);
      }

      function stopPlaylist() {
        clearPlaylistTimer();
        if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
        if (transitioningRef.current) { setTransitioning(false); transitioningRef.current = false; }
        setPlaylistActive(false); playlistActiveRef.current = false;
        setPlaylistIndex(-1); playlistIndexRef.current = -1;
        postStateHTTP(hostRuntimeFields());
      }

      const playlistActionsRef = useRef({});
      playlistActionsRef.current = { stop: stopPlaylist, advance: advancePlaylist, play: playPlaylistIndex };

      // 视频播完提前进入下一条：每 250ms 的时钟里检查当前列表条目是否为视频且已到末尾。
      useEffect(() => {
        const id = setInterval(() => {
          if (!playlistActiveRef.current) return;
          const index = playlistIndexRef.current;
          const entry = playlistRef.current[index];
          if (!entry) return;
          const src = sourcesRef.current.find((s) => s.id === entry.sourceId);
          if (!src || src.mediaKind !== 'video') return;
          const real = Number(durationMapRef.current[src.id]) || 0;
          if (real <= 0) return;
          const t = Number(src.mediaTime) || 0;
          if (t < real - 0.4) return;
          // 同一条目 0.6 秒内只提前切一次，避免多帧反复满足阈值导致连跳。
          const last = playlistLastAdvanceRef.current;
          if (last.index === index && Date.now() - last.at < 600) return;
          playlistLastAdvanceRef.current = { index: index, at: Date.now() };
          playlistActionsRef.current.advance(index, 'video-end');
        }, 250);
        return () => clearInterval(id);
      }, []);

      function reset() {
        if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
        sourcesRef.current.forEach((s) => { if (s.mediaUrl) fetch(OUTPUT_ORIGIN + s.mediaUrl, { method: 'DELETE' }).catch(() => {}); });
        nextSourceId = 5;
        lastNonTitleProgramRef.current = 1;
        durationMapRef.current = {};
        setPgmDuration(0); setPvDuration(0);
        setSources(INITIAL_SOURCES.map((s) => Object.assign({}, s)));
        setTransitioning(false);
        transitioningRef.current = false;
        setProgram(1); setPreview(2); setDuration(3); setTransition('fade'); setTransitionId(0);
        setMasterVolume(100); setMasterMute(false);
        setEditingId(null); setSettingsId(null);
        setSlideEnabled(false); setSlideInterval(5);
        stopPlaylist();
        setPlaylist([]); setPlaylistLoop(false); nextPlaylistId = 1;
        setOvChannels(defaultOvChannels());
        if (slideTimerRef.current) { clearInterval(slideTimerRef.current); slideTimerRef.current = null; }
        if (fileInputRef.current) fileInputRef.current.value = '';
      }

      function exportConfig() {
        const cfg = serializeConfig({
          sources, program, preview, duration, transition,
          slideEnabled, slideInterval, nextSourceId, ovChannels, playlist, playlistLoop,
          masterVolume, masterMute, mediaDurations: durationMapRef.current, nextPlaylistId,
        });
        try {
          const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url; a.download = 'vmix-director-config.json';
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          setConfigMsg(t('configSaved'));
        } catch (e) { setConfigMsg(t('configInvalid')); }
      }

      async function importConfig(e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const cfg = JSON.parse(await file.text());
          if (!validConfig(cfg)) { setConfigMsg(t('configInvalid')); }
          else {
            const maxId = cfg.sources.reduce((m, x) => Math.max(m, x.id), 0);
            nextSourceId = Math.max(maxId + 1, Number(cfg.nextSourceId) || 0);
            setSources(cfg.sources.map((x) => Object.assign({}, x)));
            setProgram(cfg.sources.some((x) => x.id === cfg.program) ? cfg.program : cfg.sources[0].id);
            const restoredPreviewImport = cfg.sources.some((x) => x.id === cfg.preview) ? cfg.preview : (cfg.sources[1] ? cfg.sources[1].id : cfg.sources[0].id);
            setPreview(restoredPreviewImport);
            prevPreviewIdRef.current = restoredPreviewImport;
            setDuration(typeof cfg.duration === 'number' ? cfg.duration : 3);
            setTransition(TRANSITIONS.indexOf(cfg.transition) >= 0 ? cfg.transition : 'fade');
            setSlideEnabled(!!cfg.slideEnabled);
            setSlideInterval(typeof cfg.slideInterval === 'number' ? cfg.slideInterval : 5);
            setMasterVolume(typeof cfg.masterVolume === 'number' ? cfg.masterVolume : 100);
            setMasterMute(!!cfg.masterMute);
            if (cfg.mediaDurations && typeof cfg.mediaDurations === 'object') {
              durationMapRef.current = Object.assign({}, cfg.mediaDurations);
            }
            if (Number(cfg.nextPlaylistId) > 0) nextPlaylistId = Number(cfg.nextPlaylistId);
            stopPlaylist();
            setPlaylist(Array.isArray(cfg.playlist) ? cfg.playlist.map((x) => Object.assign({}, x)) : []);
            setPlaylistLoop(!!cfg.playlistLoop);
            nextPlaylistId = 1;
            (cfg.playlist || []).forEach((pl) => { if (Number(pl.id) >= nextPlaylistId) nextPlaylistId = Number(pl.id) + 1; });
            const migratedImport = migrateOvChannels(cfg, normalizeOvChannels(cfg.ovChannels));
            setOvChannels(migratedImport.channels);
            const ovMigrated = migratedImport.migrated;
            setEditingId(null); setSettingsId(null);
            if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
            if (slideTimerRef.current) { clearInterval(slideTimerRef.current); slideTimerRef.current = null; }
            setTransitioning(false); transitioningRef.current = false;
            // 显式持久化一次，确保提升后的 nextSourceId 立即写入（自动保存 effect 仅依赖 state）。
            const restoredProgram = cfg.sources.some((x) => x.id === cfg.program) ? cfg.program : cfg.sources[0].id;
            const restoredPreview = cfg.sources.some((x) => x.id === cfg.preview)
              ? cfg.preview : (cfg.sources.find((x) => x.id !== restoredProgram) || cfg.sources[0]).id;
            try {
              localStorage.setItem(CONFIG_KEY, JSON.stringify(serializeConfig({
                sources: cfg.sources, program: restoredProgram, preview: restoredPreview,
                duration: cfg.duration, transition: cfg.transition,
                slideEnabled: cfg.slideEnabled, slideInterval: cfg.slideInterval, nextSourceId, ovChannels: migratedImport.channels,
                playlist: cfg.playlist || [], playlistLoop: !!cfg.playlistLoop,
                masterVolume: (typeof cfg.masterVolume === 'number' ? cfg.masterVolume : 100), masterMute: !!cfg.masterMute,
                mediaDurations: (cfg.mediaDurations && typeof cfg.mediaDurations === 'object') ? cfg.mediaDurations : durationMapRef.current,
                nextPlaylistId: (Number(cfg.nextPlaylistId) > 0 ? Number(cfg.nextPlaylistId) : nextPlaylistId),
              })));
            } catch (e) { /* storage unavailable */ }
            const nonTitle = cfg.sources.find((x) => x.id === cfg.program && x.kind !== 'TITLE')
              || cfg.sources.find((x) => x.kind !== 'TITLE') || cfg.sources[0];
            lastNonTitleProgramRef.current = nonTitle.id;
            const missing = [];
            for (const x of cfg.sources) {
              if (x.mediaUrl) {
                try {
                  const r = await fetch(OUTPUT_ORIGIN + x.mediaUrl, { headers: { Range: 'bytes=0-0' } });
                  if (!r.ok && r.status !== 206) missing.push(x.name);
                } catch (e2) { missing.push(x.name); }
              }
            }
            setConfigMsg(t('configLoaded') + (ovMigrated ? ' ' + t('configMigrated') : '') + (missing.length ? ' ' + t('mediaMissing') + missing.join('、') : ''));
          }
        } catch (err) { setConfigMsg(t('configInvalid')); }
        e.target.value = '';
      }

      function renderSourceCard(source, index) {
        const isProgram = source.id === program;
        const isPreview = source.id === preview;
        const cls = 'vd-src' + (isProgram ? ' is-program' : isPreview ? ' is-preview' : '');
        const inPl = playlistRef.current.some((x) => x.sourceId === source.id);
        return h('div', {
          key: source.id, className: cls, draggable: true,
          onDragStart: (e) => {
            if (!e.dataTransfer) return;
            try { e.dataTransfer.setData('application/x-vd-source', String(source.id)); } catch (err) {}
            e.dataTransfer.effectAllowed = 'copy';
          },
          onClick: () => { if (!isProgram) setPreview(source.id); },
        },
          h(Thumb, { source, badge: source.kind === 'TITLE' ? t('titleSource') : source.kind === 'IMAGE' ? t('kindImage') : source.kind === 'VIDEO' ? t('kindVideo') : source.kind, playing: source.mediaPlaying, mediaTime: source.mediaTime, loop: source.mediaLoop,
            onDuration: source.mediaKind === 'video' ? (d) => { durationMapRef.current[source.id] = d; } : undefined,
            onVideo: (node, id) => registerVideo(node, id, 'card') }),
          h('div', { className: 'vd-src-name' },
            editingId === source.id
              ? h('input', {
                className: 'vd-edit-input', value: editValue, 'aria-label': t('edit'),
                autoFocus: true,
                onChange: (e) => setEditValue(e.target.value),
                onKeyDown: (e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') commitRename(source.id);
                  else if (e.key === 'Escape') setEditingId(null);
                },
                onBlur: () => commitRename(source.id),
              })
              : h('b', null, source.name),
            h('div', { className: 'vd-mini-btns' },
              h('button', {
                type: 'button', className: 'vd-mini', title: t('edit'), 'aria-label': t('edit'),
                onClick: (e) => { e.stopPropagation(); startEdit(source); },
              }, '✎'),
              h('button', {
                type: 'button', className: 'vd-mini', title: t('moveUp'), 'aria-label': t('moveUp'),
                disabled: index === 0,
                onClick: (e) => { e.stopPropagation(); moveSource(source.id, -1); },
              }, '↑'),
              h('button', {
                type: 'button', className: 'vd-mini', title: t('moveDown'), 'aria-label': t('moveDown'),
                disabled: index === sources.length - 1,
                onClick: (e) => { e.stopPropagation(); moveSource(source.id, 1); },
              }, '↓'),
              h('button', {
                type: 'button', className: 'vd-mini' + (inPl ? ' is-on' : ''), title: t('playlistAddSource'), 'aria-label': t('playlistAddSource') + ' ' + source.name,
                onClick: (e) => { e.stopPropagation(); addPlaylistEntry(source.id); },
              }, '▤'),
              h('button', {
                type: 'button', className: 'vd-mini' + (settingsId === source.id ? ' is-on' : ''), title: t('settings'), 'aria-label': t('settings') + ' ' + source.name,
                onClick: (e) => { e.stopPropagation(); if (settingsId !== source.id) setSettingsTab(source.kind === 'TITLE' ? 'title' : 'play'); setSettingsId(settingsId === source.id ? null : source.id); },
              }, '⚙'),
              h('button', {
                type: 'button', className: 'vd-mini', title: t('remove'), 'aria-label': t('remove'),
                disabled: sources.length <= 1,
                onClick: (e) => { e.stopPropagation(); removeSource(source.id); },
              }, '×'),
            ),
          ),
          h(SourceFoot, { source, tally: isProgram ? 'PGM' : isPreview ? 'PVW' : '—', hotkey: index < 9 ? index + 1 : null }),
          h('div', { className: 'vd-src-ovbar', onClick: (e) => e.stopPropagation() },
            h('span', { className: 'vd-ovch-tag' }, t('ovChannels')),
            ovChannels.map((ch) => {
              const isMine = ch.sourceId === source.id && !!ch.on;
              return h('button', {
                key: ch.id, type: 'button', className: 'vd-mini' + (isMine ? ' is-on' : ''),
                title: t('channel') + ' ' + ch.id + (isMine ? ' · ' + t('chOff') : ' · ' + t('chOn')),
                'aria-label': t('channel') + ' ' + ch.id + ' ' + source.name + ' · ' + (isMine ? t('chOff') : t('chOn')),
                'aria-pressed': isMine,
                onClick: () => sendSourceToChannel(source.id, ch.id),
              }, String(ch.id));
            })),
          source.kind === 'TITLE' ? h('div', { className: 'vd-title-fields', onClick: (e) => e.stopPropagation() },
            h('input', { value: source.titleText || '', placeholder: t('overlayTitle'), 'aria-label': t('overlayTitle'), maxLength: 60, onChange: (e) => patchSource(source.id, { titleText: e.target.value }) }),
            h('input', { value: source.subtitleText || '', placeholder: t('overlaySubtitle'), 'aria-label': t('overlaySubtitle'), maxLength: 120, onChange: (e) => patchSource(source.id, { subtitleText: e.target.value }) }),
          ) : null,
          source.kind !== 'TITLE' ? h('div', { className: 'vd-media-bar', onClick: (e) => e.stopPropagation() },
            h('button', {
              type: 'button', className: 'vd-mini', title: t('uploadMedia'), 'aria-label': t('uploadMedia') + ' ' + source.name,
              disabled: mediaBusy && targetSourceRef.current === source.id,
              onClick: () => pickMedia(source.id),
            }, mediaBusy && targetSourceRef.current === source.id ? '⏳' : '📁'),
            h('span', { className: 'vd-vol-num', style: { minWidth: 0, flex: 1, textAlign: 'left' } },
              source.mediaKind === 'image' ? t('mediaImage')
                : source.mediaKind === 'video' ? t('mediaVideo')
                  : t('mediaNone')),
            source.mediaKind === 'video' ? h('button', {
              type: 'button', className: 'vd-mini' + (source.mediaPlaying ? ' is-on' : ''),
              title: source.mediaPlaying ? t('pause') : t('play'), 'aria-label': (source.mediaPlaying ? t('pause') : t('play')) + ' ' + source.name,
              onClick: () => togglePlay(source.id),
            }, source.mediaPlaying ? '⏸' : '▶') : null,
            source.mediaKind ? h('button', {
              type: 'button', className: 'vd-mini' + (source.mediaLoop ? ' is-on' : ''),
              title: t('loop'), 'aria-label': t('loop') + ' ' + source.name,
              onClick: () => toggleLoop(source.id),
            }, '↻') : null,
            source.mediaKind ? h('button', {
              type: 'button', className: 'vd-mini', title: t('clearMedia'), 'aria-label': t('clearMedia') + ' ' + source.name,
              onClick: () => clearMedia(source.id),
            }, '×') : null,
          ) : null,

        );
      }

      return h('div', {
        className: 'vd-root' + (dragOver ? ' vd-dragover' : ''), ref: panelRef,
        onDragOver: onDragOver, onDragLeave: onDragLeave, onDrop: onDrop,
      },
        dragOver ? h('div', { className: 'vd-drop-overlay', key: 'vd-drop' }, h('span', null, t('dropOver'))) : null,
        h('style', { key: 'vd-styles' }, STYLES),
        h('div', { className: 'vd-top' },
          h('div', { className: 'vd-title' }, t('label'), h('small', null, t('title'))),
          h('div', { className: 'vd-spacer' }),
          h('button', { type: 'button', className: 'vd-btn', style: { width: 'auto', padding: '0 10px' }, onClick: muteAllSources, title: t('muteAll') }, t('muteAll')),
          h('button', { type: 'button', className: 'vd-btn', style: { width: 'auto', padding: '0 10px' }, onClick: clearAllSolo, title: t('clearSolo') }, t('clearSolo')),
          h('button', { type: 'button', className: 'vd-btn', style: { width: 'auto', padding: '0 10px' }, onClick: () => setHelpOpen(true), title: t('help'), 'aria-label': t('help'), 'aria-haspopup': 'dialog', 'aria-expanded': helpOpen }, '❓'),
          h('button', { type: 'button', className: 'vd-btn', style: { width: 'auto', padding: '0 10px' }, onClick: reset }, t('reset')),
          h('button', {
            type: 'button', className: 'vd-btn', style: { width: 'auto', padding: '0 10px' },
            onClick: exportConfig, title: t('configHint'),
          }, t('exportConfig')),
          h('button', {
            type: 'button', className: 'vd-btn', style: { width: 'auto', padding: '0 10px' },
            onClick: () => configFileRef.current && configFileRef.current.click(), title: t('configHint'),
          }, t('importConfig')),
        ),
        h('div', { className: 'vd-buses' },
          h('section', { className: 'vd-bus pvw' },
            h('div', { className: 'vd-bus-head' }, h('span', { className: 'vd-dot' }), t('preview')),
            h('div', { className: 'vd-bus-body' },
              h(Thumb, {
                source: previewSource,
                playing: previewSource && previewSource.mediaPlaying,
                mediaTime: previewSource && previewSource.mediaTime,
                loop: previewSource && previewSource.mediaLoop,
                onDuration: previewSource && previewSource.mediaKind === 'video' ? (d) => { setPvDuration(d || 0); durationMapRef.current[previewSource.id] = d; } : undefined,
                onEnded: previewSource && previewSource.mediaKind === 'video' ? () => endMedia(previewSource.id) : undefined,
                onVideo: (node, id) => registerVideo(node, id, 'pvw'),
              }),
              h(SourceFoot, { source: previewSource || { id: 0 }, tally: 'PVW' }),
              // 预览播放控制栏：只控制预览源本地预看，不影响输出页（输出页只跟节目走）。
              h('div', { className: 'vd-transport' },
                h('span', { className: 'vd-transport-label' }, t('previewTransport')),
                previewSource && previewSource.kind === 'TITLE'
                  ? h('span', { className: 'vd-transport-empty' }, t('titleSource'))
                  : (pvHasVideo ? [
                      h('button', { key: 'play', type: 'button', className: 'vd-mini' + (previewSource.mediaPlaying ? ' is-on' : ''), title: previewSource.mediaPlaying ? t('pause') : t('play'), 'aria-label': previewSource.mediaPlaying ? t('pause') : t('play'), onClick: () => togglePlay(previewSource.id) }, previewSource.mediaPlaying ? '⏸' : '▶'),
                      h('button', { key: 'stop', type: 'button', className: 'vd-mini', title: t('stop'), 'aria-label': t('stop'), onClick: () => stopMedia(previewSource.id) }, '⏹'),
                      h('button', { key: 'replay', type: 'button', className: 'vd-mini', title: t('replay'), 'aria-label': t('replay'), onClick: () => replayMedia(previewSource.id) }, '⟲'),
                      h('span', { key: 'time', className: 'vd-time' }, fmtTime(Math.floor(previewSource.mediaTime || 0))),
                      h('input', { key: 'seek', className: 'vd-fader', type: 'range', min: 0, max: Math.max(1, Math.floor(pvDuration || 0)), step: 1, value: Math.min(Math.floor(previewSource.mediaTime || 0), Math.floor(pvDuration || 0) || 0), 'aria-label': t('seek'), 'aria-valuetext': fmtTime(Math.floor(previewSource.mediaTime || 0)) + ' / ' + fmtTime(Math.floor(pvDuration || 0)), disabled: !pvDuration || pvDuration <= 0, onChange: (e) => seekMedia(previewSource.id, e.target.value) }),
                      h('span', { key: 'dur', className: 'vd-time' }, fmtTime(Math.floor(pvDuration || 0))),
                      h('button', { key: 'loop', type: 'button', className: 'vd-mini' + (previewSource.mediaLoop ? ' is-on' : ''), title: t('loop'), 'aria-label': t('loop'), onClick: () => toggleLoop(previewSource.id) }, '↻'),
                      h('button', { key: 'clear', type: 'button', className: 'vd-mini', title: t('clearMedia'), 'aria-label': t('clearMedia'), onClick: () => clearMedia(previewSource.id) }, '×'),
                    ] : h('button', { type: 'button', className: 'vd-mini', title: t('uploadMedia'), 'aria-label': t('uploadMedia'), disabled: (mediaBusy && targetSourceRef.current === (previewSource && previewSource.id)) || !previewSource, onClick: () => { if (previewSource) pickMedia(previewSource.id); } }, mediaBusy && targetSourceRef.current === (previewSource && previewSource.id) ? '⏳' : '📁')),
                !pvHasVideo && !(previewSource && previewSource.kind === 'TITLE')
                  ? h('span', { className: 'vd-transport-empty' }, t('noPvVideo'))
                  : null,
              ),
            ),
          ),
          h('section', { className: 'vd-ctl' },
            h('button', {
              type: 'button',
              className: 'vd-btn vd-btn-output' + (outputOpen ? ' is-on' : ''),
              onClick: outputOpen ? closeOutput : openOutput,
              disabled: outputOpening,
            }, outputOpening ? '…' : (outputOpen ? t('closeOutput') : t('output'))),
            h('div', { className: 'vd-ctl-label' }, t('transition')),
            h('select', {
              className: 'vd-select', value: transition, 'aria-label': t('transition'),
              onChange: (e) => setTransition(e.target.value),
            }, TRANSITIONS.map((key) => h('option', { key, value: key }, transLabel(key)))),
            h('div', { className: 'vd-ctl-label' }, t('duration')),
            h('div', { className: 'vd-dur' },
              h('button', { type: 'button', 'aria-label': t('durationDown'), onClick: () => setDuration((d) => Math.max(1, d - 1)), disabled: transitioning }, '−'),
              h('span', null, duration + ' ' + t('durationUnit')),
              h('button', { type: 'button', 'aria-label': t('durationUp'), onClick: () => setDuration((d) => Math.min(8, d + 1)), disabled: transitioning }, '+'),
            ),
            h('button', { type: 'button', className: 'vd-btn vd-btn-cut', onClick: performCut, disabled: transitioning }, t('cut')),
            h('button', {
              type: 'button',
              className: 'vd-btn vd-btn-auto' + (transitioning ? ' is-busy' : ''),
              onClick: performAuto,
              disabled: transitioning,
            }, transitioning ? t('auto') + ' …' : t('auto')),
            transitioning ? h('div', { className: 'vd-progress' },
              h('i', { style: { animationDuration: duration + 's' } }),
            ) : null,
            h('div', { className: 'vd-ctl-label' }, t('channel') + ' ' + t('chOn')),
            h('div', { className: 'vd-ctl-ov' },
              ovChannels.map((ch) => {
                const chSrc = ch.sourceId ? (sources.find((s) => s.id === ch.sourceId) || null) : null;
                const isOn = !!ch.on && !!chSrc;
                return h('button', {
                  key: ch.id, type: 'button',
                  className: 'vd-mini' + (isOn ? ' is-on' : ''),
                  title: t('channel') + ' ' + ch.id + ' · ' + (chSrc ? (chSrc.name || '') : t('noSource')) + ' · ' + (isOn ? t('chOff') : t('chOn')),
                  'aria-label': t('channel') + ' ' + ch.id + ' · ' + (chSrc ? (chSrc.name || '') : t('noSource')) + ' · ' + (isOn ? t('chOff') : t('chOn')),
                  'aria-pressed': isOn,
                  disabled: !chSrc,
                  onClick: () => toggleChannelOn(ch.id),
                }, String(ch.id));
              }),
            ),
            outputOpen ? h('div', { className: 'vd-output-hint' }, t('fullscreenHint')) : null,
            rendererState && !outputOpen ? h('div', { className: 'vd-output-hint' }, (function () {
              const st = rendererState;
              if (st.status === 'need-install') {
                return h('div', {}, [
                  h('div', {}, t('rendererNeedInstall')),
                  h('button', { className: 'vd-btn', onClick: installRendererEngine }, t('rendererInstall')),
                  h('button', { className: 'vd-btn', onClick: openOutput }, t('rendererRetry')),
                ]);
              }
              if (st.status === 'starting' || st.status === 'downloading' || st.status === 'extracting') {
                const pct = typeof st.progress === 'number' ? st.progress : 0;
                const mb = st.total ? Math.round(st.bytes / 1024 / 1024) : 0;
                return h('div', {}, [
                  h('div', {}, t(st.status === 'extracting' ? 'rendererExtracting' : (st.status === 'starting' ? 'rendererStarting' : 'rendererDownloading'))),
                  h('div', {}, t('rendererProgress').replace('{pct}', pct).replace('{mb}', mb)),
                  h('button', { className: 'vd-btn', onClick: cancelRendererEngine }, t('rendererCancel')),
                ]);
              }
              if (st.status === 'error') {
                return h('div', {}, [
                  h('div', {}, t('rendererInstallFailed').replace('{err}', st.error || 'unknown')),
                  h('button', { className: 'vd-btn', onClick: installRendererEngine }, t('rendererInstall')),
                ]);
              }
              return h('div', {}, t('rendererReady'));
            })()) : null,
            h('div', { className: 'vd-output-hint' + (outputError ? ' is-error' : '') },
              outputInfo || t('outputHint')),
            mediaStatus ? h('div', { className: 'vd-output-hint' + (mediaStatusIsError ? ' is-error' : ' is-ok') }, mediaStatus) : null,
          ),
          h('section', { className: 'vd-bus pgm' },
            h('div', { className: 'vd-bus-head' }, h('span', { className: 'vd-dot' }), t('program')),
            h('div', { className: 'vd-bus-body' },
              h('div', { className: 'vd-pgm-preview' },
              h(Thumb, {
                source: baseProgramSource,
                playing: baseProgramSource && baseProgramSource.mediaPlaying,
                mediaTime: baseProgramSource && baseProgramSource.mediaTime,
                loop: baseProgramSource && baseProgramSource.mediaLoop,
                // 节目在面板里发声：仅当输出窗口未打开、节目未静音、且用户已交互（解锁自动播放）时发声。
                muted: !!(outputOpen || pgmMuted || !audioUnlocked),
                volume: pgmVolume / 100,
                onDuration: baseProgramSource && baseProgramSource.mediaKind === 'video' ? (d) => { setPgmDuration(d || 0); durationMapRef.current[baseProgramSource.id] = d; } : undefined,
                onEnded: baseProgramSource && baseProgramSource.mediaKind === 'video' ? () => endMedia(baseProgramSource.id) : undefined,
                onVideo: (node, id) => registerVideo(node, id, 'pgm'),
              }),
              h(ChannelOverlays, { overlays: buildChannelOverlays(), t: t }),
              ),
              h(SourceFoot, { source: baseProgramSource || { id: 0 }, tally: programIsTitle ? t('titleSource') + ' · PGM' : 'PGM' }),
              // 节目播放控制栏：直接控制当前节目视频的播放/暂停/停止/循环/进度/导入。
              h('div', { className: 'vd-transport' },
                h('span', { className: 'vd-transport-label' }, t('programTransport')),
                baseProgramSource && baseProgramSource.mediaKind === 'video' && baseProgramSource.mediaUrl ? [
                  h('button', {
                    key: 'play', type: 'button',
                    className: 'vd-mini' + (baseProgramSource.mediaPlaying ? ' is-on' : ''),
                    title: baseProgramSource.mediaPlaying ? t('pause') : t('play'),
                    'aria-label': baseProgramSource.mediaPlaying ? t('pause') : t('play'),
                    onClick: () => togglePlay(baseProgramSource.id),
                  }, baseProgramSource.mediaPlaying ? '⏸' : '▶'),
                  h('button', {
                    key: 'stop', type: 'button', className: 'vd-mini',
                    title: t('stop'), 'aria-label': t('stop'),
                    onClick: () => stopMedia(baseProgramSource.id),
                  }, '⏹'),
                  h('button', {
                    key: 'replay', type: 'button', className: 'vd-mini',
                    title: t('replay'), 'aria-label': t('replay'),
                    onClick: () => replayMedia(baseProgramSource.id),
                  }, '⟲'),
                  h('span', { key: 'time', className: 'vd-time' }, fmtTime(Math.floor(baseProgramSource.mediaTime || 0))),
                  h('input', {
                    key: 'seek', className: 'vd-fader', type: 'range',
                    min: 0, max: Math.max(1, Math.floor(pgmDuration || 0)), step: 1,
                    value: Math.min(Math.floor(baseProgramSource.mediaTime || 0), Math.floor(pgmDuration || 0) || 0),
                    'aria-label': t('seek'),
                    'aria-valuetext': fmtTime(Math.floor(baseProgramSource.mediaTime || 0)) + ' / ' + fmtTime(Math.floor(pgmDuration || 0)),
                    disabled: !pgmDuration || pgmDuration <= 0,
                    onChange: (e) => seekMedia(baseProgramSource.id, e.target.value),
                  }),
                  h('span', { key: 'dur', className: 'vd-time' }, fmtTime(Math.floor(pgmDuration || 0))),
                  h('button', {
                    key: 'loop', type: 'button',
                    className: 'vd-mini' + (baseProgramSource.mediaLoop ? ' is-on' : ''),
                    title: t('loop'), 'aria-label': t('loop'),
                    onClick: () => toggleLoop(baseProgramSource.id),
                  }, '↻'),
                  h('button', {
                    key: 'clear', type: 'button', className: 'vd-mini',
                    title: t('clearMedia'), 'aria-label': t('clearMedia'),
                    onClick: () => clearMedia(baseProgramSource.id),
                  }, '×'),
                ] : h('button', {
                  type: 'button', className: 'vd-mini',
                  title: t('uploadMedia'), 'aria-label': t('uploadMedia'),
                  disabled: (mediaBusy && targetSourceRef.current === (baseProgramSource && baseProgramSource.id)) || !baseProgramSource,
                  onClick: () => { if (baseProgramSource) pickMedia(baseProgramSource.id); },
                }, mediaBusy && targetSourceRef.current === (baseProgramSource && baseProgramSource.id) ? '⏳' : '📁'),
                !(baseProgramSource && baseProgramSource.mediaKind === 'video' && baseProgramSource.mediaUrl)
                  ? h('span', { className: 'vd-transport-empty' }, t('noPgmVideo'))
                  : null,
              ),
            ),
          ),
        ),
        h('section', { className: 'vd-section' },
          h('div', { className: 'vd-section-head' },
            h('div', { className: 'vd-grid-label' }, h('span', null, t('input'))),
            h('div', { style: { display: 'flex', gap: 6 } },
              h('button', { type: 'button', className: 'vd-btn vd-add', style: { width: 'auto', minHeight: 28, padding: '0 10px', fontSize: 12 }, onClick: () => addSource('CAM') }, '+ ' + t('addInput')),
              h('button', { type: 'button', className: 'vd-btn vd-add', style: { width: 'auto', minHeight: 28, padding: '0 10px', fontSize: 12 }, onClick: () => addSource('TITLE') }, '+ ' + t('addTitle')),
            ),
          ),
          h('div', { className: 'vd-hint', style: { margin: '2px 2px 8px' } }, t('titleHint') + ' ' + t('dropHint')),
          h('div', { className: 'vd-mix-layout' },
            sources.length
              ? h('div', { className: 'vd-grid' }, sources.map(renderSourceCard))
              : h('div', { className: 'vd-empty' }, t('noInputs')),
            h('div', { className: 'vd-mix-panel' },
              h('div', { className: 'vd-mix-panel-head' }, t('input')),
              sources.filter((s) => s.kind !== 'TITLE').map((s) => h('div', { className: 'vd-mix-row', key: s.id },
                h('span', { className: 'vd-mix-name', title: s.name }, s.name),
                h('div', { className: 'vd-mixer' },
                  h('button', {
                    type: 'button', className: 'vd-mini' + (s.muted ? ' is-active' : ''),
                    title: t('mute'), 'aria-label': t('mute') + ' ' + s.name,
                    onClick: () => patchSource(s.id, { muted: !s.muted }),
                  }, 'M'),
                  h('button', {
                    type: 'button', className: 'vd-mini' + (s.afv ? ' is-afv' : ''),
                    title: t('afv'), 'aria-label': t('afv') + ' ' + s.name,
                    'aria-pressed': !!s.afv,
                    onClick: () => patchSource(s.id, { afv: !s.afv }),
                  }, 'A'),
                  h('span', { className: 'vd-vu', 'data-src': s.id + ':card', title: t('vu') }, h('i', null), h('b', { className: 'vd-vu-peak' }), h('em', { className: 'vd-vu-clip' })),
                  h('input', {
                    className: 'vd-fader', type: 'range', min: 0, max: 100, value: s.volume,
                    'aria-label': t('volume') + ' ' + s.name,
                    onChange: (e) => patchSource(s.id, { volume: Number(e.target.value) }),
                  }),
                  h('span', { className: 'vd-vol-num dB', title: t('db') }, formatDb(s.volume)),
                  h('button', {
                    type: 'button', className: 'vd-mini' + (s.solo ? ' is-solo' : ''),
                    title: t('solo'), 'aria-label': t('solo') + ' ' + s.name,
                    onClick: () => patchSource(s.id, { solo: !s.solo }),
                  }, 'S'),
                ),
              )),
              h('div', { className: 'vd-mix-row is-master' },
                h('span', { className: 'vd-mix-name', title: t('masterVolume') }, t('masterVolume')),
                h('div', { className: 'vd-mixer' },
                  h('button', {
                    type: 'button', className: 'vd-mini' + (masterMute ? ' is-muteall' : ''),
                    title: t('masterMute'), 'aria-label': t('masterMute'),
                    'aria-pressed': masterMute,
                    onClick: () => setMasterMute(!masterMute),
                  }, 'M'),
                  h('span', { className: 'vd-vu master', 'data-src': 'master', title: t('vu') }, h('i', null), h('b', { className: 'vd-vu-peak' }), h('em', { className: 'vd-vu-clip' })),
                  h('input', {
                    className: 'vd-fader', type: 'range', min: 0, max: 100, value: masterVolume,
                    'aria-label': t('masterVolume'),
                    onChange: (e) => setMasterVolume(Number(e.target.value)),
                  }),
                  h('span', { className: 'vd-vol-num dB', title: t('db') }, formatDb(masterMute ? 0 : masterVolume)),
                ),
              ),
            ),
          ),
        ),
        h('section', { className: 'vd-section' },
          h('div', { className: 'vd-grid-label' }, h('span', null, t('slideShow'))),
          h('label', { className: 'vd-check' },
            h('input', {
              type: 'checkbox', checked: slideEnabled,
              onChange: (e) => setSlideEnabled(e.target.checked),
            }),
            slideEnabled ? t('slideStop') : t('slideStart'),
          ),
          h('div', { className: 'vd-slide-set' },
            h('span', null, t('slideInterval')),
            h('input', {
              type: 'number', min: 1, max: 60, value: slideInterval,
              'aria-label': t('slideInterval'),
              onChange: (e) => setSlideInterval(Math.max(1, Math.min(60, Number(e.target.value) || 1))),
            }),
          ),
        ),
        h('section', { className: 'vd-section' },
          h('div', { className: 'vd-section-head' },
            h('span', { className: 'vd-grid-label' }, t('playlist')),
            h('div', { className: 'vd-pl-ctl' },
              h('div', { className: 'vd-pl-group' },
                h('button', {
                  key: 'pl-play', className: 'vd-mini is-play' + (playlistActive ? ' is-on' : ''),
                  title: t('playlistPlay'), 'aria-label': t('playlistPlay'),
                  disabled: !playlist.length || playlistActive,
                  onClick: () => { clearPlaylistTimer(); playlistActionsRef.current.play(0); },
                }, '▶'),
                h('button', {
                  key: 'pl-stop', className: 'vd-mini', title: t('playlistStop'), 'aria-label': t('playlistStop'),
                  onClick: stopPlaylist,
                }, '■'),
                h('button', {
                  key: 'pl-prev', className: 'vd-mini', title: t('playlistPrev'), 'aria-label': t('playlistPrev'),
                  disabled: !playlist.length,
                  onClick: () => playlistActionsRef.current.play((playlistIndexRef.current - 1 + playlist.length) % playlist.length),
                }, '⏮'),
                h('button', {
                  key: 'pl-next', className: 'vd-mini', title: t('playlistNext'), 'aria-label': t('playlistNext'),
                  disabled: !playlist.length,
                  onClick: () => playlistActionsRef.current.play((playlistIndexRef.current + 1) % playlist.length),
                }, '⏭'),
              ),
              h('div', { className: 'vd-pl-group' },
                h('button', {
                  key: 'pl-add-pgm', className: 'vd-mini vd-pl-add', title: t('playlistAdd'), 'aria-label': t('playlistAdd'),
                  onClick: () => addPlaylistEntry(programRef.current),
                }, '+ PGM'),
                h('button', {
                  key: 'pl-add-pvw', className: 'vd-mini vd-pl-add', title: t('playlistAddPreview'), 'aria-label': t('playlistAddPreview'),
                  onClick: () => addPlaylistEntry(previewRef.current),
                }, '+ PVW'),
                h('button', {
                  key: 'pl-add-all', className: 'vd-mini vd-pl-add', title: t('playlistAddAll'), 'aria-label': t('playlistAddAll'),
                  onClick: addAllPlaylistEntries,
                }, '+ 全部'),
              ),
              h('div', { className: 'vd-pl-group' },
                h('button', {
                  key: 'pl-clear', className: 'vd-mini', title: t('playlistClear'), 'aria-label': t('playlistClear'),
                  disabled: !playlist.length,
                  onClick: () => { stopPlaylist(); setPlaylist([]); },
                }, '✕'),
              ),
              h('label', { className: 'vd-check vd-pl-loop' },
                h('input', {
                  type: 'checkbox', checked: playlistLoop,
                  onChange: (e) => setPlaylistLoop(e.target.checked),
                }),
                t('playlistLoop'),
              ),
            ),
            ),
            h('div', { className: 'vd-pl-status' + (playlistActive ? ' is-playing' : '') },
              h('span', { className: 'vd-pl-status-dot' }),
              h('span', null, t('playlistStatus') + ': '),
              playlistActive
                ? h('span', null,
                    t('playlistPlaying') + ' ',
                    h('b', null, (playlistIndexRef.current + 1) + '/' + playlist.length),
                    playlist[playlistIndexRef.current]
                      ? ' · ' + t('playlistNow') + ': ' + sourceName(playlist[playlistIndexRef.current].sourceId)
                      : '',
                  )
                : h('span', null, playlist.length ? t('playlistIdle') : t('playlistEmpty')),
            ),
            plMsg ? h('div', { className: 'vd-pl-msg', key: 'vd-pl-msg' }, plMsg) : null,
            h('div', {
              className: 'vd-playlist vd-pl-dropzone' + (plDragOver ? ' pl-dragover' : ''),
            onDragOver: (e) => {
              if (!e.dataTransfer) return;
              if (Array.prototype.indexOf.call(e.dataTransfer.types, 'application/x-vd-source') < 0) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
              setPlDragOver(true);
            },
            onDragLeave: (e) => {
              if (e.currentTarget && e.relatedTarget && e.currentTarget.contains(e.relatedTarget)) return;
              setPlDragOver(false);
            },
            onDrop: (e) => {
              if (!e.dataTransfer) return;
              const raw = e.dataTransfer.getData('application/x-vd-source');
              if (!raw) return;
              e.preventDefault(); e.stopPropagation(); setPlDragOver(false);
              addPlaylistEntry(Number(raw));
            },
            },
              playlist.length
                ? playlist.map((entry, i) => h('div', {
                    key: entry.id,
                    className: 'vd-pl-row' + (playlistActive && i === playlistIndex ? ' is-current' : ''),
                  },
                    h('span', { className: 'vd-pl-num' }, String(i + 1)),
                    h('span', {
                      className: 'vd-pl-dot',
                      style: { background: (sources.find((x) => x.id === entry.sourceId) || {}).color || '#777' },
                    }),
                    h('span', {
                      className: 'vd-pl-name' + (!sources.some((x) => x.id === entry.sourceId) ? ' vd-pl-missing' : ''),
                      title: sourceName(entry.sourceId),
                      onClick: () => { if (sources.some((x) => x.id === entry.sourceId)) setPreview(entry.sourceId); },
                    }, sourceName(entry.sourceId)),
                    h('input', {
                      className: 'vd-pl-dur', type: 'number', min: 0, max: 3600, step: 1,
                      value: entry.duration,
                      title: t('playlistUseVideo'),
                      'aria-label': t('playlistDuration'),
                      onChange: (e) => patchPlaylistEntry(entry.id, { duration: Math.max(0, Math.min(3600, Number(e.target.value) || 0)) }),
                    }),
                    h('select', {
                      className: 'vd-pl-trans', value: entry.transition,
                      'aria-label': t('playlistTrans'),
                      onChange: (e) => patchPlaylistEntry(entry.id, { transition: e.target.value }),
                    },
                      h('option', { value: '' }, t('playlistInherit')),
                      TRANSITIONS.map((tr) => h('option', { value: tr, key: tr }, transLabel(tr))),
                    ),
                    h('div', { className: 'vd-pl-ops' },
                      h('button', { className: 'vd-mini', title: t('moveUp'), 'aria-label': t('moveUp'),
                        disabled: i === 0, onClick: () => movePlaylistEntry(entry.id, -1) }, '↑'),
                      h('button', { className: 'vd-mini', title: t('moveDown'), 'aria-label': t('moveDown'),
                        disabled: i === playlist.length - 1, onClick: () => movePlaylistEntry(entry.id, 1) }, '↓'),
                      h('button', { className: 'vd-mini', title: t('remove'), 'aria-label': t('remove'),
                        onClick: () => removePlaylistEntry(entry.id) }, '✕'),
                    ),
                  ))
                : h('div', { className: 'vd-pl-drop-hint' },
                    h('div', { className: 'vd-pl-drop-icon' }, '▤'),
                    h('div', null, t('playlistDropHint')),
                  ),
            ),
            h('div', { className: 'vd-output-hint' }, t('playlistHint')),
        ),
        h('input', {
          ref: fileInputRef, type: 'file', accept: 'image/*,video/*',
          style: { display: 'none' }, 'aria-label': t('selectMedia'),
          onChange: onMediaChosen,
        }),
        h('input', {
          ref: configFileRef, type: 'file', accept: '.json,application/json',
          style: { display: 'none' }, 'aria-label': t('importConfig'),
          onChange: importConfig,
        }),
        configMsg ? h('div', { className: 'vd-config-msg', key: 'vd-config-msg' }, configMsg) : null,
        settingsSource ? h('div', {
          className: 'vd-modal-backdrop', key: 'vd-settings-modal',
          onClick: () => setSettingsId(null),
        },
          h('div', { className: 'vd-modal', onClick: (e) => e.stopPropagation(), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vd-settings-title' },
            h('div', { className: 'vd-modal-head' },
              h('h3', { id: 'vd-settings-title' }, t('settings')),
              h('span', { className: 'vd-spacer' }),
              h('button', { type: 'button', className: 'vd-modal-close', autoFocus: true, title: t('close'), 'aria-label': t('close'), onClick: () => setSettingsId(null) }, '×'),
            ),
            h('div', { className: 'vd-modal-body' },
              h('div', { className: 'vd-modal-target' }, t('settingsFor') + ': ' + (settingsSource.name || ('#' + settingsSource.id))),
              // 顶部固定实时预览：只画在导播面板里，不向扩展输出页注入任何预览/调试内容。
              settingsSource.kind === 'TITLE' ? h('div', { className: 'vd-live-preview', style: previewBoxStyle(settingsSource) },
                h('span', { className: 'vd-lp-label' }, t('livePreview')),
                h('div', { className: 'vd-lp-caption' },
                  h('div', { className: 'vd-lp-t', style: previewTextStyle(settingsSource, false) }, settingsSource.titleText || t('overlayTitle')),
                  h('div', { className: 'vd-lp-s', style: previewTextStyle(settingsSource, true) }, settingsSource.subtitleText || t('overlaySubtitle')),
                ),
              ) : null,
              h('div', { className: 'vd-modal-tabs', key: 'vd-settings-tabs' },
                (settingsSource.kind === 'TITLE'
                  ? [['title', t('titleStyle')], ['sub', t('subStyle')], ['transform', t('transform')], ['crop', t('crop')]]
                  : [['play', t('playback')], ['transform', t('transform')], ['crop', t('crop')]]
                ).map(([tabId, tabLabel]) => h('button', {
                  key: tabId, type: 'button',
                  className: 'vd-modal-tab' + (settingsTab === tabId ? ' is-on' : ''),
                  'aria-pressed': settingsTab === tabId,
                  onClick: () => setSettingsTab(tabId),
                }, tabLabel)),
              ),
              h('div', { className: 'vd-modal-pane', key: 'vd-settings-pane' },
                // ---- 播放（非字幕源）----
                settingsSource.kind !== 'TITLE' && settingsTab === 'play' ? h('div', { className: 'vd-modal-pane' },
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('ovAnim')),
                    h('select', {
                      className: 'vd-select', value: settingsSource.ovAnim || 'fade',
                      'aria-label': t('ovAnim'),
                      onChange: (e) => setSourceAnim(settingsSource.id, e.target.value),
                    }, OV_ANIMS.map((a) => h('option', { key: a, value: a }, t('ov' + a.charAt(0).toUpperCase() + a.slice(1)))))
                  ),
                  h('label', { className: 'vd-set-row' },
                    h('input', { type: 'checkbox', checked: !!settingsSource.autoPlay, onChange: (e) => patchSource(settingsSource.id, { autoPlay: e.target.checked }) }),
                    h('span', null, t('autoPlay'))),
                  h('label', { className: 'vd-set-row' },
                    h('input', { type: 'checkbox', checked: !!settingsSource.autoReplay, onChange: (e) => patchSource(settingsSource.id, { autoReplay: e.target.checked }) }),
                    h('span', null, t('autoReplay'))),
                ) : null,
                // ---- 标题样式（字幕源）----
                settingsSource.kind === 'TITLE' && settingsTab === 'title' ? h('div', { className: 'vd-modal-pane' },
                  h('small', null, t('titleStyleHint')),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('titleFontFamily')),
                    h('input', { type: 'text', className: 'vd-text-input', value: settingsSource.titleFontFamily || '', placeholder: 'inherit',
                      'aria-label': t('titleFontFamily'), onChange: (e) => patchSource(settingsSource.id, { titleFontFamily: e.target.value }) })),
                  tfRow(t, settingsSource, patchSource, 'titleFontSize', t('titleFontSize'), 8, 200, 1, 34, 0),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('titleColor')),
                    h('input', { type: 'color', className: 'vd-color-input', value: /^#[0-9a-fA-F]{6}$/.test(settingsSource.titleColor || '') ? settingsSource.titleColor : '#ffffff',
                      'aria-label': t('titleColor'), onChange: (e) => patchSource(settingsSource.id, { titleColor: e.target.value }) })),
                  tfRow(t, settingsSource, patchSource, 'titleStroke', t('titleStroke'), 0, 20, 0.5, 2, 1),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('titleStrokeColor')),
                    h('input', { type: 'text', className: 'vd-text-input', value: settingsSource.titleStrokeColor || '', placeholder: 'rgba(0,0,0,.75)',
                      'aria-label': t('titleStrokeColor'), onChange: (e) => patchSource(settingsSource.id, { titleStrokeColor: e.target.value }) })),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('titleBg')),
                    h('input', { type: 'color', className: 'vd-color-input', value: /^#[0-9a-fA-F]{6}$/.test(settingsSource.titleBg || '') ? settingsSource.titleBg : '#000000',
                      'aria-label': t('titleBg'), onChange: (e) => patchSource(settingsSource.id, { titleBg: e.target.value }) })),
                  tfRow(t, settingsSource, patchSource, 'titleBgOpacity', t('titleBgOpacity'), 0, 100, 1, 66, 0),
                  h('label', { className: 'vd-set-row' },
                    h('input', { type: 'checkbox', checked: !!settingsSource.titleBold, onChange: (e) => patchSource(settingsSource.id, { titleBold: e.target.checked }) }),
                    h('span', null, t('titleBold'))),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('titleAlign')),
                    h('select', { className: 'vd-select', value: settingsSource.titleAlign || 'center', 'aria-label': t('titleAlign'),
                      onChange: (e) => patchSource(settingsSource.id, { titleAlign: e.target.value }) },
                      h('option', { value: 'left' }, t('cropL')), h('option', { value: 'center' }, t('titleAlign')), h('option', { value: 'right' }, t('cropR')))),
                  tfRow(t, settingsSource, patchSource, 'titleLineHeight', t('titleLineHeight'), 0.8, 3, 0.05, 1.25, 2),
                ) : null,
                // ---- 副标题样式（字幕源）----
                settingsSource.kind === 'TITLE' && settingsTab === 'sub' ? h('div', { className: 'vd-modal-pane' },
                  h('small', null, t('subStyleHint')),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('subFontFamily')),
                    h('input', { type: 'text', className: 'vd-text-input', value: settingsSource.subFontFamily || '', placeholder: 'inherit',
                      'aria-label': t('subFontFamily'), onChange: (e) => patchSource(settingsSource.id, { subFontFamily: e.target.value }) })),
                  tfRow(t, settingsSource, patchSource, 'subFontSize', t('subFontSize'), 8, 200, 1,
                    (typeof settingsSource.titleFontSize === 'number' ? settingsSource.titleFontSize : 34), 0),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('subColor')),
                    h('input', { type: 'color', className: 'vd-color-input', value: /^#[0-9a-fA-F]{6}$/.test(settingsSource.subColor || '') ? settingsSource.subColor : '#ffffff',
                      'aria-label': t('subColor'), onChange: (e) => patchSource(settingsSource.id, { subColor: e.target.value }) })),
                  tfRow(t, settingsSource, patchSource, 'subStroke', t('subStroke'), 0, 20, 0.5, 2, 1),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('subStrokeColor')),
                    h('input', { type: 'text', className: 'vd-text-input', value: settingsSource.subStrokeColor || '', placeholder: 'rgba(0,0,0,.75)',
                      'aria-label': t('subStrokeColor'), onChange: (e) => patchSource(settingsSource.id, { subStrokeColor: e.target.value }) })),
                  h('label', { className: 'vd-set-row' },
                    h('input', { type: 'checkbox', checked: settingsSource.subBold === undefined ? !!settingsSource.titleBold : !!settingsSource.subBold,
                      onChange: (e) => patchSource(settingsSource.id, { subBold: e.target.checked }) }),
                    h('span', null, t('subBold'))),
                  h('label', { className: 'vd-set-row' },
                    h('span', null, t('subAlign')),
                    h('select', { className: 'vd-select', value: settingsSource.subAlign || settingsSource.titleAlign || 'center', 'aria-label': t('subAlign'),
                      onChange: (e) => patchSource(settingsSource.id, { subAlign: e.target.value }) },
                      h('option', { value: 'left' }, t('cropL')), h('option', { value: 'center' }, t('subAlign')), h('option', { value: 'right' }, t('cropR')))),
                  tfRow(t, settingsSource, patchSource, 'subLineHeight', t('subLineHeight'), 0.8, 3, 0.05,
                    (typeof settingsSource.titleLineHeight === 'number' ? settingsSource.titleLineHeight : 1.25), 2),
                ) : null,
                // ---- 变换（所有源）----
                settingsTab === 'transform' ? h('div', { className: 'vd-modal-pane' },
                  settingsSource.kind === 'TITLE' ? h('label', { className: 'vd-set-row' },
                    h('span', null, t('ovAnim')),
                    h('select', { className: 'vd-select', value: settingsSource.ovAnim || 'fade', 'aria-label': t('ovAnim'),
                      onChange: (e) => setSourceAnim(settingsSource.id, e.target.value) },
                      OV_ANIMS.map((a) => h('option', { key: a, value: a }, t('ov' + a.charAt(0).toUpperCase() + a.slice(1)))))
                  ) : null,
                  h('small', null, t('transformHint')),
                  tfRow(t, settingsSource, patchSource, 'transformScale', t('scale'), 0.2, 3, 0.05, 1, 2),
                  tfRow(t, settingsSource, patchSource, 'transformX', t('posX'), -100, 100, 0.001, 0, 3),
                  tfRow(t, settingsSource, patchSource, 'transformY', t('posY'), -100, 100, 0.001, 0, 3),
                  tfRow(t, settingsSource, patchSource, 'transformOpacity', t('opacity'), 0, 100, 1, 100, 0),
                ) : null,
                // ---- 裁剪（所有源）----
                settingsTab === 'crop' ? h('div', { className: 'vd-modal-pane' },
                  tfRow(t, settingsSource, patchSource, 'transformCropL', t('cropL'), 0, 50, 1, 0, 0),
                  tfRow(t, settingsSource, patchSource, 'transformCropR', t('cropR'), 0, 50, 1, 0, 0),
                  tfRow(t, settingsSource, patchSource, 'transformCropT', t('cropT'), 0, 50, 1, 0, 0),
                  tfRow(t, settingsSource, patchSource, 'transformCropB', t('cropB'), 0, 50, 1, 0, 0),
                ) : null,
              ),
              h('small', null, t('settingsHint')),
            ),
          ),
        ) : null,
        helpOpen ? h('div', {
          className: 'vd-modal-backdrop', key: 'vd-help-modal',
          onClick: () => setHelpOpen(false),
        },
          h('div', { className: 'vd-modal', onClick: (e) => e.stopPropagation(), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vd-help-title' },
            h('div', { className: 'vd-modal-head' },
              h('h3', { id: 'vd-help-title' }, t('help')),
              h('span', { className: 'vd-spacer' }),
              h('button', { type: 'button', className: 'vd-modal-close', autoFocus: true, title: t('close'), 'aria-label': t('close'), onClick: () => setHelpOpen(false) }, '×'),
            ),
            h('div', { className: 'vd-modal-body' },
              h('div', { className: 'vd-kbd-hint' }, h('b', null, t('shortcuts')), ' · ' + t('shortcutHint')),
              h('div', { className: 'vd-hint' }, t('hint')),
              h('div', { className: 'vd-modal-divider' }),
              h('div', { className: 'vd-hint' }, t('channelHint')),
              h('div', { className: 'vd-hint' }, t('titleHint')),
              h('div', { className: 'vd-hint' }, t('dropHint')),
              h('div', { className: 'vd-hint' }, t('configHint')),
            ),
          ),
        ) : null,
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        t = ctx.locale.bind(NS);
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'vmix-director: dictionaries');
        const cleanupMain = ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL,
        }, DirectorPanel));
        const cleanupIcon = ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL, order: 30, label: () => t('label'),
        }, Icon));
        ctx.effect(() => () => {
          cleanupMain();
          cleanupIcon();
        }, 'vmix-director: ui cleanup');
      },
    };
  },
});
