(() => {
  const { normalizeScene, getTotalDuration, formatTime } = window.SceneUtils;

  const STORAGE_KEY = 'apx_studio_project_v1';
  const GATEWAY_KEY = 'apx_studio_gateway_v1';

  const ASPECTS = {
    '16:9': { width: 1280, height: 720 },
    '9:16': { width: 720, height: 1280 },
    '1:1': { width: 960, height: 960 },
  };

  const DEFAULT_SCENES = [
    normalizeScene(
      {
        id: 'scene_intro',
        title: 'Opening Hook',
        narration: 'Every great documentary begins with one unanswered question.',
        caption: 'Every great documentary begins with one question',
        visualPrompt: 'Wide cinematic silhouette at dusk with subtle film grain',
        duration: 5,
        transition: 'kenburns',
        bgStart: '#101423',
        bgEnd: '#3b0d19',
        accent: '#e63946',
      },
      0
    ),
    normalizeScene(
      {
        id: 'scene_context',
        title: 'The Turning Point',
        narration: 'Behind the headlines, small decisions quietly reshape entire generations.',
        caption: 'Small decisions quietly reshape history',
        visualPrompt: 'Animated documentary timeline with warm accent light',
        duration: 5,
        transition: 'fade',
        bgStart: '#141821',
        bgEnd: '#2b1f14',
        accent: '#f59e0b',
      },
      1
    ),
    normalizeScene(
      {
        id: 'scene_outro',
        title: 'Final Takeaway',
        narration: 'Export your story cleanly in 16:9, 9:16, or 1:1 right from your browser.',
        caption: 'Built with APX Studio — Custom AI Gateway',
        visualPrompt: 'Minimal studio closing frame with floating particles',
        duration: 4,
        transition: 'slide',
        bgStart: '#0d0e11',
        bgEnd: '#102542',
        accent: '#38bdf8',
      },
      2
    ),
  ];

  const imageCache = new Map();

  let state = {
    scenes: loadScenes(),
    selectedIndex: 0,
    aspect: '16:9',
    filter: 'none',
    isPlaying: false,
    isExporting: false,
    currentTime: 0,
    lastFrameTs: 0,
    gateway: loadGateway(),
  };

  const canvas = document.getElementById('previewCanvas');
  const ctx = canvas.getContext('2d');

  const els = {
    sceneList: document.getElementById('sceneList'),
    btnAddScene: document.getElementById('btnAddScene'),
    btnGenerateScenes: document.getElementById('btnGenerateScenes'),
    inputTopic: document.getElementById('inputTopic'),
    selectLanguage: document.getElementById('selectLanguage'),
    selectStyle: document.getElementById('selectStyle'),
    selectSceneCount: document.getElementById('selectSceneCount'),
    generatorStatus: document.getElementById('generatorStatus'),
    selectAspect: document.getElementById('selectAspect'),
    selectFilter: document.getElementById('selectFilter'),
    gatewayIndicator: document.getElementById('gatewayIndicator'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    btnRestart: document.getElementById('btnRestart'),
    timelineScrubber: document.getElementById('timelineScrubber'),
    timeDisplay: document.getElementById('timeDisplay'),
    exportBanner: document.getElementById('exportBanner'),
    btnExportVideo: document.getElementById('btnExportVideo'),
    btnImportSample: document.getElementById('btnImportSample'),
    btnImportJson: document.getElementById('btnImportJson'),
    btnExportJson: document.getElementById('btnExportJson'),
    fileImportJson: document.getElementById('fileImportJson'),
    editTitle: document.getElementById('editTitle'),
    editNarration: document.getElementById('editNarration'),
    editCaption: document.getElementById('editCaption'),
    editVisualPrompt: document.getElementById('editVisualPrompt'),
    editDuration: document.getElementById('editDuration'),
    editTransition: document.getElementById('editTransition'),
    editBgStart: document.getElementById('editBgStart'),
    editBgEnd: document.getElementById('editBgEnd'),
    editAccent: document.getElementById('editAccent'),
    editMediaFile: document.getElementById('editMediaFile'),
    btnClearMedia: document.getElementById('btnClearMedia'),
    btnMoveUp: document.getElementById('btnMoveUp'),
    btnMoveDown: document.getElementById('btnMoveDown'),
    btnDuplicateScene: document.getElementById('btnDuplicateScene'),
    btnDeleteScene: document.getElementById('btnDeleteScene'),
    gatewayModal: document.getElementById('gatewayModal'),
    btnGatewayModal: document.getElementById('btnGatewayModal'),
    btnCloseGateway: document.getElementById('btnCloseGateway'),
    btnSaveGateway: document.getElementById('btnSaveGateway'),
    btnClearGateway: document.getElementById('btnClearGateway'),
    gwBaseUrl: document.getElementById('gwBaseUrl'),
    gwModel: document.getElementById('gwModel'),
    gwApiKey: document.getElementById('gwApiKey'),
  };

  function loadScenes() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) {
        return saved.map((s, idx) => normalizeScene(s, idx));
      }
    } catch {
      // ignore storage parse error
    }
    return DEFAULT_SCENES.map((s) => ({ ...s }));
  }

  function saveScenes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.scenes));
    } catch {
      // ignore quota exceeded when large images are attached
    }
  }

  function loadGateway() {
    try {
      return JSON.parse(localStorage.getItem(GATEWAY_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }

  function updateGatewayIndicator() {
    if (state.gateway?.baseUrl && state.gateway?.apiKey) {
      const label = state.gateway.model || 'custom';
      els.gatewayIndicator.textContent = `Gateway: ${label}`;
    } else {
      els.gatewayIndicator.textContent = 'Gateway: Local Fallback';
    }
  }

  function getCachedImage(dataUrl) {
    if (!dataUrl) return null;
    if (imageCache.has(dataUrl)) return imageCache.get(dataUrl);
    const img = new Image();
    img.onload = () => drawFrame(state.currentTime);
    img.src = dataUrl;
    imageCache.set(dataUrl, img);
    return img;
  }

  function renderSceneList() {
    els.sceneList.innerHTML = '';
    state.scenes.forEach((scene, idx) => {
      const div = document.createElement('div');
      div.className = `scene-item${idx === state.selectedIndex ? ' active' : ''}`;
      div.innerHTML = `
        <div class="scene-item-top">
          <span>${idx + 1}. ${escapeHtml(scene.title)}</span>
          <span>${scene.duration}s</span>
        </div>
        <div class="scene-item-meta">${escapeHtml(scene.transition)} · ${escapeHtml((scene.caption || '').slice(0, 42))}</div>
      `;
      div.addEventListener('click', () => {
        state.selectedIndex = idx;
        state.currentTime = getSceneStartTime(idx);
        syncInspector();
        renderSceneList();
        drawFrame(state.currentTime);
      });
      els.sceneList.appendChild(div);
    });
    updateTimeUI();
  }

  function syncInspector() {
    const scene = state.scenes[state.selectedIndex];
    if (!scene) return;
    els.editTitle.value = scene.title;
    els.editNarration.value = scene.narration;
    els.editCaption.value = scene.caption;
    els.editVisualPrompt.value = scene.visualPrompt;
    els.editDuration.value = scene.duration;
    els.editTransition.value = scene.transition;
    els.editBgStart.value = scene.bgStart;
    els.editBgEnd.value = scene.bgEnd;
    els.editAccent.value = scene.accent;
  }

  function getSceneStartTime(index) {
    let t = 0;
    for (let i = 0; i < index; i++) {
      t += Number(state.scenes[i]?.duration) || 0;
    }
    return t;
  }

  function getSceneAtTime(timeSec) {
    let acc = 0;
    for (let i = 0; i < state.scenes.length; i++) {
      const dur = Number(state.scenes[i].duration) || 1;
      if (timeSec < acc + dur || i === state.scenes.length - 1) {
        return {
          scene: state.scenes[i],
          index: i,
          localTime: Math.max(0, Math.min(dur, timeSec - acc)),
          progress: Math.max(0, Math.min(1, (timeSec - acc) / dur)),
        };
      }
      acc += dur;
    }
    return null;
  }

  function updateTimeUI() {
    const total = getTotalDuration(state.scenes);
    els.timelineScrubber.max = String(Math.max(0.1, total));
    els.timelineScrubber.value = String(Math.min(state.currentTime, total));
    els.timeDisplay.textContent = `${formatTime(state.currentTime)} / ${formatTime(total)}`;
  }

  function applyFilterCss() {
    if (state.filter === 'cinema') return 'contrast(1.14) saturate(1.1)';
    if (state.filter === 'sepia') return 'sepia(0.65) contrast(1.06)';
    if (state.filter === 'bw') return 'grayscale(1) contrast(1.2)';
    return 'none';
  }

  function drawSceneContent(scene, progress, offsetX = 0, alpha = 1) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(offsetX, 0);
    ctx.filter = applyFilterCss();

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, scene.bgStart);
    grad.addColorStop(1, scene.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Optional uploaded image with Ken Burns zoom
    const img = getCachedImage(scene.mediaDataUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      const zoom = scene.transition === 'kenburns' ? 1.0 + progress * 0.14 : 1.03;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (w - dw) / 2 + (scene.transition === 'kenburns' ? (progress - 0.5) * 32 : 0);
      const dy = (h - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
      // Dark vignette overlay for readable subtitles
      const veil = ctx.createLinearGradient(0, h * 0.45, 0, h);
      veil.addColorStop(0, 'rgba(0,0,0,0.08)');
      veil.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
    } else {
      // Animated ambient particles for kinetic documentary background
      ctx.filter = 'none';
      for (let i = 0; i < 16; i++) {
        const seed = (i * 137.5) % 100;
        const px = ((seed * 13 + progress * (40 + (i % 5) * 20)) % 100) * (w / 100);
        const py = ((seed * 7 + Math.sin(progress * Math.PI * 2 + i) * 6) % 100) * (h / 100);
        const r = 2 + (i % 4) * 2.5;
        ctx.fillStyle = `${scene.accent}33`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle geometric ring
      const radius = Math.min(w, h) * (0.28 + progress * 0.05);
      ctx.strokeStyle = `${scene.accent}55`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.42, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.filter = 'none';

    // Top accent bar & title
    const padX = Math.round(w * 0.07);
    ctx.fillStyle = scene.accent;
    ctx.fillRect(padX, Math.round(h * 0.1), 54, 5);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `700 ${Math.round(Math.min(w, h) * 0.042)}px Inter, "Noto Sans Devanagari", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(scene.title || '', padX, Math.round(h * 0.17));

    // Centered kinetic visual prompt label (only when no image)
    if (!img || !img.complete || img.naturalWidth === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(Math.min(w, h) * 0.052)}px Inter, "Noto Sans Devanagari", sans-serif`;
      ctx.textAlign = 'center';
      wrapText(ctx, scene.caption || scene.title, w / 2, h * 0.43, w * 0.78, Math.round(Math.min(w, h) * 0.068));
    }

    // Lower-third subtitle bar
    const captionText = scene.caption || scene.narration || '';
    if (captionText) {
      const boxH = Math.round(h * 0.15);
      const boxY = h - boxH - Math.round(h * 0.06);
      ctx.fillStyle = 'rgba(13, 14, 17, 0.78)';
      roundRect(ctx, padX, boxY, w - padX * 2, boxH, 12);
      ctx.fill();
      ctx.fillStyle = scene.accent;
      ctx.fillRect(padX, boxY, 6, boxH);

      ctx.fillStyle = '#f9fafb';
      ctx.font = `600 ${Math.round(Math.min(w, h) * 0.031)}px Inter, "Noto Sans Devanagari", sans-serif`;
      ctx.textAlign = 'left';
      wrapText(ctx, captionText, padX + 24, boxY + boxH * 0.44, w - padX * 2 - 48, Math.round(Math.min(w, h) * 0.042));
    }

    // Progress bar along bottom edge
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, h - 6, w, 6);
    ctx.fillStyle = scene.accent;
    ctx.fillRect(0, h - 6, w * progress, 6);

    ctx.restore();
  }

  function drawFrame(timeSec) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const active = getSceneAtTime(timeSec);
    if (!active) return;

    const { scene, index, localTime, progress } = active;
    if (index > 0 && localTime < 0.6 && scene.transition !== 'cut') {
      const prev = state.scenes[index - 1];
      const t = localTime / 0.6;
      if (scene.transition === 'fade' || scene.transition === 'kenburns') {
        drawSceneContent(prev, 1, 0, 1);
        drawSceneContent(scene, progress, 0, t);
      } else if (scene.transition === 'slide') {
        drawSceneContent(prev, 1, -canvas.width * t, 1);
        drawSceneContent(scene, progress, canvas.width * (1 - t), 1);
      } else {
        drawSceneContent(scene, progress, 0, 1);
      }
    } else {
      drawSceneContent(scene, progress, 0, 1);
    }
  }

  function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(/\s+/);
    let line = '';
    let lineCount = 0;
    for (let n = 0; n < words.length; n++) {
      const testLine = line ? `${line} ${words[n]}` : words[n];
      if (context.measureText(testLine).width > maxWidth && line) {
        context.fillText(line, x, y + lineCount * lineHeight);
        line = words[n];
        lineCount++;
        if (lineCount >= 2) break;
      } else {
        line = testLine;
      }
    }
    if (line && lineCount < 3) {
      context.fillText(line, x, y + lineCount * lineHeight);
    }
  }

  function roundRect(context, x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function tick(ts) {
    if (!state.isPlaying) return;
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dt = (ts - state.lastFrameTs) / 1000;
    state.lastFrameTs = ts;
    const total = getTotalDuration(state.scenes);
    state.currentTime += dt;

    if (state.currentTime >= total) {
      state.currentTime = total;
      drawFrame(state.currentTime);
      updateTimeUI();
      state.isPlaying = false;
      els.btnPlayPause.textContent = 'Play';
      return;
    }

    drawFrame(state.currentTime);
    updateTimeUI();
    requestAnimationFrame(tick);
  }

  function togglePlay() {
    const total = getTotalDuration(state.scenes);
    if (state.currentTime >= total) state.currentTime = 0;
    state.isPlaying = !state.isPlaying;
    state.lastFrameTs = 0;
    els.btnPlayPause.textContent = state.isPlaying ? 'Pause' : 'Play';
    if (state.isPlaying) requestAnimationFrame(tick);
  }

  function updateSelectedScene(patch) {
    const scene = state.scenes[state.selectedIndex];
    if (!scene) return;
    Object.assign(scene, patch);
    saveScenes();
    renderSceneList();
    drawFrame(state.currentTime);
  }

  async function generateViaGateway() {
    const topic = els.inputTopic.value.trim();
    if (!topic) {
      els.generatorStatus.textContent = 'Please enter a documentary or video topic first.';
      return;
    }
    els.btnGenerateScenes.disabled = true;
    els.generatorStatus.textContent = 'Generating storyboard scenes...';
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          language: els.selectLanguage.value,
          style: els.selectStyle.value,
          sceneCount: Number(els.selectSceneCount.value),
          gateway: {
            baseUrl: state.gateway?.baseUrl || undefined,
            model: state.gateway?.model || undefined,
            apiKey: state.gateway?.apiKey || undefined,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      if (Array.isArray(data.scenes) && data.scenes.length > 0) {
        state.scenes = data.scenes.map((s, idx) => normalizeScene(s, idx));
        state.selectedIndex = 0;
        state.currentTime = 0;
        saveScenes();
        renderSceneList();
        syncInspector();
        drawFrame(0);
        els.generatorStatus.textContent =
          data.source === 'custom-gateway'
            ? `Generated ${state.scenes.length} scenes via ${data.model}.`
            : data.warning || `Generated ${state.scenes.length} local template scenes.`;
      }
    } catch (err) {
      els.generatorStatus.textContent = `Gateway unavailable (${err.message}). Make sure server.js is running.`;
    } finally {
      els.btnGenerateScenes.disabled = false;
    }
  }

  function exportWebmVideo() {
    if (state.isExporting) return;
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      alert('Your browser does not support MediaRecorder WebM export. Please use Chrome or Edge.');
      return;
    }
    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `apx-studio-export-${Date.now()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      state.isExporting = false;
      els.exportBanner.classList.add('hidden');
      els.btnExportVideo.disabled = false;
    };

    state.isExporting = true;
    state.isPlaying = true;
    state.currentTime = 0;
    state.lastFrameTs = 0;
    els.btnExportVideo.disabled = true;
    els.exportBanner.classList.remove('hidden');
    els.btnPlayPause.textContent = 'Pause';
    recorder.start();

    const total = getTotalDuration(state.scenes);
    function exportLoop(ts) {
      if (!state.lastFrameTs) state.lastFrameTs = ts;
      const dt = (ts - state.lastFrameTs) / 1000;
      state.lastFrameTs = ts;
      state.currentTime += dt;
      drawFrame(Math.min(state.currentTime, total));
      updateTimeUI();
      if (state.currentTime >= total) {
        state.isPlaying = false;
        els.btnPlayPause.textContent = 'Play';
        recorder.stop();
        return;
      }
      requestAnimationFrame(exportLoop);
    }
    requestAnimationFrame(exportLoop);
  }

  // Event bindings
  els.btnPlayPause.addEventListener('click', togglePlay);
  els.btnRestart.addEventListener('click', () => {
    state.currentTime = 0;
    drawFrame(0);
    updateTimeUI();
  });
  els.timelineScrubber.addEventListener('input', (e) => {
    state.currentTime = Number(e.target.value) || 0;
    drawFrame(state.currentTime);
    updateTimeUI();
  });
  els.selectAspect.addEventListener('change', (e) => {
    state.aspect = e.target.value;
    const dim = ASPECTS[state.aspect] || ASPECTS['16:9'];
    canvas.width = dim.width;
    canvas.height = dim.height;
    drawFrame(state.currentTime);
  });
  els.selectFilter.addEventListener('change', (e) => {
    state.filter = e.target.value;
    drawFrame(state.currentTime);
  });

  els.btnAddScene.addEventListener('click', () => {
    state.scenes.push(
      normalizeScene(
        {
          title: `Scene ${state.scenes.length + 1}`,
          narration: 'Write your documentary narration here.',
          caption: 'New animated scene',
          duration: 5,
          transition: 'fade',
        },
        state.scenes.length
      )
    );
    state.selectedIndex = state.scenes.length - 1;
    saveScenes();
    renderSceneList();
    syncInspector();
    state.currentTime = getSceneStartTime(state.selectedIndex);
    drawFrame(state.currentTime);
  });

  els.editTitle.addEventListener('input', (e) => updateSelectedScene({ title: e.target.value }));
  els.editNarration.addEventListener('input', (e) => updateSelectedScene({ narration: e.target.value }));
  els.editCaption.addEventListener('input', (e) => updateSelectedScene({ caption: e.target.value }));
  els.editVisualPrompt.addEventListener('input', (e) => updateSelectedScene({ visualPrompt: e.target.value }));
  els.editDuration.addEventListener('input', (e) => {
    const val = Math.max(1, Math.min(60, Number(e.target.value) || 5));
    updateSelectedScene({ duration: val });
  });
  els.editTransition.addEventListener('change', (e) => updateSelectedScene({ transition: e.target.value }));
  els.editBgStart.addEventListener('input', (e) => updateSelectedScene({ bgStart: e.target.value }));
  els.editBgEnd.addEventListener('input', (e) => updateSelectedScene({ bgEnd: e.target.value }));
  els.editAccent.addEventListener('input', (e) => updateSelectedScene({ accent: e.target.value }));

  els.editMediaFile.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateSelectedScene({ mediaDataUrl: String(reader.result), mediaType: 'image' });
    };
    reader.readAsDataURL(file);
  });

  els.btnClearMedia.addEventListener('click', () => {
    updateSelectedScene({ mediaDataUrl: null, mediaType: null });
    els.editMediaFile.value = '';
  });

  els.btnMoveUp.addEventListener('click', () => {
    if (state.selectedIndex <= 0) return;
    const idx = state.selectedIndex;
    [state.scenes[idx - 1], state.scenes[idx]] = [state.scenes[idx], state.scenes[idx - 1]];
    state.selectedIndex = idx - 1;
    saveScenes();
    renderSceneList();
    drawFrame(getSceneStartTime(state.selectedIndex));
  });

  els.btnMoveDown.addEventListener('click', () => {
    if (state.selectedIndex >= state.scenes.length - 1) return;
    const idx = state.selectedIndex;
    [state.scenes[idx + 1], state.scenes[idx]] = [state.scenes[idx], state.scenes[idx + 1]];
    state.selectedIndex = idx + 1;
    saveScenes();
    renderSceneList();
    drawFrame(getSceneStartTime(state.selectedIndex));
  });

  els.btnDuplicateScene.addEventListener('click', () => {
    const curr = state.scenes[state.selectedIndex];
    if (!curr) return;
    const copy = normalizeScene({ ...curr, id: `scene_${Date.now()}` }, state.selectedIndex + 1);
    state.scenes.splice(state.selectedIndex + 1, 0, copy);
    state.selectedIndex += 1;
    saveScenes();
    renderSceneList();
    syncInspector();
  });

  els.btnDeleteScene.addEventListener('click', () => {
    if (state.scenes.length <= 1) return;
    state.scenes.splice(state.selectedIndex, 1);
    state.selectedIndex = Math.max(0, state.selectedIndex - 1);
    state.currentTime = getSceneStartTime(state.selectedIndex);
    saveScenes();
    renderSceneList();
    syncInspector();
    drawFrame(state.currentTime);
  });

  els.btnGenerateScenes.addEventListener('click', generateViaGateway);
  els.btnExportVideo.addEventListener('click', exportWebmVideo);

  els.btnExportJson.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ version: '1.0.0', scenes: state.scenes }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'apx-studio-project.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  els.btnImportJson.addEventListener('click', () => els.fileImportJson.click());
  els.fileImportJson.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      try {
        const parsed = JSON.parse(txt);
        const list = Array.isArray(parsed) ? parsed : parsed.scenes;
        if (Array.isArray(list) && list.length > 0) {
          state.scenes = list.map((s, idx) => normalizeScene(s, idx));
          state.selectedIndex = 0;
          state.currentTime = 0;
          saveScenes();
          renderSceneList();
          syncInspector();
          drawFrame(0);
        }
      } catch {
        alert('Invalid project JSON file.');
      }
    });
  });

  els.btnImportSample.addEventListener('click', async () => {
    try {
      const res = await fetch('sample-project.json');
      const data = await res.json();
      state.scenes = data.scenes.map((s, idx) => normalizeScene(s, idx));
      state.selectedIndex = 0;
      state.currentTime = 0;
      saveScenes();
      renderSceneList();
      syncInspector();
      drawFrame(0);
    } catch {
      els.generatorStatus.textContent = 'Could not load sample-project.json';
    }
  });

  // Gateway modal
  els.btnGatewayModal.addEventListener('click', () => {
    els.gwBaseUrl.value = state.gateway.baseUrl || '';
    els.gwModel.value = state.gateway.model || '';
    els.gwApiKey.value = state.gateway.apiKey || '';
    els.gatewayModal.classList.remove('hidden');
  });
  els.btnCloseGateway.addEventListener('click', () => els.gatewayModal.classList.add('hidden'));
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.gwBaseUrl.value = btn.dataset.url || '';
      els.gwModel.value = btn.dataset.model || '';
    });
  });
  els.btnSaveGateway.addEventListener('click', () => {
    state.gateway = {
      baseUrl: els.gwBaseUrl.value.trim(),
      model: els.gwModel.value.trim(),
      apiKey: els.gwApiKey.value.trim(),
    };
    localStorage.setItem(GATEWAY_KEY, JSON.stringify(state.gateway));
    updateGatewayIndicator();
    els.gatewayModal.classList.add('hidden');
  });
  els.btnClearGateway.addEventListener('click', () => {
    state.gateway = {};
    localStorage.removeItem(GATEWAY_KEY);
    els.gwBaseUrl.value = '';
    els.gwModel.value = '';
    els.gwApiKey.value = '';
    updateGatewayIndicator();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      e.preventDefault();
      togglePlay();
    }
  });

  // Initial render
  updateGatewayIndicator();
  renderSceneList();
  syncInspector();
  drawFrame(0);
})();
