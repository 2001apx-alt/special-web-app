/**
 * Shared scene parsing and validation utilities.
 * Works in both Node.js (CommonJS) and browser environments.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SceneUtils = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const ALLOWED_TRANSITIONS = ['fade', 'kenburns', 'slide', 'cut'];

  function normalizeScene(raw, index = 0) {
    const duration = Number(raw?.duration);
    const transition = ALLOWED_TRANSITIONS.includes(raw?.transition)
      ? raw.transition
      : 'kenburns';
    return {
      id: raw?.id || `scene_${Date.now()}_${index}`,
      title: String(raw?.title || `Scene ${index + 1}`).trim().slice(0, 80),
      narration: String(raw?.narration || '').trim(),
      caption: String(raw?.caption || raw?.narration || '').trim().slice(0, 140),
      visualPrompt: String(raw?.visualPrompt || '').trim(),
      duration: Number.isFinite(duration) && duration >= 1 && duration <= 60 ? duration : 5,
      transition,
      bgStart: isHexColor(raw?.bgStart) ? raw.bgStart : '#141726',
      bgEnd: isHexColor(raw?.bgEnd) ? raw.bgEnd : '#2b1322',
      accent: isHexColor(raw?.accent) ? raw.accent : '#e63946',
      mediaDataUrl: typeof raw?.mediaDataUrl === 'string' ? raw.mediaDataUrl : null,
      mediaType: raw?.mediaType === 'video' ? 'video' : raw?.mediaType === 'image' ? 'image' : null,
    };
  }

  function isHexColor(value) {
    return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  }

  function extractJsonArray(text) {
    if (typeof text !== 'string') return null;
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1].trim() : text.trim();
    const start = candidate.indexOf('[');
    const end = candidate.lastIndexOf(']');
    if (start === -1 || end === -1 || end <= start) return null;
    try {
      const parsed = JSON.parse(candidate.slice(start, end + 1));
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function getTotalDuration(scenes) {
    if (!Array.isArray(scenes)) return 0;
    return scenes.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const tenths = Math.floor((safe % 1) * 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  return {
    ALLOWED_TRANSITIONS,
    normalizeScene,
    isHexColor,
    extractJsonArray,
    getTotalDuration,
    formatTime,
  };
});
