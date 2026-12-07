(() => {
  'use strict';

  const cases = window.V5_LIBRARY.cases;
  const byCase = new Map(cases.map(entry => [entry.id, entry]));
  const get = id => document.getElementById(id);
  const query = get('gameplay-query');
  const type = get('gameplay-type');
  const platform = get('gameplay-platform');
  const stage = get('gameplay-stage');
  const zoom = get('gameplay-zoom');
  const zoomImage = zoom.querySelector('img');
  const zoomText = zoom.querySelector('p');
  const encode = encodeURIComponent;
  const clean = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  let lastCase = '';
  let listScroll = 0;
  let initialized = false;

  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => (
      {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]
    ));
  }

  const caseHash = id => '#gameplay/' + encode(id);
  const articleHash = (id, position) => '#knowledge/' + encode(id) + (position == null ? '' : '/' + position);

  function populate(control, label, values) {
    control.replaceChildren(new Option(label, ''), ...[...new Set(values)].map(value => new Option(value, value)));
  }

  function external(label, url) {
    return '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + escape(label) + '</a>';
  }

  function figure(entry, index = 0) {
    const image = entry.images[index];
    if (!image) return '<span class="gameplay-no-image">截图待补</span>';
    return '<button type="button" class="gameplay-picture" data-case-image="' + escape(entry.id) +
      '" data-frame="' + index + '" aria-label="查看截图 ' + escape(entry.title) + '">' +
      '<img src="' + escape(image.src) + '" alt="" loading="lazy" decoding="async"></button>';
  }

  function marketText(entry) {
    const market = entry.market;
    if (market) return market.metric + ' ' + market.label;
    return entry.stage === '团队策划' ? '商业数据不适用' : '规模数据待补';
  }

  function row(entry) {
    const platformLabel = entry.platforms.join('、') || '平台待核';
    const platformLink = entry.entries[0];
    return '<tr><td data-label="截图">' + figure(entry) + '</td>' +
      '<td data-label="案例"><a id="case-' + escape(entry.id) + '" class="gameplay-case-name" href="' +
      caseHash(entry.id) + '">' + escape(entry.title) + '</a><span class="gameplay-meta">' +
      escape(entry.type) + '</span></td>' +
      '<td data-label="玩法与亮点"><p>' + escape(entry.gameplay) + '</p><small>' + escape(entry.highlight) + '</small></td>' +
      '<td data-label="平台与规模"><p>' + escape(platformLabel) + '</p>' +
      (platformLink ? '<p class="gameplay-inline-link">' + external(platformLink.label, platformLink.url) + '</p>' : '') +
      '<p class="gameplay-market">' + escape(marketText(entry)) + '</p>' +
      (entry.market ? '<small>' + escape([entry.market.scope, entry.market.date].filter(Boolean).join('，')) + '</small>' : '') + '</td>' +
      '<td data-label="世界模型结合点"><span class="gameplay-stage">' + escape(entry.stage) + '</span>' +
      '<p>' + escape(entry.model) + '</p></td></tr>';
  }

  function renderList() {
    const terms = query.value.normalize('NFKC').split(/\s+/).map(clean).filter(Boolean);
    const matches = cases.filter(entry => {
      const searchText = clean([entry.title, ...(entry.aliases || []), entry.type, entry.gameplay, entry.highlight,
        entry.model, entry.stage, ...entry.platforms].join(' '));
      return terms.every(term => searchText.includes(term)) && (!type.value || entry.type === type.value) &&
        (!platform.value || entry.platforms.includes(platform.value)) && (!stage.value || entry.stage === stage.value);
    }).sort((a,b) => b.updated.localeCompare(a.updated));
    get('gameplay-count').textContent = matches.length === cases.length
      ? '共 ' + cases.length + ' 项' : '匹配 ' + matches.length + ' 项，共 ' + cases.length + ' 项';
    get('gameplay-rows').innerHTML = matches.map(row).join('');
    get('gameplay-empty').hidden = Boolean(matches.length);
    get('gameplay-clear').hidden = !(query.value || type.value || platform.value || stage.value);
  }

  function marketDetail(entry) {
    const value = entry.market;
    if (!value) return '<p>' + escape(marketText(entry)) + '</p>';
    const scope = [value.scope, value.date && '披露日 ' + value.date, '核对日 ' + value.checked].filter(Boolean);
    return '<p><strong>' + escape(marketText(entry)) + '</strong><span class="gameplay-data-scope">' +
      escape(scope.join('，')) + '</span> ' + external('查看数据来源', value.url) + '</p>';
  }

  function renderDetail(entry) {
    const origin = entry.source;
    const review = entry.review
      ? '<a href="' + articleHash(entry.review) + '">关联测评 · Odyssey-3 体验</a>' : '';
    const verifiedLinks = entry.entries.length ? '<ul>' + entry.entries.map(link =>
      '<li>' + escape(link.platform) + '　' + external(link.label, link.url) + '</li>').join('') + '</ul>'
      : '<p>' + (entry.platforms.length ? escape(entry.platforms.join('、')) + '，体验入口待核对。' : '平台与体验入口待核对。') + '</p>';
    const images = entry.images.length ? '<div class="gameplay-gallery">' + entry.images.map((image, index) =>
      '<figure>' + figure(entry, index) + '<figcaption><a href="' + articleHash(origin.document, image.position) +
      '">查看原文配图</a></figcaption></figure>').join('') + '</div>' : '';
    return '<a class="gameplay-back" href="#gameplay">← 返回案例表</a>' +
      '<header class="gameplay-detail-head"><span class="gameplay-meta">' + escape(entry.type) +
      '　<time datetime="' + entry.updated + '">' + entry.updated + ' 收录</time></span>' +
      '<h2 id="gameplay-detail-title" tabindex="-1">' + escape(entry.title) + '</h2>' +
      '<p>' + escape(entry.gameplay) + '</p></header>' +
      '<div class="gameplay-detail-columns"><section><h3>玩法亮点</h3><p>' + escape(entry.highlight) +
      '</p><h3>世界模型结合点</h3><p><span class="gameplay-stage">' + escape(entry.stage) +
      '</span></p><p>' + escape(entry.model) + '</p></section><aside><h3>平台与体验</h3>' +
      verifiedLinks + '<h3>规模数据</h3>' + marketDetail(entry) + '</aside></div>' +
      ((entry.capture || images) ? '<section class="gameplay-evidence"><h3>玩法截图</h3>' + images +
      (entry.capture ? '<p>建议核对画面：' + escape(entry.capture) + '</p>' : '') + '</section>'
      : '<section class="gameplay-evidence"><h3>玩法截图</h3><p>截图待补</p></section>') +
      '<section class="gameplay-evidence"><h3>资料与核对</h3><div class="gameplay-source-links">' +
      '<a href="' + articleHash(origin.document, origin.position) + '">打开调研原文 · ' + escape(origin.title) + '</a>' +
      review + '</div>' +
      (entry.pending.length ? '<ul>' + entry.pending.map(item => '<li>' + escape(item) + '</li>').join('') + '</ul>' : '') +
      '</section>';
  }

  function route(hash) {
    const entry = byCase.get(hash.split('/')[1]);
    const view = get('gameplay-list-view');
    const detail = get('gameplay-detail');
    if (entry) {
      if (!view.hidden) listScroll = window.scrollY;
      lastCase = entry.id;
      view.hidden = true;
      detail.hidden = false;
      detail.innerHTML = renderDetail(entry);
      window.scrollTo({top:0, behavior:'instant'});
      get('gameplay-detail-title').focus({preventScroll:true});
      return;
    }
    if (hash !== '#gameplay') history.replaceState({workspace:'gameplay'}, '', '#gameplay');
    const fromDetail = !detail.hidden;
    detail.hidden = true;
    detail.replaceChildren();
    view.hidden = false;
    if (!initialized) {
      renderList();
      initialized = true;
    }
    window.scrollTo({top:fromDetail ? listScroll : 0, behavior:'instant'});
    (fromDetail && get('case-' + lastCase) || get('gameplay-title')).focus({preventScroll:true});
  }

  populate(type, '全部类型', cases.map(entry => entry.type));
  populate(platform, '全部平台', cases.flatMap(entry => entry.platforms));
  populate(stage, '全部结合阶段', cases.map(entry => entry.stage));
  query.addEventListener('input', event => { if (!event.isComposing) renderList(); });
  for (const control of [type, platform, stage]) control.addEventListener('change', renderList);
  get('gameplay-clear').addEventListener('click', () => {
    query.value = type.value = platform.value = stage.value = '';
    renderList();
    query.focus();
  });
  get('gameplay').addEventListener('click', event => {
    const button = event.target.closest('[data-case-image]');
    if (!button) return;
    const entry = byCase.get(button.dataset.caseImage);
    const image = entry.images[Number(button.dataset.frame)];
    zoomImage.src = image.src;
    zoomImage.alt = image.alt || entry.title;
    zoomText.textContent = entry.title + ' · 调研原文配图';
    zoom.showModal();
  });
  zoom.querySelector('button').addEventListener('click', () => zoom.close());
  zoom.addEventListener('click', event => { if (event.target === zoom) zoom.close(); });
  zoom.addEventListener('close', () => zoomImage.removeAttribute('src'));

  window.WorldModelCases = {route};
})();
