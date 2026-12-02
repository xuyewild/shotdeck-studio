(() => {
  'use strict';

  const ui = window.ShotDeckUI;
  const core = window.ShotDeckCore;
  const presets = window.ShotDeckPresets;
  const { escapeHtml: e, shotNumber, timecode } = core;
  const $ = id => document.getElementById(id);
  const labels = {
    name: ['Shot name', '镜头名称'], size: ['Size', '景别'], motion: ['Move', '运镜'], lens: ['Lens', '焦段'], duration: ['Seconds', '秒数'],
    action: ['On-screen action', '画面动作'], dialogue: ['Dialogue / voice-over', '台词 / 画外音'],
    light: ['Lighting', '光影'], vfx: ['VFX', '视觉特效'], sound: ['Sound design', '声音设计'],
    untitled: ['Untitled shot', '未命名镜头'], untitledProject: ['Untitled sequence', '未命名工程'],
    close: ['Close', '关闭'], saved: ['Saved on device', '已保存到此设备'],
    saveProblem: ['Storage unavailable · Export a backup', '本地保存失败 · 请导出备份']
  };
  const aspectLabels = { '2.39:1': '宽银幕', '16:9': '横屏', '9:16': '竖屏短剧' };
  const moveLabels = { 'Push-in': '推进', Tracking: '跟拍', 'Whip-pan': '甩镜', Orbit: '环绕', Handheld: '手持', Static: '固定' };
  const sizeLabels = { ECU: '极特写', CU: '特写', MS: '中景', WS: '全景', Aerial: '航拍' };
  const texts = { name: 100, action: 3200, dialogue: 1200, light: 1200, vfx: 2400, sound: 2400 };
  const query = new URLSearchParams(location.search);
  const fileEdition = location.protocol === 'file:' && query.get('mode') !== 'web';
  let lang = ui.locale();
  const tr = (en, zh) => lang === 'zh' ? zh : en;
  const label = field => tr(...labels[field]);
  const licenseKey = fileEdition ? 'trial-license' : 'license';
  let trial = fileEdition && ui.read('trial') === 'yes';
  let activation = !fileEdition || trial ? ui.read(licenseKey) : null;
  let edition = core.mode(location, activation, trial);
  let projectKey;
  let project;
  let activeId;
  let dirty = false;
  let saved = true;
  let view = ui.read('view') === 'list' ? 'list' : 'grid';
  const storedModel = ui.read('model');
  let model = core.MODELS.includes(storedModel) ? storedModel : core.MODELS[0];
  let frameShotId;
  let confirmAction;
  let promptId;
  let advanced = false;

  function projectFromPreset(preset) {
    return core.normalizeProject(preset);
  }

  function openWorkspace() {
    projectKey = fileEdition ? (trial ? 'offline-trial-project' : 'offline-project') : 'web-project';
    project = projectFromPreset(presets[0]);
    dirty = false;
    const cached = ui.read(projectKey);
    if (cached) {
      try {
        const data = JSON.parse(cached);
        const restored = core.normalizeProject(data.project || data);
        if (core.canAdd(edition, 0, restored.shots.length)) {
          project = restored;
          dirty = Boolean(data.dirty);
        }
      } catch {
        ui.toast(tr('The local backup could not be opened. A sample is ready.', '本地备份无法打开，已准备示例工程。'));
      }
    }
    activeId = project.shots[0]?.id;
    saved = true;
  }

  function persist(markDirty = true) {
    dirty ||= markDirty;
    saved = ui.write(projectKey, core.safeJsonForScript({ project, dirty }));
    renderSaveState();
  }

  function renderSaveState() {
    $('save-state').dataset.problem = String(!saved);
    $('save-state').innerHTML = ui.icon(saved ? 'check' : 'download') + '<span>' + e(label(saved ? 'saved' : 'saveProblem')) + '</span>';
    if (!saved) ui.toast(label('saveProblem'));
  }

  function optionList(values, selected, transform = value => value) {
    return values.map(value => '<option value="' + e(value) + '"' + (selected === value ? ' selected' : '') + '>' + e(transform(value)) + '</option>').join('');
  }

  function image(shot) {
    const source = core.safeFrame(shot.frame);
    return source ? '<img src="' + e(source) + '" alt="">' : '<span class="empty-frame" aria-hidden="true">' + ui.icon('image') + '</span>';
  }

  function shotTitle(shot) {
    return shot.name.trim() || label('untitled');
  }

  function renderMeta() {
    const lines = core.timeline(project.shots);
    const total = lines.at(-1)?.end ?? 0;
    const count = edition === 'free'
      ? tr(project.shots.length + ' / ' + core.FREE_LIMIT + ' SHOTS', project.shots.length + ' / ' + core.FREE_LIMIT + ' 镜')
      : tr(project.shots.length + ' SHOTS', project.shots.length + ' 镜');
    $('project-meta').innerHTML = [count, timecode(total), project.aspect + ' ' + tr(core.ASPECTS[project.aspect], aspectLabels[project.aspect]), '24 FPS'].map(text => '<span>' + e(text) + '</span>').join('');
    $('timeline-time').textContent = 'TC ' + timecode(total);
    $('play').disabled = lines.length === 0;
    $('open-prompt').disabled = lines.length === 0;
    const name = edition === 'offline' ? tr('OFFLINE PRO', '离线 PRO') : edition === 'licensed' ? 'PRO' : tr('WEB FREE', '网页免费版');
    $('edition').innerHTML = '<span>' + e(name) + '</span>';
    $('edition').setAttribute('aria-label', edition === 'free' ? tr('Unlock Pro', '解锁 Pro') : tr('Manage Pro edition', '管理 Pro 版本'));
  }

  function renderBoard() {
    const board = $('shot-board');
    const activeTimeline = core.timeline(project.shots);
    board.dataset.aspect = project.aspect;
    board.classList.toggle('list-view', view === 'list');
    $('grid-view').setAttribute('aria-pressed', String(view === 'grid'));
    $('list-view').setAttribute('aria-pressed', String(view === 'list'));
    board.innerHTML = project.shots.length ? project.shots.map((shot, i) => {
      const size = tr(shot.size, sizeLabels[shot.size]);
      const move = tr(shot.motion, moveLabels[shot.motion]);
      return '<button class="shot-card" type="button" data-shot-id="' + e(shot.id) + '" aria-pressed="' + (shot.id === activeId) + '" aria-label="' + e(shotNumber(i) + ' ' + shotTitle(shot)) + '">' +
        '<span class="shot-media">' + image(shot) + '<span class="shot-number">' + shotNumber(i) + '</span><span class="shot-duration">' + shot.duration + 's</span></span>' +
        '<span class="shot-card-data"><span class="shot-name">' + e(shotTitle(shot)) + '</span>' +
        '<span class="shot-spec"><strong>' + e(size) + '</strong><i>/</i>' + e(shot.lens) + '<i>/</i>' + e(move) + '</span></span>' +
        '<span class="shot-dialogue">' + e(shot.dialogue || shot.action) + '</span></button>';
    }).join('') : '<p class="board-empty">' + e(tr('Add a shot or load a director’s preset to start the sequence.', '添加镜头或载入导演预设，开始排分镜。')) + '</p>';
    $('timeline-track').innerHTML = activeTimeline.map(({ shot, index, start }) =>
      '<button class="timeline-segment" style="--weight:' + shot.duration + '" type="button" data-shot-id="' + e(shot.id) + '" aria-pressed="' + (shot.id === activeId) + '" title="' + e(shotNumber(index) + ' · ' + shotTitle(shot) + ' · ' + timecode(start)) + '">' + shotNumber(index) + '</button>'
    ).join('');
    renderMeta();
  }

  function field(name, control) {
    return '<label class="field"><span>' + e(label(name)) + '</span>' + control + '</label>';
  }

  function textInput(shot, name) {
    return field(name, '<input data-field name="' + name + '" maxlength="' + texts[name] + '" value="' + e(shot[name]) + '">');
  }

  function area(shot, name, rows) {
    return field(name, '<textarea data-field name="' + name + '" maxlength="' + texts[name] + '" rows="' + rows + '">\n' + e(shot[name]) + '</textarea>');
  }

  function choose(shot, name, values, transform) {
    return field(name, '<select data-field name="' + name + '">' + optionList(values, shot[name], transform) + '</select>');
  }

  function inspectorButton(action, icon, title, disabled = false, modifier = '') {
    return '<button class="button icon-button ' + modifier + '" type="button" data-edit="' + action + '" aria-label="' + e(title) + '" title="' + e(title) + '"' + (disabled ? ' disabled' : '') + '>' + ui.icon(icon) + '</button>';
  }

  function renderInspector() {
    const index = project.shots.findIndex(shot => shot.id === activeId);
    const shot = project.shots[index];
    $('inspector-index').textContent = shot ? shotNumber(index) + ' / ' + String(project.shots.length).padStart(2, '0') : '—';
    if (!shot) {
      $('inspector-body').innerHTML = '<p>' + e(tr('Select a shot to see its camera and scene notes.', '选中镜头以查看摄影参数和场景笔记。')) + '</p>';
      return;
    }
    $('inspector-body').innerHTML = textInput(shot, 'name') + '<div class="inspector-camera">' +
      choose(shot, 'size', Object.keys(core.SIZES), value => tr(value, sizeLabels[value])) +
      choose(shot, 'motion', Object.keys(core.MOTIONS), value => tr(value, moveLabels[value])) +
      choose(shot, 'lens', core.LENSES) +
      field('duration', '<input data-field name="duration" type="number" inputmode="decimal" min=".25" max="120" step=".01" value="' + shot.duration + '">') +
      '</div><div class="inspector-text">' + area(shot, 'action', 4) + area(shot, 'dialogue', 2) + '</div>' +
      '<details class="inspector-options"' + (advanced ? ' open' : '') + '><summary><span>' + ui.icon('sound') + '</span><span>' + e(tr('Lighting, VFX & sound', '光影、特效与声音')) + '</span><span>' + ui.icon('chevron') + '</span></summary><div class="inspector-text">' +
      area(shot, 'light', 2) + area(shot, 'vfx', 2) + area(shot, 'sound', 2) + '</div></details>' +
      '<div class="inspector-footer"><div class="frame-actions"><button class="button" type="button" data-edit="frame">' + ui.icon('upload') + e(shot.frame ? tr('Replace frame', '替换参考帧') : tr('Upload frame', '上传参考帧')) + '</button>' +
      (shot.frame ? '<button type="button" class="frame-clear" data-edit="clear" aria-label="' + e(tr('Clear frame', '移除参考帧')) + '" title="' + e(tr('Clear frame', '移除参考帧')) + '">' + ui.icon('close') + '</button>' : '') +
      '</div><div>' + inspectorButton('up', 'up', tr('Move shot up', '向上移动镜头'), index === 0) +
      inspectorButton('down', 'down', tr('Move shot down', '向下移动镜头'), index === project.shots.length - 1) +
      inspectorButton('duplicate', 'copy', tr('Duplicate shot', '复制镜头')) +
      inspectorButton('delete', 'trash', tr('Delete shot', '删除镜头'), false, 'danger') + '</div></div>';
  }

  function renderLanguage() {
    ui.applyLanguage(lang);
    const accessible = {
      'grid-view': ['Grid view', '网格视图'], 'list-view': ['List view', '列表视图'],
      'play-toggle': ['Play or pause', '播放或暂停'], 'prev-shot': ['Previous shot', '上一镜'], 'next-shot': ['Next shot', '下一镜'],
      forward: ['Skip forward five seconds', '快进五秒'], seek: ['Seek playback', '跳转播放进度'],
      aspect: ['Aspect ratio', '画幅比例'], preset: ['Load preset', '载入预设']
    };
    Object.entries(accessible).forEach(([id, text]) => $(id).setAttribute('aria-label', tr(...text)));
    document.querySelectorAll('[data-close].icon-button').forEach(button => button.setAttribute('aria-label', label('close')));
    $('project-title').placeholder = label('untitledProject');
    $('project-style').placeholder = tr('Describe the grade, texture and continuity for the full sequence.', '填写整片的调色、质感和连续性要求。');
    $('preset').innerHTML = '<option value="" selected disabled>' + e(tr('Load a preset', '载入导演预设')) + '</option>' +
      presets.map(preset => '<option value="' + e(preset.id) + '">' + e(preset.aspect + ' · ' + tr(preset.label, preset.zhLabel)) + '</option>').join('') +
      '<option value="blank">' + e(tr('Blank sequence', '空白工程')) + '</option>';
    $('aspect').innerHTML = optionList(Object.keys(core.ASPECTS), project.aspect, value => value + ' ' + tr(core.ASPECTS[value], aspectLabels[value]));
    $('model-select').innerHTML = optionList(core.MODELS, model);
    renderSaveState();
    renderBoard();
    renderInspector();
  }

  function renderProject() {
    $('project-title').value = project.title;
    $('project-style').value = project.style;
    $('aspect').value = project.aspect;
    renderBoard();
    renderInspector();
  }

  function selectShot(id, focusOrigin) {
    if (id === activeId) return;
    activeId = id;
    renderBoard();
    renderInspector();
    if (focusOrigin) {
      focusOrigin.querySelectorAll('[data-shot-id]').forEach(button => {
        if (button.dataset.shotId === id) button.focus({ preventScroll: true });
      });
    }
  }

  function setProject(nextProject) {
    project = nextProject;
    activeId = project.shots[0]?.id;
    advanced = false;
    persist(false);
    renderProject();
  }

  function confirm(title, message, accept) {
    confirmAction = accept;
    $('confirm-title').textContent = title;
    $('confirm-message').textContent = message;
    $('confirm-dialog').showModal();
  }

  function replaceProject(nextProject, preserveDirty = false) {
    const apply = () => {
      dirty = preserveDirty;
      setProject(nextProject);
    };
    if (dirty) {
      confirm(tr('Replace the open sequence?', '替换当前工程？'),
        tr('This replaces the local working copy. Export its JSON first if you want to keep it.', '此操作将替换本地工作副本。如需保留，请先导出 JSON。'), apply);
    } else apply();
  }

  function addShot(duplicate = false) {
    if (!core.canAdd(edition, project.shots.length)) {
      openPro(true);
      return;
    }
    const index = project.shots.findIndex(shot => shot.id === activeId);
    const source = duplicate && project.shots[index] ? project.shots[index] : {};
    const next = core.normalizeShot({ ...source, id: core.shotId() }, new Set(project.shots.map(shot => shot.id)));
    if (duplicate && source.name) next.name = (source.name + tr(' copy', ' 副本')).slice(0, 100);
    project.shots.splice(duplicate ? index + 1 : project.shots.length, 0, next);
    activeId = next.id;
    persist();
    renderBoard();
    renderInspector();
    $('inspector-body').querySelector('[name="name"]').focus({ preventScroll: true });
  }

  function moveShot(index, amount) {
    const target = index + amount;
    if (!project.shots[target]) return;
    const [shot] = project.shots.splice(index, 1);
    project.shots.splice(target, 0, shot);
    persist();
    renderBoard();
    renderInspector();
    const button = $('inspector-body').querySelector('[data-edit="' + (amount < 0 ? 'up' : 'down') + '"]:not(:disabled)');
    button?.focus({ preventScroll: true });
  }

  function editShot(event) {
    const button = event.target.closest('[data-edit]');
    if (!button) return;
    const index = project.shots.findIndex(shot => shot.id === activeId);
    const shot = project.shots[index];
    if (!shot) return;
    switch (button.dataset.edit) {
      case 'up': moveShot(index, -1); break;
      case 'down': moveShot(index, 1); break;
      case 'duplicate': addShot(true); break;
      case 'delete':
        confirm(tr('Delete ' + shotNumber(index) + '?', '删除 ' + shotNumber(index) + '？'),
          tr('This removes the shot and its reference frame from the working copy.', '此操作会从当前工程移除此镜头和参考帧。'), () => {
            project.shots.splice(index, 1);
            activeId = project.shots[Math.min(index, project.shots.length - 1)]?.id;
            persist();
            renderBoard();
            renderInspector();
          });
        break;
      case 'frame': frameShotId = shot.id; $('frame-file').click(); break;
      case 'clear': shot.frame = ''; persist(); renderBoard(); renderInspector(); break;
    }
  }

  function editField(event) {
    const control = event.target.closest('[data-field]');
    const shot = project.shots.find(item => item.id === activeId);
    if (!control || !shot) return;
    if (control.name === 'duration') {
      if (event.type !== 'change') return;
      shot.duration = control.value === '' ? shot.duration : core.normalizeDuration(control.value);
      control.value = shot.duration;
    } else {
      if (event.type !== 'input') return;
      shot[control.name] = control.value;
    }
    persist();
    const affectsCamera = ['name', 'size', 'motion', 'lens', 'duration'].includes(control.name);
    const affectsListNotes = view === 'list' && ['action', 'dialogue'].includes(control.name);
    if (affectsCamera || affectsListNotes) renderBoard();
  }

  async function compressFrame(file) {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(file.type) || file.size > 25 * 1024 * 1024) throw new Error('Unsupported image');
    const url = URL.createObjectURL(file);
    try {
      const source = new Image();
      source.src = url;
      await source.decode();
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      for (const [edge, quality] of [[1280, .79], [1050, .68], [760, .58], [540, .5]]) {
        const factor = Math.min(1, edge / Math.max(source.naturalWidth, source.naturalHeight));
        canvas.width = Math.max(1, Math.round(source.naturalWidth * factor));
        canvas.height = Math.max(1, Math.round(source.naturalHeight * factor));
        context.fillStyle = '#101317';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(source, 0, 0, canvas.width, canvas.height);
        const output = core.safeFrame(canvas.toDataURL('image/jpeg', quality));
        if (output && output.length <= 290000) return output;
      }
      throw new Error('Image compression failed');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function importFrame(event) {
    const [file] = event.target.files;
    event.target.value = '';
    const editingProject = project;
    const editingShot = project.shots.find(shot => shot.id === frameShotId);
    if (!file || !editingShot) return;
    try {
      const frame = await compressFrame(file);
      if (editingProject !== project || !project.shots.includes(editingShot)) return;
      editingShot.frame = frame;
      persist();
      renderBoard();
      renderInspector();
    } catch {
      ui.toast(tr('Choose a readable JPEG, PNG, WebP, GIF or AVIF under 25 MB.', '请选择 25 MB 以内可读取的 JPEG、PNG、WebP、GIF 或 AVIF 图片。'));
    }
  }

  function download(suffix, contents, mime) {
    const blob = new Blob([contents], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const name = project.title.trim().replace(/[^\p{L}\p{N}._ -]+/gu, '-').replace(/^[. -]+|[. -]+$/g, '').slice(0, 80) || 'shotdeck';
    link.href = url;
    link.download = name + suffix;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function importProject(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
      const source = data.project || data;
      if (!Array.isArray(source.shots)) throw new Error('Invalid project');
      if (!core.canAdd(edition, 0, source.shots.length)) {
        openPro(true);
        return;
      }
      replaceProject(core.normalizeProject(source), true);
    } catch {
      ui.toast(tr('This file is not a readable ShotDeck project JSON.', '无法读取此文件。请选择 ShotDeck 工程 JSON。'));
    }
  }

  function preparePrint() {
    const duration = core.timeline(project.shots).at(-1)?.end ?? 0;
    $('print-sheet').dataset.aspect = project.aspect;
    const text = (name, value) => value ? '<p><b>' + e(label(name)) + '</b> — ' + e(value) + '</p>' : '';
    $('print-sheet').innerHTML = '<header><p>SHOTDECK STUDIO / ' + e(tr('PRODUCTION SHOT SHEET', '分镜通告单')) + '</p><h1>' +
      e(project.title || label('untitledProject')) + '</h1><p class="print-spec">' +
      e(tr(project.shots.length + ' SHOTS', project.shots.length + ' 镜') + ' · ' + duration + 's · TC ' + timecode(duration) + ' · ' + project.aspect + ' · 24 FPS') +
      '</p>' + (project.style ? '<p>' + e(project.style) + '</p>' : '') + '</header>' + project.shots.map((shot, index) =>
        '<article class="print-shot"><div class="shot-media">' + image(shot) + '</div><div><h2>' + shotNumber(index) + ' — ' + e(shotTitle(shot)) +
        '</h2><p class="print-spec">' + e([shot.size, shot.motion, shot.lens, shot.duration + 's'].join(' / ')) + '</p>' +
        ['action', 'dialogue', 'light', 'vfx', 'sound'].map(fieldName => text(fieldName, shot[fieldName])).join('') + '</div></article>'
      ).join('');
  }

  async function printSheet() {
    preparePrint();
    await Promise.allSettled(Array.from($('print-sheet').querySelectorAll('img'), img => img.decode()));
    window.print();
  }

  function renderPrompt() {
    const shot = project.shots.find(shot => shot.id === promptId) || project.shots[0];
    if (!shot) return;
    const number = shotNumber(project.shots.indexOf(shot));
    $('prompt-shots').innerHTML = project.shots.map((item, index) => '<button type="button" class="prompt-shot" data-prompt-shot="' +
      e(item.id) + '" aria-pressed="' + (item.id === shot.id) + '"><span class="mono">' + shotNumber(index) + '</span><span class="prompt-shot-name">' + e(shotTitle(item)) + '</span></button>').join('');
    $('prompt-identity').innerHTML = e(number + ' / ' + shotTitle(shot)) + '<small>' + e([shot.size, shot.lens, project.aspect, shot.duration + 's'].join('  /  ')) + '</small>';
    $('prompt-output').textContent = core.compile(project, shot, model);
  }

  function openPrompt() {
    if (!project.shots.length) return;
    promptId = activeId;
    renderPrompt();
    $('prompt-dialog').showModal();
  }

  function exportPrompts(format) {
    const rows = project.shots.map((shot, index) => ({
      shot: shotNumber(index), title: shotTitle(shot), aspect: project.aspect, model, seconds: shot.duration, prompt: core.compile(project, shot, model)
    }));
    if (format === 'json') download('.prompts.json', core.safeJsonForScript({ title: project.title, model, shots: rows }), 'application/json');
    if (format === 'txt') download('.prompts.txt', (project.title || label('untitledProject')) + ' / ' + model + '\n\n' +
      rows.map(row => row.shot + ' / ' + row.title + '\n' + row.prompt).join('\n\n' + '─'.repeat(40) + '\n\n'), 'text/plain;charset=utf-8');
    if (format === 'csv') download('.prompts.csv', '\uFEFF' + [Object.keys(rows[0] || {}), ...rows.map(Object.values)]
      .map(row => row.map(core.csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  }

  async function copyPrompt() {
    const text = $('prompt-output').textContent;
    const dialog = $('prompt-dialog');
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
    } catch {
      const temporary = document.createElement('textarea');
      temporary.value = text;
      dialog.append(temporary);
      temporary.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Select original below. */ }
      temporary.remove();
      if (!copied) {
        const range = document.createRange();
        range.selectNodeContents($('prompt-output'));
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        $('copy-prompt').lastElementChild.textContent = tr('Press Ctrl/Cmd+C', '请按 Ctrl/Cmd+C');
        setTimeout(() => ui.applyLanguage(lang), 1500);
        return;
      }
    }
    setButtonTextTemporarily($('copy-prompt'), tr('Copied', '已复制'), tr('Copy prompt', '复制提示词'));
  }

  function setButtonTextTemporarily(button, message, reset) {
    button.lastElementChild.textContent = message;
    clearTimeout(setButtonTextTemporarily.timer);
    setButtonTextTemporarily.timer = setTimeout(() => { button.lastElementChild.textContent = reset; }, 1400);
  }

  function openPro(limit = false) {
    const isFree = edition === 'free';
    $('pro-status').textContent = isFree
      ? limit ? tr('Free Web supports up to six shots. Unlock Pro to continue this sequence.', '网页免费版最多支持 6 镜。解锁 Pro 后可继续扩展当前工程。')
        : tr('Upgrade for unlimited shot counts and screenings without the ShotDeck mark.', '解锁不限镜头数量与无标识放映。')
      : tr('Your Pro workspace is active.', '当前工作台已启用 Pro。');
    $('license-form').hidden = !isFree;
    $('license-feedback').textContent = '';
    $('license-key').value = '';
    $('switch-edition').hidden = isFree && !trial;
    $('switch-edition').textContent = trial ? tr('Return to Offline Pro', '返回离线 Pro') :
      edition === 'offline' ? tr('Preview the Free edition', '体验网页免费版') :
      tr('Reset local activation', '重置本地授权');
    $('pro-dialog').showModal();
  }

  function activate(event) {
    event.preventDefault();
    const hash = core.matchLicense($('license-key').value);
    if (!hash) {
      $('license-feedback').textContent = tr('That code did not match. Check the characters and try again.', '授权码不匹配，请检查字符后重试。');
      return;
    }
    if (!ui.write(licenseKey, hash)) {
      $('license-feedback').textContent = tr('This browser blocked local storage. Enable it to keep activation.', '浏览器禁用了本地存储。启用后才可保存激活状态。');
      return;
    }
    activation = hash;
    edition = core.mode(location, activation, trial);
    $('license-key').value = '';
    $('pro-dialog').close();
    renderMeta();
    ui.toast(tr('Pro activated on this device.', '此设备上的 Pro 已激活。'));
  }

  function switchEdition() {
    if (!fileEdition && project.shots.length > core.FREE_LIMIT) {
      $('license-feedback').textContent = tr('Export a backup, then reduce this sequence to six shots before resetting.', '请先导出备份，再将当前工程缩减至 6 镜后重置。');
      return;
    }
    if (fileEdition) {
      const nextTrial = !trial;
      if (!ui.write('trial', nextTrial ? 'yes' : null)) {
        $('license-feedback').textContent = label('saveProblem');
        return;
      }
      trial = nextTrial;
      activation = trial ? ui.read(licenseKey) : null;
      edition = core.mode(location, activation, trial);
      openWorkspace();
      renderProject();
    } else {
      if (!ui.write(licenseKey, null)) {
        $('license-feedback').textContent = label('saveProblem');
        return;
      }
      activation = null;
      edition = core.mode(location, activation, trial);
    }
    $('pro-dialog').close();
    renderMeta();
  }

  let player;
  let playerRequest = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function cameraTransform(motion, phase) {
    if (reducedMotion.matches) return 'none';
    const smooth = phase * phase * (3 - 2 * phase);
    const breath = Math.sin(phase * Math.PI) * .006;
    switch (motion) {
      case 'Push-in': return 'scale(' + (1 + smooth * .065) + ')';
      case 'Tracking': return 'scale(1.055) translateX(' + ((smooth - .5) * 4) + '%)';
      case 'Orbit': return 'scale(1.07) rotate(' + ((smooth - .5) * 2) + 'deg) translateX(' + ((.5 - smooth) * 2) + '%)';
      case 'Handheld': return 'scale(1.025) translate(' + (Math.sin(phase * 19) * .42) + '%,' + (Math.sin(phase * 11) * .35) + '%)';
      case 'Whip-pan': return 'scale(1.1) translateX(' + ((smooth - .5) * 7) + '%)';
      default: return 'scale(' + (1 + breath) + ')';
    }
  }

  function paintPlayer() {
    const row = player.rows.find(item => player.time < item.end) || player.rows.at(-1);
    const shot = row.shot;
    if (player.index !== row.index) {
      player.index = row.index;
      $('projection-media').innerHTML = image(shot);
      $('player-shot').textContent = shotNumber(row.index) + ' / ' + shotTitle(shot);
      $('player-caption').hidden = !shot.dialogue.trim();
      $('player-caption').textContent = shot.dialogue;
      $('player-sound').innerHTML = shot.sound ? '<span class="sound-badge">' + ui.icon('sound') + e(tr('SOUND CUE', '声音提示')) + '</span>' + e(shot.sound) : '';
    }
    const phase = Math.max(0, Math.min(1, (player.time - row.start) / shot.duration));
    $('projection-media').style.setProperty('--camera', cameraTransform(shot.motion, phase));
    const tc = timecode(player.time);
    if ($('player-tc').textContent !== 'TC ' + tc) {
      $('player-tc').textContent = 'TC ' + tc;
      $('player-progress').textContent = shotNumber(row.index) + ' / ' + String(player.rows.length).padStart(2, '0') + '  ·  ' + tc + ' / ' + timecode(player.total);
    }
    $('seek').value = Math.round(player.time / player.total * 1000);
    $('seek').style.setProperty('--progress', player.time / player.total * 100 + '%');
    $('seek').setAttribute('aria-valuetext', tc);
  }

  function playbackIcon() {
    $('play-toggle').innerHTML = ui.icon(player.playing ? 'pause' : 'play');
    $('play-toggle').setAttribute('aria-label', player.playing ? tr('Pause', '暂停') : tr('Play', '播放'));
  }

  function frameTick(now) {
    if (!player?.playing) return;
    player.time = Math.min(player.total, (now - player.anchor) / 1000);
    paintPlayer();
    if (player.time >= player.total) {
      player.playing = false;
      playbackIcon();
      return;
    }
    playerRequest = requestAnimationFrame(frameTick);
  }

  function setPlayback(playing) {
    cancelAnimationFrame(playerRequest);
    player.playing = playing;
    if (playing) {
      if (player.time >= player.total) player.time = 0;
      player.anchor = performance.now() - player.time * 1000;
      playerRequest = requestAnimationFrame(frameTick);
    }
    playbackIcon();
  }

  function seekTo(seconds) {
    player.time = Math.min(player.total, Math.max(0, seconds));
    player.anchor = performance.now() - player.time * 1000;
    paintPlayer();
  }

  function openPlayer() {
    const rows = core.timeline(project.shots);
    if (!rows.length) return;
    player = { rows, total: rows.at(-1).end, time: 0, index: -1, playing: false };
    $('player-frame').dataset.aspect = project.aspect;
    $('player-project').textContent = (project.title || label('untitledProject')) + ' · ' + project.aspect + ' · 24 FPS';
    $('player-watermark').hidden = edition !== 'free';
    $('player-tc').textContent = '';
    paintPlayer();
    $('player-dialog').showModal();
    setPlayback(true);
  }

  function clickBoard(event) {
    const button = event.target.closest('[data-shot-id]');
    if (button) selectShot(button.dataset.shotId, event.currentTarget);
  }

  openWorkspace();
  renderLanguage();
  renderProject();
  ui.connectCheckout(() => lang);

  document.querySelector('[data-language]').addEventListener('click', () => {
    lang = ui.toggleLanguage(lang);
    renderLanguage();
  });
  $('project-title').addEventListener('input', event => { project.title = event.target.value; persist(); });
  $('project-title').addEventListener('keydown', event => { if (event.key === 'Enter') event.target.blur(); });
  $('project-style').addEventListener('input', event => { project.style = event.target.value; persist(); });
  $('preset').addEventListener('change', event => {
    const selected = event.target.value;
    event.target.value = '';
    if (selected === 'blank') replaceProject(core.normalizeProject({ title: label('untitledProject'), aspect: project.aspect, shots: [] }));
    else {
      const preset = presets.find(item => item.id === selected);
      if (preset) replaceProject(projectFromPreset(preset));
    }
  });
  $('aspect').addEventListener('change', event => { project.aspect = event.target.value; persist(); renderBoard(); });
  ['grid', 'list'].forEach(next => $(next + '-view').addEventListener('click', () => {
    view = next;
    ui.write('view', view);
    renderBoard();
  }));
  $('shot-board').addEventListener('click', clickBoard);
  $('timeline-track').addEventListener('click', clickBoard);
  $('add-shot').addEventListener('click', () => addShot());
  $('inspector-body').addEventListener('click', editShot);
  $('inspector-body').addEventListener('input', editField);
  $('inspector-body').addEventListener('change', editField);
  $('inspector-body').addEventListener('toggle', event => {
    if (event.target.classList.contains('inspector-options') && event.target.isConnected) advanced = event.target.open;
  }, true);
  $('frame-file').addEventListener('change', importFrame);
  $('project-import').addEventListener('click', () => { $('project-menu').open = false; $('project-file').click(); });
  $('project-file').addEventListener('change', importProject);
  $('project-export').addEventListener('click', () => {
    $('project-menu').open = false;
    download('.shotdeck.json', core.safeJsonForScript({ format: 'shotdeck-studio', version: 1, project }), 'application/json');
  });
  $('print').addEventListener('click', () => { $('project-menu').open = false; printSheet(); });
  window.addEventListener('beforeprint', preparePrint);
  document.addEventListener('click', event => {
    if (!event.target.closest('#project-menu')) $('project-menu').open = false;
  });
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => $(button.dataset.close).close()));
  $('confirm-accept').addEventListener('click', () => { $('confirm-dialog').close(); confirmAction?.(); });
  $('confirm-dialog').addEventListener('close', () => { confirmAction = undefined; });
  $('open-prompt').addEventListener('click', openPrompt);
  $('copy-prompt').addEventListener('click', copyPrompt);
  $('prompt-shots').addEventListener('click', event => {
    const button = event.target.closest('[data-prompt-shot]');
    if (!button) return;
    promptId = button.dataset.promptShot;
    renderPrompt();
    $('prompt-shots').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });
  $('model-select').addEventListener('change', event => { model = event.target.value; ui.write('model', model); renderPrompt(); });
  document.querySelectorAll('[data-format]').forEach(button => button.addEventListener('click', () => exportPrompts(button.dataset.format)));
  $('edition').addEventListener('click', () => openPro());
  $('license-form').addEventListener('submit', activate);
  $('switch-edition').addEventListener('click', switchEdition);
  $('play').addEventListener('click', openPlayer);
  $('play-toggle').addEventListener('click', () => setPlayback(!player.playing));
  $('forward').addEventListener('click', () => seekTo(player.time + 5));
  $('prev-shot').addEventListener('click', () => seekTo(player.rows[Math.max(0, player.index - 1)].start));
  $('next-shot').addEventListener('click', () => seekTo(player.rows[Math.min(player.rows.length - 1, player.index + 1)].start));
  $('seek').addEventListener('input', event => seekTo(Number(event.target.value) / 1000 * player.total));
  $('player-dialog').addEventListener('close', () => {
    cancelAnimationFrame(playerRequest);
    player = undefined;
  });
  $('player-dialog').addEventListener('keydown', event => {
    if (event.code === 'Space' && !event.target.closest('button, input')) {
      event.preventDefault();
      setPlayback(!player.playing);
    }
  });
  if (query.get('panel') === 'animatic') openPlayer();
  if (query.get('panel') === 'prompt') openPrompt();
})();
