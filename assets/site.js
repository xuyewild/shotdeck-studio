(() => {
  'use strict';
  const ui = window.ShotDeckUI;
  let lang = ui.locale();
  let currentFeature = 'storyboard';
  const features = {
    storyboard: ['grid', 'Get the whole scene on the board.', '先把整段戏排出来。', 'Build frames, record lenses and dialogue, and move shots until the scene cuts. Switch between contact-sheet and production-list views.', '标注画幅、焦段和对白，调整镜头顺序，在分镜网格和拍摄列表之间切换。'],
    animatic: ['play', 'Screen the sequence at its real pace.', '按真实时长试映。', 'Play the board shot by shot with a running 24 fps timecode, camera motion previews, subtitles and sound cues.', '按镜头时长连续播放，查看 24 FPS 实时时间码、运镜预览、字幕与声音提示。'],
    prompt: ['prompt', 'Carry your camera choices into the prompt.', '把摄影决定带进提示词。', 'Compile lens, movement, lighting and action into model-specific prompts. Export the entire sequence as TXT, CSV or JSON.', '将焦段、运镜、光影与动作编译为模型提示词，整片导出 TXT、CSV 或 JSON。']
  };
  function render() {
    ui.applyLanguage(lang);
    const image = document.getElementById('feature-image');
    if (!image) return;
    const [icon, enTitle, zhTitle, enDesc, zhDesc] = features[currentFeature];
    document.querySelectorAll('[data-feature]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.feature === currentFeature)));
    image.src = 'assets/previews/' + currentFeature + '.webp';
    image.alt = lang === 'zh' ? zhTitle : enTitle;
    document.getElementById('feature-title').textContent = lang === 'zh' ? zhTitle : enTitle;
    document.getElementById('feature-description').textContent = lang === 'zh' ? zhDesc : enDesc;
    document.getElementById('feature-icon').innerHTML = ui.icon(icon);
    const link = document.getElementById('feature-link');
    const url = new URL(link.href);
    if (currentFeature === 'storyboard') url.searchParams.delete('panel');
    else url.searchParams.set('panel', currentFeature);
    link.href = url.href;
  }
  document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click', () => {
    lang = ui.toggleLanguage(lang);
    render();
  }));
  document.querySelectorAll('[data-feature]').forEach(button => button.addEventListener('click', () => {
    currentFeature = button.dataset.feature;
    render();
  }));
  ui.connectCheckout(() => lang);
  render();
})();
