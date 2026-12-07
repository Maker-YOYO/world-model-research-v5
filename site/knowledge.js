(() => {
  'use strict';

  const local = window.V5_LIBRARY;
  const teamById = new Map([...local.team.documents, ...local.team.archiveDocuments].map(record => [record.id, record]));
  function teamRow(record) {
    const info = teamById.get(record.id);
    return {
      ...record, category: info?.category, date: info?.date, dateBasis: info?.dateBasis, version: info?.version,
      dates: info?.dates, tags: [...(info?.tags || []), record.topic]
    };
  }
  const teamRows = local.documents.map(teamRow);
  const archiveRows = local.archives.map(teamRow);
  const caseRows = local.cases.map(entry => ({
    id: 'case-' + entry.id, href: '#gameplay/' + entry.id, title: entry.title, kind: 'case', coverage: 'case',
    authors: entry.source.authors, aliases: entry.aliases || [], date: entry.updated,
    category: entry.type, topic: entry.type, tags: [entry.type, entry.stage, ...entry.platforms],
    summary: entry.gameplay, blocks: [entry.highlight, entry.model].map(text => ({text}))
  }));
  const localRows = [...teamRows, ...local.articles, ...caseRows];
  const localById = new Map([...localRows, ...archiveRows].map(record => [record.id, record]));
  const labels = {internal: '内部资料', case: '玩法案例', review: '网络测评', news: '资讯'};
  const reviewTypes = {
    'hands-on': '作者实测', benchmark: '研究评测', analysis: '资料解读',
    media: '媒体报道', official: '官方资料'
  };
  const formats = {document: 'Word 全文', case: '案例条目', full: '本地全文', excerpt: '收录摘录', summary: '收录摘要'};
  const topics = [
    {id: 'research', name: '基础与研究', categories: ['入门综述', '团队研究', '产品与研究'], words: /入门|技术路线|能力定义/},
    {id: 'gameplay', name: '玩法与叙事', categories: ['玩法策划', '玩法调研', '案例整理', '玩法案例', '原型记录'], words: /跑团|互动叙事|世界探索|多人交互/},
    {id: 'space', name: '空间与三维', categories: [], words: /空间|三维|重建|高斯|Atlas|Marble|Echo-3|LingBot-Map|3D/i},
    {id: 'evaluation', name: '测评与基准', categories: ['作者实测', '团队实测', '接入实操', '研究评测', '评测整理'], words: /评测方法|基准/},
    {id: 'engineering', name: '工程与接入', categories: ['工程与接入', '接入实操', '技术调研'], words: /部署|推理|接入|导出|API\b/i},
    {id: 'industry', name: '团队与产业', categories: ['团队人物', '资本动态']}
  ];
  const get = id => document.getElementById(id);
  const text = value => String(value ?? '');
  const escape = value => text(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  const clean = value => window.WorldModelAskCore.normalizeModelText(value)
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/([a-z])(?=\d)/g, '$1 ')
    .replace(/(?<=[\u3400-\u9fff])(?=[a-z0-9])|(?<=[a-z0-9])(?=[\u3400-\u9fff])/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const simple = value => text(value).replace(/\s+/g, ' ').trim();
  const tagKey = value => simple(value).normalize('NFKC').toLowerCase();
  const words = query => [...new Set(clean(query).split(' ').filter(Boolean))];
  const hashFor = (id, position) => '#knowledge/' + encodeURIComponent(id) +
    (position == null ? '' : '/' + position);
  const pageSize = 12;
  const tagLimit = 6;
  const tagNames = new Map();
  const productNames = new Map();
  const facetControls = {material: get('kb-material'), product: get('kb-product'), author: get('kb-author'), time: get('kb-time')};
  const emptyFilters = {material: '', product: '', author: '', time: ''};
  const state = {
    kind: 'all', query: '', topic: '', tag: '', tagQuery: '', tagsExpanded: false,
    filters: {...emptyFilters}, sort: 'relevance', limit: pageSize, records: null, byId: null,
    openId: null, rendered: null, readerMatch: null, listScroll: 0, lastCard: null, asOf: '', publicAsOf: ''
  };
  if (matchMedia('(max-width:850px)').matches) get('kb-refinements').open = false;

  function block(textValue) {
    return {text: textValue, html: '<p>' + escape(textValue) + '</p>'};
  }

  function publicReviews(report) {
    return (report.editorial?.reviews || []).map(item => ({
      id: 'review-' + item.id, kind: 'review', coverage: 'summary', title: item.title,
      authors: item.authors || (item.author ? [item.author] : []), summary: item.finding || item.task || '',
      topic: item.topic || item.version, category: reviewTypes[item.kind], version: item.version,
      originalTitle: item.original_title, products: [item.product, ...(item.related_products || [])].filter(Boolean),
      tags: [...(item.tags || []), item.topic, item.related_products?.length ? '' : item.version],
      date: item.date, dateBasis: item.date_basis || '',
      blocks: [...new Set([item.task, item.finding, item.condition].filter(Boolean))].map(block),
      links: [['作者或机构原文', item.url], ...(item.links || [])]
    }));
  }

  function publicNews(events) {
    return events.filter(event => (event.text || event.raw?.display_summary) && event.origin !== 'report')
      .map(event => ({
        id: 'news-' + event.id, kind: 'news', coverage: 'summary', title: event.title,
        authors: [], summary: event.raw?.display_summary || event.text,
        topic: event.subjectName, category: eventCategoryLabel(event.category), products: event.productIds,
        tags: [event.subjectName],
        date: event.date, dateBasis: '',
        blocks: [...new Set([event.text, ...event.members.map(member => member.text)]
          .filter(Boolean))].map(block),
        links: event.original ? [event.original, ...event.links] : event.links
      }));
  }

  function prepare(record) {
    record.tagKeys = new Set((record.tags || [record.topic]).map(tagKey).filter(Boolean));
    for (const label of record.tags || [record.topic]) {
      const key = tagKey(label);
      if (key && !tagNames.has(key)) tagNames.set(key, simple(label));
    }
    const descriptors = [record.title, record.topic, ...(record.tags || [])].join(' ');
    record.themes = new Set(topics.filter(topic => topic.id === 'gameplay' && record.kind === 'case' ||
      topic.categories.includes(record.category) || topic.words?.test(descriptors))
      .map(topic => topic.id));
    record.headTerms = clean([record.title, record.originalTitle, ...record.authors, ...(record.aliases || [])].join(' '));
    record.metaTerms = clean([record.topic, record.category, record.version, ...(record.tags || []),
      ...(record.products || []).map(id => productNames.get(id)), record.summary, record.date].join(' '));
    record.blockTerms = record.blocks.map(part => clean(part.text));
    record.searchTerms = [record.headTerms, record.metaTerms, ...record.blockTerms].join(' ');
    record.versions = window.WorldModelAskCore.versionsOf([record.title, record.version, record.topic, record.summary,
      ...(record.kind === 'internal' || !record.version ? record.blocks.map(part => part.text) : [])].join(' '));
    return record;
  }

  function init(report, events) {
    if (state.records) return;
    state.publicAsOf = report.events_as_of || report.checked || '';
    state.asOf = [state.publicAsOf, ...teamRows.map(row => row.date)].filter(Boolean).sort().at(-1);
    for (const product of report.products) productNames.set(product.id, product.name);
    const available = new Map([...publicReviews(report), ...publicNews(events)].map(row => [row.id, row]));
    for (const article of local.articles) {
      const known = available.get(article.id);
      available.set(article.id, {
        ...known, ...article, date: article.date || known?.date || '',
        topic: article.topic || known?.topic || '',
        dateBasis: article.dateBasis || known?.dateBasis || '',
        originalTitle: article.originalTitle || known?.originalTitle || '',
        tags: [...(article.tags || []), article.topic, ...(known?.tags || [])],
        authors: article.authors.length ? article.authors : known?.authors || [],
        summary: article.summary || known?.summary || '',
        links: [...article.links, ...(known?.links || [])]
      });
    }
    const publicRows = [...available.values()].sort((a, b) =>
      Number(b.coverage !== 'summary') - Number(a.coverage !== 'summary') ||
      Number(b.kind === 'review') - Number(a.kind === 'review') ||
      text(b.date).localeCompare(text(a.date))
    );
    state.records = [...teamRows, ...publicRows, ...caseRows].map(prepare);
    state.byId = new Map([...state.records, ...archiveRows.map(prepare)].map(record => [record.id, record]));
  }

  function positionOf(record, query) {
    const tokens = words(query);
    if (!tokens.length) return null;
    const hits = record.blockTerms || record.blocks.map(part => clean(part.text));
    const exact = hits.findIndex(body => body.includes(tokens.join(' ')));
    if (exact >= 0) return exact;
    let best = null;
    let score = 0;
    hits.forEach((body, position) => {
      const count = tokens.filter(token => body.includes(token)).length;
      if (count > score) {
        best = position;
        score = count;
      }
    });
    return best;
  }

  function snippet(value, query) {
    const line = simple(value);
    const tokens = words(query);
    const positions = tokens.map(token => line.toLowerCase().indexOf(token)).filter(position => position >= 0);
    const start = positions.length ? Math.max(0, Math.min(...positions) - 32) : 0;
    const end = Math.min(line.length, start + 102);
    return (start > 0 ? '…' : '') + line.slice(start, end) + (end < line.length ? '…' : '');
  }

  function marked(value, query) {
    const tokens = words(query).sort((a, b) => b.length - a.length);
    if (!tokens.length) return escape(value);
    const expression = new RegExp('(' + tokens.map(token =>
      token.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('|') + ')', 'giu');
    return text(value).split(expression).map((part, index) =>
      index % 2 ? '<mark>' + escape(part) + '</mark>' : escape(part)).join('');
  }

  function byline(record) {
    return record.authors.join('、');
  }

  function metadata(record) {
    const dateLabel = record.kind === 'internal' ? (record.dateBasis === '分享日' ? '分享于 ' : '版本日 ') : '';
    const time = record.date
      ? '<time datetime="' + escape(record.date) + '">' + dateLabel + escape(record.date.replaceAll('-', '.')) + '</time>'
      : '';
    return '<span class="kb-kind-label" data-kind="' + record.kind + '">' + labels[record.kind] + '</span>' +
      (record.category ? '<span>' + escape(record.category) + '</span>' : '') +
      (record.kind === 'case' ? '' : '<span class="kb-coverage">' + formats[record.coverage] + '</span>') + time;
  }

  function cardTags(record, reading = false) {
    const tags = [...record.tagKeys].slice(0, reading ? record.tagKeys.size : 3);
    if (!tags.length) return '';
    const chips = tags.map(key => {
      const name = escape(tagNames.get(key));
      const data = ' class="kb-chip" data-kb-tag="' + escape(key) + '"';
      return reading ? '<a href="#knowledge"' + data + '>' + name + '</a>' :
        '<button type="button"' + data + ' aria-pressed="' + (state.tag === key) + '">' + name + '</button>';
    });
    return '<div class="kb-card-tags" aria-label="资料标签">' + chips.join('') + '</div>';
  }

  function card(record) {
    const {query} = state;
    const position = positionOf(record, query);
    const hit = position !== null ? snippet(record.blocks[position].text, query) : '';
    return '<article class="kb-card" data-kind="' + record.kind + '"><a class="kb-card-link" id="kb-card-' + escape(record.id) +
      '" data-kb-card="' + escape(record.id) + '" href="' + escape(record.href || hashFor(record.id, position)) + '">' +
      '<div class="kb-card-meta">' + metadata(record) + '</div>' +
      '<h3>' + marked(record.title, query) + '</h3>' +
      (record.authors.length ? '<p class="kb-byline">' + marked(byline(record), query) + '</p>' : '') +
      '<p class="kb-card-summary">' + marked(record.summary, query) + '</p>' +
      (hit && simple(record.summary) !== simple(record.blocks[position].text)
        ? '<p class="kb-card-hit"><span>' + (record.kind === 'case' ? '案例' : '正文') + '</span> ' + marked(hit, query) + '</p>' : '') +
      '</a><div class="kb-row-end">' + cardTags(record) + '<span aria-hidden="true">›</span></div></article>';
  }

  function tagCounts(records) {
    const counts = new Map();
    for (const record of records) {
      for (const key of record.tagKeys) counts.set(key, (counts.get(key) || 0) + 1);
    }
    return new Map([...counts].sort(([a, countA], [b, countB]) =>
      countB - countA || tagNames.get(a).localeCompare(tagNames.get(b), 'zh-Hans')));
  }

  function renderTagFilters(records) {
    const counts = tagCounts(records);
    const selected = state.tag;
    get('kb-tag-facet').hidden = !counts.size && !selected;
    const tagSearch = clean(state.tagQuery);
    const relevant = [...counts.keys()].filter(key => !tagSearch || clean(tagNames.get(key)).includes(tagSearch));
    const tags = state.tagsExpanded || tagSearch ? relevant : relevant.slice(0, tagLimit);
    if (selected && !tags.includes(selected)) tags.unshift(selected);
    get('kb-tags').dataset.expanded = String(state.tagsExpanded || Boolean(tagSearch));
    get('kb-tags').innerHTML = tags.map(key =>
      '<button type="button" class="kb-chip" data-kb-tag="' + escape(key) + '" aria-pressed="' + (selected === key) +
      '">' + escape(tagNames.get(key)) + '<span class="kb-chip-count">' + (counts.get(key) || 0) + '</span></button>'
    ).join('') || '<p class="kb-tag-empty">没有匹配的标签</p>';
    const toggle = get('kb-show-tags');
    toggle.hidden = counts.size <= tagLimit || Boolean(tagSearch);
    toggle.setAttribute('aria-expanded', String(state.tagsExpanded));
    toggle.textContent = state.tagsExpanded ? '收起标签' : '全部标签（' + counts.size + '）';
  }

  function renderTopics(scoped) {
    const groups = [{id: '', name: '全部主题'}, ...topics];
    get('kb-topics').innerHTML = groups.map(({id, name}) => {
      const count = id ? scoped.filter(row => row.themes.has(id)).length : scoped.length;
      return '<button type="button" data-kb-topic="' + id + '" aria-pressed="' + (id === state.topic) +
        '" aria-description="' + count + ' 项资料"><span>' + name + '</span><small aria-hidden="true">' + count + '</small></button>';
    }).join('');
  }

  function choices(name, labels, labelFor = value => value) {
    const field = facetControls[name];
    const value = state.filters[name];
    const options = [...new Set([...labels, value].filter(Boolean))].sort((a, b) =>
      labelFor(a).localeCompare(labelFor(b), 'zh-Hans'));
    field.replaceChildren(field.options[0], ...options.map(option => new Option(labelFor(option), option)));
    field.value = value;
  }

  function renderActive() {
    const {kind, query, topic, tag, filters} = state;
    const chips = [
      ['kind', labels[kind]], ['query', query], ['topic', topics.find(item => item.id === topic)?.name],
      ['tag', tagNames.get(tag)], ['material', filters.material], ['product', productNames.get(filters.product)],
      ['author', filters.author], ['time', filters.time && '最近 ' + filters.time + ' 天']
    ].filter(([, label]) => label);
    get('kb-active').hidden = !chips.length;
    get('kb-applied').innerHTML = chips.map(([key, label]) =>
      '<button type="button" class="kb-chip kb-applied-chip" data-kb-clear="' + key + '" aria-label="移除筛选 ' +
      escape(label) + '">' + escape(label) + '<span aria-hidden="true">×</span></button>').join('');
    const amount = chips.filter(([key]) => key !== 'query' && key !== 'kind').length;
    get('kb-filter-count').textContent = amount;
    get('kb-filter-count').hidden = !amount;
  }

  function dateWindow(days, asOf) {
    if (!days || !asOf) return null;
    const last = Date.parse(asOf + 'T00:00:00Z');
    return {since: new Date(last - (Number(days) - 1) * 86400000).toISOString().slice(0, 10), until: asOf};
  }

  function renderList() {
    const {kind, query, tag, topic, filters, limit, sort} = state;
    const records = /\bv4\b|上一版|历史版/i.test(query) ? [...state.records, ...archiveRows] : state.records;
    const tokens = words(query);
    const versions = [...window.WorldModelAskCore.versionsOf(query)];
    const queried = records.filter(record => tokens.every(token => record.searchTerms.includes(token)) &&
      versions.every(version => record.versions.has(version)));
    const currentKind = record => kind === 'all' || record.kind === kind;
    const currentTopic = record => !topic || record.themes.has(topic);
    const publicWindow = dateWindow(filters.time, state.publicAsOf);
    const teamWindow = dateWindow(filters.time, state.asOf);
    const windowFor = kind => kind === 'review' || kind === 'news' ? publicWindow : teamWindow;
    const inDateWindow = record => {
      const range = windowFor(record.kind);
      return !range || record.date?.length === 10 && record.date >= range.since && record.date <= range.until;
    };
    const differentWindows = kind === 'all' && publicWindow?.since !== teamWindow?.since;
    const since = differentWindows ? '' : windowFor(kind)?.since;
    const base = queried.filter(record => (!filters.material || record.category === filters.material) &&
      (!filters.product || record.products?.includes(filters.product)) &&
      (!filters.author || record.authors.includes(filters.author)) &&
      inDateWindow(record));
    const scoped = base.filter(record => currentKind(record) && currentTopic(record));
    const matches = scoped.filter(record => !tag || record.tagKeys.has(tag));
    const newest = (a, b) => text(b.date).localeCompare(text(a.date));
    if (sort === 'latest') matches.sort(newest);
    else if (tokens.length) {
      const score = record => (record.headTerms.includes(tokens.join(' ')) ? 10 : 0) + tokens.reduce((sum, token) =>
        sum + (record.headTerms.includes(token) ? 6 : record.metaTerms.includes(token) ? 3 : 1), 0);
      matches.sort((a, b) => score(b) - score(a) || newest(a, b));
    }
    get('kb-results-title').textContent = query ? '搜索结果' : topics.find(item => item.id === topic)?.name || '资料列表';
    const total = records.filter(currentKind).length;
    get('kb-count').textContent = (matches.length === total ? total + ' 项资料' : '匹配 ' + matches.length + ' 项 · 共 ' + total + ' 项') +
      (since ? ' · ' + since + ' 起' : '');
    get('kb-list').innerHTML = matches.length ? matches.slice(0, limit).map(card).join('') :
      '<div class="kb-empty"><strong>没有匹配资料</strong><p>可以缩短关键词，或移除一项筛选。</p></div>';
    get('kb-more').hidden = matches.length <= limit;
    const totals = {all: records.length, internal: 0, case: 0, review: 0, news: 0};
    const eligible = {all: 0, internal: 0, case: 0, review: 0, news: 0};
    for (const record of records) totals[record.kind]++;
    for (const record of base) {
      if (!currentTopic(record) || tag && !record.tagKeys.has(tag)) continue;
      eligible.all++;
      eligible[record.kind]++;
    }
    for (const button of get('kb-kinds').querySelectorAll('button')) {
      const group = button.dataset.kbKind;
      button.setAttribute('aria-pressed', String(group === kind));
      button.setAttribute('aria-description', '共 ' + totals[group] + ' 项资料，当前匹配 ' + eligible[group] + ' 项');
      button.querySelector('.kb-kind-count').textContent = totals[group];
    }
    renderTopics(base.filter(record => currentKind(record) && (!tag || record.tagKeys.has(tag))));
    const candidates = records.filter(record => currentKind(record) && currentTopic(record));
    choices('material', candidates.map(record => record.category));
    choices('product', candidates.flatMap(record => record.products || []), id => productNames.get(id) || id);
    choices('author', candidates.flatMap(record => record.authors));
    renderTagFilters(scoped);
    renderActive();
  }

  function sourceLinks(record) {
    const seen = new Set();
    return (record.links || []).filter(([, url]) => {
      if (!/^https?:\/\//i.test(url || '') || seen.has(url)) return false;
      seen.add(url);
      return true;
    }).map(([label, url]) => '<a href="' + escape(url) +
      '" target="_blank" rel="noopener noreferrer">' + escape(label) + '</a>').join('');
  }

  function renderOutline(record) {
    const headings = record.blocks.map((part, index) => ({...part, index})).filter(part => part.heading);
    const outline = get('kb-outline');
    if (!headings.length) {
      outline.innerHTML = '';
      return;
    }
    const level = Math.min(...headings.map(part => part.heading));
    outline.innerHTML = '<details' + (matchMedia('(min-width:1051px)').matches ? ' open' : '') +
      '><summary>文档目录</summary><nav aria-label="文档目录">' + headings.map(part =>
        '<a style="--kb-depth:' + Math.min(3, part.heading - level) +
        '" href="' + escape(hashFor(record.id, part.index)) + '">' + escape(part.text) + '</a>'
      ).join('') + '</nav></details>';
  }

  function renderReader(record) {
    const query = state.readerMatch?.id === record.id ? state.readerMatch.query : '';
    const hit = query ? positionOf(record, query) : null;
    const authors = record.authors.map(name => '<a href="#knowledge" data-kb-author="' +
      escape(name) + '">' + escape(name) + '</a>').join('、');
    const links = sourceLinks(record);
    const body = record.blocks.map((part, index) => '<div class="kb-block" id="kb-part-' + index +
      '" tabindex="-1">' + (part.label ? '<span class="kb-paragraph-label">' + escape(part.label) + '</span>' : '') +
      part.html + '</div>').join('');
    const overview = record.coverage !== 'summary' && record.summary
      ? '<p class="kb-overview">' + marked(record.summary, query) + '</p>' : '';
    const condition = record.coverage !== 'summary' && record.review?.condition
      ? '<p class="kb-attribution kb-reading-condition">资料条件　' + escape(record.review.condition) + '</p>' : '';
    const shared = record.dates?.shared || [];
    const history = shared.length && (shared.length > 1 || record.dateBasis !== '分享日')
      ? '<p class="kb-attribution">分享记录　' + shared.map(value =>
        '<time datetime="' + escape(value) + '">' + escape(value.replaceAll('-', '.')) + '</time>'
      ).join('、') + '</p>' : '';
    const previousEditions = archiveRows.filter(row => row.archive_of === record.id);
    const versions = record.archive_of
      ? '<a href="' + hashFor(record.archive_of) + '">查看当前版本</a>'
      : previousEditions.map(row => '<a href="' + hashFor(row.id) + '">查看历史版本 · ' +
        escape(row.version || row.title) + '</a>').join('　');
    const relatedCases = local.cases.filter(entry => entry.source.document === record.id);
    const casesLink = relatedCases.length === 1
      ? '<a href="#gameplay/' + relatedCases[0].id + '">查看结构化案例</a>'
      : relatedCases.length ? '<a href="#gameplay">查看游戏玩法案例表</a>' : '';
    const ask = window.WorldModelAsk.hasSource(record.id)
      ? '<a class="kb-ask-from-reader" href="#knowledge/ask/' + encodeURIComponent(record.id) + '">问这篇资料</a>' : '';
    get('kb-article').innerHTML = '<header class="kb-article-head"><div class="kb-article-meta">' +
      metadata(record) + ask + '</div><h2 id="kb-article-title" tabindex="-1">' +
      marked(record.title, query) + '</h2>' + (authors ? '<p class="kb-byline">' + authors + '</p>' : '') +
      (record.originalTitle ? '<p class="kb-original-title" lang="en">' + escape(record.originalTitle) + '</p>' : '') +
      cardTags(record, true) + overview + condition + (record.attribution ? '<p class="kb-attribution">' + escape(record.attribution) + '</p>' : '') +
      history + (versions || casesLink || record.version && record.kind === 'internal'
        ? '<p class="kb-attribution">' + [escape(record.version), versions, casesLink].filter(Boolean).join('　') + '</p>' : '') +
      (record.kind !== 'internal' && record.dateBasis ? '<p class="kb-attribution">' + escape(record.dateBasis) + '</p>' : '') +
      (hit != null ? '<a class="kb-location" href="' + escape(hashFor(record.id, hit)) +
        '">' + marked(snippet(record.blocks[hit].text, query), query) + '</a>' : '') + '</header>' +
      '<div class="kb-body">' + body + '</div>' +
      (links ? '<footer class="kb-source-list">' + links + '</footer>' : '');
    renderOutline(record);
  }

  function revealPosition(position) {
    requestAnimationFrame(() => {
      const target = position == null ? get('kb-article-title') : get('kb-part-' + position);
      if (!target) return;
      target.focus({preventScroll: true});
      if (position == null) window.scrollTo({top: 0, behavior: 'instant'});
      else target.scrollIntoView({block: 'start', behavior: 'instant'});
    });
  }

  function route(hash, report, events) {
    const [, id, suffix] = hash.split('/');
    const isAsk = id === 'ask';
    document.querySelectorAll('.kb-entry').forEach(link => {
      const current = link.getAttribute('href') === (isAsk ? '#knowledge/ask' : '#knowledge');
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    get('kb-ask').hidden = !isAsk;
    if (isAsk) {
      get('kb-browser').hidden = true;
      get('kb-detail').hidden = true;
      window.WorldModelAsk.open(suffix);
      return;
    }
    init(report, events);
    const position = /^\d+$/.test(suffix || '') ? Number(suffix) : null;
    const record = state.byId.get(id);
    const previousId = state.openId;
    state.openId = record?.id || null;
    get('kb-browser').hidden = Boolean(record);
    get('kb-detail').hidden = !record;
    if (!record) {
      if (id) history.replaceState({workspace: 'knowledge'}, '', '#knowledge');
      state.readerMatch = null;
      state.rendered = null;
      get('kb-article').replaceChildren();
      get('kb-outline').replaceChildren();
      renderList();
      requestAnimationFrame(() => {
        window.scrollTo({top: previousId ? state.listScroll : 0, behavior: 'instant'});
        const target = previousId && state.lastCard ? get('kb-card-' + state.lastCard) : get('kb-title');
        (target || get('kb-title')).focus({preventScroll: true});
      });
      return;
    }
    if (state.rendered !== record.id) {
      renderReader(record);
      state.rendered = record.id;
    }
    revealPosition(position);
  }

  function setQuery(value) {
    state.query = value.trim();
    state.limit = pageSize;
    renderList();
  }

  function selectTag(key) {
    state.tag = state.tag === key ? '' : key;
    state.limit = pageSize;
    renderList();
    const chip = [...get('kb-tags').querySelectorAll('button')].find(button => button.dataset.kbTag === key);
    (chip?.offsetParent ? chip : get('kb-query')).focus();
  }

  function clearFilters() {
    state.kind = 'all';
    state.topic = '';
    state.tag = '';
    state.tagQuery = '';
    state.tagsExpanded = false;
    state.filters = {...emptyFilters};
    facetControls.time.value = '';
    get('kb-query').value = '';
    get('kb-tag-query').value = '';
  }

  get('kb-query').addEventListener('input', event => {
    if (!event.isComposing) setQuery(event.target.value);
  });
  get('kb-query').addEventListener('compositionend', event => setQuery(event.target.value));
  get('kb-kinds').addEventListener('click', event => {
    const button = event.target.closest('[data-kb-kind]');
    if (!button || state.kind === button.dataset.kbKind) return;
    state.kind = button.dataset.kbKind;
    state.limit = pageSize;
    renderList();
  });
  get('kb-topics').addEventListener('click', event => {
    const button = event.target.closest('[data-kb-topic]');
    if (!button || state.topic === button.dataset.kbTopic) return;
    state.topic = button.dataset.kbTopic;
    state.limit = pageSize;
    renderList();
    get('kb-topics').querySelector('[aria-pressed=true]')?.focus();
  });
  for (const [name, field] of Object.entries(facetControls)) {
    field.addEventListener('change', () => {
      state.filters[name] = field.value;
      state.limit = pageSize;
      renderList();
    });
  }
  get('kb-sort').addEventListener('change', event => {
    state.sort = event.target.value;
    state.limit = pageSize;
    renderList();
  });
  get('kb-tag-query').addEventListener('input', event => {
    if (event.isComposing) return;
    state.tagQuery = event.target.value.trim();
    renderList();
  });
  get('kb-tags').addEventListener('click', event => {
    const button = event.target.closest('[data-kb-tag]');
    if (button) selectTag(button.dataset.kbTag);
  });
  get('kb-show-tags').addEventListener('click', () => {
    state.tagsExpanded = !state.tagsExpanded;
    renderList();
  });
  get('kb-reset').addEventListener('click', () => {
    clearFilters();
    setQuery('');
    get('kb-query').focus();
  });
  get('kb-applied').addEventListener('click', event => {
    const key = event.target.closest('[data-kb-clear]')?.dataset.kbClear;
    if (!key) return;
    if (key === 'query') state.query = get('kb-query').value = '';
    else if (key === 'kind') state.kind = 'all';
    else if (key in state.filters) {
      state.filters[key] = '';
      if (key === 'time') facetControls.time.value = '';
    } else state[key] = '';
    state.limit = pageSize;
    renderList();
    (get('kb-applied').querySelector('button') || get('kb-query')).focus();
  });
  get('kb-more').addEventListener('click', () => {
    const next = get('kb-list').children.length;
    state.limit += pageSize;
    renderList();
    get('kb-list').children[next]?.querySelector('a').focus();
  });
  get('kb-list').addEventListener('click', event => {
    const tag = event.target.closest('button[data-kb-tag]');
    if (tag) {
      selectTag(tag.dataset.kbTag);
      return;
    }
    const link = event.target.closest('[data-kb-card]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    state.readerMatch = {id: link.dataset.kbCard, query: state.query};
    state.listScroll = window.scrollY;
    state.lastCard = link.dataset.kbCard;
  });
  get('kb-article').addEventListener('click', event => {
    const author = event.target.closest('[data-kb-author]');
    const tag = event.target.closest('a[data-kb-tag]');
    if ((author || tag) && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      clearFilters();
      state.tag = tag?.dataset.kbTag || '';
      state.filters.author = author?.dataset.kbAuthor || '';
      state.listScroll = 0;
      state.lastCard = null;
      setQuery('');
      return;
    }
  });
  const zoom = get('kb-zoom');
  const zoomImage = zoom.querySelector('img');
  get('knowledge').addEventListener('click', event => {
    const figure = event.target.closest('button.kb-figure');
    const image = figure?.querySelector('img');
    if (!image || zoom.open) return;
    zoomImage.src = figure.dataset.fullSrc || image.src;
    zoomImage.alt = image.alt;
    zoom.showModal();
  });
  get('kb-close-image').addEventListener('click', () => zoom.close());
  zoom.addEventListener('click', event => {
    if (event.target === zoom) zoom.close();
  });
  zoom.addEventListener('close', () => {
    if (!zoom.open) zoomImage.removeAttribute('src');
  });

  window.WorldModelLibrary = {
    route,
    indexRows: localRows.filter(record => !record.review),
    open(id, query) {
      const record = localById.get(id);
      if (record?.href) {
        location.hash = record.href;
        return;
      }
      state.readerMatch = {id, query};
      state.rendered = null;
      state.lastCard = null;
      const position = record ? positionOf(record, query) : null;
      const hash = hashFor(id, position);
      if (location.hash === hash) route(hash, data, unifiedEvents);
      else location.hash = hash;
    },
    excerpt(id, query) {
      const record = localById.get(id);
      if (!record) return '';
      const position = positionOf(record, query);
      return position == null ? '' : snippet(record.blocks[position].text, query);
    }
  };
})();
