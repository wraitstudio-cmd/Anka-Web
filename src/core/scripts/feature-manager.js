(function () {
  'use strict';

  const root = document.documentElement;
  const state = new Map();
  let p2pConnection = null;
  let p2pChannel = null;

  function enabled(id) {
    return state.get(id) === true;
  }

  function readSetting(id) {
    try {
      return localStorage.getItem('set_' + id) === 'true';
    } catch (error) {
    }
    return false;
  }

  function registerFeature(id) {
    state.set(id, readSetting(id));
  }

  function activeWebview() {
    try {
      if (typeof activeTabId !== 'undefined' && typeof ankaTabs !== 'undefined') {
        const tab = ankaTabs.get(activeTabId);
        return tab && tab.vw ? tab.vw : null;
      }
    } catch (error) {
    }
    return null;
  }

  function showToast(message) {
    if (typeof window.showToast === 'function') {
      window.showToast(message);
    }
  }

  function ensureStyle() {
    let style = document.getElementById('anka-feature-styles');
    if (style) return style;
    style = document.createElement('style');
    style.id = 'anka-feature-styles';
    style.textContent = `
.anka-feature-dyslexia *{letter-spacing:.04em!important;word-spacing:.12em!important;line-height:1.75!important}
.anka-feature-dyslexia body{font-family:"Comic Sans MS","OpenDyslexic","Segoe UI",sans-serif!important}
.anka-feature-adhd-focus #anka-focus-tunnel{display:block!important}
#anka-focus-tunnel{display:none;position:fixed;left:0;right:0;height:150px;pointer-events:none;z-index:2147483000;border-top:2px solid rgba(255,71,87,.42);border-bottom:2px solid rgba(255,71,87,.42);box-shadow:0 -220px 0 220px rgba(0,0,0,.34),0 220px 0 220px rgba(0,0,0,.34)}
.anka-feature-clickbait-filter [data-anka-clickbait]{filter:saturate(.72)}
.anka-feature-ad-swapping ins,.anka-feature-ad-swapping [id*="ad-"],.anka-feature-ad-swapping [class*="advert"]{outline:1px dashed var(--accent,#ff4757)!important}
.anka-feature-holographic-tabs #tab-bar{perspective:900px;perspective-origin:50% 50%}
.anka-feature-holographic-tabs #tab-bar .tab{transform:translateZ(0);transform-style:preserve-3d;transition:transform .16s ease,box-shadow .16s ease}
.anka-feature-holographic-tabs #tab-bar .tab.active{transform:translateZ(6px) rotateY(-2deg);box-shadow:0 4px 12px rgba(0,0,0,.18)}
.anka-feature-holographic-tabs #tab-bar .tab:hover{transform:translateZ(9px) rotateY(0deg);box-shadow:0 5px 14px rgba(0,0,0,.22)}
.anka-feature-voice-gestures #anka-voice-status{display:flex!important}
#anka-voice-status{display:none;position:fixed;right:20px;bottom:20px;z-index:2147483001;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;background:#18181bf2;color:#fff;border:1px solid #3f3f46;font:12px system-ui}
.anka-feature-ephemeral-tabs.anka-ephemeral-active{background:#0b0b0c!important}
.anka-feature-modal{position:fixed;inset:0;z-index:2147482900;display:grid;place-items:center;background:rgba(0,0,0,.72)}
.anka-feature-modal-card{width:min(680px,calc(100vw - 30px));max-height:min(720px,calc(100vh - 30px));overflow:auto;padding:18px;border-radius:14px;border:1px solid var(--border,#303038);background:var(--panel,#18181b);color:var(--text,#f4f4f5)}
.anka-feature-modal-card textarea{width:100%;min-height:180px;padding:10px;border-radius:8px;border:1px solid var(--border,#303038);background:var(--bg-primary,#121214);color:inherit}
.anka-feature-modal-card input{width:100%;min-height:38px;margin:8px 0;padding:8px;border-radius:8px;border:1px solid var(--border,#303038);background:var(--bg-primary,#121214);color:inherit}
.anka-feature-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}
.anka-feature-modal-actions button{min-height:38px;padding:0 14px;border-radius:8px;border:1px solid var(--border,#303038);background:var(--accent,#ff4757);color:#fff}
.anka-xr-stage{position:relative;display:grid;place-items:center;min-height:240px;height:min(42vh,360px);margin:12px 0;border:1px solid var(--border,#303038);border-radius:14px;overflow:hidden;perspective:760px;background:radial-gradient(ellipse at 50% 42%,rgba(120,145,255,.2),transparent 58%),linear-gradient(145deg,#171a24,#101115);touch-action:none;user-select:none}
.anka-xr-stage.mode-ar{background:radial-gradient(ellipse at 50% 80%,rgba(88,190,135,.24),transparent 48%),linear-gradient(145deg,#18251f,#101713)}
.anka-xr-stage.mode-vr{background:radial-gradient(ellipse at 50% 42%,rgba(120,145,255,.24),transparent 56%),linear-gradient(145deg,#15172a,#0c0d15)}
.anka-xr-stage.mode-vr:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent 49.7%,rgba(255,255,255,.28) 50%,transparent 50.3%)}
.anka-xr-cube{position:relative;width:112px;height:112px;transform-style:preserve-3d;will-change:transform}
.anka-xr-face{position:absolute;inset:0;display:grid;place-items:center;border:1px solid rgba(255,255,255,.7);border-radius:12px;background:linear-gradient(145deg,rgba(244,82,102,.82),rgba(99,93,214,.7));color:#fff;font:700 13px system-ui;letter-spacing:.08em;backface-visibility:hidden;box-shadow:inset 0 0 22px rgba(255,255,255,.13)}
.anka-xr-face.front{transform:translateZ(56px)}
.anka-xr-face.back{transform:rotateY(180deg) translateZ(56px)}
.anka-xr-face.right{transform:rotateY(90deg) translateZ(56px)}
.anka-xr-face.left{transform:rotateY(-90deg) translateZ(56px)}
.anka-xr-face.top{transform:rotateX(90deg) translateZ(56px)}
.anka-xr-face.bottom{transform:rotateX(-90deg) translateZ(56px)}
.anka-xr-cube.spinning{animation:anka-xr-spin 8s linear infinite}
.anka-xr-controls{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.anka-xr-controls button{min-height:44px;flex:1 1 112px;padding:0 10px;border:1px solid var(--border,#303038);border-radius:9px;background:var(--bg-primary,#121214);color:inherit;touch-action:manipulation}
.anka-xr-controls button[aria-pressed="true"]{border-color:var(--accent,#ff4757);background:var(--accent,#ff4757);color:#fff}
.anka-xr-status{min-height:38px;margin:8px 0 0;color:var(--text-secondary,#a1a1aa);font-size:12px;line-height:1.5}
@keyframes anka-xr-spin{to{transform:rotateX(340deg) rotateY(360deg)}}
@media(prefers-reduced-motion:reduce){.anka-xr-cube.spinning{animation-duration:24s}}
`;
    document.head.appendChild(style);
    return style;
  }

  function ensureFocusTunnel() {
    if (document.getElementById('anka-focus-tunnel')) return;
    const tunnel = document.createElement('div');
    tunnel.id = 'anka-focus-tunnel';
    tunnel.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tunnel);
    document.addEventListener('mousemove', (event) => {
      if (!enabled('feature-adhd-focus')) return;
      tunnel.style.top = Math.max(44, event.clientY - 75) + 'px';
    }, { passive: true });
  }

  function createModal(title) {
    const modal = document.createElement('div');
    modal.className = 'anka-feature-modal';
    modal.innerHTML = '<div class="anka-feature-modal-card"><h3>' + title.replace(/[<>&"']/g, '') + '</h3></div>';
    document.body.appendChild(modal);
    modal.addEventListener('pointerdown', (event) => {
      if (event.target === modal) modal.remove();
    });
    return modal;
  }

  function openReadingMode() {
    const vw = activeWebview();
    if (!vw || typeof vw.executeJavaScript !== 'function') {
      showToast('Okuma modu için aktif bir sekme gerekli.');
      return;
    }
    vw.executeJavaScript(`(() => {
      const article = document.querySelector('article') || document.querySelector('main') || document.body;
      const title = document.querySelector('h1')?.innerText || document.title || 'Anka Web';
      const text = article.innerText.replace(/\\n{3,}/g, '\\n\\n').slice(0, 30000);
      return { title, text };
    })()`).then((result) => {
      if (!result || !result.text) {
        showToast('Okunabilir metin bulunamadı.');
        return;
      }
      const modal = createModal('Okuma Modu v2');
      const card = modal.querySelector('.anka-feature-modal-card');
      const text = document.createElement('textarea');
      text.value = result.text;
      text.setAttribute('aria-label', 'Sayfa metni');
      const actions = document.createElement('div');
      actions.className = 'anka-feature-modal-actions';
      const listen = document.createElement('button');
      listen.type = 'button';
      listen.textContent = 'Sesli Oku';
      listen.addEventListener('click', () => {
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.value);
        utterance.lang = document.documentElement.lang || 'tr-TR';
        utterance.rate = 0.95;
        speechSynthesis.speak(utterance);
      });
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = 'Kapat';
      close.addEventListener('click', () => modal.remove());
      actions.append(listen, close);
      card.append(text, actions);
    }).catch(() => showToast('Okuma modu açılamadı.'));
  }

  function startLiveTranslation() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Bu cihazda konuşma tanıma desteklenmiyor.');
      return;
    }
    if (document.getElementById('anka-live-translation')) return;
    const banner = document.createElement('div');
    banner.id = 'anka-live-translation';
    banner.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147482800;max-width:min(760px,calc(100vw - 30px));padding:12px 16px;border-radius:12px;background:#101113e8;color:#fff;border:1px solid #5f6368;font:15px system-ui';
    banner.textContent = 'Konuşma bekleniyor…';
    document.body.appendChild(banner);
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'tr-TR';
    recognition.onresult = async (event) => {
      const phrase = Array.from(event.results).map((item) => item[0].transcript).join(' ').trim();
      if (!phrase) return;
      banner.textContent = phrase;
      try {
        const response = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q=' + encodeURIComponent(phrase));
        const data = await response.json();
        const translated = data && data[0] ? data[0].map((item) => item[0]).join('') : '';
        if (translated) banner.textContent = translated;
      } catch (error) {
      }
    };
    recognition.onerror = () => {
      banner.textContent = 'Konuşma tanıma durdu.';
    };
    recognition.onend = () => {
      if (enabled('feature-live-translation')) recognition.start();
    };
    try {
      recognition.start();
    } catch (error) {
      banner.remove();
    }
  }

  function stopLiveTranslation() {
    const banner = document.getElementById('anka-live-translation');
    if (banner) banner.remove();
  }

  function openP2P() {
    const modal = createModal('P2P Dosya Paylaşımı');
    const card = modal.querySelector('.anka-feature-modal-card');
    card.innerHTML += '<p>İki cihazda da Anka Web’i açın, teklif metnini gönderin ve karşı tarafın yanıtını yapıştırın.</p><button id="anka-p2p-create" type="button">Bağlantı Teklifi Oluştur</button><textarea id="anka-p2p-sdp" placeholder="SDP teklifi veya yanıtı"></textarea><button id="anka-p2p-answer" type="button">SDP Uygula</button><input id="anka-p2p-file" type="file"><button id="anka-p2p-send" type="button">Dosyayı Gönder</button><div id="anka-p2p-status"></div>';
    const receivedFiles = new Map();
    p2pConnection = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    p2pChannel = p2pConnection.createDataChannel('anka-files');
    p2pChannel.binaryType = 'arraybuffer';
    p2pChannel.bufferedAmountLowThreshold = 65536;
    p2pChannel.onopen = () => card.querySelector('#anka-p2p-status').textContent = 'Şifreli veri kanalı hazır';
    const attachP2PChannel = (channel) => {
      p2pChannel = channel;
      p2pChannel.binaryType = 'arraybuffer';
      p2pChannel.onopen = () => card.querySelector('#anka-p2p-status').textContent = 'Şifreli veri kanalı hazır';
      p2pChannel.onmessage = (event) => {
        if (typeof event.data === 'string') {
          try {
            const packet = JSON.parse(event.data);
            if (packet.type === 'file-start') {
              receivedFiles.set(packet.id, { name: packet.name, chunks: [], received: 0, total: packet.size });
            } else if (packet.type === 'file-end') {
              const file = receivedFiles.get(packet.id);
              if (!file) return;
              const blob = new Blob(file.chunks);
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = file.name;
              link.textContent = 'Alınan dosya: ' + file.name;
              card.querySelector('#anka-p2p-status').appendChild(link);
              receivedFiles.delete(packet.id);
            }
          } catch (error) {
          }
          return;
        }
        const packetId = receivedFiles.keys().next().value;
        const file = packetId ? receivedFiles.get(packetId) : null;
        if (!file) return;
        file.chunks.push(event.data);
        file.received += event.data.byteLength;
        card.querySelector('#anka-p2p-status').textContent = 'Dosya alınıyor: ' + Math.min(100, Math.round(file.received / Math.max(1, file.total) * 100)) + '%';
      };
    };
    attachP2PChannel(p2pChannel);
    p2pConnection.ondatachannel = (event) => {
      attachP2PChannel(event.channel);
    };
    card.querySelector('#anka-p2p-create').addEventListener('click', async () => {
      const offer = await p2pConnection.createOffer();
      await p2pConnection.setLocalDescription(offer);
      await waitIce(p2pConnection);
      card.querySelector('#anka-p2p-sdp').value = JSON.stringify(p2pConnection.localDescription);
    });
    card.querySelector('#anka-p2p-answer').addEventListener('click', async () => {
      const description = JSON.parse(card.querySelector('#anka-p2p-sdp').value);
      await p2pConnection.setRemoteDescription(description);
      if (description.type === 'offer') {
        const answer = await p2pConnection.createAnswer();
        await p2pConnection.setLocalDescription(answer);
        await waitIce(p2pConnection);
        card.querySelector('#anka-p2p-sdp').value = JSON.stringify(p2pConnection.localDescription);
      }
    });
    card.querySelector('#anka-p2p-send').addEventListener('click', async () => {
      const file = card.querySelector('#anka-p2p-file').files[0];
      if (!file || !p2pChannel || p2pChannel.readyState !== 'open') return;
      const id = crypto.randomUUID();
      p2pChannel.send(JSON.stringify({ type: 'file-start', id, name: file.name, size: file.size }));
      const buffer = await file.arrayBuffer();
      const chunkSize = 16384;
      for (let offset = 0; offset < buffer.byteLength; offset += chunkSize) {
        while (p2pChannel.bufferedAmount > 1024 * 1024) {
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        p2pChannel.send(buffer.slice(offset, offset + chunkSize));
        card.querySelector('#anka-p2p-status').textContent = 'Dosya gönderiliyor: ' + Math.min(100, Math.round((offset + chunkSize) / Math.max(1, buffer.byteLength) * 100)) + '%';
      }
      p2pChannel.send(JSON.stringify({ type: 'file-end', id }));
    });
  }

  function waitIce(connection) {
    return new Promise((resolve) => {
      if (connection.iceGatheringState === 'complete') {
        resolve();
        return;
      }
      const timeout = setTimeout(resolve, 2500);
      connection.onicegatheringstatechange = () => {
        if (connection.iceGatheringState === 'complete') {
          clearTimeout(timeout);
          resolve();
        }
      };
    });
  }

  function openPasskey() {
    if (!window.PublicKeyCredential) {
      showToast('Bu platform Passkey/WebAuthn desteklemiyor.');
      return;
    }
    showToast('Passkey desteği algılandı. Desteklenen siteler cihazın kimlik doğrulamasını kullanabilir.');
  }

  async function openLocalAI() {
    if (!navigator.gpu) {
      showToast('Bu cihazda WebGPU tabanlı yerel yapay zeka yok.');
      return;
    }
    const adapter = await navigator.gpu.requestAdapter();
    showToast(adapter ? 'Yerel GPU işlemcisi hazır.' : 'GPU işlemcisi bulunamadı.');
  }

  async function checkARViewerSupport(statusElement) {
    const report = (message) => {
      if (statusElement) statusElement.textContent = message;
      else showToast(message);
    };
    const vw = activeWebview();
    if (!vw || typeof vw.executeJavaScript !== 'function') {
      report('3D önizleme hazır. Gerçek WebXR desteğini denetlemek için bir web sayfası açın.');
      return;
    }
    try {
      const support = await vw.executeJavaScript(`(async () => {
        if (!window.isSecureContext) return 'secure-context-required';
        if (!navigator.xr || typeof navigator.xr.isSessionSupported !== 'function') return 'unavailable';
        const modes = await Promise.all([
          navigator.xr.isSessionSupported('immersive-ar').catch(() => false),
          navigator.xr.isSessionSupported('immersive-vr').catch(() => false)
        ]);
        return modes[0] ? 'ar' : modes[1] ? 'vr' : 'no-device';
      })()`);
      const messages = {
        ar: 'Bu sayfa ve cihaz AR ön izlemesini destekliyor. Başlatmak için sitenin AR denetimini kullanın.',
        vr: 'Bu sayfa ve cihaz VR ön izlemesini destekliyor. Başlatmak için sitenin VR denetimini kullanın.',
        'no-device': 'WebXR kullanılabilir ancak bu cihazda uyumlu AR/VR donanımı bulunamadı.',
        'secure-context-required': 'WebXR yalnızca güvenli HTTPS sayfalarında kullanılabilir.',
        unavailable: 'Bu sayfa veya tarayıcı WebXR desteği sunmuyor.'
      };
      report(messages[support] || messages.unavailable);
    } catch (error) {
      console.error('WebXR desteği denetlenemedi:', error);
      report('WebXR desteği denetlenemedi.');
    }
  }

  function openARViewer() {
    const existing = document.getElementById('anka-xr-preview');
    if (existing) {
      const close = existing.querySelector('[data-xr-close]');
      if (close) close.focus();
      return;
    }
    const modal = createModal('3D ve AR/VR Ön İzleme');
    modal.id = 'anka-xr-preview';
    const card = modal.querySelector('.anka-feature-modal-card');
    const stage = document.createElement('div');
    stage.className = 'anka-xr-stage';
    stage.setAttribute('role', 'img');
    stage.setAttribute('aria-label', 'Dokunarak veya fareyle çevrilebilen üç boyutlu sahne');
    const cube = document.createElement('div');
    cube.className = 'anka-xr-cube';
    ['front', 'back', 'right', 'left', 'top', 'bottom'].forEach((side) => {
      const face = document.createElement('div');
      face.className = 'anka-xr-face ' + side;
      face.textContent = 'ANKA';
      cube.appendChild(face);
    });
    stage.appendChild(cube);
    const controls = document.createElement('div');
    controls.className = 'anka-xr-controls';
    const modes = [
      { id: '3d', label: '3D Sahne', className: '' },
      { id: 'ar', label: 'AR Simülasyonu', className: 'mode-ar' },
      { id: 'vr', label: 'VR Simülasyonu', className: 'mode-vr' }
    ];
    modes.forEach((mode, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = mode.label;
      button.setAttribute('aria-pressed', index === 0 ? 'true' : 'false');
      button.addEventListener('click', () => {
        stage.classList.remove('mode-ar', 'mode-vr');
        if (mode.className) stage.classList.add(mode.className);
        controls.querySelectorAll('[data-xr-mode]').forEach((item) => {
          item.setAttribute('aria-pressed', String(item === button));
        });
      });
      button.dataset.xrMode = mode.id;
      controls.appendChild(button);
    });
    const rotate = document.createElement('button');
    rotate.type = 'button';
    rotate.textContent = 'Otomatik döndür';
    rotate.setAttribute('aria-pressed', 'false');
    rotate.addEventListener('click', () => {
      const spinning = cube.classList.toggle('spinning');
      rotate.setAttribute('aria-pressed', String(spinning));
    });
    controls.appendChild(rotate);
    const support = document.createElement('button');
    support.type = 'button';
    support.textContent = 'WebXR desteğini denetle';
    support.addEventListener('click', () => checkARViewerSupport(status));
    controls.appendChild(support);
    const status = document.createElement('p');
    status.className = 'anka-xr-status';
    status.setAttribute('aria-live', 'polite');
    status.textContent = 'Sahneyi dokunarak veya fareyle sürükleyin. AR/VR görünümleri ekran simülasyonudur; gerçek WebXR için uyumlu cihaz ve açık sayfa gerekir.';
    const actions = document.createElement('div');
    actions.className = 'anka-feature-modal-actions';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Kapat';
    close.dataset.xrClose = 'true';
    close.addEventListener('click', () => modal.remove());
    actions.appendChild(close);
    let pointer = null;
    let rotateX = -22;
    let rotateY = 32;
    stage.addEventListener('pointerdown', (event) => {
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove', (event) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      rotateY += (event.clientX - pointer.x) * 0.8;
      rotateX = Math.max(-80, Math.min(80, rotateX - (event.clientY - pointer.y) * 0.8));
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      cube.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    const endPointer = (event) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      pointer = null;
    };
    stage.addEventListener('pointerup', endPointer);
    stage.addEventListener('pointercancel', endPointer);
    card.append(stage, controls, status, actions);
    close.focus();
  }

  function openPIP() {
    const vw = activeWebview();
    if (!vw || typeof vw.executeJavaScript !== 'function') return;
    vw.executeJavaScript(`(() => {
      const video = document.querySelector('video');
      if (!video) return false;
      if (document.pictureInPictureElement) { document.exitPictureInPicture(); return true; }
      if (document.pictureInPictureEnabled) { video.requestPictureInPicture(); return true; }
      return false;
    })()`).then((result) => {
      if (!result) showToast('Aktif sekmede desteklenen video bulunamadı.');
    }).catch(() => {});
  }

  function applyFeature(id, value) {
    const on = value === true || value === 'true';
    state.set(id, on);
    root.classList.toggle('anka-feature-' + id.slice(8), on);
    if (id === 'feature-dyslexia' && on) ensureStyle();
    if (id === 'feature-adhd-focus') ensureFocusTunnel();
    if (id === 'feature-live-translation') on ? startLiveTranslation() : stopLiveTranslation();
  }

  function initVoiceCommands() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const status = document.createElement('div');
    status.id = 'anka-voice-status';
    status.textContent = 'Sesli komut dinleniyor';
    document.body.appendChild(status);
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'tr-TR';
    recognition.onresult = (event) => {
      const phrase = event.results[event.results.length - 1][0].transcript.toLowerCase();
      if (phrase.includes('yeni sekme') && typeof createNewTab === 'function') createNewTab(getHomeUrl());
      if (phrase.includes('geri')) goBack();
      if (phrase.includes('ileri')) goForward();
      if (phrase.includes('yenile')) reloadTab();
    };
    recognition.onend = () => {
      if (enabled('feature-voice-gestures')) recognition.start();
    };
    try {
      recognition.start();
    } catch (error) {
    }
  }

  function init() {
    ensureStyle();
    [
      'feature-live-translation','feature-ai-writer','feature-reading-v2','feature-dyslexia','feature-adhd-focus','feature-offline-pages',
      'feature-cookie-cleanup','feature-crypto-sandbox','feature-download-sandbox','feature-ephemeral-tabs','feature-passkey-manager','feature-pqc',
      'feature-workspaces','feature-cobrowse','feature-tab-stream','feature-p2p-files','feature-comments',
      'feature-web3-wallet','feature-pip-controls','feature-video-upscale','feature-iot-control','feature-live-tracker','feature-web-scraper',
      'feature-voice-gestures','feature-ar-viewer','feature-holographic-tabs','feature-local-ai','feature-ai-agent','feature-devtools-ai',
      'feature-clickbait-filter','feature-language-level','feature-solid-pod','feature-dvpn','feature-ad-swapping','feature-attention-earn','feature-content-tips'
    ].forEach((id) => {
      registerFeature(id);
      applyFeature(id, state.get(id));
    });
    window.addEventListener('anka-feature-change', (event) => {
      const detail = event.detail || {};
      if (detail.id) applyFeature(detail.id, detail.value);
      if (detail.id === 'feature-ar-viewer' && (detail.value === true || detail.value === 'true')) {
        openARViewer();
      } else if (detail.id === 'feature-ar-viewer') {
        const preview = document.getElementById('anka-xr-preview');
        if (preview) preview.remove();
      }
    });
    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'anka-feature-command') {
        const command = event.data.command;
        if (command === 'reading' && enabled('feature-reading-v2')) openReadingMode();
        if (command === 'pip' && enabled('feature-pip-controls')) openPIP();
        if (command === 'p2p' && enabled('feature-p2p-files')) openP2P();
      }
    });
    document.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.altKey) && event.key.toLowerCase() === 'r' && enabled('feature-reading-v2')) {
        openReadingMode();
      }
    });
    const urlInput = document.getElementById('url-input');
    if (urlInput) {
      urlInput.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' || !enabled('feature-ai-writer')) return;
        const value = urlInput.value.trim();
        if (!/^(\/yaz|\/writer|yaz:)/i.test(value)) return;
        event.preventDefault();
        const prompt = value.replace(/^(\/yaz|\/writer|yaz:)\s*/i, '');
        const modal = createModal('Yapay Zeka Destekli Metin Yazarı');
        const card = modal.querySelector('.anka-feature-modal-card');
        const output = document.createElement('textarea');
        output.value = prompt.toLowerCase().includes('kod') ? '// Kod taslağı\n\n' : prompt.toLowerCase().includes('e-posta') ? 'Merhaba,\n\n' + prompt + '\n\nSaygılarımla,' : prompt + '\n\nBu metin cihazında Anka Web tarafından hazırlandı.';
        card.appendChild(output);
        const actions = document.createElement('div');
        actions.className = 'anka-feature-modal-actions';
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.textContent = 'Panoya Kopyala';
        copy.addEventListener('click', () => navigator.clipboard.writeText(output.value).then(() => showToast('Metin panoya kopyalandı.')));
        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = 'Kapat';
        close.addEventListener('click', () => modal.remove());
        actions.append(copy, close);
        card.appendChild(actions);
      });
    }
    if (enabled('feature-voice-gestures')) initVoiceCommands();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.AnkaFeatureManager = Object.freeze({
    openReadingMode,
    openP2P,
    openPIP,
    openPasskey,
    openLocalAI,
    openARViewer
  });
})();
