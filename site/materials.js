(() => {
  'use strict';

  const panel = $('reviews');
  const query = $('materials-query');
  const origin = $('materials-source');
  const product = $('materials-product');
  const list = $('research-report-list');
  const buttons = [...panel.querySelectorAll('[data-materials-kind]')];
  const internalBatches = new Set([...editorialInternalReviews.values()].map(({report}) => report.id));
  let kind = 'all';

  function teamDocumentCard({record, date, dateBasis}) {
    const day = date ? `<time datetime="${esc(date)}">${esc(dateBasis)} ${editorialDate(date)}</time>` : '';
    return `<article class="editorial-review-card" id="report-${esc(record.id)}">
      <header class="editorial-review-header"><span class="editorial-evidence-kind" data-kind="internal">${esc(record.type)}</span>${day}</header>
      <h3 tabindex="-1">${esc(record.title)}</h3>
      <p class="editorial-review-byline">${esc(record.authors.join('、'))}</p>
      <p>${esc(record.summary)}</p>
      <div class="editorial-review-footer"><a href="#knowledge/${esc(encodeURIComponent(record.id))}">站内阅读</a></div>
    </article>`;
  }

  const reportRows = WorldModelReports.rows().map(report => {
    const {batch, revision} = WorldModelReports.current(report);
    return {
      anchor: 'report-' + report.id, kind: internalBatches.has(report.id) ? 'evaluation' : 'research',
      source: 'internal', products: report.product_ids,
      date: revision.material_updated_at || batch.tested_to || batch.tested_from || '',
      text: WorldModelReports.searchable(report), markup: () => WorldModelReports.card(report)
    };
  });
  const reviewRows = editorial.reviews.map(review => ({
    anchor: 'review-' + review.id, kind: editorialIsNetworkReview(review) ? 'evaluation' : 'research',
    source: 'network', products: [review.product, ...(review.related_products || [])], date: review.date,
    text: [review.title, review.original_title, review.author, review.version, review.task, review.finding, review.topic].join(' '),
    markup: () => editorialReviewCard(review)
  }));
  const dates = new Map(window.V5_LIBRARY.team.documents.map(entry => [entry.id, entry]));
  const documentRows = window.V5_LIBRARY.documents.filter(record =>
    ['技术调研', '团队实测'].includes(record.type)).map(record => {
    const {date, dateBasis} = dates.get(record.id);
    return {
      anchor: 'report-' + record.id, kind: record.type === '团队实测' ? 'evaluation' : 'research',
      source: 'internal', products: record.products || [], date,
      text: [record.title, record.summary, ...record.authors, ...record.tags].join(' '),
      markup: () => teamDocumentCard({record, date, dateBasis})
    };
  });
  const rows = [...reportRows, ...reviewRows, ...documentRows].sort((a,b) =>
    b.date.localeCompare(a.date) || a.anchor.localeCompare(b.anchor));
  const byAnchor = new Map(rows.map(row => [row.anchor, row]));
  const products = [...new Set(rows.flatMap(row => row.products))]
    .map(id => [id, byId.get(id)?.name || id]).sort((a,b) => a[1].localeCompare(b[1], 'zh-Hans'));
  product.replaceChildren(new Option('全部产品', 'all'), ...products.map(([id, name]) => new Option(name, id)));

  function render() {
    const search = query.value.trim();
    const found = rows.filter(row =>
      (kind === 'all' || row.kind === kind) &&
      (origin.value === 'all' || row.source === origin.value) &&
      (product.value === 'all' || row.products.includes(product.value)) &&
      localMatches([row.text, ...row.products.map(id => byId.get(id)?.name)].join(' '), search)
    );
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.materialsKind === kind));
    $('materials-count').textContent = found.length + ' 项资料';
    $('editorial-spotlight').hidden = !spotlight || kind === 'research' || origin.value !== 'network' ||
      Boolean(search) || (product.value !== 'all' && product.value !== spotlight.product);
    list.innerHTML = found.map(row => row.markup()).join('') ||
      '<p class="editorial-empty">没有匹配的资料。</p>';
  }

  function open({category = 'all', source = 'all', productId, row} = {}) {
    kind = row?.kind || category;
    origin.value = row?.source || source;
    product.value = products.some(([id]) => productId === id) ? productId : 'all';
    query.value = '';
    closeDossier({history:false, restore:false});
    setWorkspaceView('reviews', {history:false, restore:false});
    render();
    if (row) requestAnimationFrame(() => {
      const card = $(row.anchor);
      const details = card?.querySelector('.report-summary');
      if (details) details.open = true;
      card?.scrollIntoView({block:'start', behavior:'instant'});
      card?.querySelector('h3').focus({preventScroll:true});
    });
  }

  window.showEditorialReviews = (productId, id, view = 'network') => {
    const row = id && byAnchor.get('review-' + id);
    if (id && !row) return;
    open({category:'evaluation', source:view, productId, row});
  };
  window.showLegacyReports = () => open({source:'internal'});
  window.revealResearchReport = id => {
    const row = byAnchor.get('report-' + id);
    if (!row) return false;
    const hash = '#report-' + encodeURIComponent(id);
    if (location.hash !== hash) history.pushState({workspace:'reviews'}, '', hash);
    open({row});
    return true;
  };

  for (const button of buttons) button.addEventListener('click', () => {
    kind = button.dataset.materialsKind;
    render();
  });
  query.addEventListener('input', render);
  origin.addEventListener('change', render);
  product.addEventListener('change', render);
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-open-report]');
    if (!target) return;
    event.preventDefault();
    window.revealResearchReport(target.dataset.openReport);
  });
  render();
})();
