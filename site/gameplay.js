(() => {
  'use strict';

  const cases = window.V5_LIBRARY.cases;
  const byCase = new Map(cases.map(entry => [entry.id, entry]));
  const patterns = new Map((window.V5_LIBRARY.gameplayPatterns || []).map(pattern => [pattern.id, pattern]));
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
  let selectedPattern = '';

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

  function showCaseList() {
    const heading = get('gameplay-table-heading');
    heading.scrollIntoView({block:'start'});
    heading.focus({preventScroll:true});
  }

  function renderPatterns() {
    const container = get('gameplay-patterns');
    if (!patterns.size) return;
    container.innerHTML = [...patterns.values()].map(pattern => {
      const example = pattern.cases.map(id => byCase.get(id)).find(entry => entry.images.length);
      const image = example ? '<img src="' + escape(example.images[0].src) + '" alt="" loading="lazy" decoding="async">' : '';
      return '<article class="gameplay-pattern-card"><div class="gameplay-pattern-name"><h4>' +
        escape(pattern.title) + '</h4>' + image + '</div><p>' + escape(pattern.action) +
        '</p><p class="gameplay-pattern-model"><strong>模型结合点</strong> ' + escape(pattern.model) +
        '</p><button type="button" class="gameplay-pattern-picker" data-gameplay-pattern="' + escape(pattern.id) +
        '" aria-pressed="false" aria-label="筛选' + escape(pattern.title) + '案例">查看 ' + pattern.cases.length +
        ' 个案例</button></article>';
    }).join('');
    container.closest('section').hidden = false;
  }

  function marketText(entry) {
    const market = entry.market || entry.market_details?.[0];
    if (market) return market.metric + ' ' + market.label;
    return entry.stage === '团队策划' ? '商业数据不适用' : '规模数据待补';
  }

  function row(entry) {
    const platformLabel = entry.platforms.join('、') || '平台待核';
    const platformLink = entry.entries[0];
    const primary = entry.market || entry.market_details?.[0];
    return '<tr><td data-label="截图">' + figure(entry) + '</td>' +
      '<td data-label="案例"><a id="case-' + escape(entry.id) + '" class="gameplay-case-name" href="' +
      caseHash(entry.id) + '">' + escape(entry.title) + '</a><span class="gameplay-meta">' +
      escape(entry.type) + '</span></td>' +
      '<td data-label="玩法与亮点"><p>' + escape(entry.gameplay) + '</p><small>' + escape(entry.highlight) + '</small></td>' +
      '<td data-label="平台与规模"><p>' + escape(platformLabel) + '</p>' +
      (platformLink ? '<p class="gameplay-inline-link">' + external(platformLink.label, platformLink.url) + '</p>' : '') +
      '<p class="gameplay-market">' + escape(marketText(entry)) + '</p>' +
      (primary ?
        '<small>' + escape([primary.scope, primary.date].filter(Boolean).join('，')) +
        (entry.market_details?.length && entry.market ? ' <a href="' + caseHash(entry.id) + '">更多指标</a>' : '') + '</small>' : '') + '</td>' +
      '<td data-label="世界模型结合点"><span class="gameplay-stage">' + escape(entry.stage) + '</span>' +
      '<p>' + escape(entry.model) + '</p></td></tr>';
  }

  function renderList() {
    const terms = query.value.normalize('NFKC').split(/\s+/).map(clean).filter(Boolean);
    const pattern = patterns.get(selectedPattern);
    const members = pattern ? new Set(pattern.cases) : null;
    const matches = cases.filter(entry => {
      const searchText = clean([entry.title, ...(entry.aliases || []), entry.type, entry.gameplay, entry.highlight,
        entry.model, entry.stage, ...entry.platforms].join(' '));
      return (!members || members.has(entry.id)) && terms.every(term => searchText.includes(term)) && (!type.value || entry.type === type.value) &&
        (!platform.value || entry.platforms.includes(platform.value)) && (!stage.value || entry.stage === stage.value);
    }).sort((a,b) => (b.case_review?.date || b.updated).localeCompare(a.case_review?.date || a.updated));
    const count = matches.length === cases.length
      ? '共 ' + cases.length + ' 项' : '匹配 ' + matches.length + ' 项，共 ' + cases.length + ' 项';
    get('gameplay-count').textContent = (pattern ? pattern.title + '，' : '') + count;
    get('gameplay-rows').innerHTML = matches.map(row).join('');
    get('gameplay-empty').hidden = Boolean(matches.length);
    get('gameplay-clear').hidden = !(query.value || type.value || platform.value || stage.value || selectedPattern);
    for (const button of get('gameplay-patterns').querySelectorAll('[data-gameplay-pattern]')) {
      button.setAttribute('aria-pressed', String(button.dataset.gameplayPattern === selectedPattern));
    }
  }

  function marketDetail(entry) {
    const figures = [entry.market, ...(entry.market_details || [])].filter(Boolean);
    if (!figures.length) return '<p>' + escape(marketText(entry)) + '</p>';
    return figures.map(value => {
      const scope = [value.scope, value.date && '披露日 ' + value.date, '核对日 ' + value.checked].filter(Boolean);
      return '<p class="gameplay-market-figure"><strong>' + escape(value.metric + ' ' + value.label) +
        '</strong><span class="gameplay-data-scope">' + escape(scope.join('，')) + '</span> ' +
        external('查看数据来源', value.url) + '</p>';
    }).join('');
  }

  function renderDetail(entry) {
    const origin = entry.source;
    const review = entry.review
      ? '<a href="' + articleHash(entry.review) + '">关联测评 · Odyssey-3 体验</a>' : '';
    const verifiedLinks = entry.entries.length ? '<ul>' + entry.entries.map(link =>
      '<li>' + escape(link.platform) + '　' + external(link.label, link.url) + '</li>').join('') + '</ul>'
      : '<p>' + (entry.platforms.length ? escape(entry.platforms.join('、')) + '，体验入口待核对。' : '平台与体验入口待核对。') + '</p>';
    const images = entry.images.length ? '<div class="gameplay-gallery">' + entry.images.map((image, index) => {
      const caption = image.position == null ? escape(image.credit) :
        '<a href="' + articleHash(origin.document, image.position) + '">查看原文配图</a>';
      return '<figure>' + figure(entry, index) + '<figcaption>' + caption + '</figcaption></figure>';
    }).join('') + '</div>' : '';
    const otherSources = (entry.references || []).map(link => external(link.label, link.url)).join('');
    const checked = entry.case_review;
    const reviewSummary = checked ? '<p class="gameplay-meta">' +
      escape([checked.date + ' 核对表补充', checked.status, checked.owners?.length ? '核对责任人 ' + checked.owners.join('、') : '']
        .filter(Boolean).join('，')) + '</p>' : '';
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
      review + otherSources + '</div>' + reviewSummary +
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
  renderPatterns();
  get('gameplay-list-jump').addEventListener('click', showCaseList);
  get('gameplay-patterns').addEventListener('click', event => {
    const button = event.target.closest('[data-gameplay-pattern]');
    if (!button) return;
    const id = button.dataset.gameplayPattern;
    selectedPattern = id === selectedPattern ? '' : id;
    renderList();
    showCaseList();
  });
  get('gameplay-clear').addEventListener('click', () => {
    query.value = type.value = platform.value = stage.value = selectedPattern = '';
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
    zoomText.textContent = entry.title + ' · ' + (image.credit || '调研原文配图');
    zoom.showModal();
  });
  zoom.querySelector('button').addEventListener('click', () => zoom.close());
  zoom.addEventListener('click', event => { if (event.target === zoom) zoom.close(); });
  zoom.addEventListener('close', () => zoomImage.removeAttribute('src'));

  window.WorldModelCases = {route};
})();
