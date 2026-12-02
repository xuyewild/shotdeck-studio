(() => {
  'use strict';

  const ASPECTS = Object.freeze({ '2.39:1': 'Anamorphic', '16:9': 'Widescreen', '9:16': 'Vertical Drama' });
  const MODELS = Object.freeze(['Veo / Sora', 'Kling 可灵', 'Runway Gen-4', 'Seedance', 'Midjourney']);
  const SIZES = Object.freeze({ ECU: 'Extreme close-up', CU: 'Close-up', MS: 'Medium shot', WS: 'Wide shot', Aerial: 'Aerial shot' });
  const MOTIONS = Object.freeze({
    'Push-in': 'slow, steady camera push-in', Tracking: 'smooth tracking move', 'Whip-pan': 'motivated whip pan',
    Orbit: 'controlled camera orbit', Handheld: 'subtle handheld camera movement', Static: 'locked-off camera'
  });
  const LENSES = Object.freeze(['16mm', '24mm', '35mm', '50mm', '85mm']);
  const FREE_LIMIT = 6;
  const FRAME_PATTERN = /^assets\/frames\/(?:ember|echo|forma)-0[1-6]\.svg$/;
  const RASTER_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const replacements = { '<': '\\u003c', '>': '\\u003e', '&': '\\u0026', '\u2028': '\\u2028', '\u2029': '\\u2029' };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => map[ch]);
  }

  function safeJsonForScript(value) {
    return JSON.stringify(value, null, 2).replace(/[<>&\u2028\u2029]/g, ch => replacements[ch]);
  }

  function safeFrame(value) {
    if (typeof value !== 'string' || value.length > 560000) return '';
    return FRAME_PATTERN.test(value) || RASTER_PATTERN.test(value) ? value : '';
  }

  function textField(value, length) {
    return typeof value === 'string' ? value.slice(0, length) : '';
  }

  function shotId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function normalizeDuration(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(Math.min(120, Math.max(0.25, number)) * 100) / 100 : 4;
  }

  function normalizeShot(shot, taken) {
    if (!shot || typeof shot !== 'object' || Array.isArray(shot)) throw new Error('Invalid shot');
    const id = typeof shot.id === 'string' && /^[a-z\d_-]{1,64}$/i.test(shot.id) && !taken.has(shot.id) ? shot.id : shotId();
    taken.add(id);
    return {
      id, name: textField(shot.name, 100), size: Object.hasOwn(SIZES, shot.size) ? shot.size : 'MS',
      motion: Object.hasOwn(MOTIONS, shot.motion) ? shot.motion : 'Static',
      lens: LENSES.includes(shot.lens) ? shot.lens : '35mm',
      duration: normalizeDuration(shot.duration ?? 4), frame: safeFrame(shot.frame),
      action: textField(shot.action, 3200), dialogue: textField(shot.dialogue, 1200),
      light: textField(shot.light, 1200), vfx: textField(shot.vfx, 2400), sound: textField(shot.sound, 2400)
    };
  }

  function normalizeProject(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.shots)) throw new Error('Invalid project');
    const taken = new Set();
    return {
      title: textField(data.title, 100), aspect: Object.hasOwn(ASPECTS, data.aspect) ? data.aspect : '2.39:1',
      style: textField(data.style, 2400), shots: data.shots.map(shot => normalizeShot(shot, taken))
    };
  }

  function mode(location, activation, trial = false) {
    if (verifyLicenseHash(activation)) return 'licensed';
    const webQuery = new URLSearchParams(location.search).get('mode') === 'web';
    const pagesHost = /(?:^|\.)github\.io$/i.test(location.hostname);
    if (webQuery || pagesHost || trial) return 'free';
    if (location.protocol === 'file:') return 'offline';
    return 'free';
  }

  function verifyLicenseHash(hash) {
    return typeof hash === 'string' && window.ShotDeckLicenseHashes.includes(hash);
  }

  function matchLicense(input) {
    const key = input.trim().toUpperCase();
    if (!/^SD-(?:[0-9A-F]{8}-){2}[0-9A-F]{8}$/.test(key)) return '';
    const hash = sha256(key);
    return verifyLicenseHash(hash) ? hash : '';
  }

  function canAdd(edition, count, extra = 1) {
    return edition !== 'free' || count + extra <= FREE_LIMIT;
  }

  function timeline(shots) {
    let end = 0;
    return shots.map((shot, index) => {
      const start = end;
      end = Math.round((start + shot.duration) * 100) / 100;
      return { shot, index, start, end };
    });
  }

  function timecode(seconds, fps = 24) {
    const frames = Math.floor(Math.max(0, seconds) * fps + 0.00001);
    return [Math.floor(frames / fps / 3600), Math.floor(frames / fps / 60) % 60, Math.floor(frames / fps) % 60, frames % fps]
      .map(number => String(number).padStart(2, '0')).join(':');
  }

  function shotNumber(index) {
    return 'S' + String(index + 1).padStart(2, '0');
  }

  function line(label, value) {
    return value.trim() ? label + ': ' + value.trim() : '';
  }

  function compile(project, shot, model) {
    const size = SIZES[shot.size];
    const motion = MOTIONS[shot.motion];
    const framing = size + ' on a ' + shot.lens + ' lens, ' + motion + '.';
    const duration = shot.duration + ' seconds';
    const style = line('Visual direction', project.style);
    const light = line('Lighting', shot.light);
    const dialogue = line('Dialogue / voice-over', shot.dialogue);
    const sound = line('Sound design', shot.sound);
    const effects = line('Visual effects', shot.vfx);
    const action = shot.action.trim() || 'Establish the subject and hold a clear visual beat before the cut.';
    const beats = [effects, dialogue, sound];

    if (model === 'Midjourney') {
      const aspect = { '2.39:1': '239:100', '16:9': '16:9', '9:16': '9:16' }[project.aspect];
      return [action, size + ', ' + shot.lens + ', a still from a ' + motion + ' shot.', style, light, effects, '--ar ' + aspect].filter(Boolean).join('\n');
    }
    if (model === 'Runway Gen-4') {
      return [framing, action, style, light, ...beats, 'Editor settings: ' + project.aspect + ', ' + duration + '.'].filter(Boolean).join('\n');
    }
    if (model === 'Kling 可灵') {
      return ['One continuous ' + project.aspect + ' shot, ' + duration + '.', 'Camera: ' + framing, 'Subject and movement: ' + action, style, light, ...beats].filter(Boolean).join('\n');
    }
    if (model === 'Seedance') {
      return ['Single ' + duration + ' shot in ' + project.aspect + '.', 'Camera: ' + framing + ' Maintain subject continuity through the cut.', 'On-screen action: ' + action, style, light, ...beats].filter(Boolean).join('\n');
    }
    return ['Cinematic ' + duration + ' shot in ' + project.aspect + '.', framing, action, style, light, ...beats].filter(Boolean).join('\n');
  }

  function csvCell(value) {
    let text = String(value);
    if (/^\s*[=+@-]|^[\r\n\t]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  const SHA_CONSTANTS = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256(value) {
    const input = new TextEncoder().encode(value);
    const buffer = new Uint8Array(Math.ceil((input.length + 9) / 64) * 64);
    buffer.set(input);
    buffer[input.length] = 0x80;
    const data = new DataView(buffer.buffer);
    data.setUint32(buffer.length - 8, Math.floor(input.length / 0x20000000));
    data.setUint32(buffer.length - 4, (input.length * 8) >>> 0);

    const state = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const words = new Uint32Array(64);
    const rotate = (number, bits) => (number >>> bits) | (number << (32 - bits));
    for (let block = 0; block < buffer.length; block += 64) {
      for (let i = 0; i < 16; i++) words[i] = data.getUint32(block + i * 4);
      for (let i = 16; i < 64; i++) {
        const x = words[i - 15];
        const y = words[i - 2];
        words[i] = words[i - 16] + (rotate(x, 7) ^ rotate(x, 18) ^ (x >>> 3)) + words[i - 7] + (rotate(y, 17) ^ rotate(y, 19) ^ (y >>> 10));
      }
      let [a, b, c, d, e, f, g, h] = state;
      for (let i = 0; i < 64; i++) {
        const upper = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
        const lower = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
        const first = (h + upper + ((e & f) ^ (~e & g)) + SHA_CONSTANTS[i] + words[i]) >>> 0;
        const second = (lower + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        [a, b, c, d, e, f, g, h] = [(first + second) >>> 0, a, b, c, (d + first) >>> 0, e, f, g];
      }
      [a, b, c, d, e, f, g, h].forEach((number, i) => { state[i] += number; });
    }
    return Array.from(state, number => number.toString(16).padStart(8, '0')).join('');
  }

  window.ShotDeckCore = { ASPECTS, MODELS, SIZES, MOTIONS, LENSES, FREE_LIMIT, escapeHtml, safeJsonForScript, safeFrame, shotId, normalizeDuration, normalizeShot, normalizeProject, mode, matchLicense, canAdd, timeline, timecode, shotNumber, compile, csvCell, sha256 };
})();
