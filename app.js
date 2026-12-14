'use strict';
(() => {
  const content = window.SITE_CONTENT;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const escape = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const external = 'target="_blank" rel="noopener noreferrer"';
  $('.skip-link').addEventListener('click', event => { event.preventDefault(); $('#main').focus(); });
  const navigationMore = $('.nav-more');
  document.addEventListener('click', event => { if (!navigationMore.contains(event.target) || event.target.closest('.nav-more a')) navigationMore.open = false; });
  navigationMore.addEventListener('keydown', event => { if (event.key === 'Escape') { navigationMore.open = false; $('summary', navigationMore).focus(); } });
  let activeYear = 'all';
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const transitions = new WeakMap();
  function revealContent(element) {
    transitions.get(element)?.cancel();
    if (motionPreference.matches || !element.animate) return;
    transitions.set(element, element.animate([
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 280, easing: 'cubic-bezier(.2,.7,.2,1)' }));
  }

  const multimodalScene = $('.multimodal-scene');
  const sceneTiles = $$('.image-patch,.text-tokens span', multimodalScene);
  const sceneSurfaces = $$('.modality-surface,.modality-link', multimodalScene);
  const sceneNoise = $$('.patch-noise', multimodalScene);
  let sceneAnimations = [];
  let sceneTransition = 0;
  function stopSceneTransition() {
    sceneTransition++;
    sceneAnimations.forEach(animation => animation.cancel());
    sceneAnimations = [];
    multimodalScene.classList.remove('is-transitioning');
    multimodalScene.classList.toggle('has-grid', multimodalScene.classList.contains('is-partitioned'));
  }
  multimodalScene.addEventListener('click', () => {
    const elements = [...sceneTiles, ...sceneSurfaces];
    const previous = elements.map(element => element.getBoundingClientRect());
    stopSceneTransition();
    const transition = sceneTransition;
    const partitioned = multimodalScene.classList.toggle('is-partitioned');
    multimodalScene.classList.add('is-transitioning', 'has-grid');
    multimodalScene.setAttribute('aria-pressed', partitioned);
    multimodalScene.setAttribute('aria-label', partitioned ? 'Restore complete image' : 'Reveal image patches');
    multimodalScene.title = partitioned ? 'Click to restore image' : 'Click to reveal patches';
    if (motionPreference.matches || !multimodalScene.animate) {
      multimodalScene.classList.remove('is-transitioning');
      multimodalScene.classList.toggle('has-grid', partitioned);
      return;
    }
    sceneAnimations = elements.map((element, index) => {
      const start = previous[index];
      const target = element.getBoundingClientRect();
      const from = { transform: `translate(${start.left - target.left}px, ${start.top - target.top}px)` };
      const to = { transform: 'translate(0, 0)' };
      if (index >= sceneTiles.length) {
        Object.assign(from, { width: `${start.width}px`, height: `${start.height}px` });
        Object.assign(to, { width: `${target.width}px`, height: `${target.height}px` });
      }
      const hold = partitioned ? .28 : 0;
      return element.animate([
        { ...from, offset: 0 },
        { ...from, offset: hold, easing: 'cubic-bezier(.4,0,.2,1)' },
        { ...to, offset: 1 }
      ], { duration: partitioned ? 2400 : 1700, easing: 'linear' });
    });
    Promise.allSettled(sceneAnimations.map(animation => animation.finished)).then(() => {
      if (transition !== sceneTransition) return;
      multimodalScene.classList.remove('is-transitioning');
      multimodalScene.classList.toggle('has-grid', partitioned);
      if (!partitioned || motionPreference.matches) return;
      const choices = [...sceneNoise];
      for (let i = choices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
      sceneAnimations.push(...choices.slice(0, 2 + Math.floor(Math.random() * 2)).map((noise, index) => noise.animate([
        { opacity: 0, offset: 0 },
        { opacity: .88, offset: .35 },
        { opacity: .88, offset: .6 },
        { opacity: 0, offset: 1 }
      ], { duration: 2600, delay: index * 260, easing: 'ease-in-out' })));
    });
  });
  window.addEventListener('resize', stopSceneTransition);
  motionPreference.addEventListener('change', stopSceneTransition);

  const navigation = $('.glass-nav');
  const navigationGlass = $('.nav-glider');
  let glassAnimation;
  let glassDestination;
  function updateNavigationGlass(animate = true) {
    const direct = $('.glass-nav > a.active');
    const moreVisible = navigationMore.offsetWidth > 0;
    const target = moreVisible && (navigationMore.open || !direct?.offsetWidth) ? $('summary', navigationMore) : direct;
    if (!target?.offsetWidth) return;
    const parent = navigation.getBoundingClientRect();
    const item = target.getBoundingClientRect();
    const end = { left: item.left - parent.left - navigation.clientLeft, top: item.top - parent.top - navigation.clientTop, width: item.width, height: item.height };
    const destination = Object.values(end).join(',');
    if (animate && destination === glassDestination) return;
    const current = getComputedStyle(navigationGlass);
    const start = { left: current.left, top: current.top, width: current.width, height: current.height };
    const ready = !navigationGlass.hidden;
    glassAnimation?.cancel();
    Object.entries(end).forEach(([property, value]) => { navigationGlass.style[property] = value + 'px'; });
    navigationGlass.hidden = false;
    navigation.classList.add('glass-ready');
    glassDestination = destination;
    if (!ready || !animate || motionPreference.matches || !navigationGlass.animate) return;
    const distance = end.left - parseFloat(start.left);
    const stretch = Math.min(Math.abs(distance) * .14, 28);
    const finish = Object.fromEntries(Object.entries(end).map(([property, value]) => [property, value + 'px']));
    glassAnimation = navigationGlass.animate([
      { ...start, transform: 'scaleY(1)' },
      { ...finish, left: (end.left - stretch / 2 + Math.sign(distance) * 3) + 'px', width: (end.width + stretch) + 'px', transform: 'scaleY(.96)', offset: .72 },
      { ...finish, transform: 'scaleY(1)' }
    ], { duration: 700, easing: 'cubic-bezier(.22,.8,.2,1)' });
  }
  let navigationResize;
  function resizeNavigationGlass() {
    cancelAnimationFrame(navigationResize);
    navigationResize = requestAnimationFrame(() => updateNavigationGlass(false));
  }
  navigationMore.addEventListener('toggle', () => updateNavigationGlass());
  window.addEventListener('resize', resizeNavigationGlass);
  if ('ResizeObserver' in window) new ResizeObserver(resizeNavigationGlass).observe(navigation);
  document.fonts?.ready.then(resizeNavigationGlass);
  motionPreference.addEventListener('change', () => updateNavigationGlass(false));

  const venueShort = p => {
    if (p.venueShort) return p.venueShort;
    if (p.slug === 'craft') return 'SIGGRAPH ASIA · 2026';
    if (p.slug === 'svd-style') return 'CVPR · 2026';
    if (p.slug === 'style-aligned') return 'ARXIV PREPRINT · 2025';
    if (p.slug === 'infinite-story') return 'AAAI · 2026';
    if (p.slug === 'style_editor') return 'CVPR · 2025';
    return 'ACCV · 2024';
  };
  const badge = p => p.slug === 'infinite-story' ? '<span class="paper-badge">Oral</span>' : p.slug === 'style_editor' ? '<span class="paper-badge">Highlight</span>' : '';
  const paperLinks = p => p.links.map((l, i) => `<a href="${escape(l.url)}" ${external}>${['PDF', 'DOI', 'NeurIPS', 'OpenReview'].includes(l.label) ? escape(l.label) : i === 0 ? 'Paper' : 'Project page'}</a>`).join('');

  function publicationCard(p, heading) {
    return `<article class="publication-card">
      ${p.image ? `<a class="paper-image" href="#paper/${p.slug}" data-paper="${p.slug}" aria-label="Read ${escape(p.title)}"><img src="assets/${p.image}" alt="${escape(p.imageAlt || `Visual overview of ${p.title}`)}" loading="lazy"></a>` : '<div class="paper-image paper-image-empty">Preview coming soon</div>'}
      <div class="paper-body"><p class="paper-venue">${venueShort(p)} ${badge(p)}</p><${heading} class="paper-title"><a href="#paper/${p.slug}" data-paper="${p.slug}">${escape(p.title)}</a></${heading}><p class="paper-authors">${p.authors}</p><div class="paper-links">${paperLinks(p)}<a href="#paper/${p.slug}" data-paper="${p.slug}">Details</a></div></div>
    </article>`;
  }

  function renderPublications() {
    const papers = content.publications.filter(p => activeYear === 'all' || venueShort(p).includes(activeYear));
    $('#publication-grid').innerHTML = papers.map(p => publicationCard(p, 'h2')).join('');
    $('#research-status').textContent = `${papers.length} publications shown${activeYear === 'all' ? '' : ' for ' + activeYear}.`;
  }
  $$('.research-year').forEach(button => {
    const count = content.publications.filter(p => button.dataset.year === 'all' || venueShort(p).includes(button.dataset.year)).length;
    $('.year-count', button).textContent = String(count).padStart(2, '0');
  });
  renderPublications();
  const recentPapers = content.publications.slice(0, 3);
  if (recentPapers.length) {
    $('#recent-publications-grid').innerHTML = recentPapers.map(p => publicationCard(p, 'h3')).join('');
    $('.recent-publications').hidden = false;
  }

  const newsSource = document.createElement('div');
  newsSource.innerHTML = content.news;
  const months = {Jan:'01',Feb:'02',Mar:'03',Apr:'04',May:'05',Jun:'06',Jul:'07',Aug:'08',Sep:'09',Oct:'10',Nov:'11',Dec:'12'};
  const newsEntries = [];
  function renderNewsItem({ date, body, actions }, dateLabel) {
    return `<li class="news-item">
      <time class="news-month" datetime="${date}">${dateLabel}</time>
      <div class="news-item-body">
        <p>${body}</p>
        ${actions ? `<div class="news-actions">${actions}</div>` : ''}
      </div>
    </li>`;
  }

  $$('h4', newsSource).forEach((heading, index) => {
    const year = heading.textContent.trim();
    const list = heading.nextElementSibling;
    const entries = $$('li', list);
    const tab = document.createElement('button');
    tab.id = 'news-tab-' + year;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', 'news-panel-' + year);
    tab.setAttribute('aria-selected', index === 0);
    tab.tabIndex = index === 0 ? 0 : -1;
    tab.dataset.panel = year;
    tab.innerHTML = `<span class="tab-label" data-label="${year}"><span>${year}</span></span><span>${String(entries.length).padStart(2, '0')}</span>`;
    $('.news-tabs').append(tab);
    const panel = document.createElement('div');
    panel.id = 'news-panel-' + year;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    panel.hidden = index !== 0;
    panel.className = 'news-panel';
    panel.innerHTML = '<ul class="news-list">' + entries.map(entry => {
      const month = $('strong', entry).textContent.trim();
      const text = $('span', entry);
      const actions = $$('a', text).map(link => {
        const label = link.textContent.replace(/[()]/g, '').trim();
        const title = label === 'Link' ? 'Read more' : label === 'Project Page' ? 'Project page' : label;
        const href = link.getAttribute('href');
        const action = href.startsWith('#')
          ? `<a class="news-link" href="${escape(href)}">${escape(title)}</a>`
          : `<a class="news-link" href="${escape(link.href)}" ${external}>${escape(title)}</a>`;
        link.remove();
        return action;
      }).join('');
      const item = { date: `${year}-${months[month]}`, month, year, body: text.innerHTML.trim(), actions };
      newsEntries.push(item);
      return renderNewsItem(item, month);
    }).join('') + '</ul>';
    $('#news-panels').append(panel);
  });
  if (newsEntries.length) {
    $('#recent-news-list').innerHTML = newsEntries
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4)
      .map(item => renderNewsItem(item, `${item.month} ${item.year}`))
      .join('');
    $('.recent-news').hidden = false;
  }

  for (const id of ['education', 'work-experience', 'awards']) {
    const panel = document.createElement('div');
    panel.id = 'panel-' + id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'tab-' + id);
    panel.tabIndex = 0;
    panel.hidden = false;
    panel.innerHTML = `<ol class="activity-records">${content.sections[id].map((record, i) => {
      const wrapper = document.createElement('div');
      wrapper.innerHTML = record;
      const p = $('p', wrapper);
      let date = '';
      if (id === 'awards') {
        const em = $('em', p);
        if (em) { date = em.textContent; em.remove(); }
        p.innerHTML = p.innerHTML.replace(/[,\s]+$/, '');
      } else {
        const chunks = p.innerHTML.split(/<br\s*\/?\s*>/i);
        date = chunks.pop();
        p.innerHTML = chunks.join('<br>');
      }
      const titleElement = $('strong', p);
      const title = titleElement ? titleElement.textContent.trim() : '';
      if (titleElement) titleElement.remove();
      const description = p.innerHTML.replace(/^(?:\s|,|<br\s*\/?>)+/gi, '').trim();
      const dateNode = document.createElement('div');
      dateNode.innerHTML = date;
      const continued = $('em', dateNode);
      const note = continued && continued.textContent.startsWith('Continued') ? continued.textContent : '';
      if (note) continued.remove();
      const dateText = dateNode.textContent.replace(/[,\s]+$/, '').trim();
      const dateParts = dateText.split(';').map(text => text.trim()).filter(Boolean);
      return `<li class="activity-record"><span class="record-number">0${i + 1}</span><div class="record-main"><h2 class="record-title">${escape(title)}</h2>${description ? `<div class="record-description">${description}</div>` : ''}<p class="record-date">${dateParts.map(text => `<span>${escape(text)}</span>`).join('')}</p>${note ? `<p class="record-note">${escape(note)}</p>` : ''}</div></li>`;
    }).join('')}</ol>`;
    if (id === 'education') $('#education-records').innerHTML = panel.innerHTML;
    else if (id === 'work-experience') $('#experience-records').innerHTML = panel.innerHTML;
    else $('#activity-panels').append(panel);
  }

  const teaching = content.teaching;
  $('#teaching-count').textContent = String(teaching.sessions.length).padStart(2, '0');
  $('#teaching-records').innerHTML = `
    <ul class="activity-records teaching-sessions" role="list">
      ${teaching.sessions.map(({ title, date, month, format, location }) => `
        <li class="activity-record">
          <h2 class="record-title">${escape(title)}</h2>
          <p class="record-description">${[location, format].filter(Boolean).map(escape).join(' · ')}</p>
          <p class="record-date"><time datetime="${escape(date)}">${escape(month)}</time></p>
        </li>`).join('')}
    </ul>`;

  function appendActivityPanel(id, markup) {
    const panel = document.createElement('div');
    panel.id = 'panel-' + id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'tab-' + id);
    panel.tabIndex = 0;
    panel.hidden = true;
    panel.innerHTML = markup;
    $('#activity-panels').append(panel);
  }
  appendActivityPanel('projects', '<div class="project-list">' + content.sections.projects.map((record, i) => {
    const node = document.createElement('div'); node.innerHTML = record;
    const paragraph = $('p', node);
    const titleNode = $('strong', paragraph);
    const title = titleNode.textContent;
    titleNode.remove();
    const dateNode = $('em', paragraph);
    const date = dateNode.textContent;
    dateNode.remove();
    const description = paragraph.innerHTML.replace(/^(?:\s|<br\s*\/?>)+/gi, '').replace(/(?:\s|<br\s*\/?>)+$/gi, '');
    return `<article class="project-card"><span class="project-index">PROJECT / 0${i + 1}</span><h2 class="project-title">${escape(title)}</h2><div class="project-description">${description}</div><p class="project-date">${escape(date)}</p></article>`;
  }).join('') + '</div>');
  appendActivityPanel('skills', '<div class="skills-grid">' + content.sections.skills.map(s => {
    const node = document.createElement('div'); node.innerHTML = s;
    const [label, ...value] = node.textContent.split(':');
    return `<article class="skill-card"><h2>${escape(label.trim())}</h2><div class="skill-tags">${value.join(':').trim().split(',').map(t => `<span>${escape(t.trim())}</span>`).join('')}</div></article>`;
  }).join('') + '</div>');

  function selectTab(group, panelId, focus = false) {
    $$('[role=tab]', group).forEach(tab => {
      const selected = tab.dataset.panel === panelId;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
      const panel = $('#' + tab.getAttribute('aria-controls'));
      const changed = panel.hidden;
      panel.hidden = !selected;
      if (selected && changed) revealContent(panel);
      if (selected && focus) tab.focus();
    });
  }
  $$('.tabs').forEach(group => {
    const tabs = $$('[role=tab]', group);
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectTab(group, tab.dataset.panel));
      tab.addEventListener('keydown', event => {
        let next = i;
        if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault(); selectTab(group, tabs[next].dataset.panel, true);
      });
    });
  });
  $$('.research-year').forEach(button => button.addEventListener('click', () => {
    if (activeYear === button.dataset.year) return;
    activeYear = button.dataset.year;
    $$('.research-year').forEach(item => item.setAttribute('aria-pressed', item === button));
    renderPublications();
    revealContent($('#publication-grid'));
  }));

  function renderPaper(slug) {
    const p = content.publications.find(p => p.slug === slug);
    if (!p) return;
    $('#paper-detail').innerHTML = `<header class="paper-heading"><p class="paper-venue">${venueShort(p)} ${badge(p)}</p><h1 id="paper-title">${escape(p.title)}</h1><p class="detail-authors">${p.authors}</p><p class="small-note">${escape(p.venue)}</p><div class="paper-links">${paperLinks(p)}</div></header>${p.image ? `<img class="detail-image" src="assets/${p.image}" alt="${escape(p.imageAlt || `Visual overview of ${p.title}`)}">` : ''}<h2>${escape(p.abstractLabel || 'Abstract')}</h2><p class="abstract">${escape(p.abstract)}</p>${p.citation ? `<section class="citation"><button class="citation-toggle" type="button" aria-expanded="false" aria-controls="citation-panel"><span>Cite this work</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></button><div class="citation-panel" id="citation-panel" hidden><div class="citation-toolbar"><span>BibTeX</span><button class="copy-button" type="button">Copy BibTeX</button></div><pre class="citation-code" tabindex="0" aria-label="BibTeX citation"><code>${escape(p.citation)}</code></pre><span class="sr-only" id="copy-status" role="status"></span></div></section>` : ''}`;
    const citationToggle = $('.citation-toggle');
    const citationPanel = $('#citation-panel');
    if (citationToggle) citationToggle.addEventListener('click', () => {
      const expanded = citationToggle.getAttribute('aria-expanded') === 'true';
      citationToggle.setAttribute('aria-expanded', String(!expanded));
      citationPanel.hidden = expanded;
    });
    const copy = $('.copy-button');
    const copyStatus = $('#copy-status');
    const citationCode = $('.citation-code code');
    if (copy) copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(p.citation);
        copy.textContent = 'Copied';
        copyStatus.textContent = 'BibTeX copied to clipboard.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(citationCode);
        const selection = window.getSelection();
        if (selection) { selection.removeAllRanges(); selection.addRange(range); }
        copy.textContent = 'Copy manually';
        copyStatus.textContent = 'Citation selected. Use your device’s copy command.';
      }
    });
  }
  const backgroundAliases = {education:'education',experience:'experience','work-experience':'experience',teaching:'teaching'};
  const aliases = {publications:'research',journey:'activities',awards:'activities',projects:'activities',skills:'activities'};
  const activityAliases = {journey:'awards',awards:'awards',projects:'projects',skills:'skills'};

  const visitorFrame = $('.visitor-block iframe');
  function loadVisitorMap() {
    if (document.body.dataset.view === 'about' && !visitorFrame.hasAttribute('src')) {
      visitorFrame.src = visitorFrame.dataset.src;
    }
  }
  window.addEventListener('load', loadVisitorMap, { once: true });

  function route(initial = false) {
    let hash = location.hash.slice(1) || 'about';
    const requestedPaper = hash.startsWith('paper/') ? hash.slice(6) : null;
    const paper = requestedPaper && content.publications.some(p => p.slug === requestedPaper) ? requestedPaper : null;
    const backgroundTab = Object.hasOwn(backgroundAliases, hash) ? backgroundAliases[hash] : null;
    const viewId = requestedPaper ? (paper ? 'paper' : 'research') : (backgroundTab ? 'background' : aliases[hash] || hash);
    const view = $('.view#' + (['about','research','news','background','activities','paper'].includes(viewId) ? viewId : 'about'));
    const previousView = $$('.view').find(s => !s.hidden);
    $$('.view').forEach(s => { s.hidden = s !== view; });
    $$('.glass-nav a').forEach(a => { const active = a.hash === '#' + (paper ? 'research' : view.id); a.classList.toggle('active', active); if (active) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
    document.body.dataset.view = view.id;
    if (document.readyState === 'complete') loadVisitorMap();
    const more = $('.nav-more');
    more.classList.toggle('active', ['background','activities'].includes(view.id));
    more.open = false;
    updateNavigationGlass(!initial);
    if (backgroundTab) selectTab($('.background-tabs'), backgroundTab);
    if (activityAliases[hash]) selectTab($('.activity-tabs'), activityAliases[hash]);
    if (paper) renderPaper(paper);
    document.title = view.id === 'about' ? 'Jongmin Gim — Computer Vision & Generative AI' : `${paper ? content.publications.find(p => p.slug === paper)?.title || 'Research' : ({research:'Research',news:'News',background:'Education & Experience',activities:'Academic Activities'})[view.id]} — Jongmin Gim`;
    if (!initial) {
      window.scrollTo({top:0,behavior:'instant'});
      $('#main').focus({preventScroll:true});
      if (previousView !== view || paper) revealContent(view);
    }
  }

  $('#copyright-year').textContent = new Date().getFullYear();
  window.addEventListener('hashchange',()=>route());
  route(true);
})();
