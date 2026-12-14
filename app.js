(() => {
  'use strict';

  const D = window.SITE_DATA;
  const WEB = (window.MEMBERS_DATA && window.MEMBERS_DATA.profs) || {};
  const app = document.getElementById('app');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ───────── language (ko / en) ───────── */
  // 첫 언어는 index.html 머리말 스크립트가 <html lang>에 지정 (저장된 선택, 없으면 한국어)
  let lang = document.documentElement.lang === 'en' ? 'en' : 'ko';
  const tr = (ko, en) => (lang === 'en' ? en : ko);
  // 데이터 값: 영어 모드에서는 같은 이름 + En 값(예: vision → visionEn)이 있으면 그것을 사용
  const L = (o, key) => (lang === 'en' && o[`${key}En`] != null ? o[`${key}En`] : o[key]);
  // 데이터에 여러 번 나오는 짧은 한글 용어 (학과·직위·링크 이름·국가·장비 분류·성과 유형·수상명)
  const TERM_EN = {
    기계자동차공학부: 'School of Mechanical & Automotive Engineering', 기계공학과: 'Department of Mechanical Engineering', 조천식모빌리티대학원: 'Cho Chun Shik Graduate School of Mobility',
    교수: 'Professor', 부교수: 'Associate Professor', 조교수: 'Assistant Professor',
    '연구실 홈페이지': 'Lab website', '교수 소개': 'Faculty profile', '교수 프로필': 'Faculty profile', '연구자 DB': 'Researcher DB', '학과 연구실 소개': 'Department lab page', '연구실 구성원': 'Lab members', '대표 논문 (DOI)': 'Featured paper (DOI)',
    미국: 'USA', 이탈리아: 'Italy', 독일: 'Germany', 영국: 'UK', 홍콩: 'Hong Kong', 중국: 'China', 베트남: 'Vietnam', 인도: 'India',
    '소재/공정': 'Materials / Process', '측정/분석': 'Measurement / Analysis', 시험평가: 'Testing', '전기/전자': 'Electrical / Electronic', '설계/해석': 'Design / Analysis', '실차/시스템': 'Vehicle / System',
    과제수주: 'New Grant', 편집위원: 'Editorial Board', 국제공동연구: 'Int’l Collaboration', 수상: 'Award',
    초청강연: 'Invited talk', 우수논문상: 'Outstanding Paper Award', 우수발표논문상: 'Outstanding Presentation Paper Award', 우수학술발표상: 'Outstanding Presentation Award', 우수논문발표상: 'Outstanding Paper Presentation Award', 최우수논문상: 'Best Paper Award'
  };
  const term = (s) => (lang === 'en' && TERM_EN[s]) || s;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = (mo) => tr(`${Number(mo)}월`, MONTHS[Number(mo) - 1] || mo);

  const INST = Object.fromEntries(D.institutes.map((i) => [i.id, i]));
  const INST_SHORT = { knu: ['공주대', 'KNU'], hanbat: ['한밭대', 'HBNU'], kaist: ['KAIST', 'KAIST'] };
  const instShort = (id) => tr(...INST_SHORT[id]);
  const FORM = Object.fromEntries(D.forms.map((f) => [f.id, f]));
  const formName = (f) => tr(f.name, f.en);
  const PROF = Object.fromEntries(D.professors.map((p) => [p.id, { ...(WEB[p.id] || {}), ...p, web: WEB[p.id] || {} }]));
  const ROLE = { postdoc: ['박사후연구원', 'Postdoctoral Researchers'], phd: ['박사과정', 'Ph.D. Students'], integrated: ['석박통합과정', 'Integrated M.S.–Ph.D. Students'], ms: ['석사과정', 'M.S. Students'], ug: ['학부연구생', 'Undergraduate Researchers'], intern: ['인턴', 'Interns'], staff: ['연구원·직원', 'Researchers & Staff'] };
  const roleName = (r) => tr(...ROLE[r]);
  const ROLE_ORDER = ['postdoc', 'phd', 'integrated', 'ms', 'ug', 'intern', 'staff'];
  const ROUTES = ['home', 'about', 'research', 'people', 'achievements', 'gallery', 'contact'];
  const TABS = {
    about: [['overview', '사업 개요', 'Overview'], ['consortium', '컨소시엄', 'Consortium'], ['governance', '조직 구성', 'Organization'], ['network', '협력 기관', 'Partners']],
    research: [['areas', '연구 분야', 'Research Areas'], ['infra', '연구 인프라', 'Infrastructure']],
    people: [['faculty', '참여 교수', 'Faculty'], ['labs', '연구실 구성원', 'Lab Members']],
    achievements: [['performance', '운영 성과', 'Performance'], ['recent', '최근 성과', 'Recent News'], ['papers', '대표 논문', 'Key Papers'], ['publications', '논문·학회', 'Publications']]
  };
  const PUB_DATA = window.PUBLICATIONS_DATA || { items: [] };
  const PUB_TYPES = [['ij', '국제 학술지', 'International journals'], ['ic', '국제 학술대회', 'International conferences'], ['dj', '국내 학술지', 'Domestic journals'], ['dc', '국내 학술대회', 'Domestic conferences']];
  const PUB_TYPE = Object.fromEntries(PUB_TYPES.map(([id, ko, en]) => [id, [ko, en]]));
  const pubType = (id) => tr(...PUB_TYPE[id]);
  const PUB_ORDER = Object.fromEntries(PUB_TYPES.map(([id], i) => [id, i]));
  const PUB_ALL = { type: 'all', field: 'all', year: 'all', prof: 'all', q: '' };
  const PUB_PAGE = 30; // 논문·학회 목록을 처음에 보여 줄 건수 (‘더 보기’마다 2배씩 추가)
  const REP_PAGE = 8; // 대표 연구실적을 처음에 보여 줄 편수 (‘더 보기’마다 같은 수만큼 추가)
  const PUBS = PUB_DATA.items
    .map((x, i) => {
      const profs = (x.profs || []).filter((id) => PROF[id]);
      return { ...x, i, profs, fields: D.forms.map((f) => f.id).filter((f) => profs.some((id) => PROF[id].team === f)), hay: `${x.title} ${x.authors} ${x.venue}`.toLowerCase() };
    })
    .sort((a, b) => b.year - a.year || PUB_ORDER[a.type] - PUB_ORDER[b.type] || a.i - b.i);
  // [[한글 제목, 설명], [영어 제목, 설명]]
  const HERO = {
    about: [['컨소시엄 소개'], ['About the Consortium']],
    research: [['연구 분야'], ['Research']],
    people: [['구성원'], ['People']],
    achievements: [['연구 성과'], ['Achievements']],
    gallery: [['활동 갤러리'], ['Gallery']],
    contact: [['연락처', '공동연구, 산학협력, 대학원 진학 및 박사후연구원 지원에 관한 문의를 환영합니다.'], ['Contact', 'We welcome inquiries about joint research, industry collaboration, graduate admissions and postdoctoral positions.']]
  };
  const heroText = (route) => tr(...HERO[route]);

  let current = { route: null, tab: null };
  const ui = { profFilter: 'all', labFilter: 'all', labQuery: '', equipFilter: 'all', pubFilter: 'all', galleryFilter: 'all', partnerFilter: 'all', pub: { ...PUB_ALL }, pubLimit: PUB_PAGE, repLimit: REP_PAGE, galleryPastOpen: false };

  /* ───────── helpers ───────── */
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n).toLocaleString('ko-KR');
  const photo = (id) => `assets/people/${id}.jpg`;
  const sum = (arr) => arr.reduce((a, b) => a + b, 0);
  const ICON = {
    ext: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6"/><path d="M10 14 20 4"/><path d="M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>',
    award: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="m8.5 14.5-1.5 7 5-3 5 3-1.5-7"/></svg>',
    arrow: '<span class="arrow" aria-hidden="true">→</span>'
  };
  const instChip = (id) => `<span class="chip ${id}"><span class="dot ${id}"></span>${esc(instShort(id))}</span>`;
  // 교수 이름: 영어 모드는 영문 이름 (없으면 한글), 호칭은 ‘홍길동 교수’ / ‘Prof. Gildong Hong’
  const pname = (p) => tr(p.name, p.nameEn || p.name);
  const profTitle = (p) => tr(`${p.name} 교수`, `Prof. ${p.nameEn || p.name}`);
  const profName = (id) => (PROF[id] ? pname(PROF[id]) : '');
  const profGroup = (id) => (PROF[id] ? tr(`${PROF[id].name} 교수 연구팀`, `Prof. ${pname(PROF[id])}’s group`) : '');
  // 소속: ‘국립공주대학교 기계자동차공학부 교수’ / ‘Professor, School of …, Kongju National University’
  const affiliation = (p) => tr(`${INST[p.inst].univ} ${p.dept || ''} ${p.position || ''}`, [term(p.position), term(p.dept), INST[p.inst].univEn].filter(Boolean).join(', '));
  const labName = (p) => tr(p.lab || p.labEn, p.labEn || p.lab);
  const linkBtn = (l, cls = '') => `<a class="ext-link ${cls}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(term(l.label))} ${ICON.ext}</a>`;
  const primaryLink = (p) => (p.links || []).find((l) => l.type === 'lab') || (p.links || [])[0];

  function sectionHead(title, lead) {
    return `<div class="section-head"><div>${title ? `<h2 class="section-title small-title">${title}</h2>` : ''}</div>${lead ? `<p class="section-lead">${lead}</p>` : ''}</div>`;
  }
  // 서브페이지 상단 오른쪽 사진 모자이크 – 섹션마다 다른 사진을 원본에 가까운 크기로 보여 줌
  const HERO_ART = {
    about: () => ['tiles', [...D.institutes.map((i) => i.building), ...D.gallery.map((g) => g.img)]],
    research: () => ['tiles', [...D.equipment.map((e) => e.img), ...D.labs.map((l) => l.img)]],
    people: () => ['faces', D.professors.map((p) => photo(p.id))],
    achievements: () => ['covers', D.coverPapers.map((c) => c.img)],
    gallery: () => ['tiles', D.gallery.map((g) => g.img).reverse()],
    contact: () => ['tiles', [...D.institutes.map((i) => i.building), ...D.labs.map((l) => l.img), ...D.gallery.map((g) => g.img)]]
  };
  const ART_COUNT = { tiles: 16, faces: 24, covers: 4 };
  function heroArt(route) {
    const [kind, imgs] = HERO_ART[route]();
    const list = imgs.length ? Array.from({ length: ART_COUNT[kind] }, (_, i) => imgs[i % imgs.length]) : [];
    return `<div class="sub-hero-art art-${kind}" aria-hidden="true">${list.map((src, i) => `<img src="${esc(src)}" alt="" style="--i:${i}" />`).join('')}</div>`;
  }
  function subHero(route) {
    const [title, lead] = heroText(route);
    return `<section class="sub-hero sub-hero-${route}">${heroArt(route)}<div class="container"><h1>${esc(title)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}</div></section>`;
  }
  function tabBar(route, active) {
    if (!TABS[route]) return '';
    return `<nav class="sub-tabs" aria-label="${tr('하위 메뉴', 'Sub menu')}">${TABS[route].map(([id, ko, en]) => `<a class="sub-tab ${id === active ? 'is-active' : ''}" href="#${route}/${id}" ${id === active ? 'aria-current="page"' : ''}>${esc(tr(ko, en))}</a>`).join('')}</nav>`;
  }

  /* ───────── routing ───────── */
  function parseHash() {
    const [r, t] = (location.hash || '#home').slice(1).split('/');
    const route = ROUTES.includes(r) ? r : 'home';
    const tabs = TABS[route];
    const tab = tabs ? (tabs.some(([id]) => id === t) ? t : tabs[0][0]) : null;
    return { route, tab };
  }

  function render() {
    const next = parseHash();
    const sameRoute = next.route === current.route;
    if (sameRoute && next.tab === current.tab) return;
    const first = current.route === null;
    current = next;
    const update = sameRoute && TABS[next.route] ? () => swapTab(next) : () => swapPage(next);
    // 페이지·탭 전환은 View Transitions API로 크로스페이드 (미지원 브라우저·모션 줄이기 설정은 즉시 교체)
    if (!first && document.startViewTransition && !reducedMotion.matches) document.startViewTransition(update);
    else update();
  }
  function swapTab(next) {
    const nav = app.querySelector('.sub-tabs');
    if (nav) nav.outerHTML = tabBar(next.route, next.tab);
    const panel = app.querySelector('[data-panel]');
    panel.innerHTML = renderPanel(next.route, next.tab);
    afterRender(panel);
  }
  function swapPage(next) {
    let html;
    if (next.route === 'home') html = renderHome();
    else html = subHero(next.route) + tabBar(next.route, next.tab) + `<div data-panel>${renderPanel(next.route, next.tab)}</div>`;
    app.innerHTML = html;
    document.querySelectorAll('[data-nav] a').forEach((a) => a.classList.toggle('is-active', a.dataset.route === next.route));
    document.title = next.route === 'home' ? tr('GITECH | 국립공주대학교 글로벌생산제조기술연구소', 'GITECH | Global Institute of Manufacturing Technology, Kongju National University') : `${heroText(next.route)[0]} | GITECH`;
    window.scrollTo({ top: 0, behavior: 'auto' });
    afterRender(app);
    window.dispatchEvent(new Event('scroll'));
  }

  function renderPanel(route, tab) {
    switch (route) {
      case 'about': return { overview: aboutOverview, consortium: aboutConsortium, governance: aboutGovernance, network: aboutNetwork }[tab]();
      case 'research': return { areas: researchAreas, infra: researchInfra }[tab]();
      case 'people': return { faculty: peopleFaculty, labs: peopleLabs }[tab]();
      case 'achievements': return { performance: achPerformance, recent: achRecent, papers: achPapers, publications: achPublications }[tab]();
      case 'gallery': return renderGallery();
      case 'contact': return renderContact();
      default: return '';
    }
  }

  /* ───────── HOME ───────── */
  function renderHome() {
    const stats = D.stats.map((s) => `<div class="stat"><div class="stat-value">${fmt(s.value)}<small>${esc(L(s, 'unit'))}</small></div><div class="stat-label">${esc(L(s, 'label'))}</div></div>`).join('');
    const insts = D.institutes.map((i) => `
      <article class="inst-card">
        <div class="inst-card-media" style="background-image:url('${esc(i.building)}')">
          <img class="inst-logo" src="${esc(i.logo)}" alt="${esc(L(i, 'univ'))}" />
        </div>
        <div class="inst-card-stripe bg-${i.id}"></div>
        <div class="inst-card-body">
          <span class="univ">${esc(L(i, 'univ'))} · ${esc(L(i, 'role'))}</span>
          <h3>${esc(L(i, 'name'))}</h3>
          <div><span class="chip ${i.id}">${esc(tr(`${i.spec} · ${i.specEn}`, i.specEn))}</span></div>
          <p>${esc(L(i, 'focus').join(' · '))}</p>
          <div class="inst-mini-stats">
            <div><b>${i.papers}</b><span>${tr('SCI(E) 논문', 'SCI(E) papers')}</span></div>
            <div><b>${i.patents}</b><span>${tr('특허', 'Patents')}</span></div>
            <div><b>${i.faculty}${tr('<small>명</small>', '')}</b><span>${tr('전임교원', 'Faculty')}</span></div>
          </div>
        </div>
      </article>`).join('');
    const news = D.news.slice(0, 4).map((n) => `<a class="news-item" href="#achievements/recent"><span class="tag">${esc(term(n.type))}</span><span><b>${esc(L(n, 'title'))}</b><span class="meta">${esc(n.date)}</span></span></a>`).join('');
    const papersHome = D.recentPapers.slice().sort((a, b) => b.if - a.if).slice(0, 4).map((p) => `<a class="news-item" href="#achievements/recent"><span class="tag">IF ${p.if}</span><span><b>${esc(p.title || p.journal)}</b><span class="meta">${p.title ? `${esc(p.journal)} · ` : ''}${esc(p.date)} · ${esc(profGroup(p.who))}</span></span></a>`).join('');
    const faces = D.professors.map((p) => PROF[p.id]).map((p) => `<a class="face" href="#people/faculty" data-prof="${p.id}"><img src="${photo(p.id)}" alt="${esc(profTitle(p))}" loading="lazy" /><b>${esc(pname(p))}</b><span><span class="dot ${p.inst}"></span>${esc(instShort(p.inst))}</span></a>`).join('');
    const ia = D.institutes;
    // 영어 문장은 길어서 한 줄 고정(nowrap-line) 없이 자연스럽게 줄바꿈
    const heroCopy = tr('모빌리티 분야 생산제조 기술을 연구하는 국립공주대학교 연구소입니다. <span class="nowrap-line">국립한밭대학교 · KAIST와 함께 글로컬랩 ‘주행거리 극대화 친환경 모빌리티 컨소시엄’을 주관합니다.</span>',
      'A Kongju National University institute for production and manufacturing research in mobility. Together with Hanbat National University and KAIST, we lead the Glocal Lab “Eco-friendly Mobility Consortium for Maximizing Driving Range.”');
    return `
      <section class="hero" id="home">
        <div class="hero-content">
          <p class="hero-label"><span class="pill">${tr('국립공주대학교', 'Kongju National University')}</span> ${tr('Global Institute of Manufacturing Technology', 'Glocal Lab Lead Institute')}</p>
          <h1 class="hero-title"><span>GITECH</span></h1>
          <p class="hero-subtitle">${tr('글로벌생산제조기술연구소', 'Global Institute of Manufacturing Technology')}</p>
          <p class="hero-copy">${heroCopy}</p>
          <div class="hero-actions">
            <a class="btn primary" href="#research">${tr('연구 분야 보기', 'Explore Research')} ${ICON.arrow}</a>
            <a class="btn ghost" href="#achievements">${tr('연구 성과', 'Achievements')}</a>
          </div>
          <div class="hero-insts">${ia.map((i) => `<span class="hero-inst"><img src="${esc(i.logo)}" alt="" />${esc(L(i, 'univ'))}<small>${esc(tr(`${i.name} · ${i.spec}`, i.specEn))}</small></span>`).join('')}</div>
        </div>
      </section>

      <section class="stats-band"><div class="container">
        <div class="stats-grid">${stats}</div>
        <p class="stats-note">${tr('컨소시엄 3개 연구소 합계 · 2026년 기준', 'Combined total of the three consortium institutes · as of 2026')}</p>
      </div></section>

      <section class="section"><div class="container">
        <div class="inst-grid">${insts}</div>
      </div></section>

      <section class="section tint"><div class="container">
        ${fieldTable()}
      </div></section>

      <section class="section highlight-band"><div class="container">
        <div class="home-split">
          <div class="panel">
            <h3>${tr('최근 성과', 'Recent News')}</h3>
            <div class="news-list">${news}</div>
            <a class="btn ghost" href="#achievements/recent">${tr('성과 전체 보기', 'All News')} ${ICON.arrow}</a>
          </div>
          <div class="panel">
            <h3>${tr('2026년 SCI(E) 게재 논문', '2026 SCI(E) Publications')}</h3>
            <div class="news-list">${papersHome}</div>
            <a class="btn ghost" href="#achievements/papers">${tr('대표 논문 보기', 'Key Papers')} ${ICON.arrow}</a>
          </div>
        </div>
      </div></section>

      <section class="section"><div class="container">
        ${sectionHead(tr(`참여교수 ${D.professors.length}인`, `${D.professors.length} Participating Faculty`))}
        <div class="face-strip">${faces}</div>
        <div class="btn-row">
          <a class="btn secondary" href="#people/faculty">${tr('참여 교수', 'Faculty')} ${ICON.arrow}</a>
          <a class="btn secondary" href="#people/labs">${tr('연구실 구성원', 'Lab Members')} ${ICON.arrow}</a>
        </div>
      </div></section>

      <section class="partner-band" aria-label="${tr('협력 기관', 'Partners')}">
        <p class="partner-label">Partners · ${tr(`국내외 협력 기관 ${D.partners.length}곳`, `${D.partners.length} institutions in Korea and abroad`)}</p>
        <div class="partner-marquee"><div class="partner-track">${[0, 1].map((k) => `<div class="partner-set"${k ? ' aria-hidden="true"' : ''}>${D.partners.map((p) => `<span class="partner-plate">${partnerLogo(p)}</span>`).join('')}</div>`).join('')}</div></div>
        <p class="partner-more"><a href="#about/network">${tr('협력 기관 전체 보기', 'View All Partners')} ${ICON.arrow}</a></p>
      </section>`;
  }

  /* 홈 – 3대 연구 분야 요약 표 (분야 · 담당 연구소 · 주요 연구 · 참여교수) */
  function fieldTable() {
    const rows = D.forms.map((f) => {
      const i = INST[f.inst];
      const n = D.professors.filter((p) => p.team === f.id).length;
      return `<tr style="--c: var(--${f.inst})"><th scope="row">${esc(formName(f))}${tr(`<small>${esc(f.en)}</small>`, '')}</th><td>${esc(L(i, 'univ'))}<small>${esc(L(i, 'name'))}</small></td><td>${esc(L(i, 'focus').join(' · '))}</td><td><a href="#research/areas">${tr(`${n}명`, n)}</a></td></tr>`;
    }).join('');
    return `${sectionHead(tr('연구 분야', 'Research Areas'))}
      <table class="field-table">
        <thead><tr><th scope="col">${tr('분야', 'Field')}</th><th scope="col">${tr('담당 연구소', 'Lead institute')}</th><th scope="col">${tr('주요 연구', 'Main topics')}</th><th scope="col">${tr('참여교수', 'Faculty')}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="btn-row"><a class="btn secondary" href="#research/areas">${tr('연구 분야 자세히', 'Research Areas in Detail')} ${ICON.arrow}</a></div>`;
  }

  /* ───────── ABOUT ───────── */
  // 사업 단계 일정 – 'YYYY.MM'을 월 번호로 바꿔 전체 기간 대비 위치(%)를 계산
  const monthNo = (ym) => { const [y, m] = ym.split('.').map(Number); return y * 12 + m - 1; };
  function phaseTimeline() {
    const ph = D.meta.phases || [];
    if (!ph.length) return '';
    const start = monthNo(ph[0].start);
    const end = monthNo(ph[ph.length - 1].end) + 1;
    const pct = (n) => Math.round(((n - start) / (end - start)) * 1000) / 10;
    const now = new Date();
    const nowNo = now.getFullYear() * 12 + now.getMonth() + (now.getDate() - 1) / 31;
    const years = [];
    for (let y = Math.floor(start / 12) + 1; y * 12 < end; y += 1) years.push(y);
    const at = pct(nowNo);
    const nowMark = nowNo >= start && nowNo < end
      ? `<span class="phase-now${at > 80 ? ' at-end' : at < 20 ? ' at-start' : ''}" style="--at:${at}%"><em>${tr('현재', 'Now')} · ${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}</em></span>` : '';
    return `<div>
      <h3 class="block-title">${tr('추진 일정', 'Timeline')}</h3>
      <p class="block-sub">${esc(L(D.meta, 'period'))}</p>
      <div class="phase-chart">
        <div class="phase-track">${ph.map((x) => {
          const a = monthNo(x.start); const b = monthNo(x.end) + 1;
          const live = nowNo >= a && nowNo < b;
          const yrs = Math.round(((b - a) / 12) * 10) / 10;
          return `<div class="phase${live ? ' is-current' : ''}" style="--from:${pct(a)}%;--to:${pct(b)}%"><b>${esc(L(x, 'name'))}${live ? ` <i>${tr('진행 중', 'In progress')}</i>` : ''}</b><span>${esc(x.start)} – ${esc(x.end)}</span><small>${tr(`${yrs}년`, `${yrs} years`)}</small></div>`;
        }).join('')}${nowMark}</div>
        <div class="phase-years" aria-hidden="true">${years.map((y) => `<span style="--at:${pct(y * 12)}%">${y}</span>`).join('')}</div>
      </div>
    </div>`;
  }
  function aboutOverview() {
    const m = D.meta;
    return `<section class="section"><div class="container stack-lg">
      <div class="statement-box">
        <p class="statement-label">${tr('연구 목표', 'Research goal')}</p>
        <h2>${esc(L(m, 'mission'))}</h2>
        <p>${tr('국립공주대학교(생산설계), 국립한밭대학교(소재부품), KAIST(지능제어) 3개 연구소가 컨소시엄을 구성해 수행하며, 국립공주대학교 글로벌생산제조기술연구소가 주관합니다.', 'Carried out by a consortium of three institutes – Kongju National University (production & design), Hanbat National University (materials & parts) and KAIST (intelligent control) – led by the Global Institute of Manufacturing Technology at Kongju National University.')}</p>
      </div>
      ${phaseTimeline()}
      <div>
        <h3 class="block-title">${tr('사업 정보', 'Program Information')}</h3>
        <table class="info-table">
          <tr><th>${tr('사업명', 'Program')}</th><td>${esc(L(m, 'program'))}</td></tr>
          <tr><th>${tr('학문분야', 'Field')}</th><td>${esc(L(m, 'field'))}</td></tr>
          <tr><th>${tr('연구개발과제명', 'R&D project')}</th><td>${esc(L(m, 'projectName'))}</td></tr>
          <tr><th>${tr('연구책임자', 'Principal investigator')}</th><td>${esc(L(m, 'pi'))}</td></tr>
          <tr><th>${tr('컨소시엄', 'Consortium')}</th><td>${D.institutes.map((i) => `${instChip(i.id)} ${esc(L(i, 'name'))} (${esc(L(i, 'spec'))})`).join('<br>')}</td></tr>
          <tr><th>${tr('사업기간', 'Period')}</th><td>${esc(L(m, 'period'))}</td></tr>
        </table>
      </div>
    </div></section>`;
  }

  function aboutConsortium() {
    // 연구소 바로가기 – 하나를 고르면 해당 연구소로 이동하고 나머지는 흐리게
    const list = (i, key) => L(i, key).map((x) => `<li>${esc(x)}</li>`).join('');
    const nav = D.institutes.map((i) => `<button type="button" class="inst-link" style="--c: var(--${i.id})" data-inst-pick="${i.id}" aria-pressed="false"><img src="${esc(i.logo)}" alt="" /><span><b>${esc(L(i, 'name'))}</b><small>${esc(L(i, 'univ'))} · ${esc(L(i, 'spec'))}</small></span></button>`).join('');
    const blocks = D.institutes.map((i) => `
      <article class="inst-detail" style="--c: var(--${i.id})" data-inst-block="${i.id}">
        <div class="inst-detail-side">
          <img class="building" src="${esc(i.building)}" alt="${esc(L(i, 'spaceWhere'))}" loading="lazy" />
          <div class="side-head"><img src="${esc(i.logo)}" alt="" /><div><h3>${esc(L(i, 'name'))}</h3><div class="en">${esc(tr(`${i.univ} · ${i.nameEn}`, i.univEn))}</div></div></div>
          <span class="chip ${i.id}">${esc(tr(`${i.spec} (${i.specEn}) · ${i.role}`, `${i.specEn} · ${i.roleEn}`))}</span>
          <div class="kv-grid">
            <div class="kv"><b>${i.faculty}${tr('명', '')}</b><span>${tr('전임교원', 'Full-time faculty')}</span></div>
            <div class="kv"><b>${i.researchers}${tr('명', '')}</b><span>${tr('연구인력', 'Researchers')}</span></div>
            <div class="kv"><b>${fmt(i.space)}㎡</b><span>${tr(`연구공간 (${i.spacePy}평)`, 'Research space')}</span></div>
            <div class="kv"><b>${i.equipment}${tr('종', '')}</b><span>${tr('연구장비', 'Types of equipment')}</span></div>
          </div>
        </div>
        <div class="inst-detail-main">
          <h4>Vision</h4>
          <p class="vision">${esc(L(i, 'vision'))}</p>
          <div class="detail-cols">
            <div><h4>${tr('설립 목적 및 비전', 'Purpose & Vision')}</h4><ul>${list(i, 'purposes')}</ul></div>
            <div><h4>${tr('연구 특화 분야', 'Research Focus')}</h4><ul>${list(i, 'focus')}</ul></div>
            <div><h4>${tr('대학/연구소 국책과제 수행실적', 'National R&D Projects')}</h4><ul>${list(i, 'projects')}</ul></div>
            <div><h4>${tr('지역기반 성과창출 및 산학협력', 'Regional Impact & Industry Collaboration')}</h4><ul>${list(i, 'regional')}</ul></div>
            <div><h4>${tr('주요성과 및 강점', 'Key Strengths')}</h4><ul><li>${esc(L(i, 'strengths'))}</li><li>${esc(L(i, 'region'))}</li></ul></div>
          </div>
        </div>
      </article>`).join('');
    return `<section class="section"><div class="container" data-inst-root>
      ${sectionHead(tr('참여 연구소', 'Participating Institutes'))}
      <div class="inst-nav" role="group" aria-label="${tr('참여 연구소 바로가기', 'Jump to an institute')}">${nav}</div>
      ${blocks}
    </div></section>`;
  }

  function aboutGovernance() {
    const head = (inst) => D.professors.find((p) => p.inst === inst && /소장/.test(p.role || ''));
    // 기술연구그룹(행)이 연구소(열)를 가로지르는 구조라 트리 대신 매트릭스로 표시
    const cell = (f, i) => {
      const ps = D.professors.filter((p) => p.team === f.id && p.inst === i.id);
      return `<div class="om-cell" data-inst="${esc(instShort(i.id))}">${ps.length ? ps.map((p) => `<button type="button" class="om-prof" data-prof="${p.id}"><img src="${photo(p.id)}" alt="" loading="lazy" /><span>${esc(pname(PROF[p.id]))}</span></button>`).join('') : '<span class="om-empty">—</span>'}</div>`;
    };
    const pi = PROF['lee-dongkyoung'];
    return `<section class="section"><div class="container">
      ${sectionHead(tr('조직 구성', 'Organization'))}
      <div class="org">
        <div class="org-node top"><b>${tr('총괄 · 연구책임자', 'Director · Principal Investigator')}</b><span>${esc(profTitle(pi))} (${esc(L(INST[pi.inst], 'univ'))})</span></div>
        <div class="org-vline"></div>
        <div class="org-matrix">
          <div class="om-corner">${tr('기술연구그룹', 'Research groups')} <span>×</span> ${tr('참여 연구소', 'Institutes')}</div>
          ${D.institutes.map((i) => { const h = head(i.id); return `<div class="om-col" style="--c: var(--${i.id})"><b>${esc(L(i, 'name'))}</b><span>${esc(L(i, 'univ'))} · ${esc(L(i, 'spec'))}</span>${h ? `<span>${esc(tr(`소장 ${h.name} 교수`, `Director: Prof. ${pname(PROF[h.id])}`))}</span>` : ''}</div>`; }).join('')}
          ${D.forms.map((f) => { const n = D.professors.filter((p) => p.team === f.id).length; return `<div class="om-row" style="--c: var(--${f.inst})"><span><b>${esc(formName(f))}</b><small>${tr(`기술연구그룹 · ${n}인`, `Research group · ${n} faculty`)}</small></span></div>${D.institutes.map((i) => cell(f, i)).join('')}`; }).join('')}
        </div>
      </div>
    </div></section>`;
  }

  /* 협력 기관 (data/site-data.js partners) – 지역별 묶음, 로고가 없으면 이니셜 배지 */
  const PARTNER_GROUPS = [['na', 'North America', '북미'], ['eu', 'Europe', '유럽'], ['asia', 'Asia', '아시아'], ['kr', 'Korea · Academia & Research', '국내 대학·연구기관'], ['corp', 'Korea · Industry', '국내 기업']];
  const isIntl = (p) => !['kr', 'corp'].includes(p.group);
  const hasDeal = (p, t) => p.deals.some(([x]) => x === t);
  function partnerMono(p) {
    const words = (p.en || L(p, 'name')).replace(/[().,·]/g, ' ').split(/[\s–-]+/).filter((w) => w && !/^(of|and|the|at|co|ltd|inc|주식회사)$/i.test(w));
    if (p.abbr) return p.abbr;
    const caps = words.find((w) => /^[A-Z]{2,8}$/.test(w));
    if (caps) return caps;
    if (!/[A-Za-z]/.test(words.join('')) || words.length === 1) return words[0].slice(0, 4);
    return words.map((w) => w[0]).join('').toUpperCase().slice(0, 4);
  }
  // logo가 배열이면 여러 로고를 나란히 (예: LBNL · UC Berkeley 공동 LOI)
  const partnerLogo = (p) => (p.logo ? [].concat(p.logo).map((src, i) => `<img src="${esc(src)}" alt="${i ? '' : esc(L(p, 'name'))}" loading="lazy" />`).join('') : `<span class="partner-mono" role="img" aria-label="${esc(L(p, 'name'))}">${esc(partnerMono(p))}</span>`);
  function partnerCard(p) {
    const name = L(p, 'name');
    // 부제: 한국어 모드는 ‘한글 이름 · 국가’, 영어 모드는 ‘약칭(KIMM 등) · 국가’
    const sub = tr([p.ko || p.en, p.country], [p.en !== name && p.en, term(p.country)]).filter(Boolean).join(' · ');
    const deals = p.deals.map(([t, y, note, noteEn]) => { const n = tr(note, noteEn || note); return `<li><span class="deal ${t.toLowerCase()}">${t}</span>${y ? `<span class="deal-year">${y}</span>` : ''}${n ? `<span class="deal-note">${esc(n)}</span>` : ''}</li>`; }).join('');
    const [tag, attrs] = p.url ? ['a', ` href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(tr(`${name} 홈페이지`, `${name} website`))}"`] : ['div', ''];
    return `<${tag} class="partner-card"${attrs}>
      <div class="partner-logo">${partnerLogo(p)}</div>
      <div class="partner-info"><h4>${esc(name)}</h4>${sub ? `<p>${esc(sub)}</p>` : ''}<ul class="deal-list">${deals}</ul>${p.note ? `<p class="partner-note">${esc(L(p, 'note'))}</p>` : ''}</div>
      ${p.url ? `<span class="partner-ext">${ICON.ext}</span>` : ''}
    </${tag}>`;
  }
  function aboutNetwork() {
    const P = D.partners;
    const f = ui.partnerFilter;
    const intl = P.filter(isIntl);
    const byCountry = [...new Set(intl.map((p) => p.country))].map((c) => [c, intl.filter((p) => p.country === c).length]).sort((a, b) => b[1] - a[1]);
    const nDeals = (t) => sum(P.map((p) => p.deals.filter(([x]) => x === t).length));
    const tiles = tr(
      [['협력 기관', `${P.length}곳`], ['해외 기관', `${intl.length}곳 · ${byCountry.length}개 국가·지역`], ['국내 기관·기업', `${P.length - intl.length}곳`], ['MOU 체결', `${nDeals('MOU')}건`], ['LOI 체결', `${nDeals('LOI')}건`]],
      [['Partners', P.length], ['International', `${intl.length} · ${byCountry.length} countries/regions`], ['Korean institutions & companies', P.length - intl.length], ['MOUs signed', nDeals('MOU')], ['LOIs signed', nDeals('LOI')]]);
    const filters = [['all', tr('전체', 'All'), P.length], ['MOU', 'MOU', P.filter((p) => hasDeal(p, 'MOU')).length], ['LOI', 'LOI', P.filter((p) => hasDeal(p, 'LOI')).length]];
    const list = P.filter((p) => f === 'all' || hasDeal(p, f));
    const groups = PARTNER_GROUPS.map(([id, en, ko]) => [en, ko, list.filter((p) => p.group === id)]).filter(([, , a]) => a.length);
    return `<section class="section"><div class="container">
      ${sectionHead(tr('협력 기관', 'Partner Institutions'))}
      <div class="kpi-sum kpi-5">${tiles.map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      <p class="partner-countries">${byCountry.map(([c, n]) => `<span>${esc(term(c))} <b>${n}</b></span>`).join('')}</p>
      <div class="filter-row" data-filter-group="partner">${filters.map(([id, l, n]) => `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${f === id}">${l} <span class="count">${n}</span></button>`).join('')}</div>
      <div class="partner-groups">${groups.map(([en, ko, a]) => `<section class="partner-group"><h3 class="partner-group-title">${tr(`<small>${esc(en)}</small>${esc(ko)}`, esc(en))} <span class="title-count">${a.length}</span></h3><div class="partner-grid">${a.map(partnerCard).join('')}</div></section>`).join('')}</div>
    </div></section>`;
  }

  /* ───────── RESEARCH ───────── */
  function areaCard(f) {
    const i = INST[f.inst];
    const profs = D.professors.filter((p) => p.team === f.id);
    return `<article class="area-card" style="--c: var(--${f.inst})">
      <h3>${esc(formName(f))}${tr(`<small>${esc(f.en)}</small>`, '')}</h3>
      <p class="area-inst">${esc(L(i, 'univ'))} ${esc(L(i, 'name'))}</p>
      <ul class="area-topics">${L(i, 'focus').map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="area-people">${profs.map((p) => `<button type="button" class="area-person" data-prof="${p.id}"><img src="${photo(p.id)}" alt="" loading="lazy" /><span>${esc(pname(PROF[p.id]))}<small>${esc(instShort(p.inst))}</small></span></button>`).join('')}</div>
    </article>`;
  }
  function researchAreas() {
    return `<section class="section"><div class="container">
      ${sectionHead(tr('3대 연구 분야', 'Three Research Areas'))}
      <div class="area-grid">${D.forms.map(areaCard).join('')}</div>
    </div></section>`;
  }

  function researchInfra() {
    const eq = D.equipment.filter((e) => ui.equipFilter === 'all' || e.inst === ui.equipFilter);
    const counts = { all: D.equipment.length, knu: D.equipment.filter((e) => e.inst === 'knu').length, kaist: D.equipment.filter((e) => e.inst === 'kaist').length };
    return `<section class="section"><div class="container stack-lg">
      <div>
        ${sectionHead(tr('연구공간 2,808㎡ · 연구장비 136종', 'Research Space 2,808㎡ · 136 Types of Equipment'))}
        <div class="space-grid">${D.institutes.map((i) => `<div class="space-card"><img src="${esc(i.building)}" alt="${esc(L(i, 'spaceWhere'))}" loading="lazy" /><div class="body">${instChip(i.id)}<h4>${esc(L(i, 'spaceWhere'))}</h4><div class="nums"><div><b>${fmt(i.space)}㎡</b><span>${tr(`연구/행정공간 (${i.spacePy}평)`, 'Research & admin space')}</span></div><div><b>${i.equipment}${tr('종', '')}</b><span>${tr('연구장비', 'Types of equipment')}</span></div></div></div></div>`).join('')}</div>
      </div>
      <div>
        <h3 class="block-title">${tr('분야별 대표 장비', 'Key Equipment')}</h3>
        <div class="filter-row" data-filter-group="equip">
          ${[['all', tr('전체', 'All')], ['knu', tr('국립공주대', 'KNU')], ['kaist', 'KAIST']].map(([id, l]) => `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${ui.equipFilter === id}">${l} <span class="count">${counts[id]}</span></button>`).join('')}
        </div>
        <div class="equip-grid">${eq.map((e) => `<figure class="equip"><img src="${esc(e.img)}" alt="${esc(L(e, 'name'))}" loading="lazy" /><div><b>${esc(L(e, 'name'))}</b><span><span class="dot ${e.inst}"></span>${esc(instShort(e.inst))} · ${esc(term(e.cat))}</span></div></figure>`).join('')}</div>
        <p class="note-box">${esc(L(D, 'equipmentNote'))}</p>
      </div>
      <div>
        <h3 class="block-title">${tr('전용 실험실', 'Dedicated Labs')}</h3>
        <div class="equip-grid">${D.labs.map((l) => `<figure class="equip"><img src="${esc(l.img)}" alt="${esc(L(l, 'title'))}" loading="lazy" /><div><b>${esc(L(l, 'title'))}</b><span><span class="dot ${l.inst}"></span>${esc(instShort(l.inst))}</span></div></figure>`).join('')}</div>
      </div>
    </div></section>`;
  }

  /* ───────── PEOPLE ───────── */
  function profCard(p) {
    const lab = primaryLink(p);
    const n = (p.members || []).length;
    return `<article class="prof-card" data-inst="${p.inst}" data-team="${p.team}">
      <button type="button" class="photo-btn" data-prof="${p.id}" aria-label="${esc(tr(`${p.name} 교수 상세 보기`, `View details for Prof. ${pname(p)}`))}">
        <img src="${photo(p.id)}" alt="${esc(profTitle(p))}" loading="lazy" />
        <span class="task-tag">${p.director ? `<span>${tr('연구책임자', 'PI')}</span>` : ''}<span>${esc(formName(FORM[p.team]))}</span></span>
        <span class="inst-band bg-${p.inst}"></span>
      </button>
      <div class="body">
        <h3>${esc(pname(p))} ${tr(`<small>${esc(p.nameEn || '')}</small>`, '')}</h3>
        <div class="aff">${esc(affiliation(p))}</div>
        ${p.lab || p.labEn ? `<div class="lab-name">${esc(labName(p))}</div>` : ''}
        <p class="field">${esc(L(p, 'field'))}</p>
        <div class="actions">
          ${lab ? `<a class="primary" href="${esc(lab.url)}" target="_blank" rel="noopener">${lab.type === 'lab' ? tr('연구실 홈페이지', 'Lab website') : esc(term(lab.label))} ${ICON.ext}</a>` : ''}
          <button type="button" data-prof="${p.id}">${tr('상세', 'Details')}${n ? tr(` · 구성원 ${n}`, ` · ${n} members`) : ''}</button>
        </div>
      </div>
    </article>`;
  }
  function peopleFaculty() {
    const dir = PROF['lee-dongkyoung'];
    const list = D.professors.map((p) => PROF[p.id]).filter((p) => {
      const f = ui.profFilter;
      return f === 'all' || p.inst === f || p.team === f;
    });
    const filters = [['all', tr('전체', 'All')], ['knu', tr('국립공주대', 'KNU')], ['hanbat', tr('국립한밭대', 'HBNU')], ['kaist', 'KAIST'], ...D.forms.map((f) => [f.id, tr(`${f.name}팀`, f.en)])];
    const countOf = (f) => D.professors.filter((p) => f === 'all' || p.inst === f || p.team === f).length;
    return `<section class="section"><div class="container stack-lg">
      <article class="director">
        <img class="director-photo" src="${photo(dir.id)}" alt="${esc(profTitle(dir))}" />
        <div>
          <p class="role">${esc(L(dir, 'role'))}</p>
          <h2>${esc(pname(dir))}${tr(`<small>${esc(dir.nameEn || '')}</small>`, '')}</h2>
          <p class="dept">${esc(tr(`국립공주대학교 ${dir.dept || ''} ${dir.position || ''} · ${dir.lab || ''} (${dir.labEn || ''})`, `${affiliation(dir)} · ${dir.labEn || ''}`))}</p>
          <div class="pill-row">${L(dir, 'field').split(', ').map((x) => `<span class="info-pill">${esc(x)}</span>`).join('')}</div>
          <div class="link-row">${(dir.links || []).map((l, i) => linkBtn(l, i ? 'alt' : '')).join('')}${dir.email ? `<a class="ext-link alt" href="mailto:${esc(dir.email)}">${ICON.mail} ${esc(dir.email)}</a>` : ''}</div>
        </div>
      </article>
      <div>
        ${sectionHead(tr(`참여교수 ${D.professors.length}인`, `${D.professors.length} Participating Faculty`))}
        <div class="filter-row" data-filter-group="prof">${filters.map(([id, l]) => `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${ui.profFilter === id}">${l} <span class="count">${countOf(id)}</span></button>`).join('')}</div>
        <div class="prof-grid">${list.map(profCard).join('')}</div>
      </div>
      ${(D.staff || []).length ? `<div>
        ${sectionHead(tr('사업단 직원', 'Consortium Staff'))}
        <div class="prof-grid">${D.staff.map(staffCard).join('')}</div>
      </div>` : ''}
    </div></section>`;
  }
  // 사업단 직원 카드 – 교수 카드와 같은 모양 (상세 창 없이 사진·이름·소속·이메일)
  function staffCard(s) {
    const name = tr(s.name, s.nameEn || s.name);
    return `<article class="prof-card staff-card" data-inst="${s.inst}">
      <div class="photo-btn">
        <img src="${photo(s.id)}" alt="${esc(name)}" loading="lazy" />
        ${s.role ? `<span class="task-tag"><span>${esc(L(s, 'role'))}</span></span>` : ''}
        <span class="inst-band bg-${s.inst}"></span>
      </div>
      <div class="body">
        <h3>${esc(name)} ${tr(`<small>${esc(s.nameEn || '')}</small>`, '')}</h3>
        <div class="aff">${esc(tr(`${INST[s.inst].univ} ${INST[s.inst].name}`, `${INST[s.inst].nameEn}, ${INST[s.inst].univEn}`))}</div>
        ${s.email ? `<div class="actions"><a href="mailto:${esc(s.email)}">${ICON.mail} ${esc(s.email)}</a></div>` : ''}
      </div>
    </article>`;
  }

  // 구성원 이름: 한국어 모드는 ‘한글 + 영문’, 영어 모드는 영문만 (영문 이름이 없으면 한글)
  function memberCard(m) {
    const [main, sub] = tr([m.name, m.en], [m.en || m.name, '']);
    return `<div class="member"><b>${esc(main)}${sub ? `<small>${esc(sub)}</small>` : ''}</b></div>`;
  }
  const noResults = () => `<p class="lab-empty">${tr('검색 결과가 없습니다.', 'No results found.')}</p>`;
  const noMembers = () => tr('연구실 홈페이지에 공개된 구성원 정보가 없습니다.', 'No member information is published on the lab website.');
  function labBlock(p, q) {
    const ms = (p.members || []).filter((m) => !q || `${m.name} ${m.en || ''}`.toLowerCase().includes(q));
    const groups = ROLE_ORDER.map((r) => [r, ms.filter((m) => m.role === r)]).filter(([, a]) => a.length);
    const lab = primaryLink(p);
    const n = (p.members || []).length;
    return `<article class="lab-block">
      <div class="lab-head">
        <img src="${photo(p.id)}" alt="" loading="lazy" />
        <div><h3>${esc(labName(p) || tr(`${p.name} 교수 연구실`, `Prof. ${pname(p)}’s Lab`))}</h3>
          <div class="meta">${instChip(p.inst)}<span>${esc(profTitle(p))} · ${esc(term(p.dept || ''))}</span>${lang === 'ko' && p.lab && p.labEn ? `<span>${esc(p.labEn)}</span>` : ''}<span class="member-count">${tr(`구성원 ${n}명`, `${n} members`)}</span></div></div>
        ${lab ? linkBtn({ ...lab, label: lab.type === 'lab' ? '연구실 홈페이지' : lab.label }) : ''}
      </div>
      <div class="lab-body">
        ${groups.length ? groups.map(([r, a]) => `<div class="role-group"><h4>${roleName(r)} <b>${a.length}</b></h4><div class="member-list">${a.map(memberCard).join('')}</div></div>`).join('')
          : q ? noResults() : `<p class="lab-empty">${noMembers()}</p>`}
        ${lab ? `<p class="lab-source">${tr('출처', 'Source')}: <a href="${esc(lab.url)}" target="_blank" rel="noopener">${esc(lab.url)}</a></p>` : ''}
      </div>
    </article>`;
  }
  // 이름 검색 – 교수·연구실 이름이 맞으면 연구실 전체, 구성원 이름만 맞으면 해당 구성원만 표시
  function labList(q) {
    const profs = D.professors.map((p) => PROF[p.id]).filter((p) => ui.labFilter === 'all' || p.inst === ui.labFilter);
    const hitLab = (p) => p.name.includes(q) || `${p.nameEn} ${p.lab} ${p.labEn}`.toLowerCase().includes(q);
    const visible = q ? profs.filter((p) => (p.members || []).some((m) => `${m.name} ${m.en || ''}`.toLowerCase().includes(q)) || hitLab(p)) : profs;
    return visible.map((p) => labBlock(p, q && !hitLab(p) ? q : '')).join('') || noResults();
  }
  function peopleLabs() {
    const q = ui.labQuery.trim().toLowerCase();
    const all = D.professors.flatMap((p) => PROF[p.id].members || []);
    const byRole = (r) => all.filter((m) => m.role === r).length;
    const tiles = tr(
      [['전체 구성원', all.length], ['박사후연구원', byRole('postdoc')], ['박사·석박통합', byRole('phd') + byRole('integrated')], ['석사과정', byRole('ms')], ['학부연구생·인턴', byRole('ug') + byRole('intern')]],
      [['All members', all.length], ['Postdocs', byRole('postdoc')], ['Ph.D. & integrated', byRole('phd') + byRole('integrated')], ['M.S. students', byRole('ms')], ['Undergrads & interns', byRole('ug') + byRole('intern')]]);
    return `<section class="section"><div class="container">
      ${sectionHead(tr('연구실 구성원', 'Lab Members'))}
      <div class="kpi-sum kpi-5">${tiles.map(([l, v]) => `<div><b>${v}${tr('명', '')}</b><span>${l}</span></div>`).join('')}</div>
      <div class="filter-row" data-filter-group="lab">
        ${[['all', tr('전체', 'All')], ['knu', tr('국립공주대', 'KNU')], ['hanbat', tr('국립한밭대', 'HBNU')], ['kaist', 'KAIST']].map(([id, l]) => `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${ui.labFilter === id}">${l}</button>`).join('')}
        <input class="search-input" type="search" placeholder="${tr('이름 검색', 'Search by name')}" value="${esc(ui.labQuery)}" data-lab-search aria-label="${tr('구성원 검색', 'Search members')}" />
      </div>
      <div data-lab-list>${labList(q)}</div>
    </div></section>`;
  }

  /* ───────── ACHIEVEMENTS ───────── */
  function hbarChart(rows, opt = {}) {
    const max = Math.max(...rows.map((r) => r.value));
    return `<div class="hbar-chart">${rows.map((r) => `<div class="hbar-row" data-tip="${esc(`<b>${r.label}</b>${fmt(r.value)}${opt.unit || ''}${r.note ? `<br>${r.note}` : ''}`)}" tabindex="0">
      <span class="lbl">${r.inst ? `<span class="dot ${r.inst}"></span>` : ''}${esc(r.label)}</span>
      <span class="hbar-track"><span class="hbar" style="background:${r.color}" data-w="${(r.value / max) * (opt.scale || 74)}"></span><span class="hbar-val">${fmt(r.value)}${opt.unit && opt.unit.length <= 2 ? esc(opt.unit) : ''}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span></span>
    </div>`).join('')}</div>`;
  }
  function chartTable(head, rows) {
    return `<table class="chart-table" hidden data-chart-table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function achPerformance() {
    const I = D.institutes;
    const row = (label, f) => `<tr><th>${label}</th>${I.map((i) => `<td>${f(i)}</td>`).join('')}`;
    const legend = `<div class="legend">${I.map((i) => `<span><i class="bg-${i.id}"></i>${esc(L(i, 'univ'))}</span>`).join('')}</div>`;
    const metric = (title, sub, key, unit, subF) => `<div class="chart-card"><h4>${title}</h4><p class="chart-sub">${sub}</p>
      ${hbarChart(I.map((i) => ({ label: instShort(i.id), inst: i.id, value: i[key], color: `var(--${i.id})`, sub: subF ? subF(i) : '' })), { unit })}
      <div class="chart-foot"><span>${tr('합계', 'Total')} ${fmt(Math.round(sum(I.map((i) => i[key])) * 10) / 10)}${unit}</span><button type="button" data-toggle-table>${tr('표로 보기', 'Show table')}</button></div>
      ${chartTable([tr('연구소', 'Institute'), title], I.map((i) => [L(i, 'univ'), `${i[key]}${unit}`]))}</div>`;
    const u = (ko, n = '') => tr(ko, n);
    return `<section class="section"><div class="container stack-lg">
      <div>
        ${sectionHead(tr('연구소 운영 성과 (최근 4년)', 'Institute Performance (Last 4 Years)'))}
        <div class="table-scroll"><table class="compare-table">
          <thead><tr><th>${tr('구분', 'Category')}</th>${I.map((i) => `<th class="${i.id}">[${esc(L(i, 'spec'))}] ${esc(L(i, 'univ'))}<br>${esc(L(i, 'name'))}</th>`).join('')}<th class="total">${tr('컨소시엄', 'Consortium')}</th></tr></thead>
          <tbody>
            ${row(tr('비전', 'Vision'), (i) => `<span class="cell-text">${esc(L(i, 'vision'))}</span>`)}<td class="total">—</td></tr>
            ${row(tr('논문실적', 'Papers'), (i) => `<b>${i.papers}</b>${u('편', ' papers')}<small>${tr(`JCR 상위 10% ${i.papersTop}편`, `${i.papersTop} in JCR top 10%`)}</small>`)}<td class="total"><b>180</b>${u('편', ' papers')}<small>${tr('JCR 상위 10% 103편', '103 in JCR top 10%')}</small></td></tr>
            ${row(tr('특허실적', 'Patents'), (i) => `<b>${i.patents}</b>${u('건', ' patents')}<small>${tr(`등록 ${i.patentsReg} / 출원 ${i.patentsApp}`, `${i.patentsReg} granted / ${i.patentsApp} filed`)}</small>`)}<td class="total"><b>276</b>${u('건', ' patents')}<small>${tr('등록 117 / 출원 159', '117 granted / 159 filed')}</small></td></tr>
            ${row(tr('참여교원 / 연구인력', 'Faculty / Researchers'), (i) => `<b>${i.faculty}</b>${u('명')} / <b>${i.researchers}</b>${u('명')}`)}<td class="total"><b>65</b>${u('명')} / <b>219</b>${u('명')}</td></tr>
            ${row(tr('주요성과 및 강점', 'Key strengths'), (i) => `<span class="cell-text">${esc(L(i, 'strengths'))}</span>`)}<td class="total">—</td></tr>
            ${row(tr('산학·지역 연계', 'Industry & regional links'), (i) => `<span class="cell-text">${esc(L(i, 'region'))}</span>`)}<td class="total">—</td></tr>
          </tbody></table></div>
      </div>
      <div>
        <h3 class="block-title">${tr('연구소별 성과 비교', 'Performance by Institute')}</h3>
        ${legend}
        <div class="card-grid c2">
          ${metric(tr('SCI(E) 논문', 'SCI(E) Papers'), tr('최근 4년 · 편 (괄호: JCR 상위 10%)', 'Last 4 years (sub-label: JCR top 10%)'), 'papers', u('편'), (i) => tr(`상위10% ${i.papersTop}`, `Top 10%: ${i.papersTop}`))}
          ${metric(tr('특허 등록·출원', 'Patents Granted & Filed'), tr('건 (괄호: 등록)', 'Count (sub-label: granted)'), 'patents', u('건'), (i) => tr(`등록 ${i.patentsReg}`, `Granted: ${i.patentsReg}`))}
        </div>
      </div>
    </div></section>`;
  }

  function achRecent() {
    const news = D.news.map((n) => {
      const [y, mo] = n.date.split('.');
      return `<article class="news-card"><div class="date-badge${mo ? '' : ' year-only'}">${mo ? `<small>${esc(y)}</small>${esc(monthLabel(mo))}` : esc(y)}</div><div><span class="type">${esc(term(n.type))}</span><h4>${esc(L(n, 'title'))}</h4><p>${esc(L(n, 'body'))}</p>${n.url ? `<a class="news-link" href="${esc(n.url)}" target="_blank" rel="noopener">${tr('기사 보기', 'Read article')} ${ICON.ext}</a>` : ''}</div></article>`;
    }).join('');
    const papers = D.recentPapers.map((p) => `<article class="pub-card"><div class="year-badge"><small>${esc(monthLabel(p.date.split('.')[1] || ''))}</small>${esc(p.date.split('.')[0])}</div><div><h4>${esc(p.title || p.journal)}</h4><p>${p.title ? `<i>${esc(p.journal)}</i> · ` : ''}${esc(profGroup(p.who))}</p></div><div class="metric"><b>IF ${p.if}</b><span class="${/Top/.test(p.jcr) && parseFloat(p.jcr.replace(/[^0-9.]/g, '')) <= 10 ? 'top' : ''}">${esc(p.jcr)}</span></div></article>`).join('');
    return `<section class="section"><div class="container stack-lg">
      <div>
        ${sectionHead(tr('최근 성과', 'Recent News'))}
        <div class="news-grid">${news}</div>
      </div>
      <div>
        ${sectionHead(tr('2026년 SCI(E) 게재 논문', '2026 SCI(E) Publications'))}
        <div class="pub-list">${papers}</div>
      </div>
    </div></section>`;
  }

  function achPapers() {
    const filters = [['all', tr('전체', 'All')], ...D.forms.map((f) => [f.id, tr(`${f.name}팀`, f.en)])];
    const rows = D.professors.filter((p) => ui.pubFilter === 'all' || p.team === ui.pubFilter).flatMap((p) => (p.pubs || []).map((x) => ({ ...x, p })));
    rows.sort((a, b) => b.year - a.year || (b.if || 0) - (a.if || 0));
    const jcrRank = (jcr) => { const n = parseFloat(String(jcr || '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? n : NaN; };
    const shown = rows.slice(0, ui.repLimit);
    const list = shown.map((r) => {
      const top = jcrRank(r.jcr);
      const metric = (r.if != null || r.jcr)
        ? `<div class="metric">${r.if != null ? `<b>IF ${Number(r.if).toFixed(1)}</b>` : ''}${r.jcr ? `<span class="${top <= 10 ? 'top' : ''}">JCR ${esc(r.jcr)}</span>` : ''}</div>`
        : '';
      return `<article class="pub-card"><div class="year-badge"><small>YEAR</small>${r.year}</div><div><h4>${esc(r.journal)}</h4><p>${esc(profTitle(PROF[r.p.id]))} · ${esc(instShort(r.p.inst))} · ${esc(formName(FORM[r.p.team]))}</p></div>${metric}</article>`;
    }).join('');
    return `<section class="section"><div class="container stack-lg">
      <div>
        ${sectionHead(tr('참여교수 SCI(E) 대표 연구실적', 'Representative SCI(E) Papers'))}
        <div class="filter-row" data-filter-group="pub">${filters.map(([id, l]) => `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${ui.pubFilter === id}">${l}</button>`).join('')}</div>
        <div class="pub-list">${list}</div>
        ${rows.length > shown.length ? `<div class="pub-more"><button type="button" class="btn secondary" data-rep-more>${tr('더 보기', 'Show more')} <span>${shown.length} / ${rows.length}${tr('편', '')}</span></button></div>` : ''}
      </div>
      <div>
        ${sectionHead(tr('생산·설계 분야 주요 게재 학술지', 'Featured Journals in Production & Design'))}
        <div class="cover-grid">${D.coverPapers.map((c) => `<figure class="cover"><img src="${esc(c.img)}" alt="${esc(tr(`${c.journal} 표지`, `${c.journal} cover`))}" loading="lazy" /><div><b>${esc(c.journal)}</b><span>IF ${c.if}</span></div></figure>`).join('')}</div>
      </div>
    </div></section>`;
  }

  /* 논문·학회: data/publications-data.js – 유형·분야·연도·교수 필터 */
  const PUB_TEST = {
    type: (x, v) => x.type === v,
    field: (x, v) => x.fields.includes(v),
    year: (x, v) => String(x.year) === v,
    prof: (x, v) => x.profs.includes(v)
  };
  // skip: 해당 필터를 뺀 결과 – 각 버튼의 건수를 다른 필터 기준으로 계산
  function pubSelect(skip) {
    const f = ui.pub;
    const q = f.q.trim().toLowerCase();
    return PUBS.filter((x) => Object.keys(PUB_TEST).every((k) => k === skip || f[k] === 'all' || PUB_TEST[k](x, f[k])) && (!q || x.hay.includes(q)));
  }
  const nameRes = {};
  function profNameRe(id) {
    if (nameRes[id] !== undefined) return nameRes[id];
    const parts = (PROF[id].nameEn || '').replace(/-/g, ' ').trim().split(/\s+/);
    if (parts.length < 2) return (nameRes[id] = null);
    const family = parts.pop();
    const given = parts.join('').split('').join('[-\\s]?');
    // 음절이 구분된 이름(Ki-Bum, Seong Yeon)은 이니셜 표기(K.-B. Park, KB Park)도 강조
    const initials = parts.length > 1 ? `|${parts.map((g) => `${g[0]}\\.?`).join('\\s?-?\\s?')}\\s+${family}` : '';
    return (nameRes[id] = new RegExp(`\\b(?:${given}\\s+${family}|${family},?\\s+${given}${initials})\\b|${PROF[id].name}`, 'gi'));
  }
  // 저자가 많으면 앞 10명 + 뒤쪽 참여교수만 보이고 나머지는 ‘외 N명’
  function pubAuthors(x) {
    const MAX = 10;
    const isProf = (n) => x.profs.some((id) => { const re = profNameRe(id); return re && n.search(re) >= 0; });
    const names = x.authors.split(/,\s*/);
    let text = x.authors;
    if (names.length > MAX + 2) {
      const more = names.slice(MAX).filter(isProf);
      const rest = names.length - MAX - more.length;
      text = `${[...names.slice(0, MAX), ...(more.length ? ['…', ...more] : [])].join(', ')}${tr(` 외 ${rest}명`, ` and ${rest} others`)}`;
    }
    return x.profs.reduce((s, id) => { const re = profNameRe(id); return re ? s.replace(re, '<b>$&</b>') : s; }, esc(text));
  }
  function pubItem(x) {
    const link = x.doi ? `https://doi.org/${x.doi}` : x.url;
    return `<article class="pub-entry">
      <div class="pub-tags"><span class="pub-type ${x.type}">${pubType(x.type)}</span>${x.fields.map((id) => `<span class="pub-field">${esc(formName(FORM[id]))}</span>`).join('')}<span class="pub-profs">${x.profs.map((id) => `<button type="button" data-pub-set="prof:${id}" title="${esc(tr(`${PROF[id].name} 교수 논문만 보기`, `Show only Prof. ${pname(PROF[id])}’s papers`))}"><span class="dot ${PROF[id].inst}"></span>${esc(profTitle(PROF[id]))}</button>`).join('')}</span></div>
      <h4>${esc(x.title)}</h4>
      ${x.authors ? `<p class="pub-authors">${pubAuthors(x)}</p>` : ''}
      <p class="pub-venue"><i>${esc(x.venue)}</i>, ${x.year}${x.note ? ` · ${esc(term(x.note))}` : ''}${link ? ` · <a href="${esc(link)}" target="_blank" rel="noopener">${x.doi ? 'DOI' : tr('링크', 'Link')} ${ICON.ext}</a>` : ''}</p>
    </article>`;
  }
  function pubFacets() {
    const f = ui.pub;
    const row = (key, label, opts) => {
      const base = pubSelect(key);
      return `<div class="pub-facet"><span class="pub-facet-label">${label}</span><div class="filter-row">${[['all', tr('전체', 'All')], ...opts].map(([id, l]) => {
        const n = id === 'all' ? base.length : base.filter((x) => PUB_TEST[key](x, id)).length;
        const on = f[key] === id;
        return `<button type="button" class="filter-btn" data-pub-set="${key}:${id}" aria-pressed="${on}"${n || on ? '' : ' disabled'}>${esc(l)} <span class="count">${n}</span></button>`;
      }).join('')}</div></div>`;
    };
    const years = [...new Set(PUBS.map((x) => String(x.year)))];
    const pb = pubSelect('prof');
    const profOpts = D.forms.map((fm) => `<optgroup label="${esc(formName(fm))}">${D.professors.filter((p) => p.team === fm.id).map((p) => {
      const n = pb.filter((x) => x.profs.includes(p.id)).length;
      return `<option value="${p.id}"${f.prof === p.id ? ' selected' : ''}${n || f.prof === p.id ? '' : ' disabled'}>${esc(pname(PROF[p.id]))} (${esc(instShort(p.inst))}) · ${n}</option>`;
    }).join('')}</optgroup>`).join('');
    return row('type', tr('유형', 'Type'), PUB_TYPES.map(([id]) => [id, pubType(id)]))
      + row('field', tr('분야', 'Field'), D.forms.map((fm) => [fm.id, formName(fm)]))
      + row('year', tr('연도', 'Year'), years.map((y) => [y, y]))
      + `<div class="pub-facet"><span class="pub-facet-label">${tr('교수', 'Faculty')}</span><div class="filter-row"><select class="pub-select" data-pub-prof aria-label="${tr('참여교수 선택', 'Select faculty')}"><option value="all">${tr('전체 교수', 'All faculty')} · ${pb.length}</option>${profOpts}</select></div></div>`;
  }
  function pubSummary(list) {
    const f = ui.pub;
    const active = Object.keys(PUB_ALL).some((k) => f[k] !== PUB_ALL[k]);
    const counts = PUB_TYPES.map(([id]) => [pubType(id), list.filter((x) => x.type === id).length]).filter(([, n]) => n);
    const total = tr(`<b>${fmt(list.length)}</b>건${active ? ` / 전체 ${fmt(PUBS.length)}건` : ''}`, `<b>${fmt(list.length)}</b>${active ? ` of ${fmt(PUBS.length)}` : ''} items`);
    return `<span>${total}</span>${counts.length ? `<span>${counts.map(([l, n]) => `${l} ${n}`).join(' · ')}</span>` : ''}${active ? `<button type="button" class="pub-reset" data-pub-reset>${tr('필터 초기화', 'Reset filters')}</button>` : ''}<button type="button" class="pub-to-filter" data-pub-top>${tr('필터 변경', 'Change filters')} ↑</button>`;
  }
  function pubList(list) {
    if (!list.length) return `<p class="lab-empty">${tr('조건에 맞는 논문이 없습니다.', 'No papers match these filters.')}</p>`;
    const shown = list.slice(0, ui.pubLimit);
    const years = [...new Set(shown.map((x) => x.year))].map((y) => `<section class="pub-year"><h3>${y}<small>${list.filter((x) => x.year === y).length}${tr('건', '')}</small></h3>${shown.filter((x) => x.year === y).map(pubItem).join('')}</section>`).join('');
    return years + (list.length > shown.length ? `<div class="pub-more"><button type="button" class="btn secondary" data-pub-more>${tr('더 보기', 'Show more')} <span>${fmt(shown.length)} / ${fmt(list.length)}${tr('건', '')}</span></button></div>` : '');
  }
  function achPublications() {
    ui.pubLimit = PUB_PAGE;
    const list = pubSelect();
    const tiles = [[tr('전체', 'All'), PUBS.length], ...PUB_TYPES.map(([id]) => [pubType(id), PUBS.filter((x) => x.type === id).length])];
    return `<section class="section"><div class="container" data-pub-root>
      ${sectionHead(tr('논문 · 학술대회 실적', 'Papers & Conference Presentations'), tr('최근 4년', 'Last 4 years'))}
      <div class="kpi-sum kpi-5">${tiles.map(([l, v]) => `<div><b>${fmt(v)}${tr('건', '')}</b><span>${l}</span></div>`).join('')}</div>
      <div class="pub-filters">
        <div class="pub-facets" data-pub-facets>${pubFacets()}</div>
        <div class="pub-facet"><span class="pub-facet-label">${tr('검색', 'Search')}</span><div class="filter-row"><input class="search-input" type="search" placeholder="${tr('제목 · 저자 · 학술지/학회명', 'Title · author · journal/conference')}" value="${esc(ui.pub.q)}" data-pub-search aria-label="${tr('논문 검색', 'Search papers')}" /></div></div>
      </div>
      <p class="pub-summary" data-pub-summary aria-live="polite">${pubSummary(list)}</p>
      <div data-pub-list>${pubList(list)}</div>
      <p class="pub-source">${tr(`출처: 각 연구실 홈페이지 · OpenAlex · Google Scholar (${esc(PUB_DATA.asOf || '')} 조사). 2023년 이후 게재·발표분이며, 참여교수가 공저한 논문은 한 번만 표시합니다.`, `Sources: lab websites · OpenAlex · Google Scholar (surveyed ${esc(PUB_DATA.asOf || '')}). Covers work published or presented since 2023; papers co-authored by several participating faculty are listed once. Domestic papers are shown with their original Korean titles.`)}</p>
      ${(D.acknowledgments || []).length ? `<details class="ack-details">
        <summary>${tr('사사 문구', 'Acknowledgment')}</summary>
        <ul class="ack-list">${D.acknowledgments.map((a) => `<li><span class="ack-label">${tr('국문표기', 'Korean')}</span>${esc(a.ko)}<br><span class="ack-label">${tr('영문표기', 'English')}</span><span lang="en">${esc(a.en)}</span></li>`).join('')}</ul>
      </details>` : ''}
    </div></section>`;
  }
  function pubRefresh() {
    const root = app.querySelector('[data-pub-root]');
    if (!root) return;
    ui.pubLimit = PUB_PAGE;
    const list = pubSelect();
    root.querySelector('[data-pub-facets]').innerHTML = pubFacets();
    root.querySelector('[data-pub-summary]').innerHTML = pubSummary(list);
    root.querySelector('[data-pub-list]').innerHTML = pubList(list);
  }
  function showProfPubs(id) {
    ui.pub = { ...PUB_ALL, prof: id };
    if (current.route === 'achievements' && current.tab === 'publications') {
      pubRefresh();
      const s = app.querySelector('[data-pub-search]');
      if (s) s.value = '';
      app.querySelector('[data-pub-root]').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    } else location.hash = '#achievements/publications';
  }

  /* ───────── GALLERY ───────── */
  // 사업 시작(첫 단계 시작월) 이전이거나 날짜가 없는 활동은 ‘지난 활동’으로 접어 둠
  const galleryPast = (g) => !g.date || g.date < D.meta.phases[0].start;
  // inst는 한 기관('knu') 또는 여러 기관(['knu', 'hanbat', 'kaist'] – 합동 행사)
  const galleryInsts = (g) => [].concat(g.inst);
  const galleryHas = (g, id) => id === 'all' || galleryInsts(g).includes(id);
  const galleryChip = (g) => {
    const ids = galleryInsts(g);
    if (ids.length === 1) return instChip(ids[0]);
    const label = ids.length === D.institutes.length ? tr('합동', 'Joint') : ids.map(instShort).join(' · ');
    return `<span class="chip joint"><span class="dot joint"></span>${esc(label)}</span>`;
  };
  const galleryCard = (g) => `<button type="button" class="gallery-card" data-gallery="${g.i}"><img src="${esc(g.img)}" alt="${esc(L(g, 'title'))}" loading="lazy"${g.pos ? ` style="object-position: ${esc(g.pos)}"` : ''} /><div class="g-body"><div class="g-meta">${galleryChip(g)}${g.date ? `<span>${esc(g.date)}</span>` : ''}</div><h3>${esc(L(g, 'title'))}</h3></div></button>`; /* 상세 설명(body)은 카드에 안 보이고, 누르면 사진 확대 창에 나옴 */
  function renderGallery() {
    const items = D.gallery.map((g, i) => ({ ...g, i })).filter((g) => galleryHas(g, ui.galleryFilter));
    const recent = items.filter((g) => !galleryPast(g));
    const past = items.filter(galleryPast);
    const cnt = (f) => D.gallery.filter((g) => galleryHas(g, f)).length;
    return `<section class="section"><div class="container">
      <div class="filter-row" data-filter-group="gallery">${[['all', tr('전체', 'All')], ['knu', tr('국립공주대', 'KNU')], ['hanbat', tr('국립한밭대', 'HBNU')], ['kaist', 'KAIST']].map(([id, l]) => `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${ui.galleryFilter === id}">${l} <span class="count">${cnt(id)}</span></button>`).join('')}</div>
      ${recent.length ? `<div class="gallery-grid">${recent.map(galleryCard).join('')}</div>` : ''}
      ${past.length ? `<details class="gallery-past" data-gallery-past${ui.galleryPastOpen ? ' open' : ''}>
        <summary>${tr(`지난 활동 ${past.length}건`, `Earlier activities (${past.length})`)}</summary>
        <div class="gallery-grid">${past.map(galleryCard).join('')}</div>
      </details>` : ''}
    </div></section>`;
  }

  /* ───────── CONTACT ───────── */
  function renderContact() {
    const c = D.contact;
    return `<section class="section"><div class="container stack-lg">
      <div class="contact-grid">
        <div class="contact-card">
          <h2>GITECH</h2>
          <div class="contact-row"><strong>Address</strong><span>${esc(L(c, 'address'))}</span></div>
          <div class="contact-row"><strong>Office</strong><span>${esc(L(c, 'office'))}</span></div>
          <div class="contact-row"><strong>E-mail</strong><span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a> (${esc(L(c, 'emailLabel'))})</span></div>
          <div class="contact-row"><strong>Join us</strong><span>${tr('박사후연구원(미니PI) · 대학원생(석·박사) · 학부연구생을 모집합니다. 각 참여 연구실로 문의해 주세요.', 'We are recruiting postdoctoral researchers (mini-PIs), graduate students (M.S./Ph.D.) and undergraduate researchers. Please contact the participating labs directly.')}</span></div>
        </div>
        <div class="map-card"><iframe title="${tr('국립공주대학교 천안캠퍼스 지도', 'Map of Kongju National University, Cheonan Campus')}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(c.mapQuery)}&z=16&output=embed&hl=${lang}"></iframe></div>
      </div>
      <div>
        ${sectionHead(tr('참여 연구소 연락처', 'Institute Contacts'))}
        <div class="card-grid c3">${D.institutes.map((i) => {
          const head = D.professors.find((p) => p.inst === i.id && PROF[p.id].role && /소장/.test(PROF[p.id].role));
          const hp = head ? PROF[head.id] : null;
          return `<div class="card inst-contact" style="--c: var(--${i.id})"><h3>${esc(L(i, 'univ'))}<br>${esc(L(i, 'name'))}</h3><p>${esc(L(i, 'spaceWhere'))}</p>${hp ? `<p class="head"><b>${esc(profTitle(hp))}</b> (${esc(L(hp, 'role'))})<br>${hp.email ? `<a href="mailto:${esc(hp.email)}">${esc(hp.email)}</a>` : ''}</p>` : ''}</div>`;
        }).join('')}</div>
      </div>
    </div></section>`;
  }

  /* ───────── modal: professor / task ───────── */
  function profModal(id) {
    const p = PROF[id];
    const groups = ROLE_ORDER.map((r) => [r, (p.members || []).filter((m) => m.role === r)]).filter(([, a]) => a.length);
    const nPubs = PUBS.filter((x) => x.profs.includes(id)).length;
    return `<div class="modal-prof">
      <div><img class="photo" src="${photo(p.id)}" alt="${esc(profTitle(p))}" />
        <div class="modal-chips">${instChip(p.inst)}<span class="chip outline">${esc(formName(FORM[p.team]))}</span></div></div>
      <div>
        ${p.role ? `<p class="modal-role">${esc(L(p, 'role'))}</p>` : ''}
        <h2>${esc(pname(p))}${tr(`<small>${esc(p.nameEn || '')}</small>`, '')}</h2>
        <p class="modal-aff">${esc(affiliation(p))}</p>
        ${p.lab || p.labEn ? `<p class="modal-lab">${esc(tr(`${p.lab || ''} ${p.lab && p.labEn ? '· ' : ''}${p.labEn || ''}`, labName(p)))}</p>` : ''}
        <div class="link-row">${(p.links || []).map((l, i) => linkBtn(l, i ? 'alt' : '')).join('')}${p.email ? `<a class="ext-link alt" href="mailto:${esc(p.email)}">${ICON.mail} ${esc(p.email)}</a>` : ''}</div>
        <div class="modal-section"><h4>${tr('연구분야', 'Research Area')}</h4><p class="modal-field">${esc(L(p, 'field'))}</p>${(p.keywords || []).length ? `<div class="tag-cloud small">${L(p, 'keywords').map((k) => `<span>${esc(k)}</span>`).join('')}</div>` : ''}</div>
        ${(p.pubs || []).length ? `<div class="modal-section"><h4>${tr('SCI(E) 대표 연구실적', 'Representative SCI(E) Papers')}</h4>${p.pubs.map((x) => { const bits = [x.year]; if (x.if != null) bits.push(`IF ${x.if}`); if (x.jcr) bits.push(`JCR ${esc(x.jcr)}`); return `<div class="mini-pub"><b>${esc(x.journal)}</b><span>${bits.join(' · ')}</span></div>`; }).join('')}</div>` : ''}
        ${nPubs ? `<div class="modal-section"><h4>${tr('논문·학회 실적', 'Papers & Conferences')}</h4><button type="button" class="ext-link" data-pub-prof-link="${p.id}">${tr(`최근 4년 논문·학회 ${nPubs}건 보기`, `View ${nPubs} papers & presentations (last 4 years)`)} ${ICON.arrow}</button></div>` : ''}
        <div class="modal-section"><h4>${tr(`연구실 구성원 (${(p.members || []).length}명)`, `Lab Members (${(p.members || []).length})`)}</h4>
          ${groups.length ? groups.map(([r, a]) => `<p class="modal-role-label">${roleName(r)} ${a.length}</p><div class="member-list">${a.map(memberCard).join('')}</div>`).join('') : `<p class="lab-empty">${noMembers()}</p>`}
        </div>
      </div>
    </div>`;
  }
  /* ───────── overlays ───────── */
  const modal = document.querySelector('[data-modal]');
  const modalContent = modal.querySelector('[data-modal-content]');
  let lastFocus = null;
  function openModal(html) {
    lastFocus = document.activeElement;
    modalContent.innerHTML = html;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    const panel = modal.querySelector('.modal-panel');
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
  }
  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!lightbox.classList.contains('is-open')) document.body.classList.remove('no-scroll');
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  }
  const lightbox = document.querySelector('[data-lightbox]');
  const lb = { item: 0, img: 0 };
  const lbImages = (g) => g.images || [g.img];
  function updateLightbox() {
    const g = D.gallery[lb.item];
    const imgs = lbImages(g);
    const el = lightbox.querySelector('[data-lightbox-image]');
    el.src = imgs[lb.img];
    el.alt = L(g, 'title');
    lightbox.querySelector('[data-lightbox-count]').textContent = `${galleryInsts(g).map((id) => L(INST[id], 'univ')).join(' · ')}${g.date ? ' · ' + g.date : ''}${imgs.length > 1 ? ` · ${lb.img + 1}/${imgs.length}` : ''}`;
    lightbox.querySelector('[data-lightbox-title]').textContent = L(g, 'title');
    lightbox.querySelector('[data-lightbox-body]').textContent = L(g, 'body');
    // 홍보 기사 링크 (갤러리 항목에 url이 있을 때만)
    const link = lightbox.querySelector('[data-lightbox-link]');
    link.hidden = !g.url;
    if (g.url) { link.href = g.url; link.innerHTML = `${tr('기사 원문 보기', 'Read the article')} ${ICON.ext}`; }
  }
  function openLightbox(i) {
    lastFocus = document.activeElement;
    lb.item = i; lb.img = 0;
    updateLightbox();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    lightbox.querySelector('.lightbox-dialog').focus({ preventScroll: true });
  }
  function stepLightbox(d) {
    const imgs = lbImages(D.gallery[lb.item]);
    if (lb.img + d >= 0 && lb.img + d < imgs.length) { lb.img += d; }
    else { lb.item = (lb.item + d + D.gallery.length) % D.gallery.length; lb.img = d > 0 ? 0 : lbImages(D.gallery[lb.item]).length - 1; }
    updateLightbox();
  }
  function closeLightbox() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  }

  /* ───────── tooltip ───────── */
  const tooltip = document.querySelector('[data-tooltip]');
  function showTip(el, x, y) {
    tooltip.innerHTML = el.dataset.tip;
    tooltip.classList.add('show');
    const r = tooltip.getBoundingClientRect();
    const left = Math.min(window.innerWidth - r.width - 12, Math.max(12, x + 14));
    const top = y - r.height - 14 < 8 ? y + 18 : y - r.height - 14;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }
  function hideTip() { tooltip.classList.remove('show'); }

  /* ───────── after render: chart bars ───────── */
  function afterRender(root) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.querySelectorAll('[data-w]').forEach((el) => { el.style.width = `${el.dataset.w}%`; });
      root.querySelectorAll('[data-h]').forEach((el) => { el.style.height = `${el.dataset.h}%`; });
      root.querySelectorAll('[data-ring]').forEach((el) => { el.style.strokeDashoffset = el.dataset.ring; });
    }));
  }

  function rerenderPanel() {
    const panel = app.querySelector('[data-panel]');
    if (!panel) return;
    panel.innerHTML = renderPanel(current.route, current.tab);
    afterRender(panel);
  }

  document.addEventListener('click', (e) => {
    const t = e.target;
    const prof = t.closest('[data-prof]');
    if (prof && !(prof.tagName === 'A' && prof.classList.contains('face'))) { e.preventDefault(); openModal(profModal(prof.dataset.prof)); return; }
    const face = t.closest('a.face[data-prof]');
    if (face) { e.preventDefault(); openModal(profModal(face.dataset.prof)); return; }
    const gal = t.closest('[data-gallery]');
    if (gal) { openLightbox(Number(gal.dataset.gallery)); return; }
    if (t.closest('[data-modal-close]')) { closeModal(); return; }
    if (t.closest('[data-lightbox-close]')) { closeLightbox(); return; }
    if (t.closest('[data-lightbox-prev]')) { stepLightbox(-1); return; }
    if (t.closest('[data-lightbox-next]')) { stepLightbox(1); return; }
    const ps = t.closest('[data-pub-set]');
    if (ps) {
      const key = ps.dataset.pubSet;
      const [k, v] = key.split(':');
      ui.pub[k] = v;
      pubRefresh();
      if (ps.closest('.pub-profs')) app.querySelector('[data-pub-root]').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      else app.querySelector(`[data-pub-facets] [data-pub-set="${key}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (t.closest('[data-pub-more]')) {
      const shown = ui.pubLimit;
      ui.pubLimit *= 2;
      app.querySelector('[data-pub-list]').innerHTML = pubList(pubSelect());
      const first = app.querySelectorAll('.pub-entry')[shown];
      if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); }
      return;
    }
    if (t.closest('[data-rep-more]')) {
      const shown = ui.repLimit;
      ui.repLimit += REP_PAGE;
      rerenderPanel();
      const first = app.querySelectorAll('.pub-list .pub-card')[shown];
      if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); }
      return;
    }
    if (t.closest('[data-pub-top]')) { app.querySelector('.pub-filters').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' }); return; }
    if (t.closest('[data-pub-reset]')) {
      ui.pub = { ...PUB_ALL };
      const s = app.querySelector('[data-pub-search]');
      if (s) s.value = '';
      pubRefresh();
      return;
    }
    const ip = t.closest('[data-inst-pick]');
    if (ip) {
      const root = ip.closest('[data-inst-root]');
      // 이미 선택된 연구소를 다시 누르면 선택 해제
      const id = ip.getAttribute('aria-pressed') === 'true' ? null : ip.dataset.instPick;
      root.classList.toggle('has-pick', !!id);
      root.querySelectorAll('[data-inst-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.instPick === id)));
      root.querySelectorAll('[data-inst-block]').forEach((a) => a.classList.toggle('is-picked', a.dataset.instBlock === id));
      if (id) root.querySelector(`[data-inst-block="${id}"]`).scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      return;
    }
    const pl = t.closest('[data-pub-prof-link]');
    if (pl) { closeModal(); showProfPubs(pl.dataset.pubProfLink); return; }
    const fb = t.closest('[data-filter]');
    if (fb) {
      const group = fb.closest('[data-filter-group]').dataset.filterGroup;
      const key = { prof: 'profFilter', lab: 'labFilter', equip: 'equipFilter', pub: 'pubFilter', gallery: 'galleryFilter', partner: 'partnerFilter' }[group];
      ui[key] = fb.dataset.filter;
      if (group === 'pub') ui.repLimit = REP_PAGE;
      if (current.route === 'gallery') { const panel = app.querySelector('[data-panel]'); panel.innerHTML = renderGallery(); afterRender(panel); }
      else rerenderPanel();
      return;
    }
    const tt = t.closest('[data-toggle-table]');
    if (tt) {
      const tbl = tt.closest('.chart-card').querySelector('[data-chart-table]');
      tbl.hidden = !tbl.hidden;
      tt.textContent = tbl.hidden ? tr('표로 보기', 'Show table') : tr('표 닫기', 'Hide table');
    }
  });
  let searchTimer = null;
  // 갤러리 ‘지난 활동’을 펼친 상태는 기관 필터를 바꿔도 유지 (toggle 이벤트는 버블링되지 않아 캡처 단계에서 받음)
  document.addEventListener('toggle', (e) => { if (e.target.matches('[data-gallery-past]')) ui.galleryPastOpen = e.target.open; }, true);
  document.addEventListener('change', (e) => {
    if (!e.target.matches('[data-pub-prof]')) return;
    ui.pub.prof = e.target.value;
    pubRefresh();
    app.querySelector('[data-pub-prof]')?.focus({ preventScroll: true });
  });
  document.addEventListener('input', (e) => {
    if (e.target.matches('[data-pub-search]')) {
      ui.pub.q = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(pubRefresh, 160);
      return;
    }
    if (!e.target.matches('[data-lab-search]')) return;
    ui.labQuery = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const list = app.querySelector('[data-lab-list]');
      list.innerHTML = labList(ui.labQuery.trim().toLowerCase());
    }, 160);
  });
  document.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-tip]'); if (el) showTip(el, e.clientX, e.clientY); });
  document.addEventListener('pointermove', (e) => { const el = e.target.closest('[data-tip]'); if (el) showTip(el, e.clientX, e.clientY); else hideTip(); });
  document.addEventListener('pointerout', (e) => { if (e.target.closest('[data-tip]') && !e.relatedTarget?.closest?.('[data-tip]')) hideTip(); });
  document.addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-tip]'); if (el) { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top); } });
  document.addEventListener('focusout', hideTip);
  window.addEventListener('scroll', hideTip, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (lightbox.classList.contains('is-open')) closeLightbox(); else if (modal.classList.contains('is-open')) closeModal(); }
    if (lightbox.classList.contains('is-open')) { if (e.key === 'ArrowRight') stepLightbox(1); if (e.key === 'ArrowLeft') stepLightbox(-1); }
  });

  /* ───────── header ───────── */
  function initHeader() {
    const header = document.querySelector('[data-header]');
    const nav = document.querySelector('[data-nav]');
    const btn = document.querySelector('[data-menu-toggle]');
    const setOpen = (open) => { nav.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? tr('메뉴 닫기', 'Close menu') : tr('메뉴 열기', 'Open menu')); };
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40 || current.route !== 'home' && window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    btn.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('click', (e) => { if (nav.classList.contains('is-open') && !header.contains(e.target)) setOpen(false); });
  }

  /* ───────── theme (light / dark) ───────── */
  // 첫 테마는 index.html 머리말 스크립트가 지정. 직접 고르기 전까지는 시스템 설정을 따라감
  function themeLabel() {
    const btn = document.querySelector('[data-theme-toggle]');
    const label = document.documentElement.getAttribute('data-theme') === 'dark' ? tr('라이트 모드로 전환', 'Switch to light mode') : tr('다크 모드로 전환', 'Switch to dark mode');
    btn.setAttribute('aria-label', label); btn.title = label;
  }
  function initTheme() {
    const root = document.documentElement;
    const btn = document.querySelector('[data-theme-toggle]');
    const saved = () => { try { return localStorage.getItem('theme'); } catch (e) { return null; } };
    const apply = (theme) => {
      root.setAttribute('data-theme', theme);
      themeLabel();
    };
    apply(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch (e) { /* 저장 불가(사생활 보호 모드 등) – 이번 방문에만 적용 */ }
      apply(next);
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { if (!saved()) apply(e.matches ? 'dark' : 'light'); });
  }

  /* ───────── language toggle (한국어 / English) ───────── */
  // index.html의 고정 문구는 data-en(내용) · data-en-alt · data-en-title · data-en-aria-label 에 영어를 적어 두고
  // 처음 바꿀 때 원래 한글을 data-ko… 에 보관해 두었다가 되돌림
  const STATIC_KEYS = [['en', null], ['enAlt', 'alt'], ['enTitle', 'title'], ['enAriaLabel', 'aria-label']];
  function applyStaticLang() {
    document.querySelectorAll('[data-en], [data-en-alt], [data-en-title], [data-en-aria-label]').forEach((el) => {
      STATIC_KEYS.forEach(([k, attr]) => {
        if (el.dataset[k] == null) return;
        const koKey = `ko${k.slice(2)}`;
        if (el.dataset[koKey] == null) el.dataset[koKey] = attr ? el.getAttribute(attr) || '' : el.innerHTML;
        const v = lang === 'en' ? el.dataset[k] : el.dataset[koKey];
        if (attr) el.setAttribute(attr, v); else el.innerHTML = v;
      });
    });
    document.querySelector('[data-footer-address]').textContent = L(D.contact, 'address');
    document.querySelector('[data-footer-copyright]').textContent = L(D.meta, 'copyright');
    const btn = document.querySelector('[data-lang-toggle]');
    btn.textContent = tr('EN', 'KO');
    btn.setAttribute('lang', tr('en', 'ko'));
    btn.setAttribute('aria-label', tr('Switch to English', '한국어로 보기'));
    btn.title = btn.getAttribute('aria-label');
    themeLabel();
    const menu = document.querySelector('[data-menu-toggle]');
    menu.setAttribute('aria-label', menu.getAttribute('aria-expanded') === 'true' ? tr('메뉴 닫기', 'Close menu') : tr('메뉴 열기', 'Open menu'));
  }
  function setLang(next) {
    lang = next;
    document.documentElement.lang = next;
    try { localStorage.setItem('lang', next); } catch (e) { /* 저장 불가 – 이번 방문에만 적용 */ }
    applyStaticLang();
    if (modal.classList.contains('is-open')) closeModal();
    if (lightbox.classList.contains('is-open')) updateLightbox();
    // 같은 페이지를 새 언어로 다시 그리고, 보던 위치를 유지
    const y = window.scrollY;
    current = parseHash();
    swapPage(current);
    window.scrollTo({ top: y, behavior: 'auto' });
  }
  function initLang() {
    applyStaticLang();
    document.querySelector('[data-lang-toggle]').addEventListener('click', () => setLang(lang === 'en' ? 'ko' : 'en'));
  }

  /* ───────── boot ───────── */
  const fe = document.querySelector('[data-footer-email]');
  fe.textContent = D.contact.email; fe.href = `mailto:${D.contact.email}`;
  initHeader();
  initTheme();
  initLang();
  window.addEventListener('hashchange', render);
  render();
})();
