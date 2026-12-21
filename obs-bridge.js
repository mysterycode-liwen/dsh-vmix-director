/**
 * OBS WebSocket 5.x 桥接层（Host 端，零外部依赖）。
 *
 * 职责：
 *   - 自带最小 WebSocket 客户端（握手/SHA256 鉴权/帧编解码/ping-pong/断线重连），
 *     不依赖全局 WebSocket 或第三方 ws 包，兼容任意 Node 版本。
 *   - 把导播台状态（节目/预览源、转场、叠加通道、字幕、变换、混音）映射到 OBS
 *     场景/源：每个 vMix 源对应一个 OBS 场景，切节目即 SetCurrentProgramScene（转场天然生效）。
 *   - 用 OpenVideoMixProjector 把 PGM 投到扩展屏。
 *
 * 所有 OBS 请求都 try/catch 并记录日志，绝不把异常抛回 DSH Host。
 */
import net from 'node:net';
import { EventEmitter } from 'node:events';
import { createHash, randomBytes } from 'node:crypto';

const SCENE_PREFIX = 'VMIX::';
const IN_PREFIX = 'VMIX_IN::';
const OV_PREFIX = 'VMIX_OV::'; // 叠加通道共享 input（每个源场景各放一份 scene item）

function sha256b64(s) {
  return createHash('sha256').update(s, 'utf8').digest('base64');
}
function sceneNameFor(src) {
  return SCENE_PREFIX + src.id + '::' + String(src.name || 'SRC').replace(/[^\w\u4e00-\u9fa5-]/g, '_').slice(0, 40);
}
function inNameFor(src) {
  return IN_PREFIX + src.id;
}
function titleInNameFor(src, slot) {
  return IN_PREFIX + src.id + '::' + slot; // title / subtitle
}

// ---------------------------------------------------------------------------
// 最小 WebSocket 客户端（仅文本帧，obs-websocket 用 obswebsocket.json 子协议）
// ---------------------------------------------------------------------------
class MinimalWebSocket extends EventEmitter {
  constructor(host, port, path = '/') {
    super();
    this.host = host;
    this.port = port;
    this.path = path;
    this.socket = null;
    this.buf = Buffer.alloc(0);
    this.handshaken = false;
    this.frag = [];
    this.fragOp = 0;
    this.closed = false;
    // P2 防护：EventEmitter 在没有 'error' 监听时 emit('error') 会同步 throw。
    // 挂一个默认 no-op 监听，确保握手失败/帧过大等路径的 emit 永不变成 uncaughtException。
    this.on('error', () => {});
  }

  connect() {
    this.closed = false;
    const key = randomBytes(16).toString('base64');
    const sock = net.connect(this.port, this.host);
    this.socket = sock;
    sock.setNoDelay(true);
    sock.on('connect', () => {
      const req =
        'GET ' + this.path + ' HTTP/1.1\r\n' +
        'Host: ' + this.host + ':' + this.port + '\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        'Sec-WebSocket-Key: ' + key + '\r\n' +
        'Sec-WebSocket-Version: 13\r\n' +
        'Sec-WebSocket-Protocol: obswebsocket.json\r\n\r\n';
      try { sock.write(req); } catch (_) {}
    });
    sock.on('data', (chunk) => this._onData(chunk));
    sock.on('error', (err) => this.emit('error', err));
    sock.on('close', () => {
      if (!this.closed) { this.closed = true; this.emit('close'); }
    });
  }

  _onData(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    if (!this.handshaken) {
      const idx = this.buf.indexOf('\r\n\r\n');
      if (idx < 0) return;
      const head = this.buf.subarray(0, idx).toString('latin1');
      const status = /^HTTP\/1\.[01]\s+(\d+)/.exec(head);
      if (!status || status[1] !== '101') {
        this.emit('error', new Error('WebSocket handshake failed: ' + head.split('\r\n')[0]));
        this._closeSocket();
        return;
      }
      this.buf = this.buf.subarray(idx + 4);
      this.handshaken = true;
      this.emit('open');
    }
    this._parseFrames();
  }

  _parseFrames() {
    while (this.buf.length >= 2) {
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2); off = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        const hi = this.buf.readUInt32BE(2);
        const lo = this.buf.readUInt32BE(6);
        len = hi * 0x100000000 + lo; off = 10;
      }
      if (len > 64 * 1024 * 1024) { this.emit('error', new Error('ws frame too large')); this._closeSocket(); return; }
      let mask = null;
      if (masked) {
        if (this.buf.length < off + 4) return;
        mask = this.buf.subarray(off, off + 4); off += 4;
      }
      if (this.buf.length < off + len) return;
      let payload = Buffer.from(this.buf.subarray(off, off + len));
      this.buf = this.buf.subarray(off + len);
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];

      if (opcode === 0x9) { this._sendFrame(0xA, payload); continue; } // ping -> pong
      if (opcode === 0xA) continue; // pong
      if (opcode === 0x8) { this._closeSocket(); continue; }
      if (opcode === 0x0 || opcode === 0x1 || opcode === 0x2) {
        this.frag.push(payload);
        if (opcode !== 0x0) this.fragOp = opcode;
        if (fin) {
          const full = Buffer.concat(this.frag);
          this.frag = [];
          if (this.fragOp === 0x1) this.emit('message', full.toString('utf8'));
          this.fragOp = 0;
        }
      }
    }
  }

  _sendFrame(opcode, payload) {
    const sock = this.socket;
    if (!sock || sock.destroyed || this.closed) return false;
    const mask = randomBytes(4);
    const n = payload.length;
    let header;
    if (n < 126) {
      header = Buffer.alloc(2); header[1] = 0x80 | n;
    } else if (n < 65536) {
      header = Buffer.alloc(4); header[1] = 0x80 | 126; header.writeUInt16BE(n, 2);
    } else {
      header = Buffer.alloc(10); header[1] = 0x80 | 127; header.writeUInt32BE(0, 2); header.writeUInt32BE(n, 6);
    }
    header[0] = 0x80 | opcode; // fin + opcode
    const out = Buffer.alloc(n);
    for (let i = 0; i < n; i++) out[i] = payload[i] ^ mask[i % 4];
    try { sock.write(Buffer.concat([header, mask, out])); return true; } catch (_) { return false; }
  }

  sendText(str) {
    return this._sendFrame(0x1, Buffer.from(str, 'utf8'));
  }

  _closeSocket() {
    if (this.closed) return;
    this.closed = true;
    try { if (this.socket) this.socket.destroy(); } catch (_) {}
    this.emit('close');
  }

  close() {
    if (this.closed) return;
    try { this._sendFrame(0x8, Buffer.alloc(0)); } catch (_) {}
    this._closeSocket();
  }
}

// ---------------------------------------------------------------------------
// OBS 5.x 协议桥
// ---------------------------------------------------------------------------
export class ObsBridge extends EventEmitter {
  constructor(opts = {}) {
    super();
    this.host = opts.host || '127.0.0.1';
    this.port = Number(opts.port) || 4455;
    this.password = opts.password || '';
    this.resolveMedia = opts.resolveMedia || (() => null); // (mediaUrl) => 本地绝对路径 or null
    this.log = opts.log || (() => {});
    this.monitorIndex = (opts.monitorIndex !== undefined && opts.monitorIndex !== null) ? Number(opts.monitorIndex) : null;

    this.ws = null;
    this.state = 'disconnected'; // disconnected | connecting | connected | error
    this.error = '';
    this.rpcVersion = 1;
    this.reqId = 0;
    this.pending = new Map(); // requestId -> {resolve, reject, timer}
    this.reconnectTimer = null;
    this.manualClose = false;
    this.retryDelay = 1000;

    // 场景同步缓存（避免每次 state 更新都重建）
    this.cache = {
      scenes: new Set(),      // 已创建的场景名
      inputs: new Map(),      // inputName -> {kind, sig}
      sceneItems: new Map(),  // sceneName|inputName -> {itemId, sig}
      currentScene: null,
      transition: null,
      transitionDur: null,
      audioSig: null,
      projectorOpen: false,
      lastSeek: new Map(),    // inputName -> 上次 seek 的 mediaTime（秒）
    };
    this.syncing = false;
    this.syncQueued = false;
  }

  setConfig(cfg) {
    this.host = cfg.host || this.host;
    this.port = Number(cfg.port) || this.port;
    this.password = cfg.password || '';
    if (cfg.monitorIndex !== undefined) this.monitorIndex = (cfg.monitorIndex === null || cfg.monitorIndex === '') ? null : Number(cfg.monitorIndex);
  }

  getStatus() {
    return { state: this.state, error: this.error, host: this.host, port: this.port };
  }

  connect() {
    this.manualClose = false;
    if (this.state === 'connected') return Promise.resolve(true);
    // 已有连接进行中：复用正在等待的 Promise，不重复建连。
    if (this._connectPromise) return this._connectPromise;
    this._setState('connecting', '');
    const ws = new MinimalWebSocket(this.host, this.port);
    this.ws = ws;
    this._connectPromise = new Promise((resolve, reject) => {
      this._connectResolve = resolve;
      this._connectReject = reject;
    });
    // P0 防护：连接失败(Econnrefused/超时)时即便无人 await，也绝不冒泡成
    // unhandledRejection —— DSH loader 会把它判为 fatal load failure 杀死整个 Host。
    // 挂 noop catch 只消费 rejection 信号，不影响调用方 await 拿到 reject。
    this._connectPromise.catch(() => {});
    // 单次连接尝试最多 10s：超时则关闭 socket，由 reject 通知调用方。
    const reqTimer = setTimeout(() => {
      if (this.state !== 'connected' && !this.manualClose) {
        try { ws.close(); } catch (_) {}
        this._rejectConnect(new Error('OBS connect timeout'));
      }
    }, 10000);
    ws.on('open', () => { /* 等 Hello 事件 */ });
    ws.on('message', (msg) => {
      let data;
      try { data = JSON.parse(msg); } catch (_) { return; }
      this._onMessage(data, reqTimer);
    });
    ws.on('error', (err) => {
      this.log('[obs] ws error:', err && err.message || err);
      this.error = String(err && err.message || err);
      if (this.state === 'connecting') this._rejectConnect(new Error(this.error));
    });
    ws.on('close', () => {
      clearTimeout(reqTimer);
      if (this.state === 'connecting') this._rejectConnect(new Error(this.error || 'OBS connection closed'));
      this._onClosed();
    });
    try { ws.connect(); } catch (e) {
      this.log('[obs] connect error:', e && e.message || e);
      this._onClosed();
    }
    // P0 修复：将连接 Promise 返回给调用方，使 await obs.connect() 能真正等待建连结果，
    // 自动重连的 p.catch() 也能生效。此前主路径漏掉 return，导致 rejection 无人处理而崩溃。
    return this._connectPromise;
  }

  _onMessage(data, reqTimer) {
    const op = data.op;
    const d = data.d || {};
    if (op === 0) {
      // Hello -> Identify
      clearTimeout(reqTimer);
      this.rpcVersion = Math.min(1, Number(d.rpcVersion) || 1);
      // 只订阅 General 事件；面板状态由 /state POST 驱动，不消费高频音量表事件(1<<16)。
      const identify = { rpcVersion: 1, eventSubscriptions: 1 << 0 };
      if (d.authentication && d.authentication.challenge && d.authentication.salt) {
        const base64Secret = sha256b64(this.password + d.authentication.salt);
        identify.authentication = sha256b64(base64Secret + d.authentication.challenge);
      }
      this._send(1, identify);
      return;
    }
    if (op === 2) {
      // Identified
      this._setState('connected', '');
      this.retryDelay = 1000;
      this._resolveConnect();
      this.emit('connected');
      return;
    }
    if (op === 7) {
      // Response
      const id = d.requestId;
      const p = this.pending.get(id);
      if (!p) return;
      this.pending.delete(id);
      clearTimeout(p.timer);
      const st = d.requestStatus || {};
      if (st.result === true || st.result === 1) p.resolve(d.responseData || {});
      else p.reject(new Error(st.comment || ('OBS request failed: ' + (st.code || '?'))));
      return;
    }
    if (op === 5) {
      // Event
      this.emit('event', d);
    }
  }

  _onClosed() {
    if (this.manualClose) return;
    for (const p of this.pending.values()) { clearTimeout(p.timer); try { p.reject(new Error('disconnected')); } catch (_) {} }
    this.pending.clear();
    this.cache.scenes.clear();
    this.cache.inputs.clear();
    this.cache.sceneItems.clear();
    this.cache.currentScene = null;
    this.cache.transition = null;
    this.cache.transitionDur = null;
    this.cache.lastTransitionId = undefined;
    this.cache.audioSig = null;
    this.cache.projectorOpen = false;
    this.cache.lastSeek.clear();
    this._setState('disconnected', this.error || 'disconnected');
    this.emit('disconnected');
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manualClose) {
        // 自动重连无人 await：挂 catch 消音，避免超时 reject 变成 unhandled rejection。
        try { const p = this.connect(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (_) {}
      }
    }, this.retryDelay);
    this.retryDelay = Math.min(this.retryDelay * 2, 15000);
  }

  _setState(s, err) {
    this.state = s;
    this.error = err || '';
    this.emit('status', this.getStatus());
  }

  // 连接 Promise 由 connect() 创建并返回给调用方；connect() 内部也已挂 noop catch 兜底，
  // 因此无论调用方是否 await，resolve/reject 都不会变成 unhandled rejection。
  _resolveConnect() {
    const r = this._connectResolve;
    this._connectResolve = this._connectReject = this._connectPromise = null;
    if (r) { try { r(true); } catch (_) {} }
  }
  _rejectConnect(err) {
    const r = this._connectReject;
    this._connectResolve = this._connectReject = this._connectPromise = null;
    if (r) { try { r(err); } catch (_) {} }
  }

  _send(op, data) {
    if (!this.ws || this.ws.closed) return false;
    return this.ws.sendText(JSON.stringify({ op, d: data }));
  }

  request(name, data = {}, timeoutMs = 8000) {
    if (this.state !== 'connected') return Promise.reject(new Error('OBS not connected'));
    const id = ++this.reqId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('OBS request timeout: ' + name));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      try {
        const ok = this._send(6, { requestType: name, requestId: id, requestData: data });
        if (!ok) { clearTimeout(timer); this.pending.delete(id); reject(new Error('ws send failed')); }
      } catch (e) {
        clearTimeout(timer); this.pending.delete(id); reject(e);
      }
    });
  }

  async safe(name, data) {
    try { return await this.request(name, data); }
    catch (e) { this.log('[obs] request ' + name + ' failed:', e && e.message || e); return null; }
  }

  disconnect() {
    this.manualClose = true;
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    // 主动结束在途请求，避免关闭后还要等 8s 超时才 reject。
    for (const p of this.pending.values()) { clearTimeout(p.timer); try { p.reject(new Error('disconnected')); } catch (_) {} }
    this.pending.clear();
    try { if (this.ws) this.ws.close(); } catch (_) {}
    this._setState('disconnected', '');
  }

  // 测试连接：若未连接则先建连并等待，再取 OBS 版本信息。
  async test() {
    try {
      if (this.state !== 'connected') {
        const ok = await this.connect();
        if (!ok) return { ok: false, error: this.error || 'connect failed' };
      }
      const r = await this.safe('GetVersion');
      return r ? { ok: true, version: r } : { ok: false, error: this.error || 'connect failed' };
    } catch (e) {
      return { ok: false, error: String(e && e.message || e) };
    }
  }

  // -------------------------------------------------------------------------
  // 场景同步：把 snapshot 一次性映射到 OBS。
  // snapshot 由 index.js 的 automation 引擎构造，字段见文件末尾注释。
  // -------------------------------------------------------------------------
  applySnapshot(snapshot) {
    this._lastSnapshot = snapshot;
    if (this.state !== 'connected') return;
    if (this.syncing) { this.syncQueued = true; return; }
    this.syncing = true;
    this._doSync(snapshot).catch((e) => {
      this.log('[obs] applySnapshot error:', e && e.message || e);
    }).finally(() => {
      this.syncing = false;
      if (this.syncQueued) { this.syncQueued = false; this.applySnapshot(this._lastSnapshot); }
    });
  }

  async _doSync(s) {
    const srcs = Array.isArray(s.sources) ? s.sources : [];
    const byId = {};
    for (const src of srcs) byId[src.id] = src;
    const validIds = new Set(srcs.map((x) => x.id));

    // 1) 为每个源确保场景 + 基础输入。
    for (const src of srcs) await this._ensureSourceScene(src);

    // 2) 清理已删除源的场景/输入。
    for (const name of Array.from(this.cache.scenes)) {
      const id = Number(name.slice(SCENE_PREFIX.length).split('::')[0]);
      if (!validIds.has(id)) {
        await this.safe('RemoveScene', { sceneName: name });
        this.cache.scenes.delete(name);
        // 同步清理该场景的 sceneItem 缓存，避免长时运行累积。
        for (const key of Array.from(this.cache.sceneItems.keys())) {
          if (key.indexOf(name + '|') === 0) this.cache.sceneItems.delete(key);
        }
      }
    }
    for (const inName of Array.from(this.cache.inputs.keys())) {
      const id = Number(inName.replace(IN_PREFIX, '').split('::')[0]);
      if (!validIds.has(id)) {
        await this.safe('RemoveInput', { inputName: inName });
        this.cache.inputs.delete(inName);
        for (const key of Array.from(this.cache.sceneItems.keys())) {
          if (key.indexOf('|' + inName) >= 0) this.cache.sceneItems.delete(key);
        }
      }
    }

    // 3) 叠加通道：4 个共享 input，按显隐 + 内容更新，放进每个源场景。
    await this._syncOverlays(s, srcs);

    // 4) 字幕：TITLE 源的两个 text_gdiplus input（标题/副标题）。
    for (const src of srcs) await this._syncSubtitles(src);

    // 5) 音频混音：每源音量/静音/solo/afv。
    await this._syncAudio(s, srcs);

    // 6) 变换/裁剪：节目源的基础 item。
    await this._syncTransform(s, byId);

    // 7) 媒体播放控制：节目视频播放/暂停/seek。
    await this._syncMedia(s, byId);

    // 8) 切节目（触发转场）。
    await this._switchProgram(s, byId);
  }

  _ensureInput(inputName, kind, settings, sceneName, enabled) {
    const rec = this.cache.inputs.get(inputName);
    if (rec && rec.kind === kind) {
      return this.safe('SetInputSettings', { inputName, inputSettings: settings, overlay: true });
    }
    if (rec && rec.kind !== kind) {
      return this.safe('RemoveInput', { inputName }).then(() => {
        this.cache.inputs.delete(inputName);
        return this._createInput(inputName, kind, settings, sceneName, enabled);
      });
    }
    return this._createInput(inputName, kind, settings, sceneName, enabled);
  }

  async _createInput(inputName, kind, settings, sceneName, enabled) {
    const r = await this.safe('CreateInput', {
      inputName, inputKind: kind, inputSettings: settings, sceneName, sceneItemEnabled: enabled !== false,
    });
    this.cache.inputs.set(inputName, { kind, sig: '' });
    // CreateInput 会把 input 放进该 scene；记录 item id。
    if (r && sceneName) {
      const id = await this._getItemId(sceneName, inputName);
      if (id) this.cache.sceneItems.set(sceneName + '|' + inputName, { itemId: id, sig: '' });
    }
    return r;
  }

  async _getItemId(sceneName, inputName) {
    const r = await this.safe('GetSceneItemId', { sceneName, sourceName: inputName, searchOffset: 0 });
    return r && r.sceneItemId;
  }

  async _ensureSourceScene(src) {
    const scene = sceneNameFor(src);
    if (!this.cache.scenes.has(scene)) {
      await this.safe('CreateScene', { sceneName: scene });
      this.cache.scenes.add(scene);
    }
    const inName = inNameFor(src);
    const kind = src.kind === 'TITLE' ? 'color_source_v3' :
      (src.mediaKind === 'video' ? 'ffmpeg_source' :
       (src.mediaKind === 'image' || (src.pptSlides && src.pptSlides.length)) ? 'image_source' : 'color_source_v3');
    let settings;
    if (kind === 'ffmpeg_source') {
      const p = this.resolveMedia(src.mediaUrl);
      settings = { is_local_file: true, local_file: p || '', looping: !!src.mediaLoop, restart_on_activate: true };
    } else if (kind === 'image_source') {
      const p = this.resolveMedia(src.mediaUrl);
      settings = { file: p || '' };
    } else {
      settings = { color: (src.color || '#3f6fd8').replace('#', '') + 'FF', width: 1920, height: 1080 };
    }
    await this._ensureInput(inName, kind, settings, scene, true);
  }

  async _syncOverlays(s, srcs) {
    const chans = Array.isArray(s.ovChannels) ? s.ovChannels : [];
    const byId = {};
    for (const src of srcs) byId[src.id] = src;
    for (let i = 0; i < 4; i++) {
      const ch = chans[i] || null;
      const inName = OV_PREFIX + (i + 1);
      const src = ch && ch.sourceId ? byId[ch.sourceId] : null;
      const on = !!(ch && ch.on && src);
      let kind = 'color_source_v3';
      let settings = { color: '00000000', width: 1, height: 1 };
      if (src && src.kind === 'TITLE') {
        kind = 'text_gdiplus';
        settings = {
          text: src.titleText || '',
          font: { face: src.titleFontFamily || 'Arial', size: src.titleFontSize || 34, flags: src.titleBold ? 1 : 0 },
          color: this._cssColor(src.titleColor, 'FFFFFFFF'),
          outline: (src.titleStroke || 0) > 0,
          outline_size: src.titleStroke || 0,
          outline_color: this._cssColor(src.titleStrokeColor, 'FF000000'),
          align: src.titleAlign || 'center',
        };
      } else if (src && src.mediaKind === 'video') {
        kind = 'ffmpeg_source';
        settings = { is_local_file: true, local_file: this.resolveMedia(src.mediaUrl) || '', looping: true, restart_on_activate: true };
      } else if (src && (src.mediaKind === 'image' || (src.pptSlides && src.pptSlides.length))) {
        kind = 'image_source';
        settings = { file: this.resolveMedia(src.mediaUrl) || '' };
      }
      // 覆盖层 input 是全局共享的，只需创建一次并更新设置。
      await this._ensureInput(inName, kind, settings, null, false);
      // 放进每个源场景，按 on 决定显隐。
      for (const scene of this.cache.scenes) {
        let item = this.cache.sceneItems.get(scene + '|' + inName);
        if (!item) {
          const id = await this.safe('CreateSceneItem', { sceneName: scene, sourceName: inName, sceneItemEnabled: on });
          const iid = id && id.sceneItemId;
          if (iid) { item = { itemId: iid, sig: '' }; this.cache.sceneItems.set(scene + '|' + inName, item); }
        }
        if (item) await this.safe('SetSceneItemEnabled', { sceneName: scene, sceneItemId: item.itemId, sceneItemEnabled: on });
      }
    }
  }

  async _syncSubtitles(src) {
    if (src.kind !== 'TITLE') return;
    const scene = sceneNameFor(src);
    const specs = [
      { slot: 'title', text: src.titleText || '', font: src.titleFontFamily || 'Arial', size: src.titleFontSize || 34,
        bold: !!src.titleBold, color: src.titleColor, stroke: src.titleStroke, strokeColor: src.titleStrokeColor, align: src.titleAlign || 'center' },
      { slot: 'subtitle', text: src.subtitleText || '', font: src.subFontFamily || src.titleFontFamily || 'Arial',
        size: src.subFontSize || src.titleFontSize || 34, bold: (typeof src.subBold === 'boolean' ? src.subBold : !!src.titleBold),
        color: src.subColor || src.titleColor, stroke: (typeof src.subStroke === 'number' ? src.subStroke : src.titleStroke),
        strokeColor: src.subStrokeColor || src.titleStrokeColor, align: src.subAlign || src.titleAlign || 'center' },
    ];
    for (const sp of specs) {
      const inName = titleInNameFor(src, sp.slot);
      const settings = {
        text: sp.text,
        font: { face: sp.font, size: sp.size, flags: sp.bold ? 1 : 0 },
        color: this._cssColor(sp.color, 'FFFFFFFF'),
        outline: (sp.stroke || 0) > 0,
        outline_size: sp.stroke || 0,
        outline_color: this._cssColor(sp.strokeColor, 'FF000000'),
        align: sp.align,
        valign: 'center',
      };
      await this._ensureInput(inName, 'text_gdiplus', settings, scene, true);
      // 两个文本堆叠：title 在上，subtitle 在下。
      const item = this.cache.sceneItems.get(scene + '|' + inName);
      if (item) {
        await this.safe('SetSceneItemTransform', {
          sceneName: scene, sceneItemId: item.itemId,
          transform: { positionX: 960, positionY: sp.slot === 'title' ? 460 : 620, alignment: 5,
            boundsType: 'OBS_BOUNDS_SCALE_INNER', boundsWidth: 1500, boundsHeight: 300 },
        });
      }
    }
  }

  async _syncAudio(s, srcs) {
    const anySolo = srcs.some((x) => !!x.solo);
    const masterMul = Math.max(0, Math.min(2, (s.masterVolume == null ? 100 : s.masterVolume) / 100));
    const sig = JSON.stringify(srcs.map((x) => [x.id, x.volume, x.muted, x.solo, x.afv])).concat('|', s.masterMute ? 1 : 0, '|', masterMul);
    if (sig === this.cache.audioSig) return;
    this.cache.audioSig = sig;
    for (const src of srcs) {
      const inName = inNameFor(src);
      if (!this.cache.inputs.has(inName)) continue;
      let audible = !src.muted && (!anySolo || !!src.solo);
      if (src.afv && src.id !== s.program && !(s.ovChannels || []).some((c) => c.on && c.sourceId === src.id)) audible = false;
      const mul = audible && !s.masterMute ? Math.max(0, Math.min(2, (src.volume == null ? 100 : src.volume) / 100 * masterMul)) : 0;
      await this.safe('SetInputVolume', { inputName: inName, inputVolumeMul: mul });
      await this.safe('SetInputMute', { inputName: inName, inputMuted: !audible || !!s.masterMute });
    }
  }

  async _syncTransform(s, byId) {
    const src = byId[s.program];
    if (!src) return;
    const scene = sceneNameFor(src);
    const inName = inNameFor(src);
    const item = this.cache.sceneItems.get(scene + '|' + inName);
    if (!item) return;
    const scale = (typeof src.transformScale === 'number' ? src.transformScale : 1);
    const n = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
    const cropL = Math.max(0, n(src.transformCropL, 0));
    const cropR = Math.max(0, n(src.transformCropR, 0));
    const cropT = Math.max(0, n(src.transformCropT, 0));
    const cropB = Math.max(0, n(src.transformCropB, 0));
    const transform = {
      positionX: 960 + n(src.transformX, 0), positionY: 540 + n(src.transformY, 0),
      alignment: 5, scaleX: scale, scaleY: scale,
      opacity: Math.max(0, Math.min(100, n(src.transformOpacity, 100))) / 100,
      cropLeft: cropL, cropRight: cropR, cropTop: cropT, cropBottom: cropB,
    };
    const sig = JSON.stringify(transform);
    if (item.sig === sig) return;
    item.sig = sig;
    await this.safe('SetSceneItemTransform', { sceneName: scene, sceneItemId: item.itemId, transform });
  }

  async _syncMedia(s, byId) {
    const src = byId[s.program];
    if (!src || src.mediaKind !== 'video' || !src.mediaUrl) return;
    const inName = inNameFor(src);
    if (!this.cache.inputs.has(inName)) return;
    const r = await this.safe('GetMediaInputStatus', { inputName: inName });
    if (!r) return;
    // OBS v5 返回带前缀枚举 OBS_MEDIA_STATE_PLAYING / _PAUSED / _STOPPED，
    // 需去掉前缀再比较，否则每次 sync 都会误触发播放/暂停动作。
    const wantState = src.mediaPlaying ? 'PLAYING' : 'PAUSED';
    const curState = String(r.mediaState || '').replace(/^OBS_MEDIA_STATE_/, '');
    if (curState !== wantState) {
      const action = src.mediaPlaying ? 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_PLAY' : 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_PAUSE';
      await this.safe('TriggerMediaInputAction', { inputName: inName, mediaAction: action });
    }
    const cur = Number(r.mediaCursor) || 0; // ms
    const want = (Number(src.mediaTime) || 0) * 1000;
    const last = this.cache.lastSeek.get(inName) || 0;
    if (Math.abs(want - cur) > 1500 && Math.abs(want - last) > 1500 && want >= 0) {
      await this.safe('SetMediaInputCursor', { inputName: inName, mediaCursor: Math.max(0, Math.round(want)) });
      this.cache.lastSeek.set(inName, want);
    }
  }

  async _switchProgram(s, byId) {
    const src = byId[s.program];
    if (!src) return;
    const scene = sceneNameFor(src);
    // 面板语义：CUT 只切节目、transitionId 不变 → OBS 用 Cut 硬切；
    // AUTO/列表转场会递增 transitionId → 用选定转场。
    const isCut = (s.transitionId !== undefined && s.transitionId === this.cache.lastTransitionId);
    const transName = isCut ? 'Cut' : this._transitionName(s.transition);
    if (this.cache.transition !== transName) {
      await this.safe('SetCurrentSceneTransition', { transitionName: transName });
      this.cache.transition = transName;
    }
    const dur = Math.max(50, Math.min(20000, (s.transitionDur || 800)));
    if (this.cache.transitionDur !== dur && transName !== 'Cut') {
      await this.safe('SetCurrentSceneTransitionDuration', { transitionDuration: dur });
      this.cache.transitionDur = dur;
    }
    if (this.cache.currentScene !== scene) {
      await this.safe('SetCurrentProgramScene', { sceneName: scene });
      this.cache.currentScene = scene;
    }
    this.cache.lastTransitionId = s.transitionId;
  }

  _transitionName(key) {
    const map = { fade: 'Fade', dissolve: 'Fade', wipe: 'Swipe', slide: 'Slide', zoom: 'Fade', cut: 'Cut' };
    return map[key] || 'Fade';
  }

  // #RRGGBB / rgba(r,g,b,a) -> OBS 0xAARRGGBB
  _cssColor(css, fallback) {
    if (!css || typeof css !== 'string') return fallback;
    let a = 255;
    let m = /^#([0-9a-f]{6})$/i.exec(css.trim());
    if (m) {
      const n = parseInt(m[1], 16);
      return this._argb((n >> 16) & 255, (n >> 8) & 255, n & 255, a);
    }
    m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(css.trim());
    if (m) {
      if (m[4] !== undefined) a = Math.round(Math.max(0, Math.min(1, parseFloat(m[4]))) * 255);
      return this._argb(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10), a);
    }
    return fallback;
  }

  _argb(r, g, b, a) {
    const h = ((a & 255) << 24 | (r & 255) << 16 | (g & 255) << 8 | (b & 255)) >>> 0;
    return '0x' + h.toString(16).padStart(8, '0');
  }

  // -------------------------------------------------------------------------
  // 投影：把 PGM 投到扩展屏。
  // -------------------------------------------------------------------------
  async openProjector(monitorIndex) {
    if (monitorIndex !== undefined && monitorIndex !== null) this.monitorIndex = Number(monitorIndex);
    const data = { videoMixType: 'OBS_WEBSOCKET_VIDEO_MIX_TYPE_PROGRAM' };
    // 显式显示器：用 monitorIndex；自动/未配置：不传任何定位参数，
    // 让 OBS 按自身默认行为全屏投影（传 0×0 geometry 会打开不可用窗口）。
    if (this.monitorIndex !== null && this.monitorIndex >= 0) data.monitorIndex = this.monitorIndex;
    const r = await this.safe('OpenVideoMixProjector', data);
    if (r) this.cache.projectorOpen = true;
    return !!r;
  }

  async listMonitors() {
    const r = await this.safe('GetMonitorList');
    return r && Array.isArray(r.monitors) ? r.monitors : [];
  }
}

/**
 * snapshot 结构（由 index.js automation 引擎构造）：
 * {
 *   sources: [{ id, name, kind:'IMAGE'|'TITLE'|'PPT', color, mediaKind:'video'|'image'|'',
 *               mediaUrl, mediaTime, mediaPlaying, mediaLoop, volume, muted, solo, afv,
 *               pptSlides:[], transformScale/X/Y/Opacity/CropL/R/T/B,
 *               titleText, subtitleText, titleFontFamily/Size/Color/Stroke/StrokeColor/Bold/Align,
 *               subFontFamily/Size/Color/Stroke/StrokeColor/Bold/Align }],
 *   program: <id>, preview: <id>,
 *   transition: 'fade'|'wipe'|'zoom'|'slide'|'dissolve', transitionId: <number>, transitionDur: <ms>,
 *   masterVolume: 0-100, masterMute: bool,
 *   ovChannels: [{ id, on, sourceId }]
 * }
 */

export default ObsBridge;
