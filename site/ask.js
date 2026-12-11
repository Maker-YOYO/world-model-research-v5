(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const input = get('kb-ask-input');
  const key = get('kb-ask-key');
  const base = get('kb-ask-base');
  const model = get('kb-ask-model');
  const clear = get('kb-ask-clear');
  const test = get('kb-ask-test');
  const testResult = get('kb-ask-test-result');
  const send = get('kb-ask-send');
  const status = get('kb-ask-status');
  const availability = get('kb-ask-availability');
  const history = get('kb-ask-history');
  const welcome = get('kb-chat-welcome');
  const prompts = get('kb-ask-prompts');
  const promptMotion = get('kb-prompt-motion');
  const transcript = get('kb-chat-scroll');
  const newChat = get('kb-new-chat');
  const conversationList = get('kb-conversation-list');
  const sidebar = get('kb-conversations');
  const sidebarToggle = get('kb-conversations-toggle');
  const sidebarBackdrop = get('kb-conversations-backdrop');
  const narrowLayout = matchMedia('(max-width: 840px)');
  const autoMotion = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  const exportChat = get('kb-ask-export');
  const connection = get('kb-ask-connection');
  const filterToggle = get('kb-ask-filter-toggle');
  const filters = get('kb-ask-filters');
  const filterError = get('kb-ask-filter-error');
  const sourceBar = get('kb-ask-source');
  const sourceLink = get('kb-ask-source-link');
  const core = window.WorldModelAskCore;
  const controls = {
    scope: get('kb-ask-scope'), author: get('kb-ask-author'), type: get('kb-ask-type'), tag: get('kb-ask-tag'),
    version: get('kb-ask-version'), dateBasis: get('kb-ask-date-basis'), from: get('kb-ask-from'),
    to: get('kb-ask-to'), include: get('kb-ask-include'), exclude: get('kb-ask-exclude'),
    limit: get('kb-ask-limit'), visible: get('kb-ask-visible')
  };
  const defaults = Object.fromEntries(Object.entries(controls).map(([name, field]) => [name, field.value]));
  const retrievalFilters = ['author', 'type', 'tag', 'version', 'from', 'to', 'include', 'exclude'];
  const articlePrompt = '概括这篇资料的主要内容';
  const storagePrefix = 'world-model-v5:conversation:';
  const selectedKey = 'world-model-v5:active-conversation';
  const libraryScript = document.querySelector('script[src^="knowledge/library.js"]');
  const libraryRevision = libraryScript?.dataset.kbRevision || libraryScript?.getAttribute('src');
  const conversations = new Map();
  const quickAnswers = new Map();
  let active = createConversation();
  let corpus = null;
  let index = null;
  let pinnedSource = null;
  let initialized = false;
  let pausePrompts = false;
  let promptPlan = '';
  let verified = false;
  let connectionError = '';
  let testing = false;
  let pendingCount = 0;
  let storageAvailable = true;
  key.value = '';

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }

  function createConversation(sourceId = '') {
    return {
      id: crypto.randomUUID(), sourceId, filters: {...defaults}, turns: [], context: null,
      draft: sourceId ? articlePrompt : '', scrollTop: null
    };
  }

  function storageFailure() {
    storageAvailable = false;
    const notice = get('kb-storage-status');
    notice.dataset.state = 'error';
    notice.textContent = '部分记录未能写入浏览器，可导出当前对话。';
    notice.hidden = false;
  }

  function loadConversations() {
    try {
      for (const name of Object.keys(localStorage).filter(key => key.startsWith(storagePrefix))) {
        let saved;
        try {
          saved = JSON.parse(localStorage.getItem(name));
        } catch {
          continue;
        }
        if (!saved || name !== storagePrefix + saved.id || typeof saved.updatedAt !== 'string' ||
          !Array.isArray(saved.turns) || !saved.turns.length) continue;
        const thread = {...saved, filters:{...defaults,...saved.filters}, draft:'', scrollTop:null};
        if (!['2', '3'].includes(thread.filters.visible)) thread.filters.visible = defaults.visible;
        thread.turns = saved.turns.map(turn => turn.outcome === 'pending' ? {
          ...turn, outcome:'interrupted', label:'回复未完成', answer:'上次回复未完成，可以继续提问。'
        } : turn);
        conversations.set(thread.id, thread);
      }
      active = conversations.get(localStorage.getItem(selectedKey)) || active;
    } catch {
      storageFailure();
    }
  }

  function saveSelection() {
    try {
      localStorage.setItem(selectedKey, active.turns.length ? active.id : '');
    } catch {
      storageFailure();
    }
  }

  function saveConversation(thread) {
    if (!thread.turns.length) return;
    conversations.set(thread.id, thread);
    const clean = redact(key.value.trim());
    const filters = Object.fromEntries(Object.keys(defaults).map(name => [name, clean(thread.filters[name])]));
    try {
      const {id, sourceId, updatedAt, context, turns} = thread;
      localStorage.setItem(storagePrefix + id, JSON.stringify({id, sourceId, filters, updatedAt, context, turns}));
    } catch {
      storageFailure();
    }
  }

  function renderConversationList() {
    const selected = document.activeElement?.dataset.conversation;
    const rows = [...conversations.values()].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
    conversationList.replaceChildren(...rows.map(thread => {
      const item = element('li');
      const title = thread.turns[0].question;
      const button = element('button', 'kb-conversation');
      button.type = 'button';
      button.dataset.conversation = thread.id;
      button.title = title;
      if (thread === active) button.setAttribute('aria-current', 'true');
      const date = element('time', '', thread.updatedAt.slice(5, 10).replace('-', '/'));
      date.dateTime = thread.updatedAt;
      button.append(element('span', 'kb-conversation-title', title), date);
      item.append(button);
      return item;
    }));
    get('kb-conversation-empty').hidden = Boolean(rows.length);
    if (storageAvailable) {
      const notice = get('kb-storage-status');
      notice.textContent = '此浏览器已保存 ' + rows.length + ' 段对话';
      notice.hidden = !rows.length;
    }
    if (selected) [...conversationList.querySelectorAll('button')].find(button =>
      button.dataset.conversation === selected)?.focus({preventScroll:true});
  }

  function showSidebar(open = false) {
    const drawer = narrowLayout.matches && open;
    sidebar.hidden = narrowLayout.matches && !drawer;
    sidebarBackdrop.hidden = !drawer;
    sidebarToggle.setAttribute('aria-expanded', String(drawer));
    get('kb-ask').querySelector('.kb-ask-main').inert = drawer;
  }

  function refreshControl() {
    const filled = Boolean(key.value.trim());
    const address = core.endpoint(base.value.trim());
    const modelName = model.value.trim();
    const busy = pendingCount > 0 || testing;
    send.disabled = !index || Boolean(active.pending) || testing;
    send.textContent = active.pending ? '生成中…' : '发送';
    exportChat.hidden = !active.turns.length;
    exportChat.disabled = Boolean(active.pending);
    clear.disabled = !filled || busy;
    test.disabled = !filled || !address || !modelName || busy;
    test.textContent = testing ? '测试中…' : '测试连接';
    for (const field of [key, base, model]) field.disabled = busy;
    const state = get('kb-ask-key-status');
    if (!address) state.textContent = '请核对接口地址';
    else if (!modelName) state.textContent = '待填写模型';
    else if (testing) state.textContent = '测试中';
    else if (filled && verified) state.textContent = '连接可用';
    else if (connectionError) state.textContent = '连接失败';
    else state.textContent = filled ? '待测试' : '待填写 Key';
    connection.dataset.state = verified ? 'online' : connectionError ? 'error' : filled ? 'pending' : 'local';
    testResult.textContent = connectionError || (verified ? '已收到模型回复。' : '');
  }

  function refreshFilterLabel() {
    const countValue = ['scope', ...retrievalFilters, 'limit', 'visible']
      .filter(name => active.filters[name] !== defaults[name]).length;
    const count = get('kb-ask-filter-count');
    count.hidden = !countValue;
    count.textContent = countValue;
    filterToggle.setAttribute('aria-label', countValue ? '搜索设置，已应用 ' + countValue + ' 项' : '搜索设置');
  }

  function fillFilters(values) {
    for (const [name, field] of Object.entries(controls)) field.value = values[name];
    if (!controls.visible.value) controls.visible.value = defaults.visible;
    if (pinnedSource) controls.scope.value = pinnedSource.kind === 'team' ? 'team' : 'public';
    controls.scope.disabled = Boolean(pinnedSource);
    filterError.hidden = true;
  }

  function setFilters(opened) {
    if (opened) {
      fillFilters(active.filters);
      connection.open = false;
    }
    filters.hidden = !opened;
    filterToggle.setAttribute('aria-expanded', String(opened));
    if (opened) (pinnedSource ? controls.type : controls.scope).focus({preventScroll:true});
  }

  function applyFilters() {
    const next = Object.fromEntries(Object.entries(controls).map(([name, field]) => [name, field.value.trim()]));
    if (next.from && next.to && next.from > next.to) {
      filterError.textContent = '起始日期须早于或等于结束日期。';
      filterError.hidden = false;
      controls.from.focus();
      return;
    }
    if (pinnedSource) next.scope = active.filters.scope;
    active.filters = next;
    saveConversation(active);
    refreshFilterLabel();
    if (!welcome.hidden) renderPrompts();
    setFilters(false);
    input.focus({preventScroll:true});
  }

  function questionButton(question, copy) {
    const button = element('button', '', question);
    button.type = 'button';
    if (copy) button.tabIndex = -1;
    return button;
  }

  function currentFilters() {
    return {...active.filters, sourceId: pinnedSource?.id,
      scope: pinnedSource ? (pinnedSource.kind === 'team' ? 'team' : 'public') : active.filters.scope};
  }

  function refreshPromptMotion() {
    let moving = false;
    for (const lane of prompts.children) {
      const track = lane.firstElementChild;
      const hasOverflow = track.firstElementChild.offsetWidth > lane.clientWidth;
      moving ||= hasOverflow;
      const running = hasOverflow && autoMotion.matches && !pausePrompts && !lane.querySelector('button:focus-visible');
      const wasRunning = lane.classList.contains('kb-prompt-loop');
      if (running === wasRunning) continue;
      const transform = getComputedStyle(track).transform;
      lane.classList.toggle('kb-prompt-loop', running);
      lane.scrollLeft = running || transform === 'none' ? 0 : -new DOMMatrixReadOnly(transform).m41;
    }
    promptMotion.hidden = !moving || !autoMotion.matches;
    promptMotion.textContent = pausePrompts ? '继续滚动' : '暂停滚动';
  }

  function renderPrompts() {
    if (!index || welcome.hidden) return;
    const options = currentFilters();
    const plan = JSON.stringify(options);
    if (plan !== promptPlan) {
      promptPlan = plan;
      quickAnswers.clear();
      const entries = [...(window.V5_FAQ || [])].sort((a,b) => (a.welcome || 100) - (b.welcome || 100));
      for (const {question} of entries) {
        const faq = index.faq(question, options);
        if (!faq) continue;
        const result = core.faqAnswer(faq, index.paragraphs(faq.records, question));
        if (result.status === 'answer') quickAnswers.set(question, {faq, result});
      }
      const questions = [...quickAnswers.keys()];
      const count = Math.min(3, Math.ceil(questions.length / 4));
      const lanes = Array.from({length:count}, (_, row) => {
        const lane = element('div', 'kb-prompt-lane');
        const track = element('div', 'kb-prompt-track');
        const group = element('div', 'kb-prompt-group');
        const copy = element('div', 'kb-prompt-group kb-prompt-repeat');
        copy.setAttribute('aria-hidden','true');
        for (const question of questions.filter((_, i) => i % count === row)) {
          group.append(questionButton(question));
          copy.append(questionButton(question, true));
        }
        track.append(group, copy);
        lane.append(track);
        return lane;
      });
      prompts.replaceChildren(...lanes);
    }
    refreshPromptMotion();
  }

  function getCorpus() {
    return corpus ??= JSON.parse(get('public-qa-index').textContent);
  }

  function hasSource(id) {
    if (index) return Boolean(index.source(id));
    try {
      return [...window.V5_LIBRARY.team.documents, ...window.V5_LIBRARY.team.archiveDocuments]
        .some(document => document.id === id) ||
        getCorpus().records.some(record => record.id === id);
    } catch {
      return false;
    }
  }

  function setSource(source) {
    pinnedSource = source;
    active.sourceId = source?.id || '';
    if (source) {
      controls.scope.value = source.kind === 'team' ? 'team' : 'public';
      sourceLink.textContent = source.title;
      sourceLink.href = '#knowledge/' + encodeURIComponent(source.id);
    } else {
      controls.scope.value = active.filters.scope;
      sourceLink.removeAttribute('href');
      sourceLink.textContent = '';
      if (input.value === articlePrompt) input.value = '';
    }
    sourceBar.hidden = !source;
    controls.scope.disabled = Boolean(source);
    setFilters(false);
  }

  function chooseConversation(thread) {
    if (thread !== active) {
      active.draft = input.value;
      active.scrollTop = transcript.scrollTop;
      active = thread;
    }
    input.value = thread.draft || '';
    setSource(index?.source(thread.sourceId) || null);
    availability.hidden = true;
    history.replaceChildren(...thread.turns.map(renderTurn));
    welcome.hidden = Boolean(thread.turns.length);
    renderPrompts();
    transcript.scrollTop = thread.scrollTop ?? transcript.scrollHeight;
    refreshFilterLabel();
    refreshControl();
    renderConversationList();
    saveSelection();
  }

  function setConversationLocation() {
    const suffix = active.sourceId ? '/' + encodeURIComponent(active.sourceId) : '';
    window.history.replaceState(window.history.state, '', '#knowledge/ask' + suffix);
  }

  function open(sourceId) {
    window.scrollTo({top: 0, behavior: 'instant'});
    get('kb-ask-title').focus({preventScroll:true});
    if (!index) {
      try {
        const faqs = window.V5_FAQ || [];
        const library = window.V5_LIBRARY;
        index = core.createIndex(getCorpus(), library.team, [...library.documents, ...library.archives], faqs, library.articles);
        const dated = get('kb-ask-date');
        dated.textContent = index.teamCount + ' 篇团队文档 · 公开资料截至 ' + index.asOf.replaceAll('-', '.');
        dated.hidden = false;
        for (const [name, list] of Object.entries({
          author: index.facets.authors, type: index.facets.types, tag: index.facets.tags
        })) {
          for (const value of list.sort((a, b) => a.localeCompare(b, 'zh-Hans'))) {
            controls[name].append(new Option(value, value));
          }
        }
      } catch {
        availability.textContent = '这份页面缺少问答索引，请打开重新生成的 V5 页面。';
        availability.hidden = false;
      }
    }
    if (!index) return;
    const source = sourceId && index.source(sourceId);
    if (source && source.id !== active.sourceId) {
      chooseConversation(createConversation(source.id));
      input.focus({preventScroll:true});
    } else if (!initialized) {
      chooseConversation(active);
    }
    initialized = true;
    showSidebar();
    setConversationLocation();
    renderPrompts();
    refreshControl();
  }

  function validReference(ref) {
    return ref && Number.isInteger(ref.number) &&
      /^(?:#knowledge\/[\w%.-]+(?:\/\d+)?|#gameplay\/[a-z0-9-]+)$/.test(ref.href || '');
  }

  const articleHref = ref => ref.href.replace(/\/\d+$/, '');

  function answerBody(target, value, references) {
    const byNumber = new Map(references.flatMap(group => group.refs.map(ref => [String(ref.number), {ref, group}])));
    function appendInline(node, text) {
      const chunks = text.replace(/\*\*([^*\n]+)\*\*/g, '$1').split(/(\[\d{1,3}\](?:[ \t]*\[\d{1,3}\])*)/g);
      for (const [index, chunk] of chunks.entries()) {
        if (index % 2 === 0) {
          node.append(document.createTextNode(chunk));
          continue;
        }
        const seen = new Set();
        for (const [raw, number] of chunk.matchAll(/\[(\d+)\]/g)) {
          const match = byNumber.get(String(Number(number)));
          if (!match) {
            node.append(document.createTextNode(raw));
            continue;
          }
          const {ref, group} = match;
          if (seen.has(group.href)) continue;
          seen.add(group.href);
          const anchor = element('a', 'kb-citation', '[' + group.number + ']');
          anchor.href = ref.href;
          anchor.title = [ref.title, ref.label].filter(Boolean).join(' · ');
          node.append(anchor);
        }
      }
    }
    const lines = String(value || '').split(/\r?\n/);
    const cells = line => (line || '').trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/)
      .map(cell => cell.trim().replaceAll('\\|', '|'));
    function paragraph(start, end) {
      const text = lines.slice(start, end).join('\n').trim();
      if (!text) return;
      const node = element('p');
      appendInline(node, text);
      target.append(node);
    }
    let start = 0;
    for (let i = 0; i < lines.length; i++) {
      const headings = cells(lines[i]);
      const separator = cells(lines[i + 1]);
      if (headings.length < 2 || separator.length !== headings.length ||
          !separator.every(cell => /^:?-{3,}:?$/.test(cell))) continue;
      let next = i + 2;
      if (cells(lines[next]).length !== headings.length) continue;
      paragraph(start, i);
      const wrap = element('div', 'kb-table');
      const table = element('table');
      const head = table.createTHead().insertRow();
      for (const heading of headings) {
        const cell = element('th');
        cell.scope = 'col';
        appendInline(cell, heading);
        head.append(cell);
      }
      const body = table.createTBody();
      while (cells(lines[next]).length === headings.length) {
        const row = body.insertRow();
        for (const cell of cells(lines[next])) appendInline(row.insertCell(), cell);
        next++;
      }
      wrap.append(table);
      target.append(wrap);
      start = next;
      i = next - 1;
    }
    paragraph(start, lines.length);
  }

  function groupReferences(refs, offset = 0) {
    const groups = new Map();
    for (const ref of refs) {
      const href = articleHref(ref);
      if (!groups.has(href)) groups.set(href, {href, number: groups.size + offset + 1, refs: []});
      groups.get(href).refs.push(ref);
    }
    return [...groups.values()];
  }

  function sourceList(groups) {
    const list = element('ol', 'kb-source-cards');
    for (const group of groups) {
      const [ref] = group.refs;
      const row = element('li', '');
      row.value = group.number;
      const line = element('div', 'kb-source-line');
      const text = element('div', 'kb-source-label');
      const link = element('a', 'kb-answer-source', ref.title);
      link.href = group.href;
      const date = ref.date ? [ref.dateBasis, ref.date.replaceAll('-', '.')].filter(Boolean).join(' ') : '';
      const subtitle = [ref.scope, ref.category, ref.author, ref.version, date].filter(Boolean).join(' · ');
      text.append(link, element('span', 'kb-answer-meta', subtitle));
      line.append(text);
      row.append(line);
      const excerpts = [...new Map(group.refs.filter(item => item.excerpt)
        .map(item => [item.href + '\n' + item.excerpt, item])).values()].slice(0, 3);
      if (excerpts.length) {
        const first = excerpts[0].excerpt;
        const preview = element('p', 'kb-source-preview', first.length > 100 ? first.slice(0, 100) + '…' : first);
        const quotes = element('div', 'kb-answer-excerpt');
        for (const item of excerpts) {
          const original = element('a', 'kb-excerpt-original', item.label || item.previewLabel);
          original.href = item.href;
          quotes.append(original, element('p', '', item.excerpt));
        }
        quotes.hidden = true;
        const toggle = element('button', 'kb-excerpt-toggle', ref.previewLabel);
        toggle.type = 'button';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', () => {
          quotes.hidden = !quotes.hidden;
          preview.hidden = !quotes.hidden;
          toggle.setAttribute('aria-expanded', String(!quotes.hidden));
          toggle.textContent = quotes.hidden ? ref.previewLabel : '收起';
        });
        line.append(toggle);
        row.append(preview, quotes);
      }
      list.append(row);
    }
    return list;
  }

  function appendSources(parent, groups, visible) {
    parent.append(sourceList(groups.slice(0, visible)));
    const remaining = groups.length - visible;
    if (remaining <= 0) return;
    const rest = element('details', 'kb-source-more');
    const summary = element('summary', '', '展开其余 ' + remaining + ' 篇');
    rest.addEventListener('toggle', () => {
      summary.textContent = (rest.open ? '收起其余 ' : '展开其余 ') + remaining + ' 篇';
    });
    rest.append(summary, sourceList(groups.slice(visible)));
    parent.append(rest);
  }

  function answerFigures(node, refs) {
    const images = index.figures(refs);
    if (!images.length) return;
    const gallery = element('div', 'kb-answer-figures');
    for (const {src, href, title} of images) {
      const figure = element('figure', 'kb-answer-figure');
      const preview = element('button', 'kb-figure');
      preview.type = 'button';
      preview.setAttribute('aria-label', '查看大图 · ' + title);
      preview.setAttribute('aria-haspopup', 'dialog');
      preview.setAttribute('aria-controls', 'kb-zoom');
      const img = element('img');
      img.alt = title + ' 的原文配图';
      img.src = src;
      img.loading = 'lazy';
      img.decoding = 'async';
      preview.append(img, element('span', 'kb-preview-label', '查看大图'));
      const caption = element('figcaption');
      const original = element('a', '', '查看原文');
      original.href = href;
      caption.append(original);
      figure.append(preview, caption);
      gallery.append(figure);
    }
    node.append(gallery);
  }

  function answerCard(node, result, visible = 3) {
    const refs = Array.isArray(result.references) ? result.references.filter(validReference) : [];
    const cited = refs.filter(ref => !ref.lead);
    const groups = groupReferences(cited);
    const citedArticles = new Set(groups.map(group => group.href));
    const leads = groupReferences(refs.filter(ref => ref.lead && !citedArticles.has(articleHref(ref))), groups.length);
    const body = element('div', 'kb-answer-body');
    answerBody(body, result.answer, result.status === 'answer' ? groups : []);
    visible = visible === 2 ? 2 : 3;
    node.classList.remove('kb-answer-pending');
    node.replaceChildren();
    if (result.label) node.append(element('p', 'kb-answer-scope', result.label));
    if (result.notice) node.append(element('p', 'kb-answer-notice', result.notice));
    node.append(body);
    if (cited.length) answerFigures(node, cited);
    if (result.lookup) {
      const lookup = element('details', 'kb-lookup-details');
      lookup.append(element('summary', '', '本轮检索'), element('p', '', result.lookup));
      node.append(lookup);
    }
    if (groups.length) {
      node.append(element('h3', 'kb-sources-heading', '原文依据（' + groups.length + ' 篇）'));
      appendSources(node, groups, visible);
    }
    if (leads.length) {
      const other = element('details', 'kb-source-leads');
      other.open = !cited.length;
      const label = result.label === '站内资料目录' ? '目录示例' : '相关资料';
      other.append(element('summary', '', label + '（' + leads.length + '）'));
      appendSources(other, leads, visible);
      node.append(other);
    }
  }

  function lookupSummary(selection) {
    if (!selection.lookup) return '';
    const {checked, targets, from, to, fixedScope, followed, source, limit} = selection.lookup;
    const labels = {public: '公开资料', team: '团队资料'};
    const matches = checked.map(source => labels[source] + ' ' +
      selection.records.filter(record => (record.kind === 'team') === (source === 'team')).length + ' 条');
    return [
      source ? '当前篇目 ' + source : (fixedScope ? '手动指定 ' : '智能选择 ') + checked.map(kind => labels[kind]).join('、'),
      targets.length ? (followed ? '沿用话题 ' : '查找对象 ') + targets.join('、') : '',
      from || to ? '日期 ' + (from || '不限起始') + ' 至 ' + (to || '不限结束') : '',
      limit ? '本轮最多检索 ' + limit + ' 条' : '',
      '选入 ' + matches.join('、')
    ].filter(Boolean).join('。') + '。';
  }

  function catalogAnswer(options) {
    const groups = index.catalog(options).filter(group => group.count);
    const filtered = options.sourceId || options.scope !== 'smart' || retrievalFilters.some(name => options[name]);
    const counts = groups.map(({name, count, unit}) => name + ' ' + count + ' ' + unit).join('、');
    return {
      status: 'answer', label: '站内资料目录',
      answer: counts ? (filtered ? '当前范围收录' : '这里收录') + counts + '。\n\n' +
        '可以在「知识库」按文章标题、作者、产品或主题查找。下方是目录里的几篇示例。' :
        '当前搜索设置下没有匹配资料。可以放宽筛选条件，再看收录目录。',
      references: core.references(groups.map(group => group.sample)).map(ref => ({...ref, lead: true}))
    };
  }

  class ModelError extends Error {}

  function modelFailure(error) {
    if (error instanceof ModelError) return error.message;
    if (error.name === 'TimeoutError') return '百炼请求超时，可以稍后再试。';
    return '浏览器未能读取百炼响应，请检查网络和接口地址。';
  }

  async function requestModel(payload, timeout = 40000) {
    const endpoint = core.endpoint(base.value.trim());
    try {
      if (!endpoint || !payload.model) throw new ModelError('请核对百炼的接口地址和模型名称。');
      const response = await fetch(endpoint, {
        method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + key.value.trim()},
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeout),
      });
      if (!response.ok) {
        const errors = {
          400: '百炼拒绝了请求，请核对模型名称和接口设置。',
          401: '百炼鉴权失败，请核对 Key 是否有效，以及 Base URL 是否对应所属地域和套餐。',
          403: '当前 Key 的模型调用权限受限，请核对工作空间或模型权限。',
          404: '找不到接口或模型，请核对 Base URL 和模型名称。',
          429: '百炼达到调用额度或频率限制，可以稍后再试。',
        };
        throw new ModelError(errors[response.status] || '百炼暂时无法响应（HTTP ' + response.status + '）。');
      }
      const value = await response.json().catch(error => {
        if (error instanceof SyntaxError) return null;
        throw error;
      });
      const answer = value?.choices?.[0]?.message?.content;
      if (value?.error || typeof answer !== 'string' || !answer.trim()) {
        throw new ModelError('接口未返回可读的模型回复，请核对模型设置。');
      }
      verified = true;
      connectionError = '';
      return answer.trim();
    } catch (error) {
      verified = false;
      connectionError = modelFailure(error);
      throw error;
    }
  }

  async function testConnection() {
    if (test.disabled) return;
    verified = false;
    connectionError = '';
    testing = true;
    refreshControl();
    try {
      await requestModel(core.connectionBody(model.value.trim()), 20000);
    } catch {
      // requestModel records a user-readable failure for the connection panel.
    } finally {
      testing = false;
      refreshControl();
    }
  }

  async function generalAnswer(question, prior, online, progress, thread) {
    const label = '通用回答';
    if (!online) return {
      label: '离线问答', answer: '可以先问常见问题或查站内资料。连接可用时，还能讨论这个话题或起草文字。'
    };
    progress('正在回答…');
    const answer = await requestModel(core.conversationBody(question, prior, model.value.trim()));
    thread.previous = {question, answer, route: 'general'};
    return {status: 'answer', label, answer};
  }

  function explainLocally(prior, options, table) {
    const faq = index.faq(prior.question, options);
    if (faq?.entry.explanation) {
      const variant = {...faq, entry: {...faq.entry, answer: faq.entry.explanation}};
      const result = core.faqAnswer(variant, index.paragraphs(faq.records, prior.question));
      const anchors = new Set(prior.claims?.flatMap(claim => claim.proofs.map(ref => ref.href)));
      if (result.status === 'answer' && !result.insufficient && result.references.every(ref => anchors.has(ref.href))) {
        return result;
      }
    }
    return core.localRevision(prior, table, true);
  }

  async function answerIntent(question, intent, options, prior, settings, progress, thread) {
    if (options.sourceId && ['general', 'clarify'].includes(intent.kind)) {
      intent = {kind: 'knowledge', query: '', follow: false};
    }
    if (intent.kind === 'social' || intent.kind === 'clarify') {
      return {
        status: 'answer',
        label: intent.kind === 'clarify' ? '确认问题' : options.online ? '通用回答' : '离线问答',
        answer: intent.reply
      };
    }
    const explain = intent.kind === 'explain';
    const more = intent.kind === 'more';
    const revision = intent.kind === 'revision' || explain;
    if (more && !prior.question) return {
      status: 'unmatched', label: '继续对话', mode: 'offline',
      answer: '你想看哪个主题的更多资料？说一下产品、玩法或文章名称就可以。'
    };
    if (revision && !prior.answer || intent.follow && !prior.question && !index.hasTarget(question)) return {
      label: '继续对话',
      answer: thread.previous?.answer ? '当前资料范围或筛选已更改。可先按新条件查询，再接着问。' :
        explain ? '你想了解哪段回答或哪份资料？可以直接说名字，也可以打开左侧的原对话继续问。' :
          '先问一个问题，或粘贴想整理的内容。'
    };
    if (intent.kind === 'general' || (revision || more) && prior.route === 'general') {
      return generalAnswer(question, prior, options.online, progress, thread);
    }
    progress(more ? '正在按当前设置查找更多资料…' : revision ? '正在接续上一轮回答…' : '正在查找资料…');
    const selection = revision
      ? {route: prior.route, records: prior.sources || [], topic: prior.topic, query: prior.query, seen: prior.seen}
      : index.search(question, prior.route === 'general' ? {} : prior, options, intent);
    const {route} = selection;
    const label = route === 'team' ? '团队资料' : route === 'mixed' ? '团队与公开资料' : '公开资料';
    if (!selection.records.length) {
      const filtered = retrievalFilters.some(name => options[name]);
      return {
        status: 'unmatched', label, lookup: lookupSummary(selection),
        ...(more ? {mode: 'offline'} : {}),
        answer: more ? '按当前搜索设置，暂时没有找到更多与上一话题相关的资料。' :
          options.sourceId ? '这篇资料里没有匹配内容。可以调整筛选，或恢复全库后再查。' :
          selection.publicOnlyConflict ? '查阅团队文档时，可切换资料范围。' :
          filtered ? '本轮筛选下没有找到匹配资料，可以调整筛选条件。' :
            '本轮没有找到能支持回答的原文。可以补充产品全称、版本或要查的资料类型。'
      };
    }
    if (options.online && (selection.overview || revision)) selection.records = selection.records.slice(0, 16);
    const {records} = selection;
    const proofs = revision ? (prior.claims || []).flatMap(claim => claim.proofs) : undefined;
    const evidenceQuery = more ? selection.query : revision ? prior.question : question;
    const paragraphs = index.paragraphs(records, evidenceQuery, proofs, selection.omitted);
    const table = intent.table || /表格|对比表|对照表/.test(question);
    let result;
    let synthesized = options.online && paragraphs.length > 0;
    if (synthesized) {
      progress('正在对照原文整理结论…');
      const context = more ? {question: selection.query, topic: selection.topic} :
        revision || selection.context ? prior : undefined;
      const modelName = model.value.trim();
      const payload = core.requestBody(question, context, index.asOf, paragraphs, modelName, revision, explain);
      const draft = core.readDraft(await requestModel(payload), paragraphs, question);
      let verification = '';
      if (draft?.claims.length) {
        progress('正在逐条核对结论…');
        try {
          verification = await requestModel(core.verificationBody(question, draft, modelName), 25000);
        } catch {
          verification = '';
        }
      }
      result = core.verifiedAnswer(draft, verification, records, paragraphs, table);
    }
    let notice = '';
    if (!synthesized || (explain || more) && result.status !== 'answer') {
      if (synthesized) notice = more ? '在线补充未通过核对，以下是本轮找到的原文摘录。' :
        '在线解释未通过核对，以下沿用上一轮有依据的内容。';
      synthesized = false;
      result = explain ? explainLocally(prior, options, table) : revision ? core.localRevision(prior, table) :
        core.localAnswer(selection, paragraphs, evidenceQuery, table);
    }
    if (!revision && !paragraphs.length) result.answer = '找到了相关收录摘要，可以先看下方资料。原文细节暂无法核对。';
    if (result.status === 'answer') {
      thread.previous = core.rememberAnswer(revision || more ? prior.question : question, result, selection, settings);
    } else if (more && result.references.length) {
      thread.previous.seen = [...new Set([...(prior.seen || []), ...result.references.map(ref => ref.href)])];
    }
    const suffix = result.status === 'insufficient' ? ' · 依据不足' : synthesized ? ' · 已核对原文' : explain ? ' · 接续解读' : ' · 资料摘录';
    return {...result, lookup: lookupSummary(selection), label: label + suffix, notice,
      ...((explain || more) && !synthesized ? {mode: 'offline'} : {})};
  }

  function retrievalSettings(options) {
    return JSON.stringify([options.scope, options.sourceId || null, ...retrievalFilters.map(name => options[name]), options.dateBasis]);
  }

  function restoreSettings(value) {
    try {
      const stored = JSON.parse(value);
      return Array.isArray(stored) ? JSON.stringify(stored.slice(0, retrievalFilters.length + 3)) : '';
    } catch {
      return '';
    }
  }

  function restorePrevious(thread) {
    const {revision, sourceIds, ...state} = thread.context || {};
    if (revision !== libraryRevision || !Array.isArray(sourceIds)) return {};
    if (state.answer) return {
      ...state, settings: restoreSettings(state.settings), sources: sourceIds.map(id => index.record(id)).filter(Boolean),
      seen: Array.isArray(state.seen) ? state.seen : (state.claims || []).flatMap(claim => claim.proofs.filter(validReference).map(ref => ref.href))
    };
    // Earlier builds saved empty context after a missed lookup. Recover the last usable evidence from that conversation.
    for (let i = thread.turns.length - 1; i >= 0; i--) {
      const turn = thread.turns[i];
      if (turn.outcome !== 'answer' || !turn.filters) continue;
      const refs = (turn.references || []).filter(ref => validReference(ref) && !ref.lead);
      if (!refs.length) continue;
      const settings = retrievalSettings(turn.filters);
      const faq = index.faq(turn.question, turn.filters);
      if (faq) {
        const result = core.faqAnswer(faq, index.paragraphs(faq.records, turn.question));
        if (result.status === 'answer') return core.rememberAnswer(turn.question, result, faq, settings);
      }
      const records = [...new Set(refs.map(ref => ref.recordId))].map(id => index.record(id)).filter(Boolean);
      const paragraphs = index.paragraphs(records, turn.question, refs);
      const kinds = new Set(records.map(record => record.kind === 'team' ? 'team' : 'public'));
      const selection = {records, route: kinds.size > 1 ? 'mixed' : [...kinds][0]};
      const result = core.localAnswer(selection, paragraphs, turn.question);
      if (result.status === 'answer') return core.rememberAnswer(turn.question, result, selection, settings);
    }
    return {};
  }

  function faqResponse(thread, question, settings, preset, notice = '') {
    const {result, faq} = preset;
    if (result.status === 'answer') thread.previous = core.rememberAnswer(question, result, faq, settings);
    return {...result, notice, mode:'offline', label:result.status === 'answer' ? '离线问答' : '离线问答 · 依据不足'};
  }

  function caseFact(question, options) {
    if (options.sourceId || options.from || options.to || options.type || options.author || options.tag ||
        options.include?.length || options.exclude?.length || options.version || options.scope === 'team') return null;
    const fields = [
      ['下载量', /下载量|下载数|多少下载|下载了?多少/],
      ['销量', /销量|卖了?多少|售出多少/],
      ['试玩人数', /试玩人数|试玩.*多少|多少人.*试玩/],
      ['愿望单', /愿望单/],
      ['活动参与人数', /参与人数|多少人.*参与|参与.*多少人/],
      ['弹幕总数', /弹幕.*(?:数量|总数|多少)|多少.*弹幕/]
    ].filter(([, pattern]) => pattern.test(question)).map(([name]) => name);
    const metric = fields.length || /市场数据|规模数据/.test(question);
    const platform = /什么平台|哪个平台|哪些平台|支持.*平台|在哪.*(?:玩|下载|体验)|哪里.*(?:玩|下载|体验)|试玩入口/.test(question);
    if (!metric && !platform) return null;
    const normalize = value => String(value).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const request = normalize(question);
    const matches = window.V5_LIBRARY.cases.filter(entry => {
      const aliases = [entry.title, ...entry.title.split(/[《》]/), ...(entry.aliases || [])].map(normalize);
      return aliases.some(alias => alias.length >= 3 && request.includes(alias));
    });
    if (matches.length !== 1) return null;
    const entry = matches[0];
    const figures = [entry.market, ...(entry.market_details || [])].filter(Boolean);
    const matching = fields.length ? figures.filter(row => fields.includes(row.metric)) : figures;
    const missing = fields.filter(field => !matching.some(data => data.metric === field));
    const marketLines = matching.map(data =>
      data.metric + ' ' + data.label + '。统计范围为' + data.scope + (data.date ? '，披露日为 ' + data.date : '') + '。');
    if (!matching.length || missing.length) {
      marketLines.push(entry.stage === '团队策划' ? '这条是团队策划，商业数据不适用。'
        : '案例表暂未核到可引用的' + (missing.join('和') || '市场数据') + '。');
    }
    const market = marketLines.join('\n');
    const access = entry.entries.length ? '已核到的入口有 ' +
      entry.entries.map(link => link.platform + '（' + link.label + '）').join('、') + '。'
      : '已登记' + (entry.platforms.length ? entry.platforms.join('、') : '来源线索') + '，体验入口待核对。';
    const statements = [metric && market, platform && access].filter(Boolean).join('\n\n');
    return {status:'answer', label:'玩法案例', mode:'offline', answer:statements + ' [1]', references:[{
      number:1, title:entry.title, category:'玩法案例', href:'#gameplay/' + entry.id,
      date:entry.updated, dateBasis:'收录日', excerpt:statements, previewLabel:'案例与来源'
    }]};
  }

  async function respond(question, options, progress, thread, preset) {
    const settings = retrievalSettings(options);
    if (preset) return faqResponse(thread, question, settings, preset);
    const previous = thread.previous || restorePrevious(thread);
    if (previous.question) thread.previous = previous;
    const {question: lastQuestion, topic, query, route, seen} = previous;
    const prior = !options.sourceId && route === 'general' || previous.settings === settings ? previous :
      route === 'general' ? {} : {question: lastQuestion, topic, query, route, seen};
    const fixed = index.fixedIntent(question);
    let notice = options.online && !navigator.onLine ? '当前网络不可用，已切换到离线。' : '';
    if (fixed?.kind === 'social') return {status: 'answer', label: '知识库助手', answer: fixed.reply, mode: 'offline'};
    if (fixed?.kind === 'catalog') return {...catalogAnswer(options), notice, mode: 'offline'};
    const fact = caseFact(question, options);
    if (fact) return fact;
    if (options.online && navigator.onLine) {
      try {
        let intent = fixed;
        if (!intent) {
          progress('正在理解问题…');
          const intentContext = !prior.answer && index.hasTarget(question) ? {} : prior;
          const inferred = core.readIntent(await requestModel(
            core.intentBody(question, intentContext, options.scope, model.value.trim(), index.source(options.sourceId)?.title), 15000));
          if (!inferred) throw new ModelError('百炼未能识别本轮问题。');
          intent = index.guardIntent(question, inferred);
        }
        const result = await answerIntent(question, intent, options, prior, settings, progress, thread);
        return {mode: 'online', ...result};
      } catch (error) {
        notice = modelFailure(error) + ' 已切换到离线。';
      }
    }
    const localOptions = {...options, online: false};
    const faq = index.faq(question, localOptions);
    if (faq) {
      const result = core.faqAnswer(faq, index.paragraphs(faq.records, question));
      return faqResponse(thread, question, settings, {result, faq}, notice);
    }
    const localIntent = fixed || index.offlineIntent(question, prior);
    return {...await answerIntent(question, localIntent, localOptions, prior, settings, progress, thread), notice, mode: 'offline'};
  }

  function redact(requestKey) {
    return value => {
      const text = String(value ?? '');
      return (requestKey ? text.replaceAll(requestKey, '[已隐藏 Key]') : text)
        .replace(/\bsk-[A-Za-z0-9._-]{12,}/g, '[已隐藏 Key]');
    };
  }

  function persistedReference(ref, clean) {
    const fields = ['title', 'author', 'version', 'label', 'href', 'date', 'dateBasis',
      'category', 'scope', 'previewLabel', 'excerpt', 'recordId', 'quote'];
    return {
      ...Object.fromEntries(fields.filter(name => ref[name] != null).map(name => [name, clean(ref[name])])),
      number: ref.number, position: ref.position, lead: Boolean(ref.lead)
    };
  }

  function captureContext(thread, clean) {
    const previous = thread.previous;
    if (!previous?.question || !previous.answer) return;
    thread.context = {
      revision: libraryRevision, question: clean(previous.question), answer: clean(previous.answer),
      route: previous.route, topic: clean(previous.topic), settings: clean(previous.settings),
      query: clean(previous.query), seen: (previous.seen || []).map(clean),
      documents: previous.documents || [], sourceIds: (previous.sources || []).map(source => source.id),
      insufficient: Boolean(previous.insufficient),
      claims: previous.claims?.map(claim => ({
        text: clean(claim.text), proofs: claim.proofs.filter(validReference).map(ref => persistedReference(ref, clean))
      }))
    };
  }

  function finishTurn(turn, result, clean) {
    Object.assign(turn, {
      answer: clean(result.answer), label: clean(result.label), mode: result.mode,
      outcome: result.checkUnavailable ? 'verification_unavailable' : result.status || (result.mode === 'failed' ? 'error' : 'answer'),
      insufficient: Boolean(result.insufficient), lookup: clean(result.lookup), notice: clean(result.notice),
      references: (result.references || []).filter(validReference).map(ref => persistedReference(ref, clean))
    });
  }

  function exportConversation() {
    if (exportChat.disabled || !active.turns.length) return;
    const now = new Date();
    const turns = active.turns.map(({id, label, references, ...turn}) => ({
      ...turn, references: (references || []).map(ref => ({
        number: ref.number, title: ref.title, author: ref.author, version: ref.version,
        section: ref.label, paragraph: ref.position ?? null, href: ref.href, role: ref.lead ? 'related' : 'evidence'
      }))
    }));
    const payload = {format_version: 1, exported_at: now.toISOString(), data_as_of: index.asOf, turns};
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2) + '\n'], {type:'application/json'}));
    const download = element('a');
    download.href = url;
    download.download = '世界模型观察-V5-问答-' + now.toLocaleDateString('sv-SE') + '.json';
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = '已导出当前对话';
  }

  function renderTurn(turn) {
    const article = element('article', 'kb-turn');
    article.dataset.turn = turn.id;
    const heading = element('h3', 'kb-user-question', turn.question);
    const row = element('div', 'kb-assistant-row');
    const mark = element('span', 'kb-chat-mark');
    mark.setAttribute('aria-hidden', 'true');
    const answer = element('div', 'kb-ask-answer');
    if (turn.outcome === 'pending') {
      answer.classList.add('kb-answer-pending');
      answer.append(element('p', 'kb-answer-body', turn.progress || '正在回答…'));
    } else {
      answerCard(answer, {...turn, status:turn.outcome}, Number(turn.filters?.visible) || 3);
    }
    row.append(mark, answer);
    article.append(heading, row);
    return article;
  }

  async function sendQuestion(question, preset) {
    question = question.trim();
    if (!question || question.length > 400 || send.disabled) return;
    const thread = active;
    const options = currentFilters();
    const requestKey = key.value.trim();
    const clean = redact(requestKey);
    const askedAt = new Date().toISOString();
    options.online = Boolean(requestKey) && !preset;
    const fields = ['scope', ...retrievalFilters, 'dateBasis', 'limit', 'visible', 'sourceId'];
    const turn = {
      id: crypto.randomUUID(), asked_at: askedAt, question: clean(question),
      outcome:'pending', filters: Object.fromEntries(fields.map(name => [name, clean(options[name])])),
      references: []
    };
    availability.hidden = true;
    setFilters(false);
    connection.open = false;
    pendingCount++;
    thread.pending = turn.id;
    thread.turns.push(turn);
    thread.updatedAt = askedAt;
    thread.draft = '';
    welcome.hidden = true;
    const bubble = renderTurn(turn);
    history.append(bubble);
    input.value = '';
    saveConversation(thread);
    saveSelection();
    renderConversationList();
    refreshControl();
    status.textContent = '正在回答';
    transcript.scrollTop += bubble.getBoundingClientRect().top - transcript.getBoundingClientRect().top - 14;
    const visibleTurn = () => active === thread && history.querySelector('[data-turn="' + turn.id + '"]');
    try {
      const result = await respond(question, options, message => {
        turn.progress = message;
        const pending = visibleTurn();
        if (pending) {
          pending.querySelector('.kb-answer-body').textContent = message;
          status.textContent = message;
        }
      }, thread, preset);
      finishTurn(turn, result, clean);
      captureContext(thread, clean);
    } catch {
      const message = '暂时无法整理问答，可以在知识库按文档名或关键词查阅。';
      finishTurn(turn, {answer:message, label:'暂无法回答', mode:'failed'}, clean);
    } finally {
      pendingCount--;
      thread.pending = null;
      delete turn.progress;
      const shown = visibleTurn();
      if (shown) {
        shown.replaceWith(renderTurn(turn));
        status.textContent = turn.outcome === 'answer' ? '回答已生成' : turn.answer;
      }
      saveConversation(thread);
      refreshControl();
    }
  }

  for (const field of [key, base, model]) {
    field.addEventListener('input', () => {
      verified = false;
      connectionError = '';
      refreshControl();
    });
  }
  clear.addEventListener('click', () => {
    key.value = '';
    verified = false;
    connectionError = '';
    refreshControl();
    key.focus();
  });
  test.addEventListener('click', testConnection);
  exportChat.addEventListener('click', exportConversation);
  document.addEventListener('click', event => {
    if (connection.open && !connection.contains(event.target)) connection.open = false;
    if (!filters.hidden && !filters.contains(event.target) && !filterToggle.contains(event.target)) setFilters(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!sidebarBackdrop.hidden) {
      showSidebar();
      sidebarToggle.focus();
      return;
    }
    if (connection.open) {
      connection.open = false;
      connection.querySelector('summary').focus();
    }
    if (!filters.hidden) {
      setFilters(false);
      filterToggle.focus();
    }
  });
  newChat.addEventListener('click', () => {
    chooseConversation(createConversation());
    setConversationLocation();
    showSidebar();
    input.focus({preventScroll:true});
    status.textContent = '已开始新对话';
  });
  conversationList.addEventListener('click', event => {
    const button = event.target.closest('[data-conversation]');
    const thread = conversations.get(button?.dataset.conversation);
    if (!thread) return;
    if (thread !== active) chooseConversation(thread);
    setConversationLocation();
    showSidebar();
    if (narrowLayout.matches) input.focus({preventScroll:true});
  });
  sidebarToggle.addEventListener('click', () => {
    showSidebar(sidebarBackdrop.hidden);
    if (!sidebarBackdrop.hidden) newChat.focus();
  });
  sidebarBackdrop.addEventListener('click', () => {
    showSidebar();
    sidebarToggle.focus();
  });
  get('kb-ask-source-clear').addEventListener('click', () => {
    setSource(null);
    saveConversation(active);
    setConversationLocation();
    renderPrompts();
    input.focus({preventScroll:true});
  });
  filterToggle.addEventListener('click', () => setFilters(filters.hidden));
  get('kb-ask-filter-close').addEventListener('click', () => {
    setFilters(false);
    filterToggle.focus();
  });
  get('kb-ask-filter-apply').addEventListener('click', applyFilters);
  get('kb-ask-reset').addEventListener('click', () => fillFilters(defaults));
  window.addEventListener('pagehide', () => {
    key.value = '';
    verified = false;
    connectionError = '';
  });
  window.addEventListener('pageshow', refreshControl);
  get('kb-ask-form').addEventListener('submit', event => {
    event.preventDefault();
    void sendQuestion(input.value);
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      get('kb-ask-form').requestSubmit();
    }
  });
  prompts.addEventListener('click', event => {
    const prompt = event.target.closest('button');
    if (!prompt) return;
    input.focus();
    const question = prompt.textContent.trim();
    const preset = quickAnswers.get(question);
    if (preset) void sendQuestion(question, preset);
  });
  promptMotion.addEventListener('click', () => {
    pausePrompts = !pausePrompts;
    refreshPromptMotion();
  });
  prompts.addEventListener('focusin', event => {
    if (!event.target.matches(':focus-visible')) return;
    refreshPromptMotion();
    event.target.scrollIntoView({block:'nearest', inline:'nearest'});
  });
  prompts.addEventListener('focusout', () => queueMicrotask(refreshPromptMotion));
  window.addEventListener('resize', refreshPromptMotion);
  autoMotion.addEventListener('change', refreshPromptMotion);
  narrowLayout.addEventListener('change', () => showSidebar());
  loadConversations();
  window.WorldModelAsk = {open, hasSource};
})();
