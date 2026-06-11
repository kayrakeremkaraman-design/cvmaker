/* ─── app.js ─── */

const ALL_TEMPLATES = ['classic', 'modern', 'minimal', 'bold', 'timeline'];

let lang = 'tr';
let template = 'classic';
let cvData = {};
let photoDataUrl = null;
let cvDirectEditMode = false; // true when user is editing CV directly

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
  loadFromStorage();
  setupLanding();
  setupTabs();
  setupPhotoUpload();
  setupDynamicSections();
  setupSkills();
  setupFormListeners();
  renderCV();
});

// ==================== STORAGE ====================
function saveToStorage() {
  collectFormData();
  localStorage.setItem('cv_data', JSON.stringify(cvData));
  localStorage.setItem('cv_lang', lang);
  localStorage.setItem('cv_template', template);
  localStorage.setItem('cv_photo', photoDataUrl || '');
  showToast(t('toastSaved'));
}

function loadFromStorage() {
  const saved = localStorage.getItem('cv_data');
  const savedLang = localStorage.getItem('cv_lang');
  const savedTemplate = localStorage.getItem('cv_template');
  const savedPhoto = localStorage.getItem('cv_photo');

  if (savedLang) lang = savedLang;
  if (savedTemplate) template = savedTemplate;
  if (savedPhoto) photoDataUrl = savedPhoto;
  if (saved) cvData = JSON.parse(saved);
}

function clearAll() {
  if (!confirm('Tüm veriler silinecek. Emin misiniz?')) return;
  localStorage.clear();
  cvData = {};
  photoDataUrl = null;
  document.querySelectorAll('input, select, textarea').forEach(el => {
    if (el.type === 'checkbox') el.checked = false;
    else el.value = '';
  });
  document.getElementById('photo-img').style.display = 'none';
  document.getElementById('photo-placeholder').style.display = 'flex';
  // Reset dynamic sections to 1 entry each
  ['education-entries', 'experience-entries', 'cert-entries', 'project-entries', 'volunteer-entries'].forEach(id => {
    const container = document.getElementById(id);
    if (container) {
      const first = container.children[0];
      while (container.children.length > 1) container.lastChild.remove();
      if (first) {
        first.querySelectorAll('input, select, textarea').forEach(el => {
          if (el.type === 'checkbox') el.checked = false;
          else el.value = '';
        });
      }
    }
  });
  ['tech-skills-list', 'soft-skills-list'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = '';
      addSkillRow(el);
    }
  });
  const langList = document.getElementById('lang-list');
  if (langList) { langList.innerHTML = ''; addLangRow(); }
  renderCV();
  showToast(t('toastCleared'));
}

// ==================== TRANSLATION ====================
function t(key) {
  return (i18n[lang] && i18n[lang][key]) || key;
}

function applyLanguage() {
  // Update all data-i18n elements
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    el.title = t(key);
  });
  // Update select options for degree types, emp types, skill levels, lang levels
  updateSelectOptions('degree-type-0', 'degreeTypes');
  updateSelectOptions('exp-type-0', 'expTypes');
  document.querySelectorAll('.skill-level-select').forEach(sel => updateSelectOptions(sel.id, 'skillLevels', sel));
  document.querySelectorAll('.lang-level-select').forEach(sel => updateSelectOptions(sel.id, 'languageLevels', sel));
  // Update app title
  document.title = t('appTitle') + ' | CV Builder';
  renderCV();
}

function updateSelectOptions(idOrEl, key, elDirect) {
  const el = elDirect || document.getElementById(idOrEl);
  if (!el) return;
  const opts = t(key);
  if (!Array.isArray(opts)) return;
  const cur = el.value;
  el.innerHTML = opts.map(o => `<option value="${o}">${o}</option>`).join('');
  el.value = cur;
}

// ==================== LANDING ====================
function setupLanding() {
  // Language buttons
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      lang = btn.dataset.lang;
      document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      applyLanguage();
    });
  });
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === lang);
  });

  // Start button
  document.getElementById('start-btn').addEventListener('click', startApp);

  applyLanguage();
}

function startApp() {
  // Pick a random template
  template = ALL_TEMPLATES[Math.floor(Math.random() * ALL_TEMPLATES.length)];

  const landing = document.getElementById('landing');
  const app = document.getElementById('app');
  landing.classList.add('hidden');
  setTimeout(() => {
    landing.style.display = 'none';
    app.style.display = 'flex';
    setTimeout(() => app.classList.add('visible'), 10);

    // If user has saved data use it, otherwise use demo data so CV looks full
    const hasSavedData = cvData && Object.keys(cvData).length > 0 && cvData.firstName;
    fillFormFromData(hasSavedData ? cvData : DEMO_DATA);

    renderCV(true);
    setupTemplateSwitcher();
  }, 600);
}

function shuffleTemplate() {
  // Pick a different random template
  const others = ALL_TEMPLATES.filter(t => t !== template);
  template = others[Math.floor(Math.random() * others.length)];
  cvDirectEditMode = false;
  showCVEditBadge(false);
  renderCV(true);
  // Sync toolbar buttons
  document.querySelectorAll('.tpl-switch-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tpl === template);
  });
  // Toast
  const names = { classic: 'Klasik', modern: 'Modern', minimal: 'Minimal', bold: 'Cesur', timeline: 'Akış' };
  showToast('🎲 ' + (names[template] || template) + ' şablonu uygulandı!');
}

// ==================== TABS ====================
function setupTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.form-section').forEach(s => s.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById('section-' + btn.dataset.tab);
      if (target) target.classList.add('active');
    });
  });
}

// ==================== PHOTO ====================
function setupPhotoUpload() {
  const input = document.getElementById('photo-input');
  const uploadBtn = document.getElementById('photo-upload-btn');
  const removeBtn = document.getElementById('photo-remove-btn');
  const img = document.getElementById('photo-img');
  const placeholder = document.getElementById('photo-placeholder');

  uploadBtn.addEventListener('click', () => input.click());

  input.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      photoDataUrl = ev.target.result;
      img.src = photoDataUrl;
      img.style.display = 'block';
      placeholder.style.display = 'none';
      renderCV();
    };
    reader.readAsDataURL(file);
  });

  removeBtn.addEventListener('click', () => {
    photoDataUrl = null;
    img.src = '';
    img.style.display = 'none';
    placeholder.style.display = 'flex';
    input.value = '';
    renderCV();
  });

  if (photoDataUrl) {
    img.src = photoDataUrl;
    img.style.display = 'block';
    placeholder.style.display = 'none';
  }
}

// ==================== DYNAMIC SECTIONS ====================
function setupDynamicSections() {
  // Education
  initSection('education-entries', buildEducationCard);
  setupAddRemove('education-entries', 'add-education', buildEducationCard);
  // Experience
  initSection('experience-entries', buildExperienceCard);
  setupAddRemove('experience-entries', 'add-experience', buildExperienceCard);
  // Certificates
  initSection('cert-entries', buildCertCard);
  setupAddRemove('cert-entries', 'add-cert', buildCertCard);
  // Projects
  initSection('project-entries', buildProjectCard);
  setupAddRemove('project-entries', 'add-project', buildProjectCard);
  // Volunteer
  initSection('volunteer-entries', buildVolunteerCard);
  setupAddRemove('volunteer-entries', 'add-volunteer', buildVolunteerCard);
}

function initSection(containerId, buildFn) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const card = buildFn(0);
  container.appendChild(card);
  setupEntryListeners(card);
}

function setupAddRemove(containerId, addBtnId, buildFn) {
  const container = document.getElementById(containerId);
  const addBtn = document.getElementById(addBtnId);
  if (!container || !addBtn) return;

  addBtn.addEventListener('click', () => {
    const idx = container.children.length;
    const card = buildFn(idx);
    container.appendChild(card);
    setupEntryListeners(card);
    renderCV();
  });

  // Setup existing entries
  Array.from(container.children).forEach(card => setupEntryListeners(card));
}

function setupEntryListeners(card) {
  card.querySelectorAll('input, select, textarea').forEach(el => {
    el.addEventListener('input', () => renderCV());
    el.addEventListener('change', () => renderCV());
  });
  const removeBtn = card.querySelector('.remove-btn');
  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      card.remove();
      renumberEntries(card.closest('.entries-container'));
      renderCV();
    });
  }
  // Handle current checkbox
  const currentCb = card.querySelector('.current-checkbox');
  if (currentCb) {
    currentCb.addEventListener('change', () => {
      const endInput = card.querySelector('.end-date-input');
      if (endInput) {
        endInput.disabled = currentCb.checked;
        endInput.style.opacity = currentCb.checked ? '0.4' : '1';
      }
      renderCV();
    });
  }
}

function renumberEntries(container) {
  if (!container) return;
  Array.from(container.children).forEach((card, i) => {
    const num = card.querySelector('.entry-number');
    if (num) num.textContent = `#${i + 1}`;
  });
}

function buildEducationCard(idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  const degreeOpts = (i18n[lang]?.degreeTypes || i18n.tr.degreeTypes).map(o => `<option>${o}</option>`).join('');
  card.innerHTML = `
    <div class="entry-card-header">
      <span class="entry-number">#${idx + 1}</span>
      ${idx > 0 ? `<button class="remove-btn">${t('remove')}</button>` : ''}
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('schoolName')}</label><input type="text" class="edu-school" placeholder="MIT, Boğaziçi Üniversitesi..."></div>
      <div class="form-group"><label>${t('degree')}</label><input type="text" class="edu-degree" placeholder="Bilgisayar Mühendisliği..."></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('degreeType')}</label><select class="edu-degree-type" id="degree-type-${idx}">${degreeOpts}</select></div>
      <div class="form-group"><label>${t('eduGPA')}</label><input type="text" class="edu-gpa" placeholder="3.80 / 4.00"></div>
    </div>
    <div class="form-row triple">
      <div class="form-group"><label>${t('eduStartDate')}</label><input type="date" class="edu-start"></div>
      <div class="form-group"><label>${t('eduEndDate')}</label><input type="date" class="edu-end end-date-input"></div>
      <div class="form-group" style="justify-content:flex-end;padding-top:1.2rem;">
        <div class="checkbox-group"><input type="checkbox" class="current-checkbox" id="edu-current-${idx}"><label for="edu-current-${idx}">${t('eduCurrent')}</label></div>
      </div>
    </div>
    <div class="form-row single">
      <div class="form-group"><label>${t('eduDescription')}</label><textarea class="edu-desc" rows="2"></textarea></div>
    </div>
  `;
  return card;
}

function buildExperienceCard(idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  const typeOpts = (i18n[lang]?.expTypes || i18n.tr.expTypes).map(o => `<option>${o}</option>`).join('');
  card.innerHTML = `
    <div class="entry-card-header">
      <span class="entry-number">#${idx + 1}</span>
      ${idx > 0 ? `<button class="remove-btn">${t('remove')}</button>` : ''}
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('companyName')}</label><input type="text" class="exp-company" placeholder="Google, Trendyol..."></div>
      <div class="form-group"><label>${t('position')}</label><input type="text" class="exp-position" placeholder="Software Engineer..."></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('expType')}</label><select class="exp-type" id="exp-type-${idx}">${typeOpts}</select></div>
      <div class="form-group"><label>${t('expLocation')}</label><input type="text" class="exp-location" placeholder="İstanbul / Uzaktan..."></div>
    </div>
    <div class="form-row triple">
      <div class="form-group"><label>${t('expStartDate')}</label><input type="date" class="exp-start"></div>
      <div class="form-group"><label>${t('expEndDate')}</label><input type="date" class="exp-end end-date-input"></div>
      <div class="form-group" style="justify-content:flex-end;padding-top:1.2rem;">
        <div class="checkbox-group"><input type="checkbox" class="current-checkbox" id="exp-current-${idx}"><label for="exp-current-${idx}">${t('expCurrent')}</label></div>
      </div>
    </div>
    <div class="form-row single">
      <div class="form-group"><label>${t('expDescription')}</label><textarea class="exp-desc" rows="3" placeholder="${t('expDescriptionPlaceholder')}"></textarea></div>
    </div>
  `;
  return card;
}

function buildCertCard(idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.innerHTML = `
    <div class="entry-card-header">
      <span class="entry-number">#${idx + 1}</span>
      ${idx > 0 ? `<button class="remove-btn">${t('remove')}</button>` : ''}
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('certName')}</label><input type="text" class="cert-name" placeholder="AWS Solutions Architect..."></div>
      <div class="form-group"><label>${t('certIssuer')}</label><input type="text" class="cert-issuer" placeholder="Amazon, Coursera..."></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('certDate')}</label><input type="date" class="cert-date"></div>
      <div class="form-group"><label>${t('certURL')}</label><input type="url" class="cert-url" placeholder="https://..."></div>
    </div>
  `;
  return card;
}

function buildProjectCard(idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.innerHTML = `
    <div class="entry-card-header">
      <span class="entry-number">#${idx + 1}</span>
      ${idx > 0 ? `<button class="remove-btn">${t('remove')}</button>` : ''}
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('projectName')}</label><input type="text" class="proj-name" placeholder="E-ticaret Platformu..."></div>
      <div class="form-group"><label>${t('projectDate')}</label><input type="date" class="proj-date"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('projectTech')}</label><input type="text" class="proj-tech" placeholder="React, Node.js, PostgreSQL..."></div>
      <div class="form-group"><label>${t('projectURL')}</label><input type="url" class="proj-url" placeholder="https://github.com/..."></div>
    </div>
    <div class="form-row single">
      <div class="form-group"><label>${t('projectDesc')}</label><textarea class="proj-desc" rows="3" placeholder="${t('projectDescPlaceholder')}"></textarea></div>
    </div>
  `;
  return card;
}

function buildVolunteerCard(idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.innerHTML = `
    <div class="entry-card-header">
      <span class="entry-number">#${idx + 1}</span>
      ${idx > 0 ? `<button class="remove-btn">${t('remove')}</button>` : ''}
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('volunteerOrg')}</label><input type="text" class="vol-org" placeholder="Kızılay, ÇEKUD..."></div>
      <div class="form-group"><label>${t('volunteerRole')}</label><input type="text" class="vol-role" placeholder="Koordinatör..."></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>${t('volunteerDate')}</label><input type="text" class="vol-date" placeholder="2022 - 2023"></div>
      <div class="form-group"><label>${t('volunteerDesc')}</label><input type="text" class="vol-desc" placeholder="Kısa açıklama..."></div>
    </div>
  `;
  return card;
}

// ==================== SKILLS ====================
function setupSkills() {
  const techList = document.getElementById('tech-skills-list');
  const softList = document.getElementById('soft-skills-list');
  const addTech = document.getElementById('add-tech-skill');
  const addSoft = document.getElementById('add-soft-skill');
  const langList = document.getElementById('lang-list');
  const addLang = document.getElementById('add-lang');

  if (addTech) addTech.addEventListener('click', () => { addSkillRow(techList); renderCV(); });
  if (addSoft) addSoft.addEventListener('click', () => { addSkillRow(softList); renderCV(); });
  if (addLang) addLang.addEventListener('click', () => { addLangRow(); renderCV(); });

  // Initial rows already in HTML
  if (techList) { addSkillRow(techList); }
  if (softList) { addSkillRow(softList); }
  if (langList) { addLangRow(); }
}

function addSkillRow(container) {
  const levels = (i18n[lang]?.skillLevels || i18n.tr.skillLevels);
  const row = document.createElement('div');
  row.className = 'skill-row';
  const id = 'skill-lvl-' + Date.now();
  row.innerHTML = `
    <input type="text" placeholder="${t('skillName')}...">
    <select class="skill-level-select" id="${id}">
      ${levels.map(l => `<option>${l}</option>`).join('')}
    </select>
    <button class="skill-remove-btn" title="${t('remove')}">✕</button>
  `;
  row.querySelector('.skill-remove-btn').addEventListener('click', () => {
    row.remove();
    renderCV();
  });
  row.querySelectorAll('input, select').forEach(el => el.addEventListener('input', () => renderCV()));
  container.appendChild(row);
}

function addLangRow() {
  const list = document.getElementById('lang-list');
  if (!list) return;
  const levels = (i18n[lang]?.languageLevels || i18n.tr.languageLevels);
  const row = document.createElement('div');
  row.className = 'skill-row';
  const id = 'lang-lvl-' + Date.now();
  row.innerHTML = `
    <input type="text" placeholder="${t('languageName')}...">
    <select class="lang-level-select" id="${id}">
      ${levels.map(l => `<option>${l}</option>`).join('')}
    </select>
    <button class="skill-remove-btn" title="${t('remove')}">✕</button>
  `;
  row.querySelector('.skill-remove-btn').addEventListener('click', () => {
    row.remove();
    renderCV();
  });
  row.querySelectorAll('input, select').forEach(el => el.addEventListener('input', () => renderCV()));
  list.appendChild(row);
}

// ==================== FORM LISTENERS ====================
function setupFormListeners() {
  document.querySelectorAll('#app input, #app select, #app textarea').forEach(el => {
    el.addEventListener('focus', () => {
      // When user focuses a form field, exit CV direct-edit mode and re-render
      if (cvDirectEditMode) {
        cvDirectEditMode = false;
        showCVEditBadge(false);
        renderCV(true);
      }
    });
    el.addEventListener('input', () => renderCV());
    el.addEventListener('change', () => renderCV());
  });
  document.getElementById('save-btn')?.addEventListener('click', saveToStorage);
  document.getElementById('clear-btn')?.addEventListener('click', clearAll);
  document.getElementById('download-btn')?.addEventListener('click', downloadPDF);
}

// ==================== COLLECT DATA ====================
function collectFormData() {
  cvData = {
    firstName: val('first-name'),
    lastName: val('last-name'),
    jobTitle: val('job-title'),
    email: val('email'),
    phone: val('phone'),
    address: val('address'),
    linkedin: val('linkedin'),
    github: val('github'),
    website: val('website'),
    profile: val('profile-summary'),
    hobbies: val('hobbies'),
    education: collectEntries('education-entries', card => ({
      school: card.querySelector('.edu-school')?.value || '',
      degree: card.querySelector('.edu-degree')?.value || '',
      degreeType: card.querySelector('.edu-degree-type')?.value || '',
      gpa: card.querySelector('.edu-gpa')?.value || '',
      start: card.querySelector('.edu-start')?.value || '',
      end: card.querySelector('.edu-end')?.value || '',
      current: card.querySelector('.current-checkbox')?.checked || false,
      desc: card.querySelector('.edu-desc')?.value || '',
    })),
    experience: collectEntries('experience-entries', card => ({
      company: card.querySelector('.exp-company')?.value || '',
      position: card.querySelector('.exp-position')?.value || '',
      type: card.querySelector('.exp-type')?.value || '',
      location: card.querySelector('.exp-location')?.value || '',
      start: card.querySelector('.exp-start')?.value || '',
      end: card.querySelector('.exp-end')?.value || '',
      current: card.querySelector('.current-checkbox')?.checked || false,
      desc: card.querySelector('.exp-desc')?.value || '',
    })),
    certificates: collectEntries('cert-entries', card => ({
      name: card.querySelector('.cert-name')?.value || '',
      issuer: card.querySelector('.cert-issuer')?.value || '',
      date: card.querySelector('.cert-date')?.value || '',
      url: card.querySelector('.cert-url')?.value || '',
    })),
    projects: collectEntries('project-entries', card => ({
      name: card.querySelector('.proj-name')?.value || '',
      tech: card.querySelector('.proj-tech')?.value || '',
      url: card.querySelector('.proj-url')?.value || '',
      desc: card.querySelector('.proj-desc')?.value || '',
      date: card.querySelector('.proj-date')?.value || '',
    })),
    volunteer: collectEntries('volunteer-entries', card => ({
      org: card.querySelector('.vol-org')?.value || '',
      role: card.querySelector('.vol-role')?.value || '',
      date: card.querySelector('.vol-date')?.value || '',
      desc: card.querySelector('.vol-desc')?.value || '',
    })),
    techSkills: collectSkills('tech-skills-list'),
    softSkills: collectSkills('soft-skills-list'),
    languages: collectLangs(),
  };
}

function val(id) {
  return document.getElementById(id)?.value || '';
}

function collectEntries(containerId, mapFn) {
  const container = document.getElementById(containerId);
  if (!container) return [];
  return Array.from(container.children).map(mapFn).filter(e => Object.values(e).some(v => v));
}

function collectSkills(listId) {
  const list = document.getElementById(listId);
  if (!list) return [];
  return Array.from(list.querySelectorAll('.skill-row')).map(row => ({
    name: row.querySelector('input')?.value || '',
    level: row.querySelector('select')?.value || '',
  })).filter(s => s.name);
}

function collectLangs() {
  const list = document.getElementById('lang-list');
  if (!list) return [];
  return Array.from(list.querySelectorAll('.skill-row')).map(row => ({
    name: row.querySelector('input')?.value || '',
    level: row.querySelector('select')?.value || '',
  })).filter(l => l.name);
}

// ==================== DEMO DATA ====================
const DEMO_DATA = {
  firstName: 'Ayşe',
  lastName: 'Kaya',
  jobTitle: 'Full Stack Developer',
  email: 'ayse.kaya@email.com',
  phone: '+90 532 123 45 67',
  address: 'İstanbul, Türkiye',
  linkedin: 'https://linkedin.com/in/aysekaya',
  github: 'https://github.com/aysekaya',
  website: 'https://aysekaya.dev',
  profile: 'Yazılım geliştirme alanında 5 yıllık deneyime sahip, kullanıcı odaklı ve yenilikçi çözümler üretmeye tutkulu bir Full Stack Developer\'ım. React ve Node.js ekosisteminde uzman, takım çalışmasına yatkın ve sürekli öğrenmeye açık bir profesyonelim.',
  hobbies: 'Fotoğrafçılık, Yüzme, Satranç, Seyahat, Açık Kaynak Katkısı',
  education: [
    { school: 'İstanbul Teknik Üniversitesi', degree: 'Bilgisayar Mühendisliği', degreeType: 'Lisans', gpa: '3.72 / 4.00', start: '2015-09-01', end: '2019-06-01', current: false, desc: 'Veri Yapıları, Algoritmalar ve Yapay Zeka dersleri.' },
    { school: 'Boğaziçi Üniversitesi', degree: 'Yazılım Mühendisliği', degreeType: 'Yüksek Lisans', gpa: '3.90 / 4.00', start: '2019-09-01', end: '2021-06-01', current: false, desc: 'Tez: "Makine Öğrenmesi ile Anomali Tespiti"' },
  ],
  experience: [
    { company: 'Trendyol', position: 'Senior Frontend Developer', type: 'Tam Zamanlı', location: 'İstanbul', start: '2021-07-01', end: '', current: true, desc: '• React ve TypeScript ile ölçeklenebilir UI bileşenleri geliştirdim\n• Micro-frontend mimarisine geçiş sürecinde liderlik ettim\n• Sayfa yükleme sürelerini %40 oranında iyileştirdim' },
    { company: 'Getir', position: 'Frontend Developer', type: 'Tam Zamanlı', location: 'İstanbul', start: '2019-08-01', end: '2021-06-01', current: false, desc: '• Vue.js ile müşteri paneli geliştirdim\n• REST API entegrasyonları ve birim testler yazdım\n• Agile/Scrum metodolojisiyle çalıştım' },
  ],
  techSkills: [
    { name: 'React / Next.js', level: 'Uzman' },
    { name: 'TypeScript', level: 'İleri' },
    { name: 'Node.js', level: 'İleri' },
    { name: 'PostgreSQL', level: 'Orta' },
    { name: 'Docker', level: 'Orta' },
  ],
  softSkills: [
    { name: 'Takım Liderliği', level: 'İleri' },
    { name: 'Problem Çözme', level: 'Uzman' },
    { name: 'İletişim', level: 'İleri' },
  ],
  languages: [
    { name: 'Türkçe', level: 'Anadil' },
    { name: 'İngilizce', level: 'C1 - İleri' },
    { name: 'Almanca', level: 'B1 - Orta Alt' },
  ],
  certificates: [
    { name: 'AWS Certified Developer', issuer: 'Amazon Web Services', date: '2022-03-01', url: '' },
    { name: 'Google Cloud Professional', issuer: 'Google', date: '2023-01-01', url: '' },
  ],
  projects: [
    { name: 'E-Ticaret Platformu', tech: 'React, Node.js, PostgreSQL, Redis', url: 'https://github.com/aysekaya/ecommerce', desc: 'Mikroservis mimarisine dayalı, 50.000+ kullanıcıya hizmet veren tam kapsamlı e-ticaret platformu.', date: '2023-06-01' },
  ],
  volunteer: [
    { org: 'Kodluyoruz', role: 'Mentor', date: '2021 - Günümüz', desc: 'Yazılıma yeni başlayan öğrencilere ücretsiz mentorluk.' },
  ],
};

// ==================== FILL FORM FROM DATA ====================
function fillFormFromData(data) {
  const d = data || cvData;
  if (!d || !Object.keys(d).length) return;

  // Basic fields
  setVal('first-name', d.firstName);
  setVal('last-name', d.lastName);
  setVal('job-title', d.jobTitle);
  setVal('email', d.email);
  setVal('phone', d.phone);
  setVal('address', d.address);
  setVal('linkedin', d.linkedin);
  setVal('github', d.github);
  setVal('website', d.website);
  setVal('profile-summary', d.profile);
  setVal('hobbies', d.hobbies);

  // Dynamic sections
  fillEntries('education-entries', d.education, buildEducationCard, (card, e) => {
    card.querySelector('.edu-school').value = e.school || '';
    card.querySelector('.edu-degree').value = e.degree || '';
    card.querySelector('.edu-degree-type').value = e.degreeType || '';
    card.querySelector('.edu-gpa').value = e.gpa || '';
    card.querySelector('.edu-start').value = e.start || '';
    card.querySelector('.edu-end').value = e.end || '';
    card.querySelector('.edu-desc').value = e.desc || '';
    const cb = card.querySelector('.current-checkbox');
    if (cb) {
      cb.checked = !!e.current;
      if (e.current) { const end = card.querySelector('.end-date-input'); if (end) { end.disabled = true; end.style.opacity = '0.4'; } }
    }
  });

  fillEntries('experience-entries', d.experience, buildExperienceCard, (card, e) => {
    card.querySelector('.exp-company').value = e.company || '';
    card.querySelector('.exp-position').value = e.position || '';
    card.querySelector('.exp-type').value = e.type || '';
    card.querySelector('.exp-location').value = e.location || '';
    card.querySelector('.exp-start').value = e.start || '';
    card.querySelector('.exp-end').value = e.end || '';
    card.querySelector('.exp-desc').value = e.desc || '';
    const cb = card.querySelector('.current-checkbox');
    if (cb) {
      cb.checked = !!e.current;
      if (e.current) { const end = card.querySelector('.end-date-input'); if (end) { end.disabled = true; end.style.opacity = '0.4'; } }
    }
  });

  fillEntries('cert-entries', d.certificates, buildCertCard, (card, e) => {
    card.querySelector('.cert-name').value = e.name || '';
    card.querySelector('.cert-issuer').value = e.issuer || '';
    card.querySelector('.cert-date').value = e.date || '';
    card.querySelector('.cert-url').value = e.url || '';
  });

  fillEntries('project-entries', d.projects, buildProjectCard, (card, e) => {
    card.querySelector('.proj-name').value = e.name || '';
    card.querySelector('.proj-tech').value = e.tech || '';
    card.querySelector('.proj-url').value = e.url || '';
    card.querySelector('.proj-desc').value = e.desc || '';
    card.querySelector('.proj-date').value = e.date || '';
  });

  fillEntries('volunteer-entries', d.volunteer, buildVolunteerCard, (card, e) => {
    card.querySelector('.vol-org').value = e.org || '';
    card.querySelector('.vol-role').value = e.role || '';
    card.querySelector('.vol-date').value = e.date || '';
    card.querySelector('.vol-desc').value = e.desc || '';
  });

  // Skills
  fillSkillList('tech-skills-list', d.techSkills);
  fillSkillList('soft-skills-list', d.softSkills);

  // Languages
  const langList = document.getElementById('lang-list');
  if (langList && d.languages && d.languages.length) {
    langList.innerHTML = '';
    d.languages.forEach(l => {
      addLangRow();
      const rows = langList.querySelectorAll('.skill-row');
      const last = rows[rows.length - 1];
      if (last) {
        last.querySelector('input').value = l.name || '';
        last.querySelector('select').value = l.level || '';
      }
    });
  }
}

function fillEntries(containerId, dataArr, buildFn, fillFn) {
  const container = document.getElementById(containerId);
  if (!container || !dataArr || !dataArr.length) return;
  container.innerHTML = '';
  dataArr.forEach((entry, idx) => {
    const card = buildFn(idx);
    container.appendChild(card);
    setupEntryListeners(card);
    fillFn(card, entry);
  });
}

function fillSkillList(listId, skillArr) {
  const list = document.getElementById(listId);
  if (!list || !skillArr || !skillArr.length) return;
  list.innerHTML = '';
  skillArr.forEach(s => {
    addSkillRow(list);
    const rows = list.querySelectorAll('.skill-row');
    const last = rows[rows.length - 1];
    if (last) {
      last.querySelector('input').value = s.name || '';
      last.querySelector('select').value = s.level || '';
    }
  });
}

function setVal(id, value) {
  const el = document.getElementById(id);
  if (el && value) el.value = value;
}


// ==================== TEMPLATE SWITCHER ====================
function setupTemplateSwitcher() {
  document.querySelectorAll('.tpl-switch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      template = btn.dataset.tpl;
      document.querySelectorAll('.tpl-switch-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      cvDirectEditMode = false;
      showCVEditBadge(false);
      renderCV(true);
    });
  });
  document.querySelectorAll('.tpl-switch-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tpl === template);
  });
  // Wire shuffle button
  document.getElementById('shuffle-btn')?.addEventListener('click', shuffleTemplate);
}

// ==================== RENDER CV ====================
function renderCV(force = false) {
  // If user is directly editing the CV, don't overwrite their changes
  if (cvDirectEditMode && !force) return;

  collectFormData();
  const container = document.getElementById('cv-document');
  if (!container) return;

  container.className = 'cv-document ' + template;
  container.removeAttribute('contenteditable');

  const d = cvData;
  const name = [d.firstName, d.lastName].filter(Boolean).join(' ') || (lang === 'tr' ? 'Adınız Soyadınız' : 'Your Name');
  const jobTitle = d.jobTitle || (lang === 'tr' ? 'Pozisyon / Unvan' : 'Job Title');

  const contactItems = [
    d.email    ? `<span class="cv-contact-item">✉ ${d.email}</span>` : '',
    d.phone    ? `<span class="cv-contact-item">📞 ${d.phone}</span>` : '',
    d.address  ? `<span class="cv-contact-item">📍 ${d.address}</span>` : '',
    d.linkedin ? `<span class="cv-contact-item">in ${formatURL(d.linkedin)}</span>` : '',
    d.github   ? `<span class="cv-contact-item">⌨ ${formatURL(d.github)}</span>` : '',
    d.website  ? `<span class="cv-contact-item">🌐 ${formatURL(d.website)}</span>` : '',
  ].filter(Boolean).join('');

  const photoHTML = photoDataUrl
    ? `<img src="${photoDataUrl}" class="cv-photo" alt="photo">`
    : '';

  switch (template) {
    case 'classic': container.innerHTML = buildClassicCV(d, name, jobTitle, contactItems, photoHTML); break;
    case 'modern':  container.innerHTML = buildModernCV(d, name, jobTitle, contactItems, photoHTML); break;
    case 'minimal': container.innerHTML = buildMinimalCV(d, name, jobTitle, contactItems, photoHTML); break;
    case 'bold':    container.innerHTML = buildBoldCV(d, name, jobTitle, contactItems, photoHTML); break;
    case 'timeline': container.innerHTML = buildTimelineCV(d, name, jobTitle, photoHTML); break;
  }

  // Make CV directly editable after rendering
  makeCVEditable(container);
}

function makeCVEditable(container) {
  // Mark editable sections inside the CV
  const editableSelectors = [
    '.cv-name', '.cv-jobtitle', '.cv-profile-text',
    '.cv-entry-title', '.cv-entry-sub', '.cv-entry-desc', '.cv-entry-date',
    '.cv-skill-name', '.cv-lang-item', '.cv-tag',
    '.cv-section-title'
  ];

  editableSelectors.forEach(sel => {
    container.querySelectorAll(sel).forEach(el => {
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'false');
      el.style.outline = 'none';
      el.style.cursor = 'text';
      el.style.borderRadius = '3px';
      el.style.transition = 'background 0.15s';

      el.addEventListener('mouseenter', () => {
        if (!cvDirectEditMode) el.style.background = 'rgba(99,102,241,0.08)';
      });
      el.addEventListener('mouseleave', () => {
        if (!cvDirectEditMode) el.style.background = '';
      });
      el.addEventListener('focus', () => {
        cvDirectEditMode = true;
        el.style.background = 'rgba(99,102,241,0.1)';
        el.style.boxShadow = '0 0 0 2px rgba(99,102,241,0.35)';
        showCVEditBadge(true);
      });
      el.addEventListener('blur', () => {
        el.style.background = '';
        el.style.boxShadow = '';
        // Keep direct-edit mode until user focuses a form input
      });
      el.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          el.blur();
          cvDirectEditMode = false;
          showCVEditBadge(false);
          renderCV(true);
        }
      });
    });
  });

  // Also make skill bars not interfere
  container.querySelectorAll('.cv-skill-bar, .cv-skill-fill').forEach(el => {
    el.setAttribute('contenteditable', 'false');
  });
  container.querySelectorAll('img').forEach(el => {
    el.setAttribute('contenteditable', 'false');
    el.setAttribute('draggable', 'false');
  });
}

function showCVEditBadge(show) {
  let badge = document.getElementById('cv-edit-badge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'cv-edit-badge';
    badge.style.cssText = `
      position: fixed; bottom: 2rem; right: 2rem;
      background: linear-gradient(135deg, #6366f1, #4f46e5);
      color: #fff; padding: 0.6rem 1.2rem;
      border-radius: 50px; font-size: 0.82rem; font-weight: 700;
      box-shadow: 0 4px 20px rgba(99,102,241,0.5);
      z-index: 9998; display: flex; align-items: center; gap: 0.5rem;
      transition: opacity 0.3s, transform 0.3s;
      pointer-events: none;
    `;
    badge.innerHTML = '✏️ CV düzenleme modu &nbsp;<span style="opacity:0.7;font-weight:400;font-size:0.75rem">(Esc = iptal)</span>';
    document.body.appendChild(badge);
  }
  badge.style.opacity = show ? '1' : '0';
  badge.style.transform = show ? 'translateY(0)' : 'translateY(8px)';
}

function formatURL(url) {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

function formatDate(dateStr, current) {
  if (current) return t('cvPresent');
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-US', { year: 'numeric', month: 'short' });
}

function dateRange(start, end, current) {
  const s = formatDate(start, false);
  const e = formatDate(end, current);
  if (!s && !e) return '';
  return [s, e].filter(Boolean).join(' – ');
}

function skillWidth(level) {
  const levels = i18n.tr.skillLevels.concat(i18n.en.skillLevels);
  const widths = { 'Başlangıç': 25, 'Orta': 55, 'İleri': 80, 'Uzman': 100, 'Beginner': 25, 'Intermediate': 55, 'Advanced': 80, 'Expert': 100 };
  return widths[level] || 60;
}

// ---- CLASSIC CV ----
function buildClassicCV(d, name, jobTitle, contactItems, photoHTML) {
  return `
    <div class="cv-header">
      ${photoHTML}
      <div class="cv-header-info">
        <div class="cv-name">${name}</div>
        <div class="cv-jobtitle">${jobTitle}</div>
        <div class="cv-contact-row">${contactItems}</div>
      </div>
    </div>
    <div class="cv-body">
      <div class="cv-main">
        ${d.profile ? `<div class="cv-section"><div class="cv-section-title">${t('cvProfile')}</div><p class="cv-profile-text">${d.profile}</p></div>` : ''}
        ${buildExperienceSection(d, 'classic')}
        ${buildEducationSection(d, 'classic')}
        ${buildProjectsSection(d, 'classic')}
        ${buildVolunteerSection(d, 'classic')}
      </div>
      <div class="cv-side">
        ${buildSkillsSection(d, 'classic')}
        ${buildCertSection(d, 'classic')}
        ${buildLanguagesSection(d, 'classic')}
        ${d.hobbies ? `<div class="cv-section"><div class="cv-section-title">${t('cvHobbies')}</div><p style="font-size:12px;color:#475569;line-height:1.6;">${d.hobbies}</p></div>` : ''}
      </div>
    </div>
  `;
}

// ---- MODERN CV ----
function buildModernCV(d, name, jobTitle, contactItems, photoHTML) {
  return `
    <div class="cv-header">
      <div class="cv-header-accent"></div>
      <div class="cv-header-content">
        ${photoHTML}
        <div>
          <div class="cv-name">${name}</div>
          <div class="cv-jobtitle">${jobTitle}</div>
          <div class="cv-contact-row">${contactItems}</div>
        </div>
      </div>
    </div>
    <div class="cv-body">
      <div class="cv-side">
        ${buildSkillsSection(d, 'modern')}
        ${buildLanguagesSection(d, 'modern')}
        ${buildCertSection(d, 'modern')}
        ${d.hobbies ? `<div class="cv-section"><div class="cv-section-title">${t('cvHobbies')}</div><p style="font-size:12px;color:#475569;line-height:1.6;">${d.hobbies}</p></div>` : ''}
      </div>
      <div class="cv-main">
        ${d.profile ? `<div class="cv-section"><div class="cv-section-title">${t('cvProfile')}</div><p class="cv-profile-text">${d.profile}</p></div>` : ''}
        ${buildExperienceSection(d, 'modern')}
        ${buildEducationSection(d, 'modern')}
        ${buildProjectsSection(d, 'modern')}
        ${buildVolunteerSection(d, 'modern')}
      </div>
    </div>
  `;
}

// ---- MINIMAL CV ----
function buildMinimalCV(d, name, jobTitle, contactItems, photoHTML) {
  const contactArr = [];
  if (d.email) contactArr.push(d.email);
  if (d.phone) contactArr.push(d.phone);
  if (d.address) contactArr.push(d.address);
  if (d.linkedin) contactArr.push(formatURL(d.linkedin));
  if (d.github) contactArr.push(formatURL(d.github));
  if (d.website) contactArr.push(formatURL(d.website));

  return `
    <div class="cv-header">
      <div class="cv-header-left">
        <div class="cv-name">${name}</div>
        <div class="cv-jobtitle">${jobTitle}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
        ${photoHTML}
        <div class="cv-contact-row">${contactArr.map(c => `<div>${c}</div>`).join('')}</div>
      </div>
    </div>
    <div class="cv-body">
      <div class="cv-side">
        ${d.profile ? `<div class="cv-section"><div class="cv-section-title">${t('cvProfile')}</div><p class="cv-profile-text">${d.profile}</p></div>` : ''}
        ${buildSkillsSection(d, 'minimal')}
        ${buildLanguagesSection(d, 'minimal')}
        ${buildCertSection(d, 'minimal')}
        ${d.hobbies ? `<div class="cv-section"><div class="cv-section-title">${t('cvHobbies')}</div><p style="font-size:12px;color:#64748b;line-height:1.6;">${d.hobbies}</p></div>` : ''}
      </div>
      <div class="cv-main">
        ${buildExperienceSection(d, 'minimal')}
        ${buildEducationSection(d, 'minimal')}
        ${buildProjectsSection(d, 'minimal')}
        ${buildVolunteerSection(d, 'minimal')}
      </div>
    </div>
  `;
}

// ---- BOLD CV ----
function buildBoldCV(d, name, jobTitle, contactItems, photoHTML) {
  return `
    <div class="cv-header">
      <div class="cv-header-inner">
        ${photoHTML}
        <div>
          <div class="cv-name">${name}</div>
          <div class="cv-jobtitle">${jobTitle}</div>
          <div class="cv-contact-row">${contactItems}</div>
        </div>
      </div>
    </div>
    <div class="cv-body">
      <div class="cv-main">
        ${d.profile ? `<div class="cv-section"><div class="cv-section-title">${t('cvProfile')}</div><p class="cv-profile-text">${d.profile}</p></div>` : ''}
        ${buildExperienceSection(d, 'bold')}
        ${buildEducationSection(d, 'bold')}
        ${buildProjectsSection(d, 'bold')}
        ${buildVolunteerSection(d, 'bold')}
      </div>
      <div class="cv-side">
        ${buildSkillsSection(d, 'bold')}
        ${buildLanguagesSection(d, 'bold')}
        ${buildCertSection(d, 'bold')}
        ${d.hobbies ? `<div class="cv-section"><div class="cv-section-title">${t('cvHobbies')}</div><p style="font-size:12px;color:#475569;line-height:1.6;">${d.hobbies}</p></div>` : ''}
      </div>
    </div>
  `;
}

// ---- Section Builders ----
function buildExperienceSection(d, tpl) {
  if (!d.experience?.length) return '';
  const entries = d.experience.filter(e => e.company || e.position).map(e => `
    <div class="cv-entry">
      <div class="cv-entry-header">
        <span class="cv-entry-title">${e.position}</span>
        <span class="cv-entry-date">${dateRange(e.start, e.end, e.current)}</span>
      </div>
      <div class="cv-entry-sub">${e.company}${e.location ? ' · ' + e.location : ''}${e.type ? ' · ' + e.type : ''}</div>
      ${e.desc ? `<div class="cv-entry-desc">${e.desc}</div>` : ''}
    </div>
  `).join('');
  if (!entries.trim()) return '';
  return `<div class="cv-section"><div class="cv-section-title">${t('cvExperience')}</div>${entries}</div>`;
}

function buildEducationSection(d, tpl) {
  if (!d.education?.length) return '';
  const entries = d.education.filter(e => e.school || e.degree).map(e => `
    <div class="cv-entry">
      <div class="cv-entry-header">
        <span class="cv-entry-title">${e.school}</span>
        <span class="cv-entry-date">${dateRange(e.start, e.end, e.current)}</span>
      </div>
      <div class="cv-entry-sub">${[e.degreeType, e.degree].filter(Boolean).join(' · ')}${e.gpa ? ' | GPA: ' + e.gpa : ''}</div>
      ${e.desc ? `<div class="cv-entry-desc">${e.desc}</div>` : ''}
    </div>
  `).join('');
  if (!entries.trim()) return '';
  return `<div class="cv-section"><div class="cv-section-title">${t('cvEducation')}</div>${entries}</div>`;
}

function buildSkillsSection(d, tpl) {
  const allSkills = [...(d.techSkills || []), ...(d.softSkills || [])];
  if (!allSkills.length) return '';

  if (tpl === 'minimal') {
    return `<div class="cv-section"><div class="cv-section-title">${t('cvSkills')}</div>
      ${allSkills.map(s => `<div class="cv-skill-item"><span class="cv-skill-name">${s.name}</span><span class="cv-skill-level">${s.level}</span></div>`).join('')}
    </div>`;
  }

  return `<div class="cv-section"><div class="cv-section-title">${t('cvSkills')}</div>
    ${allSkills.map(s => `
      <div class="cv-skill-item">
        <div class="cv-skill-name">${s.name} <span style="float:right;font-size:10px;color:#94a3b8;">${s.level}</span></div>
        <div class="cv-skill-bar"><div class="cv-skill-fill" style="width:${skillWidth(s.level)}%"></div></div>
      </div>
    `).join('')}
  </div>`;
}

function buildLanguagesSection(d, tpl) {
  if (!d.languages?.length) return '';
  return `<div class="cv-section"><div class="cv-section-title">${t('cvLanguages')}</div>
    ${d.languages.map(l => `<div class="cv-lang-item"><span>${l.name}</span><span class="cv-lang-level">${l.level}</span></div>`).join('')}
  </div>`;
}

function buildCertSection(d, tpl) {
  if (!d.certificates?.length) return '';
  const entries = d.certificates.filter(c => c.name).map(c => `
    <div class="cv-entry">
      <div class="cv-entry-title">${c.name}</div>
      <div class="cv-entry-sub">${c.issuer}${c.date ? ' · ' + formatDate(c.date, false) : ''}</div>
    </div>
  `).join('');
  if (!entries.trim()) return '';
  return `<div class="cv-section"><div class="cv-section-title">${t('cvCertificates')}</div>${entries}</div>`;
}

function buildProjectsSection(d, tpl) {
  if (!d.projects?.length) return '';
  const entries = d.projects.filter(p => p.name).map(p => `
    <div class="cv-entry">
      <div class="cv-entry-header">
        <span class="cv-entry-title">${p.name}</span>
        <span class="cv-entry-date">${p.date ? formatDate(p.date, false) : ''}</span>
      </div>
      ${p.tech ? `<div class="cv-entry-sub">${p.tech.split(',').map(t => `<span class="cv-tag">${t.trim()}</span>`).join('')}</div>` : ''}
      ${p.desc ? `<div class="cv-entry-desc">${p.desc}</div>` : ''}
    </div>
  `).join('');
  if (!entries.trim()) return '';
  return `<div class="cv-section"><div class="cv-section-title">${t('cvProjects')}</div>${entries}</div>`;
}

function buildVolunteerSection(d, tpl) {
  if (!d.volunteer?.length) return '';
  const entries = d.volunteer.filter(v => v.org || v.role).map(v => `
    <div class="cv-entry">
      <div class="cv-entry-header">
        <span class="cv-entry-title">${v.role}</span>
        <span class="cv-entry-date">${v.date}</span>
      </div>
      <div class="cv-entry-sub">${v.org}</div>
      ${v.desc ? `<div class="cv-entry-desc">${v.desc}</div>` : ''}
    </div>
  `).join('');
  if (!entries.trim()) return '';
  return `<div class="cv-section"><div class="cv-section-title">${t('cvVolunteer')}</div>${entries}</div>`;
}

// ---- TIMELINE CV (AKIŞ) ----
function buildTimelineCV(d, name, jobTitle, photoHTML) {
  // First name bold, last name in accent color
  const firstName = d.firstName || '';
  const lastName = d.lastName || '';
  const displayName = firstName || lastName
    ? `${firstName} <span>${lastName}</span>`
    : '<span>Adınız Soyadınız</span>';

  // Contact chips
  const chips = [
    d.email   ? `<span class="cv-chip">✉ ${d.email}</span>` : '',
    d.phone   ? `<span class="cv-chip">📞 ${d.phone}</span>` : '',
    d.address ? `<span class="cv-chip">📍 ${d.address}</span>` : '',
    d.linkedin ? `<span class="cv-chip">in ${formatURL(d.linkedin)}</span>` : '',
    d.github  ? `<span class="cv-chip">⌨ ${formatURL(d.github)}</span>` : '',
    d.website ? `<span class="cv-chip">🌐 ${formatURL(d.website)}</span>` : '',
  ].filter(Boolean).join('');

  // Hexagonal photo wrapper
  const hexPhoto = photoDataUrl
    ? `<div class="cv-photo-hex"><img src="${photoDataUrl}" alt="photo"></div>`
    : `<div class="cv-photo-placeholder">👤</div>`;

  // Timeline entries helper
  function tlEntry(dateStr, title, sub, desc) {
    return `
      <div class="cv-tl-entry">
        ${dateStr ? `<div class="cv-tl-date">${dateStr}</div>` : ''}
        <div class="cv-tl-title">${title}</div>
        ${sub ? `<div class="cv-tl-sub">${sub}</div>` : ''}
        ${desc ? `<div class="cv-tl-desc">${desc}</div>` : ''}
      </div>`;
  }

  // Experience timeline
  const expEntries = (d.experience || []).filter(e => e.company || e.position).map(e =>
    tlEntry(dateRange(e.start, e.end, e.current), e.position || '', e.company + (e.location ? ' · ' + e.location : ''), e.desc)
  ).join('');

  // Education timeline
  const eduEntries = (d.education || []).filter(e => e.school || e.degree).map(e =>
    tlEntry(dateRange(e.start, e.end, e.current), e.school || '', [e.degreeType, e.degree].filter(Boolean).join(' · ') + (e.gpa ? ' | GPA: ' + e.gpa : ''), e.desc)
  ).join('');

  // Project timeline
  const projEntries = (d.projects || []).filter(p => p.name).map(p =>
    tlEntry(p.date ? formatDate(p.date, false) : '', p.name,
      p.tech ? p.tech.split(',').slice(0,3).map(t => t.trim()).join(' · ') : '', p.desc)
  ).join('');

  // Volunteer timeline
  const volEntries = (d.volunteer || []).filter(v => v.org || v.role).map(v =>
    tlEntry(v.date, v.role || '', v.org, v.desc)
  ).join('');

  // Left column: Experience + Projects
  const leftCol = `
    ${expEntries ? `
      <div class="cv-section">
        <div class="cv-section-title">
          <div class="cv-section-icon">💼</div>
          <span class="cv-section-label">${t('cvExperience')}</span>
          <div class="cv-section-line"></div>
        </div>
        <div class="cv-timeline">${expEntries}</div>
      </div>` : ''}
    ${projEntries ? `
      <div class="cv-section">
        <div class="cv-section-title">
          <div class="cv-section-icon">🚀</div>
          <span class="cv-section-label">${t('cvProjects')}</span>
          <div class="cv-section-line"></div>
        </div>
        <div class="cv-timeline">${projEntries}</div>
      </div>` : ''}
  `;

  // Right column: Education + Skills + Languages + Volunteer
  // Skills pills
  const allSkills = [...(d.techSkills || []), ...(d.softSkills || [])];
  const techIds = new Set((d.techSkills || []).map(s => s.name));
  const skillPills = allSkills.map(s => {
    const isSoft = !techIds.has(s.name);
    const lvlClass = s.level === 'Uzman' || s.level === 'Expert' ? 'expert'
      : s.level === 'İleri' || s.level === 'Advanced' ? 'advanced' : '';
    return `<span class="cv-skill-pill ${isSoft ? 'soft' : ''} ${lvlClass}">${s.name}</span>`;
  }).join('');

  // Language dots
  const langLevelMap = {
    'A1 - Başlangıç': 1, 'A1 - Beginner': 1,
    'A2 - Temel': 2, 'A2 - Elementary': 2,
    'B1 - Orta Alt': 3, 'B1 - Intermediate': 3,
    'B2 - Orta Üst': 4, 'B2 - Upper Intermediate': 4,
    'C1 - İleri': 5, 'C1 - Advanced': 5,
    'C2 - Anadil Düzeyi': 6, 'C2 - Proficient': 6,
    'Anadil': 6, 'Native': 6,
  };
  const langRows = (d.languages || []).filter(l => l.name).map(l => {
    const level = langLevelMap[l.level] || 3;
    const dots = Array.from({length: 6}, (_, i) =>
      `<div class="cv-lang-dot ${i < level ? 'filled' : 'empty'}"></div>`
    ).join('');
    return `<div class="cv-lang-row"><span class="cv-lang-name">${l.name}</span><div class="cv-lang-dots">${dots}</div></div>`;
  }).join('');

  const rightCol = `
    ${eduEntries ? `
      <div class="cv-section">
        <div class="cv-section-title">
          <div class="cv-section-icon">🎓</div>
          <span class="cv-section-label">${t('cvEducation')}</span>
          <div class="cv-section-line"></div>
        </div>
        <div class="cv-timeline">${eduEntries}</div>
      </div>` : ''}
    ${skillPills ? `
      <div class="cv-section">
        <div class="cv-section-title">
          <div class="cv-section-icon">🛠</div>
          <span class="cv-section-label">${t('cvSkills')}</span>
          <div class="cv-section-line"></div>
        </div>
        <div class="cv-skills-cloud">${skillPills}</div>
      </div>` : ''}
    ${langRows ? `
      <div class="cv-section">
        <div class="cv-section-title">
          <div class="cv-section-icon">🌍</div>
          <span class="cv-section-label">${t('cvLanguages')}</span>
          <div class="cv-section-line"></div>
        </div>
        ${langRows}
      </div>` : ''}
    ${volEntries ? `
      <div class="cv-section">
        <div class="cv-section-title">
          <div class="cv-section-icon">❤️</div>
          <span class="cv-section-label">${t('cvVolunteer')}</span>
          <div class="cv-section-line"></div>
        </div>
        <div class="cv-timeline">${volEntries}</div>
      </div>` : ''}
  `;

  // Bottom strip: certs + hobbies
  const certItems = (d.certificates || []).filter(c => c.name).map(c =>
    `<div class="cv-strip-cert">${c.name}${c.issuer ? ' — ' + c.issuer : ''}</div>`
  ).join('');

  const hobbyTags = d.hobbies
    ? d.hobbies.split(',').map(h => h.trim()).filter(Boolean)
        .map(h => `<span class="cv-hobby-tag">${h}</span>`).join('')
    : '';

  const bottomStrip = (certItems || hobbyTags) ? `
    <div class="cv-bottom-strip">
      ${certItems ? `
        <div class="cv-strip-section">
          <div class="cv-strip-title">${t('cvCertificates')}</div>
          ${certItems}
        </div>` : ''}
      ${hobbyTags ? `
        <div class="cv-strip-section">
          <div class="cv-strip-title">${t('cvHobbies')}</div>
          <div class="cv-hobby-tags">${hobbyTags}</div>
        </div>` : ''}
    </div>` : '';

  return `
    <div class="cv-header">
      <div class="cv-header-bg"></div>
      <div class="cv-header-decor"></div>
      <div class="cv-header-decor2"></div>
      <div class="cv-header-inner">
        ${hexPhoto}
        <div class="cv-header-text">
          <div class="cv-name">${displayName}</div>
          <div class="cv-jobtitle">${jobTitle}</div>
          <div class="cv-contact-chips">${chips}</div>
        </div>
      </div>
    </div>
    ${d.profile ? `<div class="cv-profile-strip">${d.profile}</div>` : ''}
    <div class="cv-body">
      <div class="cv-col">${leftCol}</div>
      <div class="cv-col">${rightCol}</div>
    </div>
    ${bottomStrip}
  `;
}

// ==================== DOWNLOAD PDF ====================
function downloadPDF() {
  const btn = document.getElementById('download-btn');
  btn.textContent = '⏳ Hazırlanıyor...';
  btn.disabled = true;
  setTimeout(() => {
    window.print();
    btn.innerHTML = '⬇ ' + t('downloadPDF');
    btn.disabled = false;
  }, 300);
}

// ==================== TOAST ====================
function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}
