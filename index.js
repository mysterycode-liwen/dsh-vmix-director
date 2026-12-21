/**
 * Host half of the vMix director bundle.
 *
 * DSH 桌面主进程对主窗口的 window.open 一律返回 { action: "deny" }，且用系统浏览器
 * 打开时无法控制窗口落在哪块屏幕。因此这里在 Host 端：
 *   - 起一个仅监听 127.0.0.1 的微型 HTTP 服务，提供自包含的节目输出页；
 *   - Client（导播面板）把完整节目状态 POST 到 "/state"，输出页轮询 "/state" 实时刷新；
 *   - Client 请求 "/open" 时，Host 用 Edge 的 --app 模式 + --window-position 把
 *     输出页作为独立无边框窗口精确放到扩展屏（多显示器环境下自动选非主屏）；
 *   - 输出页支持 CUT/AUTO 转场动画、叠加层（下三分之一）、节目音量指示；
 *   - 专用画面引擎：系统浏览器缺失时，按需下载 Chrome for Testing 作为兜底，
 *     使输出窗口不依赖系统预装浏览器（deepin/UOS 等环境）；
 *   - 后台运行：面板(React)卸载后 Host 接管视频进度/列表播放，
 *     持续把节目状态推到输出页；面板重挂时通过 /automation/sync 拉回权威状态。
 *   - 本地图片/视频：本地使用，优先用文件原始磁盘路径——Client 通过 DSH 暴露的
 *     __DSH_HOST_PATHS__.pathFor(file) 拿到原路径，Host 只记映射并从原路径直接读文件
 *     （/media/path/<id>，不复制、不占额外磁盘），输出页与缩略图显示真实画面；
 *     拿不到原路径时才回退到 "/media/upload" 上传存临时目录（/media/file/<name>）。
 *     两种 URL 都支持 Range，映射落盘持久化。
 */
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync, statSync, createReadStream, createWriteStream, renameSync, rmSync, readdirSync, promises as fsp } from 'node:fs';
import { join, extname, basename, resolve, sep } from 'node:path';
import { tmpdir, platform, homedir } from 'node:os';
import https from 'node:https';
import { ObsBridge } from './obs-bridge.js';

// 全局兜底：绝不让任何异步 error 杀死整个 DSH Host 进程。
// 媒体流的 error 已在 pipeMediaFile 就地兜住，这里是有备无患的最后一道防线。
// 具名保存引用以便插件 dispose 时移除，避免长期污染整个 DSH Host 进程（影响其它插件）。
function onUncaught(err) {
  try { console.error('[vmix-director] uncaughtException:', err && (err.stack || err.message || err)); } catch (_) {}
}
function onUnhandledRejection(reason) {
  try { console.error('[vmix-director] unhandledRejection:', reason && (reason.stack || reason.message || reason)); } catch (_) {}
}
process.on('uncaughtException', onUncaught);
process.on('unhandledRejection', onUnhandledRejection);

const PORT = 18760;
const HOST = '127.0.0.1';
const MEDIA_DIR = join(tmpdir(), 'vmix-director-media');
try { mkdirSync(MEDIA_DIR, { recursive: true }); } catch (_) { /* ignore */ }
// 配置持久化到磁盘：dsh-app://app 自定义协议下 localStorage 不保证持久，作为保险。
const CONFIG_FILE = join(tmpdir(), 'vmix-director-config.json');
// 原路径直连：面板通过 DSH preload 暴露的 __DSH_HOST_PATHS__.pathFor(file) 拿到文件原始磁盘路径，
// Host 只保存"id -> 原始路径"的映射，直接从原路径读文件（不复制、不占用额外磁盘）。
// 映射落盘持久化，Host 重启后配置里的 mediaUrl(/media/path/<id>) 仍然有效。
const MEDIA_PATHS_FILE = join(tmpdir(), 'vmix-director-media-paths.json');
const OBS_CONFIG_FILE = join(tmpdir(), 'vmix-director-obs-config.json');
let pathMap = {};
try { pathMap = JSON.parse(readFileSync(MEDIA_PATHS_FILE, 'utf8')) || {}; } catch (_) { pathMap = {}; }
function savePathMap() { try { writeFileSync(MEDIA_PATHS_FILE, JSON.stringify(pathMap), 'utf8'); } catch (_) {} }

// 正在服务的媒体 ReadStream 集合。HTML5 <video> 在 seek/暂停/循环/切源时会频繁
// 中止未完成的 Range 请求；pipe() 只会 unpipe，不销毁源 ReadStream，其底层 fd
// 要等 GC 才回收——长时间循环播放时 fd 累积远快于 GC，最终撞 EMFILE。这里显式
// 跟踪并在响应关闭时销毁，彻底切断 fd 泄漏。
const activeMediaStreams = new Set();
function killActiveMediaStreams() {
  for (const rs of activeMediaStreams) { try { rs.destroy(); } catch (_) {} }
  activeMediaStreams.clear();
}
function pipeMediaFile(filePath, res, opts) {
  const rs = createReadStream(filePath, opts);
  activeMediaStreams.add(rs);
  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    activeMediaStreams.delete(rs);
    try { rs.destroy(); } catch (_) {}
  };
  // 客户端提前断开（浏览器 abort / 切源 / 关输出）时必须主动销毁 ReadStream 释放 fd。
  res.once('close', cleanup);
  res.once('finish', cleanup);
  rs.once('close', () => activeMediaStreams.delete(rs));
  // 文件被删/移动（TOCTOU）或 EMFILE 时 createReadStream 会发 'error'；
  // 不监听就会变成 uncaughtException 直接杀死 Node Host。就地兜住。
  rs.once('error', () => {
    activeMediaStreams.delete(rs);
    try { if (!res.headersSent) res.writeHead(404); res.end(); } catch (_) {}
    try { res.destroy(); } catch (_) {}
  });
  rs.pipe(res);
}

/** mime 到文件扩展名（用于保存上传的媒体文件）。 */
function extForMime(mime, fallbackName) {
  const map = {
    'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/gif': '.gif',
    'image/webp': '.webp', 'image/bmp': '.bmp', 'image/svg+xml': '.svg',
    'video/mp4': '.mp4', 'video/webm': '.webm', 'video/ogg': '.ogv',
    'video/quicktime': '.mov', 'video/x-matroska': '.mkv', 'video/x-msvideo': '.avi',
  };
  const key = String(mime || '').split(';')[0].trim().toLowerCase();
  if (map[key]) return map[key];
  const ext = extname(String(fallbackName || '')).toLowerCase();
  return /^\.[a-z0-9]{1,5}$/.test(ext) ? ext : '.bin';
}

/**
 * 输出窗口浏览器候选（按优先级、按平台）。
 * Windows 用 Edge；macOS/Linux 依次尝试 Edge / Chrome / Chromium。
 * 绝对路径用 existsSync 校验，命令名交给 spawn 从 PATH 解析。
 */
const IS_WIN = platform() === 'win32';
const EDGE_CANDIDATES = (() => {
  if (IS_WIN) {
    return [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      process.env.LOCALAPPDATA ? process.env.LOCALAPPDATA + '\\Microsoft\\Edge\\Application\\msedge.exe' : '',
      process.env['ProgramFiles(x86)'] ? process.env['ProgramFiles(x86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe' : '',
    ].filter(Boolean);
  }
  if (platform() === 'darwin') {
    return [
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      'microsoft-edge', 'google-chrome', 'chromium',
    ];
  }
  // Linux / 其它：命令名由 PATH 解析。
  // 补齐各发行版常见名称，尤其 deepin / UOS 自带的浏览器（deepin-browser / deepin-chromium / browser）。
  return [
    'microsoft-edge', 'microsoft-edge-stable', 'msedge',
    'google-chrome', 'google-chrome-stable',
    'chromium', 'chromium-browser',
    'deepin-browser', 'deepin-chromium', 'browser',
  ];
})();

const OUTPUT_HTML = `<!DOCTYPE html><html lang="__LANG__"><head><meta charset="utf-8">
<title>vMix Director — Program Output</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#0a0b0e;color:#fff;font-family:system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
/* 纯净节目输出：画面铺满，无任何导播 UI 装饰（无标签/音量条/按钮/编号/名称/网格）。 */
.stage{position:relative;width:100vw;height:100vh;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#0a0b0e}
.visual{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
#layerA{z-index:1}
#layerB{z-index:2;opacity:0;pointer-events:none}
.bg{position:absolute;inset:0;background:linear-gradient(145deg,color-mix(in srgb,var(--src,#3f6fd8) 52%,#0a0b0e),#0a0b0e 76%)}
.media{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:none;background:#000}
.media.on{display:block}
.tf{position:absolute;inset:0;transform-origin:center center;transition:transform 130ms linear,opacity 130ms linear,clip-path 130ms linear}
.ovtf{transform-origin:center center;transition:transform 130ms linear,opacity 130ms linear,clip-path 130ms linear}
.overlay{position:absolute;left:4%;bottom:20%;z-index:5;max-width:62%;padding:14px 20px;background:rgba(0,0,0,.66);border-left:5px solid var(--dsw-alias-brand-primary,#5686fe);border-radius:4px;display:none}
.overlay.on{display:block;animation:ov-in .35s ease-out}
.overlay .ot{font-size:clamp(18px,2.4vw,34px);font-weight:750;letter-spacing:1px}
.overlay .os{font-size:clamp(12px,1.4vw,20px);opacity:.82;margin-top:4px}
@keyframes ov-in{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}
#overlays{position:absolute;inset:0;z-index:6;pointer-events:none}
.ovl{position:absolute;left:4%;bottom:20%;max-width:62%;display:none}
.ovl.title .ovtf{padding:14px 20px;background:rgba(0,0,0,.66);border-left:5px solid var(--dsw-alias-brand-primary,#5686fe);border-radius:4px}
.ovl.title .ot{font-size:clamp(18px,2.4vw,34px);font-weight:750;letter-spacing:1px}
.ovl.title .os{font-size:clamp(12px,1.4vw,20px);opacity:.82;margin-top:4px}
.ovl.media{left:0;right:0;top:0;bottom:0;max-width:none;width:100%;height:100%;background:transparent;border:0}
.ovl.media .ovtf{display:flex;align-items:center;justify-content:center;width:100%;height:100%}
.ovm{display:block;max-width:42vw;max-height:42vh;object-fit:contain;background:transparent;border-radius:4px;transition:clip-path 130ms linear}
.ovl.image{padding:0;background:none;border:0}
.closed{position:absolute;inset:0;z-index:9;display:none;align-items:center;justify-content:center;background:rgba(10,11,14,.92);font-size:24px;letter-spacing:4px}
.closed.on{display:flex}
/* ---- 转场动画（作用在 layerB，即切入的新节目画面）---- */
@keyframes tr-fade{from{opacity:0}to{opacity:1}}
@keyframes tr-dissolve{from{opacity:0;filter:blur(8px)}to{opacity:1;filter:none}}
@keyframes tr-wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
@keyframes tr-zoom{from{opacity:0;transform:scale(1.35)}to{opacity:1;transform:scale(1)}}
@keyframes tr-slide{from{transform:translateX(100%)}to{transform:translateX(0)}}
.anim-fade{animation:tr-fade var(--dur,800ms) ease}
.anim-dissolve{animation:tr-dissolve var(--dur,800ms) ease}
.anim-wipe{animation:tr-wipe var(--dur,800ms) ease}
.anim-zoom{animation:tr-zoom var(--dur,800ms) ease}
.anim-slide{animation:tr-slide var(--dur,800ms) ease}
</style></head><body><div class="stage" id="stage">
<div class="visual" id="layerA"><div class="tf" id="tfA"><div class="bg" id="bgA"></div><video class="media" id="mediaA" playsinline></video><img class="media" id="imgA" alt=""></div></div>
<div class="visual" id="layerB"><div class="tf" id="tfB"><div class="bg" id="bgB"></div><video class="media" id="mediaB" playsinline></video><img class="media" id="imgB" alt=""></div></div>
<div class="overlay" id="overlay"><div class="ot" id="ovTitle"></div><div class="os" id="ovSubtitle"></div></div>
<div id="overlays"></div>
<div class="closed" id="closed">__CLOSED__</div>
</div><script>
(function(){
// 导播输出监视器：禁止右键菜单（kiosk 模式通常已禁用，这里再显式挡一层）。
document.addEventListener('contextmenu',function(e){e.preventDefault()});
var el=function(id){return document.getElementById(id)};
var layerA=el('layerA'),layerB=el('layerB'),
tfA=el('tfA'),tfB=el('tfB'),
bgA=el('bgA'),bgB=el('bgB'),
mediaA=el('mediaA'),imgA=el('imgA'),mediaB=el('mediaB'),imgB=el('imgB'),
closed=el('closed'),
overlay=el('overlay'),ovTitle=el('ovTitle'),ovSubtitle=el('ovSubtitle'),
overlaysHost=el('overlays');
var lastId=null,lastTid=-1,animating=false,animTimer=null,animTid=-1,currentState=null,overlaySig='',overlayNodes={};
// 把某一层的媒体画面同步到 d：kind=image 用 <img>，kind=video 用 <video>，其它隐藏。
function paintMedia(layer,mediaEl,imgEl,d){
  var kind=d.mediaKind||'',url=d.mediaUrl||'';
  mediaEl.classList.remove('on');imgEl.classList.remove('on');
  if(kind==='image'&&url){
    if(imgEl.dataset.src!==url){imgEl.src=url;imgEl.dataset.src=url;}
    imgEl.classList.add('on');
    mediaEl.pause&&mediaEl.pause();
  }
  else if(kind==='video'&&url){
    if(mediaEl.dataset.src!==url){mediaEl.src=url;mediaEl.dataset.src=url;}
    mediaEl.classList.add('on');
    var t=Number(d.mediaTime||0);
    var dur=0;
    try{dur=mediaEl.duration;}catch(e){}
    if(d.mediaLoop){
      // 循环播放：回绕完全交给浏览器原生 loop，不主动 seek，避免面板 250ms 累加、
      // 输出页 500ms 校正、原生 loop 三方时钟在回绕点打架（闪帧/卡结尾）。
      if(dur&&isFinite(dur)&&dur>0){
        t=t%dur;
        var ct=mediaEl.currentTime;
        // 回绕错位区：JS 与浏览器一前一后跨过 dur —— 交给原生 loop，不 seek。
        var wrapA=(t>dur-2&&ct<2);
        var wrapB=(t<2&&ct>dur-2);
        // 仅在明显失步且远离回绕点时纠偏（覆盖用户拖动进度条 / 重新定位）。
        if(!wrapA&&!wrapB&&Math.abs(ct-t)>2){try{mediaEl.currentTime=t;}catch(e){}}
      }
      // duration 未知（NaN/0）时跳过 seek，避免 seek 到非法位置卡在结尾。
    } else {
      // 非循环：保持原校正，但 duration 未知或 t 超出时长时跳过，避免 seek 到结尾卡住。
      if((!dur||!isFinite(dur)||t<=dur)&&Math.abs(mediaEl.currentTime-t)>0.6){try{mediaEl.currentTime=t;}catch(e){}}
    }
    mediaEl.loop=!!d.mediaLoop;
    // 静音与音量跟随节目混音台状态（muted 或音量为 0 时静音）。
    mediaEl.muted=!!d.muted || !(typeof d.volume==='number') || d.volume<=0;
    if(typeof d.volume==='number'){var vol=Math.max(0,Math.min(1,d.volume/100));mediaEl.volume=vol;}
    if(d.mediaPlaying){var p=mediaEl.play();if(p&&p.catch)p.catch(function(){});}
    else mediaEl.pause&&mediaEl.pause();
  }
  else mediaEl.pause&&mediaEl.pause();
}
function paint(layer,bgEl,d){if(bgEl&&d.color)bgEl.style.setProperty('--src',d.color);
  var media=layer===layerA?mediaA:mediaB,img=layer===layerA?imgA:imgB;paintMedia(layer,media,img,d);
  var tf=layer===layerA?tfA:tfB;
  if(tf){
    var sc=(typeof d.transformScale==='number'&&d.transformScale>0)?d.transformScale:1;
    var tx=(typeof d.transformX==='number')?d.transformX:0;
    var ty=(typeof d.transformY==='number')?d.transformY:0;
    var op=(typeof d.transformOpacity==='number')?d.transformOpacity:100;
    // X/Y 用视口单位，与叠加层位移基准一致（相对屏幕尺寸，不随元素自身大小变化）。
    tf.style.transform='translate('+tx+'vw,'+ty+'vh) scale('+sc+')';
    tf.style.opacity=String(Math.max(0,Math.min(100,op))/100);
    var cl=(typeof d.transformCropL==='number')?d.transformCropL:0;
    var cr=(typeof d.transformCropR==='number')?d.transformCropR:0;
    var ct=(typeof d.transformCropT==='number')?d.transformCropT:0;
    var cb=(typeof d.transformCropB==='number')?d.transformCropB:0;
    var cap=function(v){return Math.max(0,Math.min(50,v))};
    tf.style.clipPath='inset('+cap(ct)+'% '+cap(cr)+'% '+cap(cb)+'% '+cap(cl)+'%)';
  }}
function animate(el,cls,dur){el.classList.remove('anim-fade','anim-dissolve','anim-wipe','anim-zoom','anim-slide');void el.offsetWidth;el.style.setProperty('--dur',dur+'ms');el.classList.add('anim-'+cls);}
// 叠加层：按序号（z）从下到上渲染字幕/图片/视频；仅在结构变化时重建 DOM，避免每 500ms 重置媒体。
function ovKf(anim, entering){
  if(anim==='slide'){
    return entering?[{opacity:0,transform:'translateX(48px)'},{opacity:1,transform:'translateX(0)'}]
                   :[{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(48px)'}];
  }
  if(anim==='zoom'){
    return entering?[{opacity:0,transform:'scale(.72)'},{opacity:1,transform:'scale(1)'}]
                   :[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.72)'}];
  }
  return entering?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}];
}
function hexToRgba(hex,a){
  var m=/^#([0-9a-fA-F]{6})$/.exec(String(hex||'').trim());
  if(m){var h=m[1];var r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return 'rgba('+r+','+g+','+b+','+a+')';}
  return hex;
}
function renderOverlays(list){
  list=Array.isArray(list)?list:[];
  // sig 按通道号排序，与 z/anim/on/ver 无关：改层级或动画不重建 DOM（视频不从头播放）
  var sig=list.slice().sort(function(a,b){return (a.ch||0)-(b.ch||0)}).map(function(o){return o.ch+'|'+o.kind+'|'+(o.url||'')}).join(',');
  if(sig!==overlaySig){
    overlaySig=sig;
    // 重建前暂停旧叠加视频，避免瞬态回声
    Object.keys(overlayNodes).forEach(function(k){var n=overlayNodes[k];if(n&&n.vid&&n.m){try{n.m.pause()}catch(e){}}});
    overlayNodes={};overlaysHost.innerHTML='';
    list.forEach(function(o){
      var box=document.createElement('div');
      box.className='ovl '+(o.kind==='title'?'title':(o.kind==='image'||o.kind==='video')?'media':'');
      var tfw=document.createElement('div');tfw.className='ovtf';box.appendChild(tfw);
      var node={box:box,tf:tfw,lastOn:false,lastAnim:null};
      if(o.kind==='title'){
        var a=document.createElement('div');a.className='ot';
        var b=document.createElement('div');b.className='os';
        tfw.appendChild(a);tfw.appendChild(b);node.t=a;node.s=b;
      } else if(o.kind==='image'||o.kind==='video'){
        var m=document.createElement(o.kind==='video'?'video':'img');
        m.className='ovm';if(o.kind==='video'){m.setAttribute('playsinline','');m.muted=true;}
        tfw.appendChild(m);node.m=m;node.vid=(o.kind==='video');
      }
      overlaysHost.appendChild(box);overlayNodes[o.ch]=node;
    });
  }
  list.forEach(function(o){
    var node=overlayNodes[o.ch];if(!node)return;
    node.box.style.zIndex=String((Number(o.z)||0)+1);
    if(node.tf){
      var sc=(typeof o.transformScale==='number'&&o.transformScale>0)?o.transformScale:1;
      var tx=(typeof o.transformX==='number')?o.transformX:0;
      var ty=(typeof o.transformY==='number')?o.transformY:0;
      var op=(typeof o.transformOpacity==='number')?o.transformOpacity:100;
      node.tf.style.transform='translate('+tx+'vw,'+ty+'vh) scale('+sc+')';
      node.tf.style.opacity=String(Math.max(0,Math.min(100,op))/100);
      var cl=(typeof o.transformCropL==='number')?o.transformCropL:0;
      var cr=(typeof o.transformCropR==='number')?o.transformCropR:0;
      var ct=(typeof o.transformCropT==='number')?o.transformCropT:0;
      var cb=(typeof o.transformCropB==='number')?o.transformCropB:0;
      var cap=function(v){return Math.max(0,Math.min(50,v))};
      var cp='inset('+cap(ct)+'% '+cap(cr)+'% '+cap(cb)+'% '+cap(cl)+'%)';
      // 媒体按自身内容盒裁剪：object-fit:contain 下 .ovtf 容器含大量留白，
      // 若按容器裁百分比会落在留白上而看不出效果；字幕仍按容器裁。
      if(node.m){node.tf.style.clipPath='';node.m.style.clipPath=cp;}
      else{node.tf.style.clipPath=cp;}
    }
    var on=!!o.on;
    // 改动画但通道仍上屏时，用新 anim 补播一次进场（不重建 DOM，视频不从头播放）
    if(on && o.anim!==node.lastAnim && node.lastOn){
      node.lastAnim=o.anim;
      if(node.box.animate){
        try{var pa=node.box.animate(ovKf(o.anim,true),{duration:380,easing:'ease'});}catch(e){}
      }
    } else if(o.anim!==node.lastAnim){ node.lastAnim=o.anim; }
    if(on!==node.lastOn){
      node.lastOn=on;
      if(node.box.animate){
        try{
          var a=node.box.animate(ovKf(o.anim,on),{duration:380,easing:'ease'});
          if(on){node.box.style.display='block';}
          else if(a&&a.finished){
            (function(nd,an){an.finished.then(function(){if(!nd.lastOn){nd.box.style.display='none';if(nd.vid&&nd.m){try{nd.m.pause()}catch(e){}}}}).catch(function(){});})(node,a);
          } else {node.box.style.display='none';if(node.vid&&node.m){try{node.m.pause()}catch(e){}}}
        }catch(e){node.box.style.display=on?'block':'none';}
      } else {node.box.style.display=on?'block':'none';if(!on&&node.vid&&node.m){try{node.m.pause()}catch(e){}}}
    }
    if(!on)return;
    if(o.kind==='title'){
      node.t.textContent=o.title||'';node.s.textContent=o.subtitle||'';
      // 字幕文字样式：标题与副标题可各自独立设置，副标题留空时继承标题对应值。
      function pick(sub,title,fallback){
        if(sub!==undefined&&sub!==null&&sub!=='')return sub;
        if(title!==undefined&&title!==null&&title!=='')return title;
        return fallback;
      }
      var ff=(typeof o.titleFontFamily==='string'&&o.titleFontFamily.trim())?o.titleFontFamily.trim():'';
      var fs=(typeof o.titleFontSize==='number'&&o.titleFontSize>=8)?o.titleFontSize:null;
      var tc=(typeof o.titleColor==='string'&&o.titleColor)?o.titleColor:'';
      var sw=(typeof o.titleStroke==='number'&&o.titleStroke>=0)?o.titleStroke:null;
      var sc=(typeof o.titleStrokeColor==='string'&&o.titleStrokeColor)?o.titleStrokeColor:'';
      var lh=(typeof o.titleLineHeight==='number'&&o.titleLineHeight>=0.8)?o.titleLineHeight:null;
      var bold=(o.titleBold===true);
      var ta=(['left','center','right'].indexOf(o.titleAlign)>=0)?o.titleAlign:'center';
      var sff=pick(o.subFontFamily,ff,'');
      var sfs=(typeof o.subFontSize==='number'&&o.subFontSize>=8)?o.subFontSize:fs;
      var stc=pick(o.subColor,tc,'');
      var ssw=(typeof o.subStroke==='number'&&o.subStroke>=0)?o.subStroke:sw;
      var ssc=pick(o.subStrokeColor,sc,'');
      var slh=(typeof o.subLineHeight==='number'&&o.subLineHeight>=0.8)?o.subLineHeight:lh;
      var sbold=(typeof o.subBold==='boolean')?o.subBold:bold;
      var salign=(['left','center','right'].indexOf(o.subAlign)>=0)?o.subAlign:ta;
      // 每次渲染先清掉上次写入的内联样式，这样清空文本框 / 取消勾选时
      // 才能回退到 CSS 类默认值（node.t/.node.s 的 .ot/.os、node.tf 的 .ovtf）。
      var textProps=['fontFamily','fontSize','color','webkitTextStroke','lineHeight','fontWeight','textAlign'];
      function applyStyle(n,f,s,c,w,k,l,b,align){
        if(!n)return;
        textProps.forEach(function(p){try{n.style.removeProperty(p);}catch(e){}});
        if(f)n.style.fontFamily=f;
        if(s!==null)n.style.fontSize=s+'px';
        if(c)n.style.color=c;
        if(w!==null&&k)n.style.webkitTextStroke=w+'px '+k;
        if(l!==null)n.style.lineHeight=String(l);
        if(b)n.style.fontWeight='800';
        n.style.textAlign=align;
      }
      applyStyle(node.t,ff,fs,tc,sw,sc,lh,bold,ta);
      applyStyle(node.s,sff,sfs,stc,ssw,ssc,slh,sbold,salign);
      // 背景色/不透明度：标题框 .ovtf。
      if(node.tf){
        try{node.tf.style.removeProperty('background-color');}catch(e){}
        if(typeof o.titleBg==='string'&&o.titleBg){
          var op=(typeof o.titleBgOpacity==='number')?Math.max(0,Math.min(100,o.titleBgOpacity))/100:0.66;
          try{node.tf.style.backgroundColor=hexToRgba(o.titleBg,op);}catch(e){}
        }
        node.tf.style.textAlign=ta;
      }
    } else if(node.m){
      var url=o.url||'';
      if(node.m.dataset.src!==url){node.m.src=url;node.m.dataset.src=url;}
      if(node.vid){
        var t=Number(o.mediaTime||0),dur=0;try{dur=node.m.duration}catch(e){}
        if(dur&&isFinite(dur)&&dur>0){t=t%dur;if(Math.abs(node.m.currentTime-t)>2){try{node.m.currentTime=t}catch(e){}}}
        node.m.loop=!!o.mediaLoop;node.m.muted=true;
        if(o.mediaPlaying){var pp=node.m.play();if(pp&&pp.catch)pp.catch(function(){})}else node.m.pause();
      }
    }
  });
}

function stopAnim(){
  if(animTimer){clearTimeout(animTimer);animTimer=null;}
  animating=false;animTid=-1;
  layerB.classList.remove('anim-fade','anim-dissolve','anim-wipe','anim-zoom','anim-slide');
  layerB.style.removeProperty('--dur');
  layerB.style.opacity='0';
  paintMedia(layerB,mediaB,imgB,{mediaKind:'',mediaUrl:''});
}
function apply(d){
  if(!d)return;
  currentState=d;
  if(d.closed){
    // 关闭输出时立即暂停两层视频，音频随之停止，避免面板解除静音前的瞬态回声。
    try{mediaA.pause();mediaB.pause();}catch(e){}
    stopAnim();
    overlaysHost.innerHTML='';overlaySig='';overlayNodes={};
    if(d.closedText)closed.textContent=d.closedText;
    closed.classList.add('on');
    return;
  }
  closed.classList.remove('on');
  if(typeof d.id==='number'){
    var changed=(lastId!==null&&d.id!==lastId),tid=(typeof d.transitionId==='number'?d.transitionId:0);
    if(changed&&tid!==lastTid){
      // 新转场（AUTO / 列表带转场）：取消旧动画，把目标节目画到 B 层播放动画。
      if(animTimer){clearTimeout(animTimer);animTimer=null;}
      animating=true;animTid=tid;
      paint(layerB,bgB,d);
      var dur=d.transitionDur||800;
      animate(layerB,d.transition||'fade',dur);
      layerB.style.opacity='1';
      animTimer=setTimeout(function(){
        // 用最新完整状态收尾，而非闭包启动时的旧 d：转场期间节目进度/音量变化不丢失。
        paint(layerA,bgA,currentState||d);
        stopAnim();
      },dur);
    }else if(changed&&tid===lastTid){
      // CUT（硬切）：立即取消进行中的动画并画 A 层，避免旧转场覆盖硬切结果。
      stopAnim();
      paint(layerA,bgA,d);
    }else if(animating){
      // 转场进行中、同 id 的普通更新：目标节目在 B 层，持续同步其画面/变换/音量与节目一致。
      // 用 paint（内含 paintMedia）而非只调 paintMedia，否则转场期间 B 层的颜色、缩放、
      // 位移、裁剪不跟随节目更新，转场结束才跳变——同样是"输出与节目不同步"。
      paint(layerB,bgB,d);
    }else{
      // 普通更新：画 A 层。
      paint(layerA,bgA,d);
    }
    lastId=d.id;lastTid=tid;
  }
  if(typeof d.overlayEnabled==='boolean'){
    overlay.classList.toggle('on',d.overlayEnabled);
    ovTitle.textContent=d.overlayTitle||'';ovSubtitle.textContent=d.overlaySubtitle||'';
  }
  if(d.overlays!==undefined)renderOverlays(d.overlays);
}
var lastSeq=-1;
function recv(d){
  if(!d)return;
  if(typeof d.seq==='number'){
    // 相同 seq 代表状态未变化。面板切到后台会话时 Chromium 节流/暂停其 250ms 时钟，
    // Host /state 的 mediaTime 冻结在切走那一刻；2s 轮询却反复拿到这份旧 state。
    // 若仍然 apply，paintMedia 会用旧 mediaTime 把视频 seek 回退，表现为
    // “切走会话后视频在切换前几秒重复播放”。跳过未变化的 seq，让视频原生播放，
    // 只在状态真正更新（seq 递增）时才做一次纠偏。
    if(d.seq<=lastSeq)return;
    lastSeq=d.seq;
  }
  apply(d);
}
function poll(){
  var x=new XMLHttpRequest();
  x.open('GET','/state',true);
  x.onreadystatechange=function(){if(x.readyState===4&&x.status===200){try{recv(JSON.parse(x.responseText));}catch(e){}}};
  x.send();
}
// SSE 实时推送：Host 状态一变立刻推过来；/event-stream 断开时浏览器自动重连。轮询降为 2s 兜底。
try{var _es=new EventSource('/stream');_es.onopen=function(){lastSeq=-1;};_es.onmessage=function(e){try{recv(JSON.parse(e.data));}catch(err){}};if(_es.onerror)_es.onerror=function(){/* EventSource 自动重连；重连 onopen 会重置 lastSeq */};}catch(err){}
poll();setInterval(poll,2000);
})();
</script></body></html>`

/**
 * 是否 Wayland 会话（Linux 专用，抽取以便显示器探测与窗口启动共用同一判据）。
 */
function isWaylandSession() {
  if (IS_WIN || platform() === 'darwin') return false;
  return /wayland/i.test(process.env.XDG_SESSION_TYPE || '') || !!process.env.WAYLAND_DISPLAY;
}

/**
 * Wayland 下 xrandr 常只暴露一个虚拟屏，用 wlr-randr --json（deepin/UOS 等 wlroots
 * 合成器）读取真实输出几何。返回 [{x,y,w,h,p}] 或 null。primary 取第一个启用输出或原点为 (0,0) 者。
 */
function queryWlrRandR() {
  try {
    const raw = execFileSync('wlr-randr', ['--json'], { encoding: 'utf8', timeout: 4000 });
    const arr = JSON.parse(raw);
    const list = Array.isArray(arr) ? arr : ((arr && arr.outputs) || []);
    const out = [];
    list.forEach((d, i) => {
      if (!d || d.enabled === false) return;
      const r = d.rect || d;
      const x = +(r.x || 0), y = +(r.y || 0);
      const w = +(r.width || r.w || 0), h = +(r.height || r.h || 0);
      if (w > 0 && h > 0) out.push({ x, y, w, h, p: false });
    });
    // 仅第一个位于原点的输出标 primary：镜像/克隆模式下多个输出都在原点时，
    // 若全标 primary 会让下游 find(d=>!d.p) 漏掉真实副屏。
    const origin = out.find((d) => d.x === 0 && d.y === 0);
    (origin || out[0]).p = true;
    return out.length ? out : null;
  } catch (_) { return null; }
}

/** 短时同步等待：close 后给旧进程释放 user-data-dir 单实例锁的时间（避免 spawn 竞态）。 */
function sleepSync(ms) {
  try {
    if (IS_WIN) execFileSync('powershell', ['-NoProfile', '-Command', 'Start-Sleep -Milliseconds ' + ms], { stdio: 'ignore', timeout: ms + 2000 });
    else execFileSync('sleep', [(ms / 1000).toFixed(2)], { stdio: 'ignore', timeout: ms + 2000 });
  } catch (_) { /* 等待失败不影响启动 */ }
}

/**
 * 查询显示器几何。Windows 用 PowerShell System.Windows.Forms.Screen；
 * macOS 用 system_profiler（无精确原点，按并排扩展假设副屏在主屏右侧）；
 * Linux 用 xrandr --query（解析当前分辨率与原点；Wayland 下不可用则降级）。
 * 返回 { displays: [{x,y,w,h,p}], secondary: {x,y,w,h}|null }，失败返回 null。
 */
function queryDisplays() {
  try {
    if (IS_WIN) {
      const ps = [
        'Add-Type -AssemblyName System.Windows.Forms;',
        '$s=[System.Windows.Forms.Screen]::AllScreens;',
        '$out=@(); foreach($x in $s){$b=$x.Bounds; $out += [pscustomobject]@{x=[int]$b.X;y=[int]$b.Y;w=[int]$b.Width;h=[int]$b.Height;p=[bool]$x.Primary}};',
        '$out | ConvertTo-Json -Compress',
      ].join('');
      const raw = execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 5000 });
      const displays = JSON.parse(raw.trim());
      if (!displays || displays.length === 0) return null;
      const arr = Array.isArray(displays) ? displays : [displays];
      const secondary = arr.find((d) => !d.p) || null;
      return { displays: arr, secondary };
    }
    if (platform() === 'darwin') {
      const raw = execFileSync('system_profiler', ['SPDisplaysDataType', '-json'], { encoding: 'utf8', timeout: 6000 });
      const data = JSON.parse(raw);
      const items = (data.SPDisplaysDataType || []).filter((d) => d && d.spdisplays_resolution);
      const displays = items.map((d) => {
        const m = String(d.spdisplays_resolution).match(/(\d+)\s*x\s*(\d+)/);
        return { x: 0, y: 0, w: m ? +m[1] : 1920, h: m ? +m[2] : 1080, p: false };
      });
      if (!displays.length) return null;
      displays[0].p = true; displays[0].x = 0; displays[0].y = 0;
      let cx = displays[0].w;
      for (let i = 1; i < displays.length; i++) { displays[i].x = cx; displays[i].y = 0; cx += displays[i].w; }
      return { displays, secondary: displays[1] || null };
    }
    // Linux / 其它：优先环境变量覆盖 DSH_VMIX_TARGET_GEO=x,y,w,h（最快可用的兜底，
    // 强制构造一个 secondary，使窗口定位闭环一定触发）；否则用 xrandr --query。
    const geoOverride = process.env.DSH_VMIX_TARGET_GEO;
    if (geoOverride) {
      const g = String(geoOverride).split(',').map((n) => parseInt(n, 10));
      if (g.length === 4 && g.every((n) => Number.isFinite(n) && n >= 0)) {
        const [gx, gy, gw, gh] = g;
        const primary = { x: 0, y: 0, w: 1920, h: 1080, p: true };
        const secondary = { x: gx, y: gy, w: gw, h: gh, p: false };
        return { displays: [primary, secondary], secondary };
      }
    }
    const raw = execFileSync('xrandr', ['--query'], { encoding: 'utf8', timeout: 5000 });
    const displays = [];
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^(\S+)\s+connected\s+(primary\s+)?(\d+)x(\d+)\+(\d+)\+(\d+)/);
      if (!m) continue;
      displays.push({ x: +m[5], y: +m[6], w: +m[3], h: +m[4], p: !!m[2] });
    }
    // Wayland 下 xrandr 只报虚拟单屏时，用 wlr-randr 补全真实输出几何（deepin/wlroots）。
    if (displays.length === 1 && isWaylandSession()) {
      const extra = queryWlrRandR();
      if (extra && extra.length) {
        const v = displays[0];
        // xrandr 有时报的是所有输出的并集（如 3840x1080），而非某块真实屏：
        // 它覆盖 wlr 全部输出却又不等于其中任何一块。此时丢弃它，否则它会被
        // 当成唯一的非 primary 屏，窗口反而被定位回主屏原点。
        const coversAll = extra.every((d) => d.x >= v.x && d.y >= v.y && (d.x + d.w) <= (v.x + v.w) && (d.y + d.h) <= (v.y + v.h));
        const equalsOne = extra.some((d) => d.x === v.x && d.y === v.y && d.w === v.w && d.h === v.h);
        if (coversAll && !equalsOne) displays.length = 0;
        for (const d of extra) {
          if (!displays.some((e) => e.x === d.x && e.y === d.y && e.w === d.w && e.h === d.h)) displays.push(d);
        }
      }
    }
    if (!displays.length) return null;
    if (!displays.some((d) => d.p)) displays[0].p = true;
    return { displays, secondary: displays.find((d) => !d.p) || null };
  } catch (_) {
    return null;
  }
}

/** 找输出窗口浏览器：绝对路径存在性校验，命令名用 where/which 解析。 */
function findEdge() {
  const isAbs = (p) => p.startsWith('/') || /^[A-Za-z]:[\\\/]/.test(p) || p.includes('\\');
  const resolveCmd = (cmd) => {
    try {
      const which = IS_WIN ? 'where' : 'which';
      const out = execFileSync(which, [cmd], { encoding: 'utf8', timeout: 3000 })
        .trim().split(/\r?\n/)[0];
      if (out && existsSync(out.trim())) return out.trim();
    } catch (_) { /* 继续尝试下一个候选 */ }
    return null;
  };
  // 1) 用户显式覆盖（绝对路径或命令名，如 DSH_VMIX_BROWSER=deepin-browser）：
  //    最高优先级，供特殊环境手动指定，避免自动探测不出来时无解。
  const override = process.env.DSH_VMIX_BROWSER || process.env.VMIX_BROWSER;
  if (override) {
    if (isAbs(override) && existsSync(override)) return override;
    const r = resolveCmd(override);
    if (r) return r;
  }
  // 2) 既有候选：绝对路径存在性校验 + 命令名 PATH 解析。
  const abs = EDGE_CANDIDATES.find((p) => isAbs(p) && existsSync(p));
  if (abs) return abs;
  for (const cmd of EDGE_CANDIDATES) {
    if (isAbs(cmd)) continue;
    const r = resolveCmd(cmd);
    if (r) return r;
  }
  // 3) Debian/Ubuntu/deepin/UOS：x-www-browser、gnome-www-browser 由 alternatives
  //    指向系统默认浏览器，几乎总能解析到 deepin 自带浏览器。
  for (const cmd of ['x-www-browser', 'gnome-www-browser']) {
    const r = resolveCmd(cmd);
    if (r) return r;
  }
  // 4) XDG 默认浏览器反查：xdg-settings / gio 拿到 .desktop，再从标准目录解析 Exec。
  if (!IS_WIN && platform() !== 'darwin') {
    let desktop = null;
    try {
      desktop = execFileSync('xdg-settings', ['get', 'default-web-browser'], { encoding: 'utf8', timeout: 3000 }).trim() || null;
    } catch (_) { /* ignore */ }
    if (!desktop) {
      try {
        // gio mime 的实际输出形如：Default application for 'x-scheme-handler/http': xxx.desktop
        const gioOut = execFileSync('gio', ['mime', 'x-scheme-handler/http'], { encoding: 'utf8', timeout: 3000 });
        const m = gioOut.match(/([^\s='"]+\.desktop)/);
        if (m) desktop = m[1];
      } catch (_) { /* ignore */ }
    }
    if (desktop) {
      const dirs = [
        process.env.XDG_DATA_HOME ? join(process.env.XDG_DATA_HOME, 'applications') : '',
        process.env.HOME ? join(process.env.HOME, '.local/share/applications') : '',
        '/usr/local/share/applications',
        '/usr/share/applications',
      ].filter(Boolean);
      for (const d of dirs) {
        const f = join(d, desktop);
        if (!existsSync(f)) continue;
        try {
          const txt = readFileSync(f, 'utf8');
          const execLine = txt.split(/\r?\n/).find((l) => /^Exec=/i.test(l));
          if (!execLine) continue;
          let cmd = execLine.slice(execLine.indexOf('=') + 1).trim();
          cmd = cmd.replace(/%[fFuUickd]/g, '').trim(); // 去掉字段代码占位符
          // 跳过前导 env VAR=... 前缀（如 Exec=env FOO=1 deepin-browser %U）
          const toks = cmd.split(/\s+/);
          while (toks.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(toks[0]) || toks[0] === 'env')) toks.shift();
          let first = toks[0] || '';
          // 处理带引号的可执行路径（含空格）
          if ((first.startsWith('"') && first.endsWith('"')) || (first.startsWith("'") && first.endsWith("'"))) {
            first = first.slice(1, -1);
          }
          if (!first) continue;
          if (isAbs(first) && existsSync(first)) return first;
          const r = resolveCmd(first);
          if (r) return r;
        } catch (_) { /* ignore */ }
      }
    }
  }
  return null;
}

/** 输出窗口专用的 user-data-dir（独立于用户日常 Edge 会话）。 */
function outputUserDataDir() {
  // Windows 保留原行为（TEMP 优先）；非 Windows 统一用 tmpdir()。
  return join(IS_WIN ? (process.env.TEMP || tmpdir()) : tmpdir(), 'vmix-director-output-edge');
}

/**
 * 关闭输出窗口：杀掉所有使用输出专用 user-data-dir 的浏览器进程。
 */
function rendererUserDataDir() {
  return join(IS_WIN ? (process.env.TEMP || tmpdir()) : tmpdir(), 'vmix-director-output-renderer');
}
function closeOutputWindow() {
  // 关闭时同步清掉进程句柄，避免 dispose 重复 kill 已退出的进程。
  // 声明在文件后部的模块级 let outputChild 在这里被引用是安全的：
  // closeOutputWindow 只在请求处理期调用，届时模块初始化早已完成。
  try { outputChild = null; } catch (_) {}
  // 关闭输出时立即释放所有正在服务的媒体流 fd（浏览器进程被杀后其 Range 请求
  // 的 close 事件可能来不及触发，主动销毁兜底）。
  try { killActiveMediaStreams(); } catch (_) {}
  const dirs = [outputUserDataDir(), rendererUserDataDir()];
  let failed = null;
  for (const dir of dirs) {
    try {
      if (IS_WIN) {
        // 按命令行里的 user-data-dir 匹配，不限制进程名：Edge 和专用引擎都能清理。
        // 路径来自 TEMP 环境变量，先做单引号转义防止 PS 注入。
        const ps = [
          "$p='" + dir.replace(/'/g, "''") + "';",
          "Get-CimInstance Win32_Process |",
          "  Where-Object { $_.CommandLine -like ('*' + $p + '*') } |",
          "  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue };",
          "'ok'",
        ].join('');
        execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 8000 });
        continue;
      }
      // macOS / Linux：按 user-data-dir 匹配并结束输出窗口进程。
      // pkill -f 的 pattern 是 POSIX ERE，路径里的 . + [ ] ( ) 等是元字符，必须转义。
      const pattern = dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try {
        execFileSync('pkill', ['-f', pattern], { encoding: 'utf8', timeout: 8000 });
      } catch (e) {
        if (e && e.status === 1) continue; // 没有旧窗口进程可关，视为成功
        throw e;
      }
    } catch (err) { failed = String(err && err.message || err); }
  }
  return failed ? { ok: false, error: failed } : { ok: true };
}

/**
 * 探测当前 Wayland 会话下是否有可用的 Xwayland（DISPLAY + X socket）。
 * 有的话可给 Chromium 加 --ozone-platform=x11，使其作为 Xwayland 客户端，
 * 从而让 --window-position 与 xdotool/wmctrl 对它生效。
 */
function hasXwayland() {
  if (IS_WIN || platform() === 'darwin') return false;
  if (!process.env.DISPLAY) return false;
  try {
    if (readdirSync('/tmp/.X11-unix').some((f) => /^X\d+$/.test(f))) {
      // socket 文件可能存在但 X server 已死：用 xdpyinfo 做一次活性探测。
      // 只有确认 xdpyinfo 存在且探测失败才否定；工具本身缺失时退回 socket 判据（兼容老系统）。
      try {
        execFileSync('xdpyinfo', ['-display', process.env.DISPLAY], { stdio: 'ignore', timeout: 2000 });
        return true;
      } catch (_) {
        try { execFileSync('which', ['xdpyinfo'], { stdio: 'ignore', timeout: 1000 }); return false; }
        catch (_) { return true; }
      }
    }
  } catch (_) { /* 无 socket */ }
  return false;
}

/**
 * X11/Xwayland 下启动后强制把输出窗口移到扩展屏（"事后保证"手段）。
 * 背景：deepin/kwin 等 WM 对 --kiosk 全屏窗口忽略或延迟应用 --window-position，
 * 窗口会落回主屏。这里轮询找到标题唯一的输出窗口，用 wmctrl/xdotool 强制移到
 * secondary 几何，回读校验成功后重申全屏——WM 会把全屏窗口铺满它所在显示器。
 * 仅 Linux X11/Xwayland 有效（调用处已过滤平台与会话）；工具缺失时优雅降级。
 */
function forceOutputWindowPosition(x, y, w, h) {
  const resolveCmd = (cmd) => {
    try {
      const out = execFileSync('which', [cmd], { encoding: 'utf8', timeout: 2000 }).trim().split(/\r?\n/)[0];
      if (out && existsSync(out.trim())) return out.trim();
    } catch (_) { /* 继续 */ }
    return null;
  };
  const xdotool = resolveCmd('xdotool');
  const wmctrl = resolveCmd('wmctrl');
  if (!xdotool && !wmctrl) return; // 两个工具都缺：保持 --window-position 现状
  const TITLE = 'vMix Director — Program Output';
  let tries = 0;
  const MAX_TRIES = 25; // 25 * 400ms = 10s
  // 回读窗口 X/Y 判断是否已落在目标屏。kiosk 全屏铺满 secondary 时其原点通常正好
  // 等于 secondary 的 x/y。容差放宽到 32px，兼容 WM frame extents 与 HiDPI 取整。
  const TOL = 32;
  const atTarget = (id) => {
    // 优先 xdotool getwindowgeometry；无 xdotool 时用 wmctrl -lG 回读（第 3、4 列为 X/Y）。
    if (xdotool) {
      try {
        const out = execFileSync(xdotool, ['getwindowgeometry', '--shell', String(id)], { encoding: 'utf8', timeout: 1500 });
        const g = {};
        out.split(/\r?\n/).forEach((l) => { const m = l.match(/^(X|Y)=(-?\d+)/); if (m) g[m[1]] = +m[2]; });
        if (typeof g.X === 'number' && typeof g.Y === 'number') return Math.abs(g.X - x) <= TOL && Math.abs(g.Y - y) <= TOL;
      } catch (_) { /* 落到 wmctrl fallback */ }
    }
    if (wmctrl) {
      try {
        const out = execFileSync(wmctrl, ['-lG'], { encoding: 'utf8', timeout: 1500 });
        const line = out.split(/\r?\n/).find((l) => l.trim().split(/\s+/)[0] === String(id));
        if (line) {
          const parts = line.trim().split(/\s+/);
          const gx = +parts[2], gy = +parts[3];
          if (Number.isFinite(gx) && Number.isFinite(gy)) return Math.abs(gx - x) <= TOL && Math.abs(gy - y) <= TOL;
        }
      } catch (_) {}
    }
    return false;
  };
  const poll = () => {
    tries++;
    let ids = [];
    try {
      if (xdotool) {
        const out = execFileSync(xdotool, ['search', '--name', TITLE], { encoding: 'utf8', timeout: 3000 });
        ids = out.trim().split(/\r?\n/).filter(Boolean);
      } else {
        const out = execFileSync(wmctrl, ['-l'], { encoding: 'utf8', timeout: 3000 });
        ids = out.split(/\r?\n/).filter((l) => l.indexOf(TITLE) >= 0).map((l) => l.trim().split(/\s+/)[0]).filter(Boolean);
      }
    } catch (_) { /* 窗口尚未出现 */ }
    if (!ids.length) {
      if (tries < MAX_TRIES) setTimeout(poll, 400);
      return;
    }
    let moved = ids.length > 0;
    for (const id of ids) {
      let idMoved = false;
      // 已在目标屏：重申一次全屏（幂等），避免此前某次 remove 后未恢复；不再移动以免闪烁。
      if (atTarget(id)) {
        if (wmctrl) { try { execFileSync(wmctrl, ['-i', '-r', id, '-b', 'add,fullscreen'], { encoding: 'utf8', timeout: 3000 }); } catch (_) {} }
        idMoved = true;
      } else if (wmctrl) {
        // 部分 WM 拒绝移动全屏/最大化窗口：先解除，再移动，最后务必恢复全屏。
        try { execFileSync(wmctrl, ['-i', '-r', id, '-b', 'remove,fullscreen,maximized_vert,maximized_horz'], { encoding: 'utf8', timeout: 1500 }); } catch (_) {}
        try {
          execFileSync(wmctrl, ['-i', '-r', id, '-e', '0,' + x + ',' + y + ',' + w + ',' + h], { encoding: 'utf8', timeout: 1500 });
        } catch (_) { /* 继续尝试恢复全屏 */ }
        // 无论移动成功与否都要恢复全屏，否则窗口卡在非全屏，比不打补丁更糟。
        try { execFileSync(wmctrl, ['-i', '-r', id, '-b', 'add,fullscreen'], { encoding: 'utf8', timeout: 1500 }); } catch (_) {}
        // 关键：全屏恢复后再回读。WM 常在全屏时把窗口重新摆回主屏，必须以最终状态为准。
        idMoved = atTarget(id);
      } else {
        // 仅 xdotool：直接移动+改尺寸，全屏交由 --kiosk 自身维持。
        try {
          execFileSync(xdotool, ['windowmove', String(id), String(x), String(y)], { encoding: 'utf8', timeout: 1500 });
          execFileSync(xdotool, ['windowsize', String(id), String(w), String(h)], { encoding: 'utf8', timeout: 1500 });
        } catch (_) {}
        idMoved = atTarget(id);
      }
      if (!idMoved) moved = false;
    }
    if (moved || tries >= MAX_TRIES) return; // 成功或耗尽重试：结束
    setTimeout(poll, 400);
  };
  setTimeout(poll, 600); // 给窗口一点启动时间
}

function openOutputWindow(url) {
  let edge = findEdge(), usingRenderer = false;
  if (!edge) {
    // 系统浏览器找不到：尝试已安装的专用画面引擎（--version 活性探测）。
    const r = findRenderer();
    if (r) { edge = r; usingRenderer = true; }
    else return { ok: false, error: 'browser-not-found', needRenderer: true, rendererError: rendererLastError };
  }
  // 先清理旧的输出进程：Edge 单实例机制会把新启动命令转发给仍在运行的旧实例，
  // 导致 --kiosk 等新参数不生效（旧窗口仍是普通全屏、可退出、有右键菜单）。
  closeOutputWindow();
  // 给被 kill 的旧进程一点时间释放 user-data-dir 单实例锁，避免新实例把参数转发给将死的旧窗口。
  sleepSync(350);
  const geo = queryDisplays();
  let x = 0, y = 0, w = 1280, h = 720, target = 'primary';
  if (geo && geo.secondary) {
    x = geo.secondary.x;
    y = geo.secondary.y;
    w = Math.max(640, geo.secondary.w - 40);
    h = Math.max(360, geo.secondary.h - 80);
    target = 'secondary';
  } else if (geo && geo.displays.length) {
    const d = geo.displays[0];
    w = Math.max(640, d.w - 40);
    h = Math.max(360, d.h - 80);
  }
  // Wayland 会话下 Chromium 系浏览器忽略 --window-position，窗口必落主屏；
  // xrandr 也拿不到真实扩展屏几何。把检测结果回传面板用于提示用户切 X11。
  const wayland = isWaylandSession();
  const userDataDir = usingRenderer ? rendererUserDataDir() : outputUserDataDir();
  const args = [
    '--user-data-dir=' + userDataDir,
    // 信息亭(kiosk)模式：真正锁定全屏，无法用 Esc/F11 退出，无地址栏、无浏览器菜单。
    // 必须写成 '--kiosk' 与 URL 两个独立参数（写成 --kiosk=url 不会加载页面）。
    // 实测(--window-position=3440,0)：窗口落在扩展屏且 windowState=fullscreen。
    '--kiosk',
    url,
    '--window-position=' + x + ',' + y,
    '--window-size=' + w + ',' + h,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-features=TranslateUI,SigninPromo,SyncPromo,ChromeWhatsNewUI',
    '--disable-sync',
    // 允许网页自动播放有声视频：这样输出页的 <video> 不必强制 muted，声音可跟随节目混音台。
    '--autoplay-policy=no-user-gesture-required',
    // 关掉升级检测器与后台组件更新：系统 Chrome 否则会在 kiosk 窗口顶部一直显示
    // “升级到新版 / What's New”横幅。这三条必须对所有模式生效——之前只放在
    // usingRenderer 分支里，导致用系统 Chrome 时顶部始终有升级提示。
    // 不影响本页加载、--kiosk 全屏、--window-position 定位与自动播放策略。
    '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
  ];
  if (usingRenderer) {
    // Linux 上 Chrome for Testing 解压后 chrome-sandbox 的 SUID 位丢失，deepin 必需 --no-sandbox。
    if (!IS_WIN && platform() !== 'darwin') args.push('--no-sandbox');
  }
  // Wayland 会话若存在 Xwayland：强制浏览器走 X11 后端。原生 Wayland 窗口既忽略
  // --window-position，也无法被 xdotool/wmctrl 定位；走 Xwayland 后二者才生效。
  // 覆盖 renderer 与系统 deepin-browser（都是 Chromium 系，接受该参数）。
  let xwayland = false;
  if (wayland && hasXwayland()) {
    args.push('--ozone-platform=x11');
    xwayland = true;
  }
  try {
    const child = spawn(edge, args, { detached: true, stdio: 'ignore', windowsHide: false });
    child.unref();
    outputChild = child;
    // spawn 的 ENOENT/EACCES 是异步 error 事件，同步 try/catch 抓不到；
    // 监听并在窗口尚未确认前记录，至少让 /open 响应带上错误。
    let spawnErr = null;
    child.on('error', (e) => { spawnErr = String(e && e.message || e); });
    // X11 下启动后强制把窗口移到扩展屏（deepin/kwin 常忽略 --window-position）。
    // 异步轮询，不阻塞 /open 响应；Wayland / Windows / macOS 自动跳过。
    if (target === 'secondary' && (!wayland || xwayland)) forceOutputWindowPosition(x, y, w, h);
    // 明确告警：Wayland 无 Xwayland，或有 Xwayland 但仍拿不到副屏几何（需手动指定）。
    let warning = '';
    if (wayland && !xwayland) warning = 'wayland-no-xwayland';
    else if (wayland && xwayland && target !== 'secondary') warning = 'secondary-unknown-on-wayland';
    return { ok: true, target, x, y, w, h, wayland, xwayland, spawnErr, usingRenderer, warning };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
}


// ============================================================================
// 专用画面引擎（Chrome for Testing）——系统浏览器缺失时的兜底
// ----------------------------------------------------------------------------
// 策略：系统浏览器优先（findEdge 已覆盖 deepin-browser / x-www-browser / XDG），
// 只有找不到任何系统浏览器、且用户主动安装过专用引擎时，才用它打开输出页。
// 引擎按需从国内镜像下载到 os.homedir()/.cache（不放 tmp，避免被系统清理），
// 解压后做 --version 活性探测；下载全程异步流式，绝不阻塞 HTTP/SSE。
// ============================================================================
const CFT_VERSION = '158.0.8127.107';
const CFT_BASES = [
  process.env.DSH_VMIX_RENDERER_BASE_URL,
  'https://cdn.npmmirror.com/binaries/chrome-for-testing',
  'https://storage.googleapis.com/chrome-for-testing-public',
].filter(Boolean);
const RENDERER_ROOT = join(homedir(), '.cache', 'vmix-director-renderer');
let rendererStatus = { status: 'idle', progress: 0, bytes: 0, total: 0, error: '', binary: '', hasPart: false };
let rendererJob = null;
let rendererGeneration = 0; // 每次 install/cancel 递增，使旧 flow 立即失效
let rendererLastError = '';
let outputChild = null; // 输出窗口进程句柄：dispose 时主动杀掉，避免孤儿 Chromium 累积

function renderLog(...a) { console.log('[vmix-renderer]', ...a); }
function rendererPlatform() {
  const os = platform(), arch = process.arch;
  if (os === 'win32') {
    if (arch === 'ia32') return { seg: 'win32', zip: 'chrome-win32.zip', dir: 'chrome-win32', exe: 'chrome.exe' };
    return { seg: 'win64', zip: 'chrome-win64.zip', dir: 'chrome-win64', exe: 'chrome.exe' };
  }
  if (os === 'darwin') {
    const seg = arch === 'arm64' ? 'mac-arm64' : 'mac-x64';
    // 官方 zip/dir 名都带 chrome- 前缀（审查 P0-2：原写法缺前缀导致 404）。
    return { seg, zip: 'chrome-' + seg + '.zip', dir: 'chrome-' + seg,
             exe: 'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing' };
  }
  if (arch === 'x64') return { seg: 'linux64', zip: 'chrome-linux64.zip', dir: 'chrome-linux64', exe: 'chrome' };
  return null;
}
function rendererVerDir() {
  const i = rendererPlatform();
  return i ? join(RENDERER_ROOT, i.seg, CFT_VERSION) : '';
}
function rendererBinaryPath() {
  const i = rendererPlatform(), d = rendererVerDir();
  if (!i || !d) return null;
  try {
    const meta = JSON.parse(readFileSync(join(d, '.ready.json'), 'utf8'));
    if (meta.version !== CFT_VERSION || !meta.binary) return null;
    const p = resolve(d, meta.binary);
    if (!p.startsWith(resolve(d) + sep) || !existsSync(p)) return null;
    return p;
  } catch (_) { return null; }
}
/** 活性探测：existsSync 不代表能启动（Linux 缺库时 spawn 秒退），必须用 --version 验证。 */
function findRenderer() {
  const bin = rendererBinaryPath();
  if (!bin) return null;
  try {
    // 降到 1.5s，避免缺库时同步阻塞 HTTP/SSE 事件循环过久（审查 P2-3）。
    const r = execFileSync(bin, ['--version'], { encoding: 'utf8', timeout: 1500, stdio: ['ignore', 'pipe', 'pipe'] });
    if (!/Chrome|Chromium/i.test(r)) { rendererLastError = String(r).slice(0, 300); return null; }
    rendererLastError = '';
    return bin;
  } catch (e) {
    rendererLastError = String((e && e.stderr) || (e && e.message) || e).slice(0, 500);
    return null;
  }
}
function rendererPublicStatus() {
  const i = rendererPlatform(), d = rendererVerDir();
  const hasPart = !!(d && existsSync(join(d, '.chrome.zip.part')));
  const bin = rendererBinaryPath();
  // 不再下发 token（审查 P1-4）：鉴权只依赖 Origin 白名单。
  return Object.assign({}, rendererStatus, {
    hasPart, installed: !!bin, version: CFT_VERSION,
    platform: i ? i.seg : 'unsupported', supported: !!i,
    binary: bin || '', lastError: rendererLastError,
  });
}
/** Origin 白名单：受信任第一方=dsh-app://面板 / 本机 HTTP / 面板 opaque(null) 非跨站。 */
function isTrustedOrigin(req) {
  const h = req.headers || {};
  const origin = h.origin;
  if (!origin) return true; // curl/脚本等本机非浏览器请求，按威胁模型允许
  if (/^dsh-app:\/\//i.test(origin)) return true;
  if (origin === 'null') return h['sec-fetch-site'] !== 'cross-site';
  try {
    const u = new URL(origin);
    const host = u.hostname.replace(/^\[|\]$/g, ''); // 去 IPv6 方括号（审查 P2-b）
    if (host === '127.0.0.1' || host === 'localhost' || host === '::1') return true;
  } catch (_) {}
  return false;
}
function trustedRendererReq(req) { return isTrustedOrigin(req); }
function runCmd(cmd, args) {
  return new Promise((resolve) => {
    try {
      const cp = spawn(cmd, args, { stdio: 'ignore', windowsHide: true });
      cp.on('error', () => resolve(false));
      cp.on('close', (code) => resolve(code === 0));
    } catch (_) { resolve(false); }
  });
}
function downloadOne(url, part, myJob) {
  return new Promise((resolve) => {
    let done = false, ws = null, resRef = null;
    const finish = (ok) => {
      if (done) return;
      done = true;
      try { if (resRef) resRef.destroy(); } catch (_) {}
      try { if (ws) ws.destroy(); } catch (_) {}
      resolve(ok);
    };
    const cancelled = () => myJob.cancelled || myJob.generation !== rendererGeneration;
    const existing = existsSync(part) ? statSync(part).size : 0;
    const req = https.get(url, existing > 0 ? { headers: { Range: 'bytes=' + existing + '-' } } : {}, (res) => {
      resRef = res;
      if (res.statusCode === 416) { finish(true); return; }
      if (res.statusCode !== 200 && res.statusCode !== 206) {
        renderLog('http', res.statusCode, url); res.resume(); finish(false); return;
      }
      const append = res.statusCode === 206;
      if (!cancelled()) { // 审查 P2-a：cancel/new install 后旧响应不得改写进度数字
        rendererStatus.total = existing + Number(res.headers['content-length'] || 0);
        rendererStatus.bytes = append ? existing : 0;
      }
      res.on('data', (c) => {
        if (cancelled()) { finish(false); return; }
        rendererStatus.bytes += c.length;
        rendererStatus.progress = rendererStatus.total ? Math.min(99, Math.floor(rendererStatus.bytes / rendererStatus.total * 100)) : 0;
      });
      ws = createWriteStream(part, { flags: append ? 'a' : 'w' });
      res.pipe(ws);
      ws.on('finish', () => finish(true));
      ws.on('error', () => finish(false));
      res.on('error', () => finish(false));
    });
    myJob.req = req; // 只写自己的 job，避免 cancel 错对象（审查 P1-1）
    req.on('error', (e) => { renderLog('net', e && e.message); finish(false); });
    req.setTimeout(30000, () => { req.destroy(); finish(false); });
  });
}
async function installRendererFlow(myJob) {
  const myGen = myJob.generation;
  const cancelled = () => myJob.cancelled || myGen !== rendererGeneration;
  const i = rendererPlatform(), d = rendererVerDir();
  if (!i) { rendererStatus.status = 'error'; rendererStatus.error = 'unsupported-platform'; rendererJob = null; return; }
  mkdirSync(d, { recursive: true });
  const part = join(d, '.chrome.zip.part');
  // 磁盘空间预检（至少 1.5GB 可用）。
  try {
    const fsInfo = await fsp.statfs(d);
    if (fsInfo.bavail * fsInfo.bsize < 1.5 * 1024 * 1024 * 1024) {
      rendererStatus.status = 'error'; rendererStatus.error = 'disk-full'; rendererJob = null; return;
    }
  } catch (_) { /* 预检失败不阻断 */ }
  let downloaded = false;
  for (const base of CFT_BASES) {
    if (cancelled()) break;
    const url = base + '/' + CFT_VERSION + '/' + i.seg + '/' + i.zip;
    renderLog('download', url);
    if (await downloadOne(url, part, myJob)) { downloaded = true; break; }
  }
  if (cancelled()) return;
  if (!downloaded) { rendererStatus.status = 'error'; rendererStatus.error = 'download-failed'; rendererJob = null; return; }
  rendererStatus.status = 'extracting'; rendererStatus.progress = 100;
  const tmp = join(d, '.unpack-' + Date.now());
  mkdirSync(tmp, { recursive: true });
  let ok = false;
  const os = platform();
  if (os === 'win32') {
    ok = await runCmd('tar', ['-xf', part, '-C', tmp]);
    if (!ok) ok = await runCmd('powershell', ['-NoProfile', '-Command', 'Expand-Archive', '-LiteralPath', part, '-DestinationPath', tmp, '-Force']);
  } else {
    ok = await runCmd('unzip', ['-q', '-o', part, '-d', tmp]);
    if (!ok) ok = await runCmd('python3', ['-m', 'zipfile', '-e', part, tmp]);
  }
  if (cancelled()) { try { rmSync(tmp, { recursive: true, force: true }); } catch (_) {} return; }
  let published = false;
  if (ok) {
    const srcDir = join(tmp, i.dir), finalDir = join(d, i.dir), oldDir = join(d, '.old-' + Date.now());
    const bin = resolve(srcDir, i.exe);
    if (bin.startsWith(resolve(srcDir) + sep) && existsSync(bin)) {
      try {
        // 原子发布：先把旧目录改名，新目录就位成功后再删旧目录；失败则回滚（审查 P1-B）。
        let movedOld = false;
        if (existsSync(finalDir)) { renameSync(finalDir, oldDir); movedOld = true; }
        try {
          renameSync(srcDir, finalDir);
          writeFileSync(join(d, '.ready.json'), JSON.stringify({
            version: CFT_VERSION, binary: join(i.dir, i.exe), platform: i.seg, installedAt: Date.now(),
          }));
          published = true;
          if (movedOld) { try { rmSync(oldDir, { recursive: true, force: true }); } catch (_) {} }
          ok = true;
        } catch (e) {
          // 无条件尝试回滚：不再依赖 !existsSync(finalDir)。若新目录已就位但 .ready.json
          // 写入失败，先移走半新目录再恢复旧版；回滚失败则保留 .old-* 供人工恢复。
          if (movedOld) {
            try {
              if (existsSync(finalDir)) rmSync(finalDir, { recursive: true, force: true });
              renameSync(oldDir, finalDir);
            } catch (re) { renderLog('rollback-failed', re && re.message); }
          }
          renderLog('publish', e && e.message); ok = false;
        }
      } catch (e) {
        // 连改名旧目录都失败时旧版仍在 finalDir，无需回滚。
        renderLog('publish', e && e.message); ok = false;
      }
    } else { ok = false; }
  }
  try { rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  // 审查 P1-B：只在发布成功后清理 .old-*，失败路径保留可回退的旧版本。
  if (published) {
    try { for (const n of readdirSync(d)) if (n.indexOf('.old-') === 0) rmSync(join(d, n), { recursive: true, force: true }); } catch (_) {}
  }
  if (cancelled()) return;
  if (ok) {
    try { rmSync(part, { force: true }); } catch (_) {}
    rendererStatus.status = 'ready'; rendererStatus.progress = 100; rendererStatus.error = '';
    renderLog('ready', rendererBinaryPath());
  } else {
    rendererStatus.status = 'error'; rendererStatus.error = 'extract-failed';
  }
  rendererJob = null;
}
function installRenderer() {
  const st = rendererStatus.status;
  if (st === 'downloading' || st === 'extracting') return { ok: true, status: st };
  if (rendererBinaryPath()) { rendererStatus.status = 'ready'; return { ok: true, status: 'ready' }; }
  if (!rendererPlatform()) {
    rendererStatus = { status: 'error', progress: 0, bytes: 0, total: 0, error: 'unsupported-platform', binary: '', hasPart: false };
    return { ok: false, error: 'unsupported-platform' };
  }
  const gen = ++rendererGeneration;
  rendererJob = { cancelled: false, generation: gen, req: null };
  rendererStatus = { status: 'downloading', progress: 0, bytes: 0, total: 0, error: '', binary: '', hasPart: false };
  installRendererFlow(rendererJob).catch((e) => {
    if (rendererJob && rendererJob.generation === gen) {
      rendererStatus.status = 'error'; rendererStatus.error = String(e && e.message || e); rendererJob = null;
    }
  });
  return { ok: true, status: 'downloading' };
}
function cancelRendererInstall() {
  // 递增 generation 使所有旧 flow（含下载/解压阶段）的所有检查点立即失效（审查 P1-1/2）。
  rendererGeneration++;
  if (rendererJob) {
    rendererJob.cancelled = true;
    try { if (rendererJob.req) rendererJob.req.destroy(); } catch (_) {}
    rendererJob = null;
  }
  // 审查 P2-c：清空数值字段，避免残留进度显示在空闲状态。
  rendererStatus = { status: 'idle', progress: 0, bytes: 0, total: 0, error: '', binary: '', hasPart: false };
  return { ok: true };
}

export function apply(ctx) {
  let outputWindowOpen = false; // 输出窗口是否打开；面板刷新后据此恢复 openedRef
  let state = {
    id: 1, name: 'CAM 1', color: '#3f6fd8',
    fs: '全屏', tag: 'PROGRAM OUTPUT', closedText: '输出已关闭',
    transition: 'fade', transitionId: 0, transitionDur: 800,
    overlayEnabled: false, overlayTitle: '', overlaySubtitle: '', overlays: [],
    volume: 80, muted: false, closed: false, seq: Date.now(),
    mediaKind: '', mediaUrl: '', mediaTime: 0, mediaPlaying: false, mediaLoop: false,
  };
  // Host 启动兜底：直接从磁盘配置恢复节目画面。面板刷新/重载后 openedRef 归零、
  // 或推送链路因 DSH 重启竞态中断时，输出页至少能通过首帧/轮询显示最近一次保存的节目视频，
  // 而不是停在空白 CAM 1。面板正常推送后会自动覆盖这里的初值。
  try {
    const rawCfg = readFileSync(CONFIG_FILE, 'utf8');
    const cfg = JSON.parse(rawCfg);
    if (cfg && Array.isArray(cfg.sources)) {
      const pgm = cfg.sources.find((s) => s && s.id === cfg.program) || null;
      if (pgm) {
        const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : d;
        state = Object.assign({}, state, {
          id: pgm.id,
          name: pgm.name || state.name,
          color: pgm.color || state.color,
          volume: num(pgm.volume, 80),
          muted: !!pgm.muted,
          mediaKind: pgm.mediaKind || '',
          mediaUrl: pgm.mediaUrl || '',
          mediaTime: num(pgm.mediaTime, 0),
          mediaPlaying: !!pgm.mediaPlaying,
          mediaLoop: !!pgm.mediaLoop,
          transformScale: num(pgm.transformScale, 1),
          transformX: num(pgm.transformX, 0),
          transformY: num(pgm.transformY, 0),
          transformOpacity: num(pgm.transformOpacity, 100),
          transformCropL: num(pgm.transformCropL, 0),
          transformCropR: num(pgm.transformCropR, 0),
          transformCropT: num(pgm.transformCropT, 0),
          transformCropB: num(pgm.transformCropB, 0),
        });
      }
    }
  } catch (_) { /* 无配置或解析失败则保持默认 state */ }

  // ===== OBS 输出桥（强制 OBS，无浏览器 fallback）=====
  // 把 /media/path/<id> 或 /media/file/<name> 解析为 OBS ffmpeg_source 需要的本地绝对路径。
  function resolveObsMedia(mediaUrl) {
    try {
      if (!mediaUrl || typeof mediaUrl !== 'string') return null;
      if (mediaUrl.indexOf('/media/path/') === 0) {
        const key = decodeURIComponent(mediaUrl.slice('/media/path/'.length));
        const rec = pathMap[key];
        return rec && rec.path && existsSync(rec.path) ? rec.path : null;
      }
      if (mediaUrl.indexOf('/media/file/') === 0) {
        const key = decodeURIComponent(mediaUrl.slice('/media/file/'.length));
        if (!key || /[\\/]/.test(key) || key.indexOf('..') >= 0) return null;
        const p = join(MEDIA_DIR, key);
        return existsSync(p) ? p : null;
      }
    } catch (_) {}
    return null;
  }
  function loadObsConfig() {
    try { return JSON.parse(readFileSync(OBS_CONFIG_FILE, 'utf8')) || {}; } catch (_) { return {}; }
  }
  function saveObsConfig(cfg) {
    try { writeFileSync(OBS_CONFIG_FILE, JSON.stringify(cfg), 'utf8'); } catch (_) {}
  }
  let obsCfg = loadObsConfig();
  const obs = new ObsBridge({
    host: obsCfg.host || '127.0.0.1',
    port: obsCfg.port || 4455,
    password: obsCfg.password || '',
    monitorIndex: obsCfg.monitorIndex,
    resolveMedia: resolveObsMedia,
    log: (...a) => console.log('[vmix-director][obs]', ...a),
  });
  let lastObsState = '';
  obs.on('status', (st) => {
    // 连接建立瞬间推一次全量快照，确保 projector 打开时画面已是最新。
    if (st && st.state === 'connected' && lastObsState !== 'connected') pushObsSnapshot(true);
    if (st && st.state) lastObsState = st.state;
  });
  // 面板在线/自动化接管时，把最新状态推给 OBS。
  // 面板每 250ms 推一次视频进度，这里做节流：内容变化即推，否则最多 400ms 一次心跳同步。
  let lastObsSig = '';
  let lastObsPushAt = 0;
  function pushObsSnapshot(force) {
    if (obs.state !== 'connected') return;
    try {
      const snap = buildObsSnapshot();
      const sig = JSON.stringify(snap);
      const now = Date.now();
      if (!force && sig === lastObsSig && now - lastObsPushAt < 400) return;
      lastObsSig = sig;
      lastObsPushAt = now;
      obs.applySnapshot(snap);
    } catch (_) {}
  }

  // ===== Host 自动化引擎（面板卸载后接管调度，让导播台保持后台运行）=====
  // 面板在线时以面板为准；面板切换/关闭 4 秒后由 Host(Node) 接管视频进度、
  // 列表播放、转场收尾，并持续把节目状态推到输出页。面板重新挂载时
  // 通过 GET /automation/sync 拉回 Host 的权威状态，避免出现"两个时钟打架"。
  const OFFLINE_MS = 4000;
  const TICK_MS = 250;
  const automation = {
    sources: [],
    program: 0, preview: 0,
    masterVolume: 100, masterMute: false,
    duration: 3, transition: 'fade', transitionId: 0,
    ovChannels: [],
    playlist: [], playlistLoop: false,
    playlistActive: false, playlistIndex: -1, playlistDeadline: 0,
    durationMap: {},
    lastNonTitleProgram: 0,
    transitioning: false, transitionDeadline: 0,
    lastTick: 0,
  };
  let lastPanelSeen = Date.now();
  let hostAuthoritative = false;
  let hostSeq = state.seq;

  // 用磁盘配置填充自动化基线（Host 重启或配置变化后）。
  function syncFromConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return;
    try {
      if (Array.isArray(cfg.sources)) automation.sources = cfg.sources.map((s) => Object.assign({}, s));
      if (typeof cfg.program === 'number') automation.program = cfg.program;
      if (typeof cfg.preview === 'number') automation.preview = cfg.preview;
      if (typeof cfg.masterVolume === 'number') automation.masterVolume = cfg.masterVolume;
      if (typeof cfg.masterMute === 'boolean') automation.masterMute = cfg.masterMute;
      if (typeof cfg.duration === 'number') automation.duration = cfg.duration;
      if (typeof cfg.transition === 'string') automation.transition = cfg.transition;
      if (typeof cfg.transitionId === 'number') automation.transitionId = cfg.transitionId;
      if (Array.isArray(cfg.ovChannels)) automation.ovChannels = cfg.ovChannels.map((c) => Object.assign({}, c));
      if (Array.isArray(cfg.playlist)) automation.playlist = cfg.playlist.map((p) => Object.assign({}, p));
      if (typeof cfg.playlistLoop === 'boolean') automation.playlistLoop = cfg.playlistLoop;
      if (cfg.mediaDurations && typeof cfg.mediaDurations === 'object') automation.durationMap = Object.assign({}, cfg.mediaDurations);
      const nt = automation.sources.find((s) => s.id === cfg.program && s.kind !== 'TITLE')
        || automation.sources.find((s) => s.kind !== 'TITLE');
      if (nt) automation.lastNonTitleProgram = nt.id;
    } catch (_) { /* 忽略损坏的配置 */ }
  }

  // 面板在线时，从 /state 推送里捕获运行时字段（这些不写入磁盘配置）。
  function capturePanelState(d) {
    if (!d || typeof d !== 'object') return;
    if (typeof d.playlistActive === 'boolean') automation.playlistActive = d.playlistActive;
    if (typeof d.playlistIndex === 'number') automation.playlistIndex = d.playlistIndex;
    if (typeof d.playlistLoop === 'boolean') automation.playlistLoop = d.playlistLoop;
    if (typeof d.transitioning === 'boolean') automation.transitioning = d.transitioning;
    if (typeof d.program === 'number') automation.program = d.program;
    if (typeof d.preview === 'number') automation.preview = d.preview;
    if (typeof d.transitionId === 'number') automation.transitionId = d.transitionId;
    if (typeof d.masterVolume === 'number') automation.masterVolume = d.masterVolume;
    if (typeof d.masterMute === 'boolean') automation.masterMute = d.masterMute;
    if (typeof d.duration === 'number') automation.duration = d.duration;
    if (typeof d.transition === 'string') automation.transition = d.transition;
    if (d.mediaDurations && typeof d.mediaDurations === 'object') automation.durationMap = Object.assign({}, d.mediaDurations);
    if (typeof d.lastNonTitleProgram === 'number') automation.lastNonTitleProgram = d.lastNonTitleProgram;
  }

  function notePanelSeen() {
    lastPanelSeen = Date.now();
    if (hostAuthoritative) hostAuthoritative = false; // 面板回来，交还控制权
  }

  function hostPost(patch) {
    hostSeq = Math.max(hostSeq, state.seq) + 1;
    state = Object.assign({}, state, patch, { seq: hostSeq });
    pushSse();
    if (obs.state === 'connected') pushObsSnapshot();
  }

  // 复刻 client.js 的 effectiveOutput + buildChannelOverlays，生成输出页所需状态。
  function buildOutputPatch() {
    const srcs = automation.sources || [];
    const byId = {};
    srcs.forEach((s) => { byId[s.id] = s; });
    const programSrc = byId[automation.program] || null;
    const isTitle = !!(programSrc && programSrc.kind === 'TITLE');
    const base = isTitle ? (byId[automation.lastNonTitleProgram] || null) : programSrc;
    const anySolo = srcs.some((s) => !!s.solo);
    const afvOn = !base || !base.afv || (base.id === automation.program)
      || (automation.ovChannels || []).some((ch) => ch.on && ch.sourceId === base.id);
    const audibleNow = !!base && afvOn && !base.muted && (!anySolo || !!base.solo) && !automation.masterMute;
    const outVol = audibleNow ? Math.round((base.volume || 0) * (automation.masterVolume / 100)) : 0;
    const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : d;
    const overlays = (automation.ovChannels || []).map((ch) => {
      const s = byId[ch.sourceId] || null;
      const kind = !s ? 'none' : (s.kind === 'TITLE' ? 'title' : (s.mediaKind === 'image' ? 'image' : s.mediaKind === 'video' ? 'video' : 'none'));
      return {
        ch: ch.id, on: !!ch.on && !!s, ver: ch.ver || 0, anim: ch.anim || 'fade', kind,
        title: s && s.kind === 'TITLE' ? (s.titleText || '') : '',
        subtitle: s && s.kind === 'TITLE' ? (s.subtitleText || '') : '',
        titleFontFamily: s && s.kind === 'TITLE' ? (s.titleFontFamily || '') : '',
        titleFontSize: s && s.kind === 'TITLE' ? s.titleFontSize : undefined,
        titleColor: s && s.kind === 'TITLE' ? (s.titleColor || '') : '',
        titleStroke: s && s.kind === 'TITLE' ? s.titleStroke : undefined,
        titleStrokeColor: s && s.kind === 'TITLE' ? (s.titleStrokeColor || '') : '',
        titleBg: s && s.kind === 'TITLE' ? (s.titleBg || '') : '',
        titleBgOpacity: s && s.kind === 'TITLE' ? s.titleBgOpacity : undefined,
        titleBold: s && s.kind === 'TITLE' ? !!s.titleBold : undefined,
        titleAlign: s && s.kind === 'TITLE' ? (s.titleAlign || '') : '',
        titleLineHeight: s && s.kind === 'TITLE' ? s.titleLineHeight : undefined,
        subFontFamily: s && s.kind === 'TITLE' ? (s.subFontFamily || '') : '',
        subFontSize: s && s.kind === 'TITLE' ? s.subFontSize : undefined,
        subColor: s && s.kind === 'TITLE' ? (s.subColor || '') : '',
        subStroke: s && s.kind === 'TITLE' ? s.subStroke : undefined,
        subStrokeColor: s && s.kind === 'TITLE' ? (s.subStrokeColor || '') : '',
        subBold: s && s.kind === 'TITLE' && typeof s.subBold === 'boolean' ? s.subBold : undefined,
        subAlign: s && s.kind === 'TITLE' ? (s.subAlign || '') : '',
        subLineHeight: s && s.kind === 'TITLE' ? s.subLineHeight : undefined,
        url: s ? (s.mediaUrl || '') : '',
        mediaTime: s ? (s.mediaTime || 0) : 0,
        mediaPlaying: s ? !!s.mediaPlaying : false,
        mediaLoop: s ? !!s.mediaLoop : false,
        transformScale: num(s && s.transformScale, 1), transformX: num(s && s.transformX, 0), transformY: num(s && s.transformY, 0),
        transformOpacity: num(s && s.transformOpacity, 100),
        transformCropL: num(s && s.transformCropL, 0), transformCropR: num(s && s.transformCropR, 0),
        transformCropT: num(s && s.transformCropT, 0), transformCropB: num(s && s.transformCropB, 0),
        z: ch.id,
      };
    });
    return {
      id: base ? base.id : 0,
      name: base ? base.name : '',
      color: base ? base.color : '#3f6fd8',
      transition: automation.transition,
      transitionId: automation.transitionId,
      transitionDur: automation.duration * 1000,
      overlayEnabled: false, overlayTitle: '', overlaySubtitle: '', overlays,
      volume: outVol, muted: outVol <= 0,
      mediaKind: base ? base.mediaKind || '' : '',
      mediaUrl: base ? base.mediaUrl || '' : '',
      mediaTime: base ? (base.mediaTime || 0) : 0,
      mediaPlaying: base ? !!base.mediaPlaying : false,
      mediaLoop: base ? !!base.mediaLoop : false,
      transformScale: num(base && base.transformScale, 1), transformX: num(base && base.transformX, 0), transformY: num(base && base.transformY, 0),
      transformOpacity: num(base && base.transformOpacity, 100),
      transformCropL: num(base && base.transformCropL, 0), transformCropR: num(base && base.transformCropR, 0),
      transformCropT: num(base && base.transformCropT, 0), transformCropB: num(base && base.transformCropB, 0),
    };
  }

  // 构造给 OBS 桥的完整快照：从 automation（面板在线时为权威，离线时 Host 接管）提取。
  function buildObsSnapshot() {
    const srcs = (automation.sources || []).map((s) => Object.assign({}, s));
    return {
      sources: srcs,
      program: automation.program,
      preview: automation.preview,
      transition: automation.transition,
      transitionId: automation.transitionId,
      transitionDur: (typeof automation.duration === 'number' ? automation.duration : 3) * 1000,
      masterVolume: automation.masterVolume,
      masterMute: automation.masterMute,
      ovChannels: (automation.ovChannels || []).map((c) => ({ id: c.id, on: !!c.on, sourceId: c.sourceId })),
    };
  }

  function playlistDur(entry) {
    if (!entry) return 3;
    if (entry.duration > 0) return entry.duration;
    const src = (automation.sources || []).find((s) => s.id === entry.sourceId);
    const real = src && src.mediaKind === 'video' ? Number(automation.durationMap[src.id]) : 0;
    return real > 0 ? real : Math.max(1, automation.duration);
  }

  // 列表推进：与面板 advancePlaylist 语义一致；切镜走硬切（transitionId 不递增）。
  function hostAdvancePlaylist() {
    const list = automation.playlist || [];
    if (!list.length) { automation.playlistActive = false; automation.playlistIndex = -1; return; }
    let next = automation.playlistIndex + 1;
    if (next >= list.length) {
      if (automation.playlistLoop) next = 0;
      else { automation.playlistActive = false; automation.playlistIndex = -1; return; }
    }
    const entry = list[next];
    const src = (automation.sources || []).find((s) => s.id === entry.sourceId);
    automation.playlistIndex = next;
    if (!src) { automation.playlistDeadline = Date.now() + 150; return; } // 源被删：短暂等待后再试
    const oldProgram = automation.program;
    automation.program = src.id;
    automation.preview = oldProgram;
    if (src.mediaKind === 'video') { src.mediaTime = 0; src.mediaPlaying = true; }
    automation.transitioning = false;
    automation.playlistDeadline = Date.now() + Math.max(0.2, playlistDur(entry)) * 1000;
  }

  // 接管：从当前 state + 已捕获的运行时数据建立基线，立刻推一帧确立权威。
  function beginTakeover(now) {
    hostAuthoritative = true;
    automation.lastTick = now;
    const pgm = (automation.sources || []).find((s) => s.id === state.id);
    if (pgm && typeof state.mediaTime === 'number') pgm.mediaTime = state.mediaTime;
    automation.transitionDeadline = automation.transitioning
      ? now + (typeof state.transitionDur === 'number' ? state.transitionDur : 0) : 0;
    automation.playlistDeadline = automation.playlistActive
      ? now + Math.max(0.2, playlistDur(automation.playlist[automation.playlistIndex])) * 1000 : 0;
    hostPost(buildOutputPatch());
  }

  function tick() {
    const now = Date.now();
    if (!hostAuthoritative) {
      if (now - lastPanelSeen > OFFLINE_MS) beginTakeover(now);
      return;
    }
    let dirty = false;
    const dt = (now - (automation.lastTick || now)) / 1000;
    automation.lastTick = now;
    // 1) 视频进度推进
    for (const s of automation.sources || []) {
      if (s && s.mediaKind === 'video' && s.mediaPlaying) {
        let mt = (Number(s.mediaTime) || 0) + dt;
        const dur = Number(automation.durationMap[s.id]) || 0;
        if (s.mediaLoop && dur > 0) mt = mt % dur;
        s.mediaTime = mt;
        dirty = true;
      }
    }
    // 2) 转场收尾
    if (automation.transitioning && now >= automation.transitionDeadline) {
      automation.transitioning = false;
      dirty = true;
    }
    // 3) 列表播放（定时到点 或 视频播完提前切换）
    if (automation.playlistActive) {
      const entry = (automation.playlist || [])[automation.playlistIndex];
      let go = now >= automation.playlistDeadline;
      if (!go && entry) {
        const src = (automation.sources || []).find((s) => s.id === entry.sourceId);
        const real = src && src.mediaKind === 'video' ? (Number(automation.durationMap[src.id]) || 0) : 0;
        if (real > 0 && (Number(src.mediaTime) || 0) >= real - 0.4) go = true;
      }
      if (go) { hostAdvancePlaylist(); dirty = true; }
    }
    if (dirty) hostPost(buildOutputPatch());
  }

  // SSE 实时推送：/state 更新后立刻推给输出页，避免 500ms 轮询造成画面一卡一卡。
  const sseClients = new Set();
  function pushSse() {
    const payload = 'data: ' + JSON.stringify(state) + '\n\n';
    for (const client of sseClients) { try { client.write(payload); } catch (_) {} }
  }

  // 只信任本机来源：面板运行在 DSH Web GUI 的 127.0.0.1:<随机端口>，输出页同源(18760)。
  // 外部站点(evil.com)的 Origin 不回显 -> 浏览器拦截其读写，避免跨站篡改 /state。
  function allowedOrigin(req) {
    const h = req.headers || {};
    const origin = h.origin;
    if (!origin) return null; // 同源请求/curl 不需要 ACAO
    // 只回显受信任第一方：dsh-app:// 面板 / 本机 HTTP(127.0.0.1 / localhost / [::1])。
    // 审查 P1-A：不再对缺失 Sec-Fetch-Site 的请求无条件回显，避免旧 WebView 下 evil.com 读到 /state。
    if (/^dsh-app:\/\//i.test(origin)) return origin;
    try {
      const u = new URL(origin);
      const host = u.hostname.replace(/^\[|\]$/g, ''); // 去 IPv6 方括号（审查 P2-b）
      if ((u.protocol === 'http:' || u.protocol === 'https:') &&
          (host === '127.0.0.1' || host === 'localhost' || host === '::1')) return origin;
    } catch (_) { /* ignore */ }
    return null;
  }

  // P1 防护：async handler 抛出的 rejection 不会被 Node 自动捕获，可能变成
  // unhandledRejection。包一层确保任何漏网异常都被吞掉，且只在响应未发送时回 500。
  const safeAsyncHandler = (fn) => (req, res) => {
    Promise.resolve(fn(req, res)).catch((err) => {
      console.error('[vmix-director] http handler error:', err && err.stack || err);
      try {
        if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        if (!res.writableEnded) res.end('internal error');
      } catch (_) { /* res 已销毁，忽略 */ }
    });
  };
  const server = http.createServer(safeAsyncHandler(async (req, res) => {
    const origin = allowedOrigin(req);
    if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    res.setHeader('Cache-Control', 'no-store');
    let url;
    try { url = new URL(req.url, 'http://' + HOST); } catch (_) { res.writeHead(400); res.end(); return; }

    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    if (url.pathname === '/ping') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('pong'); return;
    }
    if (url.pathname === '/status' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ open: obs.state === 'connected', obs: obs.getStatus() })); return;
    }
    // 显示器几何（供面板诊断/显示目标屏信息；只读）。
    if (url.pathname === '/displays' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(queryDisplays() || { displays: [], secondary: null })); return;
    }

    // ===== OBS 输出桥路由（强制 OBS，无浏览器 fallback）=====
    // 配置读：host/port/password/monitorIndex。
    if (url.pathname === '/obs/config' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      // 密码不回传明文，仅返回是否已设置。
      res.end(JSON.stringify({
        host: obsCfg.host || '127.0.0.1',
        port: obsCfg.port || 4455,
        monitorIndex: obsCfg.monitorIndex,
        hasPassword: !!(obsCfg.password),
      })); return;
    }
    // 配置写 + 测试连接。
    if (url.pathname === '/obs/config' && req.method === 'POST') {
      let body = ''; let tooBig = false;
      req.on('data', (c) => { body += c; if (body.length > 64 * 1024) { tooBig = true; req.destroy(); } });
      req.on('end', async () => {
        if (tooBig) { try { res.writeHead(413); res.end(); } catch (_) {} return; }
        try {
          const p = JSON.parse(body || '{}');
          const next = {
            host: typeof p.host === 'string' && p.host ? p.host : '127.0.0.1',
            port: Number(p.port) > 0 && Number(p.port) < 65536 ? Number(p.port) : 4455,
            password: typeof p.password === 'string' ? p.password : (p.password ? obsCfg.password : ''),
            monitorIndex: typeof p.monitorIndex === 'number' ? p.monitorIndex : obsCfg.monitorIndex,
          };
          // 空字符串 password 表示"清空"；未提供 password 字段时保留旧值。
          if (!Object.prototype.hasOwnProperty.call(p, 'password')) next.password = obsCfg.password || '';
          obsCfg = next;
          saveObsConfig(obsCfg);
          obs.setConfig({ host: obsCfg.host, port: obsCfg.port, password: obsCfg.password, monitorIndex: obsCfg.monitorIndex });
          let test = { ok: false, error: 'not tested' };
          try { test = await obs.test(); } catch (e) { test = { ok: false, error: String(e && e.message || e) }; }
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ saved: true, test }));
        } catch (_) { res.writeHead(400); res.end('bad json'); }
      });
      return;
    }
    if (url.pathname === '/obs/status' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(obs.getStatus())); return;
    }
    if (url.pathname === '/obs/monitors' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      try { res.end(JSON.stringify({ ok: true, monitors: await obs.listMonitors() })); }
      catch (e) { res.end(JSON.stringify({ ok: false, error: String(e && e.message || e), monitors: [] })); }
      return;
    }
    if (url.pathname === '/obs/open' && req.method === 'POST') {
      try {
        await obs.connect();
        pushObsSnapshot(true);
        const proj = await obs.openProjector(obsCfg.monitorIndex);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(Object.assign({ ok: true }, proj || {})));
      } catch (e) {
        // 连接成功但投影失败时回滚，避免 /status 把「已连接」误报为「输出已开」。
        try { obs.disconnect(); } catch (_) {}
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: String(e && e.message || e) }));
      }
      return;
    }
    if (url.pathname === '/obs/close' && req.method === 'POST') {
      try { await obs.disconnect(); } catch (_) {}
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true })); return;
    }
    if (url.pathname === '/stream' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });
      try { res.write('data: ' + JSON.stringify(state) + '\n\n'); } catch (_) {}
      sseClients.add(res);
      const drop = () => { sseClients.delete(res); };
      req.on('close', drop);
      req.on('error', drop);
      return;
    }
    if (url.pathname === '/renderer/status' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(rendererPublicStatus())); return;
    }
    if (url.pathname === '/renderer/install' && req.method === 'POST') {
      if (!trustedRendererReq(req)) { res.writeHead(403); res.end(); return; }
      const r = installRenderer();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(r)); return;
    }
    if (url.pathname === '/renderer/cancel' && req.method === 'POST') {
      if (!trustedRendererReq(req)) { res.writeHead(403); res.end(); return; }
      const r = cancelRendererInstall();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(r)); return;
    }
    if (url.pathname === '/open' && req.method === 'POST') {
      // 兼容旧面板：统一走 OBS 输出（强制 OBS，无浏览器 fallback）。
      try {
        await obs.connect();
        pushObsSnapshot(true);
        const proj = await obs.openProjector(obsCfg.monitorIndex);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(Object.assign({ ok: true }, proj || {})));
      } catch (e) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: String(e && e.message || e) }));
      }
      return;
    }
    if (url.pathname === '/close' && req.method === 'POST') {
      try { await obs.disconnect(); } catch (_) {}
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true })); return;
    }
    // 配置读：返回磁盘上保存的配置 JSON（无配置返回 null）。
    if (url.pathname === '/config' && req.method === 'GET') {
      let raw = 'null';
      try { raw = readFileSync(CONFIG_FILE, 'utf8') || 'null'; } catch (_) { /* no config yet */ }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(raw); return;
    }
    // 配置写：把配置 JSON 落到磁盘（限 8MB 防滥用）。
    if (url.pathname === '/config' && req.method === 'POST') {
      let body = '';
      let tooBig = false;
      req.on('data', (c) => { body += c; if (body.length > 8 * 1024 * 1024) { tooBig = true; req.destroy(); } });
      req.on('end', () => {
        if (tooBig) { try { res.writeHead(413); res.end(); } catch (_) {} return; }
        try {
          const cfg = JSON.parse(body);
          writeFileSync(CONFIG_FILE, body, 'utf8');
          syncFromConfig(cfg);
          // 配置变更可能改变源/叠加通道，立即刷新一帧 OBS 快照，避免陈旧一帧。
          pushObsSnapshot();
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: true }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false }));
        }
      });
      return;
    }
    // 上传本地媒体文件：body 为原始二进制，name/mime 在 query。
    // 关键：流式落盘（边收边写磁盘），绝不把整个文件缓存进内存——
    // 用户会导入 1-3GB 的高清视频，Buffer.concat(chunks) 会直接耗尽内存。
    if (url.pathname === '/media/upload' && req.method === 'POST') {
      const name = url.searchParams.get('name') || 'file';
      const mime = url.searchParams.get('mime') || '';
      const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      const fileName = id + extForMime(mime, name);
      const filePath = join(MEDIA_DIR, fileName);
      let size = 0;
      let failed = false;
      const out = createWriteStream(filePath);
      const finish = (ok, msg) => {
        if (!ok) { try { unlinkSync(filePath); } catch (_) {} }
        if (res.headersSent) return;
        res.writeHead(ok ? 200 : 500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(ok
          ? { ok: true, url: '/media/file/' + encodeURIComponent(fileName), name: basename(name), mime, size }
          : { ok: false, error: msg || 'upload failed' }));
      };
      out.on('error', (err) => { failed = true; finish(false, String(err && err.message || err)); });
      req.on('error', (err) => { failed = true; finish(false, String(err && err.message || err)); });
      req.on('data', (chunk) => { size += chunk.length; }); // 仅计数；pipe 负责背压与写入
      // pipe 自带背压：磁盘写入慢时自动暂停请求流，GB 级文件也不会撑爆内存。
      req.pipe(out);
      out.on('finish', () => { if (!failed) finish(true); });
      return;
    }
    // 注册"原路径直连"媒体：body 为 JSON {path, mime}，Host 记住原始磁盘路径并返回一个
    // /media/path/<id> URL。文件本体不复制、不进临时目录，读取时直接从原路径流式提供。
    if (url.pathname === '/media/path' && req.method === 'POST') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 65536) req.destroy(); });
      req.on('end', () => {
        try {
          const info = JSON.parse(body);
          const p = String(info.path || '');
          if (!p || !existsSync(p) || !statSync(p).isFile()) throw new Error('invalid path');
          const ext0 = extname(p).toLowerCase();
          const mime = String(info.mime || '') || ({
            '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.webp':'image/webp',
            '.bmp':'image/bmp','.svg':'image/svg+xml','.mp4':'video/mp4','.m4v':'video/mp4','.webm':'video/webm',
            '.ogv':'video/ogg','.mov':'video/quicktime','.mkv':'video/x-matroska','.avi':'video/x-msvideo',
          }[ext0] || 'application/octet-stream');
          const id = 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
          pathMap[id] = { path: p, mime, ext: ext0 };
          savePathMap();
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: true, url: '/media/path/' + id, name: basename(p), mime, size: statSync(p).size }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, error: String(e && e.message || e) }));
        }
      });
      return;
    }
    // 提供媒体文件（支持 Range，供 <video> 拖动进度）。
    // 先查原路径映射（原路径直连），再回退到上传的临时文件。
    if (url.pathname.indexOf('/media/file/') === 0 || url.pathname.indexOf('/media/path/') === 0) {
      if (req.method === 'GET') {
      try {
        const isPath = url.pathname.indexOf('/media/path/') === 0;
        const key = decodeURIComponent(url.pathname.slice(isPath ? '/media/path/'.length : '/media/file/'.length));
        // 防目录穿越：file 只允许简单文件名；path 只允许已注册的 id。
        if (!key) { res.writeHead(400); res.end(); return; }
        let filePath;
        if (isPath) {
          const rec = pathMap[key];
          if (!rec || !rec.path || !existsSync(rec.path)) { res.writeHead(404); res.end('not found'); return; }
          filePath = rec.path;
        } else {
          if (/[\\/]/.test(key) || key.indexOf('..') >= 0) { res.writeHead(400); res.end(); return; }
          filePath = join(MEDIA_DIR, key);
          if (!existsSync(filePath)) { res.writeHead(404); res.end('not found'); return; }
        }
        const st = statSync(filePath);
        const ext = extname(filePath).toLowerCase();
        const mimeMap = {
          '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
          '.webp': 'image/webp', '.bmp': 'image/bmp', '.svg': 'image/svg+xml',
          '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.ogv': 'video/ogg', '.mov': 'video/quicktime', '.mkv': 'video/x-matroska', '.avi': 'video/x-msvideo',
        };
        const type = mimeMap[ext] || (isPath && pathMap[key] && pathMap[key].mime) || 'application/octet-stream';
        const range = req.headers.range;
        if (range) {
          const m = /bytes=(\d*)-(\d*)/.exec(range);
          if (m) {
            let start = m[1] ? parseInt(m[1], 10) : 0;
            let end = m[2] ? parseInt(m[2], 10) : st.size - 1;
            if (isNaN(start) || start < 0) start = 0;
            if (isNaN(end) || end >= st.size) end = st.size - 1;
            if (start > end) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); res.end(); return; }
            res.writeHead(206, {
              'Content-Type': type,
              'Content-Range': 'bytes ' + start + '-' + end + '/' + st.size,
              'Content-Length': end - start + 1,
              'Accept-Ranges': 'bytes',
            });
            pipeMediaFile(filePath, res, { start, end });
            return;
          }
        }
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
        pipeMediaFile(filePath, res);
      } catch (err) {
        res.writeHead(404); res.end('not found');
      }
      return;
      }
    }
    // 删除媒体：file 删临时文件；path 只删映射（绝不删用户的原文件）。
    if ((url.pathname.indexOf('/media/file/') === 0 || url.pathname.indexOf('/media/path/') === 0) && req.method === 'DELETE') {
      try {
        if (url.pathname.indexOf('/media/path/') === 0) {
          const key = decodeURIComponent(url.pathname.slice('/media/path/'.length));
          if (key && pathMap[key]) { delete pathMap[key]; savePathMap(); }
        } else {
          const fileName = decodeURIComponent(url.pathname.slice('/media/file/'.length));
          if (!fileName || /[\\/]/.test(fileName) || fileName.indexOf('..') >= 0) { res.writeHead(400); res.end(); return; }
          const filePath = join(MEDIA_DIR, fileName);
          if (existsSync(filePath)) unlinkSync(filePath);
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: String(err && err.message || err) }));
      }
      return;
    }
    if (url.pathname === '/state' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; if (body.length > 65536) req.destroy(); });
      req.on('end', () => {
        try {
          const incoming = JSON.parse(body);
          // 拒绝无序号的写入：本地其它网页无法随意篡改输出状态。
          if (typeof incoming.seq !== 'number') {
            res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('bad seq'); return;
          }
          // 单调序号：丢弃迟到的旧写入，避免关闭/重新打开竞态把输出页重新锁成关闭。
          if (incoming.seq >= state.seq) {
            // 只有有效的新序号写入才算"在线"心跳、才捕获运行时字段；
            // 迟到的低 seq 请求（如飞行中的旧心跳）不得取消 Host 接管，否则面板已卸载时输出冻结。
            notePanelSeen();
            capturePanelState(incoming);
            state = Object.assign({}, state, incoming);
            hostSeq = Math.max(hostSeq, state.seq);
            pushSse();
            pushObsSnapshot();
          }
        } catch (_) { res.writeHead(400); res.end('bad json'); return; }
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('ok');
      });
      return;
    }
    if (url.pathname === '/state' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(state)); return;
    }
    // 面板重挂握手：返回 Host 权威快照并交还控制权（hostAuthoritative 表示接管期间是否发生过推进）。
    if (url.pathname === '/automation/sync' && req.method === 'GET') {
      const wasAuthoritative = hostAuthoritative;
      hostAuthoritative = false;
      lastPanelSeen = Date.now();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({
        hostAuthoritative: wasAuthoritative,
        state: state,
        automation: {
          program: automation.program, preview: automation.preview,
          playlistActive: automation.playlistActive, playlistIndex: automation.playlistIndex,
          transitionId: automation.transitionId, transitioning: automation.transitioning,
          durationMap: automation.durationMap,
          mediaTime: state.mediaTime, mediaId: state.id,
        },
      }));
      return;
    }
    if (url.pathname === '/' || url.pathname === '/output') {
      const rawLang = url.searchParams.get('lang') || 'zh';
      // 只允许安全的语言标记，避免注入到 lang 属性。
      const lang = /^[a-zA-Z][a-zA-Z0-9-]{0,15}$/.test(rawLang) ? rawLang : 'zh';
      const isZh = lang.toLowerCase().indexOf('zh') === 0;
      const closedText = isZh ? '输出已关闭' : 'Output closed';
      const html = OUTPUT_HTML
        .replace('__LANG__', lang)
        .replace('__CLOSED__', closedText);
      // 直接访问输出页（未经面板 POST）时同步本地化关闭提示，
      // 避免 500ms 轮询 /state 用硬编码中文覆盖已本地化的占位符。
      state = Object.assign({}, state, { closedText });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html); return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('not found');
  }));
  server.on('error', (err) => { if (err && err.code !== 'EADDRINUSE') console.error('[vmix-director] output server:', err); });
  server.listen(PORT, HOST);
  const tickTimer = setInterval(tick, TICK_MS);

  ctx.effect(() => {
    return () => {
      clearInterval(tickTimer);
      for (const client of sseClients) { try { client.end(); } catch (_) {} }
      sseClients.clear();
      try { server.close(); } catch (_) { /* ignore */ }
      // 崩溃修复：插件 dispose 时杀掉输出子进程，避免 detached+unref 的 kiosk 窗口变孤儿累积。
      if (outputChild && !outputChild.killed) { try { outputChild.kill(); } catch (_) {} }
      outputChild = null;
      try { closeOutputWindow(); } catch (_) {}
      // 卸载时断开 OBS 桥，避免残留 WebSocket 连接与重连定时器。
      try { obs.disconnect(); } catch (_) {}
      // 卸载时移除全局兜底监听，避免污染整个 DSH Host 进程（影响其它插件）。
      try {
        process.removeListener('uncaughtException', onUncaught);
        process.removeListener('unhandledRejection', onUnhandledRejection);
      } catch (_) {}
    };
  }, 'vmix-director: output server');
}
