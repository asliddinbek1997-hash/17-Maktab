
const STORE_KEY = "maktab17_data_v1";

// MA'LUMOTLARNI O‘QISH
function readData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {};

    return {
      news: saved.news || [],
      teachers: saved.teachers || [],
      timetable: saved.timetable || [],
      gallery: saved.gallery || [],
      achievements: saved.achievements || [],
      school: saved.school || {}
    };
  } catch {
    return {
      news: [],
      teachers: [],
      timetable: [],
      gallery: [],
      achievements: [],
      school: {}
    };
  }
}

// XAVFSIZ MATN
function safe(value) {
  const el = document.createElement('span');
  el.textContent = String(value ?? '');
  return el.innerHTML;
}

// MAKTAB HAQIDA BO‘LIMINI CHIQARISH
function renderSchool(school = {}) {
  const fields = [
    ['founded', 'schoolFoundedBlock', 'schoolFounded'],
    ['history', 'schoolHistoryBlock', 'schoolHistory'],
    ['mission', 'schoolMissionBlock', 'schoolMission'],
    ['tasks', 'schoolTasksBlock', 'schoolTasks'],
    ['values', 'schoolValuesBlock', 'schoolValues'],
    ['facilities', 'schoolFacilitiesBlock', 'schoolFacilities']
  ];

  fields.forEach(([key, blockId, textId]) => {
    const block = document.getElementById(blockId);
    const text = document.getElementById(textId);
    const value = String(school[key] || '').trim();

    if (text) {
      text.textContent = value;
    }

    if (block) {
      block.hidden = !value;
    }
  });

  // MAKTAB RASMI
  const schoolImage = document.getElementById('schoolImage');

  if (schoolImage && school.schoolImage) {
    schoolImage.src = school.schoolImage;
    schoolImage.hidden = false;
  }

  // DIREKTOR MUROJAATI
  const directorBlock = document.getElementById('directorMessageBlock');
  const directorName = document.getElementById('schoolDirector');
  const directorMessage = document.getElementById('schoolMessage');
  const directorImage = document.getElementById('schoolDirectorImage');

  const director = String(school.director || '').trim();
  const message = String(school.message || '').trim();
  const hasDirectorImage = Boolean(school.directorImage);

  if (directorName) {
    directorName.textContent = director;
  }

  if (directorMessage) {
    directorMessage.textContent = message;
  }

  if (directorImage) {
    if (hasDirectorImage) {
      directorImage.src = school.directorImage;
      directorImage.hidden = false;
    } else {
      directorImage.hidden = true;
      directorImage.removeAttribute('src');
    }
  }

  if (directorBlock) {
    directorBlock.hidden = !(director || message || hasDirectorImage);
  }
}

// BARCHA MA'LUMOTLARNI SAHIFAGA CHIQARISH
function renderData() {
  const data = readData();

  // MAKTAB HAQIDA
  renderSchool(data.school);

  // YANGILIKLAR
  const news = document.getElementById('newsList');

  if (news) {
    news.innerHTML = data.news.length
      ? data.news.slice().reverse().map(n => `
        <article class="news-card">
          ${n.image
            ? `<img src="${safe(n.image)}" alt="${safe(n.title)}">`
            : '<div class="news-placeholder">17-MAKTAB</div>'}
          <div class="news-body">
            <span class="news-tag">${safe(n.category || 'YANGILIK')}</span>
            <h3>${safe(n.title)}</h3>
            <p>${safe(n.text)}</p>
            <span class="news-date">${safe(n.date || '17-MAKTAB')}</span>
          </div>
        </article>
      `).join('')
      : '<div class="empty-state">Hozircha yangiliklar yo‘q.</div>';
  }

  // O‘QITUVCHILAR
  const teachers = document.getElementById('teachersList');

  if (teachers) {
    teachers.innerHTML = data.teachers.length
      ? data.teachers.map(t => `
        <article class="teacher-card">
          ${t.image
            ? `<img src="${safe(t.image)}" alt="${safe(t.name)}">`
            : '<div class="teacher-placeholder">17-MAKTAB</div>'}
          <h3>${safe(t.name)}</h3>
          <p>${safe(t.subject)}</p>
          ${t.info ? `<p>${safe(t.info)}</p>` : ''}
        </article>
      `).join('')
      : '<div class="empty-state">O‘qituvchilar ma’lumoti hozircha kiritilmagan.</div>';
  }

  // O‘QUVCHILAR YUTUQLARI
  const achievements = document.getElementById('achievementsList');

  if (achievements) {
    achievements.innerHTML = data.achievements.length
      ? data.achievements.slice().reverse().map(a => `
        <article class="achievement-card">
          ${a.image
            ? `<img src="${safe(a.image)}" alt="${safe(a.name || 'O‘quvchi yutug‘i')}" loading="lazy">`
            : ''}
          <div class="achievement-body">
            <span class="achievement-place">${safe(a.place || 'Yutuq')}</span>
            <h3>${safe(a.name)}</h3>
            ${a.grade ? `<p><strong>Sinf:</strong> ${safe(a.grade)}</p>` : ''}
            <p><strong>Tanlov:</strong> ${safe(a.competition)}</p>
            ${a.info ? `<p>${safe(a.info)}</p>` : ''}
          </div>
        </article>
      `).join('')
      : '<div class="empty-state">Hozircha o‘quvchilar yutuqlari kiritilmagan.</div>';
  }

  // DARSLAR JADVALI
  const table = document.getElementById('timetableList');

  if (table) {
    table.innerHTML = data.timetable.length
      ? data.timetable.map(t => `
        <tr>
          <td>${safe(t.grade)}</td>
          <td>${safe(t.day)}</td>
          <td>${safe(t.time)}</td>
          <td>${safe(t.subject)}</td>
          <td>${safe(t.room || '—')}</td>
        </tr>
      `).join('')
      : '<tr><td colspan="5">Dars jadvali hozircha kiritilmagan.</td></tr>';
  }

  // GALEREYA
  const gallery = document.getElementById('galleryList');

  if (gallery) {
    gallery.innerHTML = data.gallery.length
      ? data.gallery.slice().reverse().map(item => `
        <div class="gallery-item">
          <img
            src="${safe(item.image)}"
            alt="${safe(item.title || 'Maktab lavhasi')}"
            loading="lazy"
          >
          <div class="gallery-caption">
            <h3>${safe(item.title || 'Maktab lavhasi')}</h3>
          </div>
        </div>
      `).join('')
      : '<div class="empty-state">Hozircha galereyaga rasmlar joylanmagan.</div>';
  }
}

// SUPABASE'DAN MA'LUMOTLARNI YUKLASH
async function loadSchoolData() {
  try {
    const { data, error } = await supabaseClient
      .from("school_data")
      .select("data")
      .limit(1)
      .single();

    if (error) throw error;

    if (data && data.data) {
      localStorage.setItem(STORE_KEY, JSON.stringify(data.data));
    }

    renderData();
    setupAnimations();

  } catch (error) {
    console.error("Supabase ma'lumotlarini yuklashda xatolik:", error.message);
    renderData();
  }
}

loadSchoolData();

// ADMIN PANELDA MA'LUMOT O‘ZGARSA YANGILASH
window.addEventListener('storage', event => {
  if (event.key === STORE_KEY) {
    renderData();
    setupAnimations();
  }
});

// GALEREYA RASMINI KATTA OCHISH
function setupGalleryPreview() {
  const gallery = document.getElementById('galleryList');

  if (!gallery) return;

  let modal = document.getElementById('galleryModal');

  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'galleryModal';
    modal.className = 'gallery-modal';

    modal.innerHTML = `
      <button class="gallery-close" aria-label="Yopish">&times;</button>
      <img class="gallery-modal-image" src="" alt="">
      <p class="gallery-modal-title"></p>
    `;

    document.body.appendChild(modal);
  }

  gallery.addEventListener('click', function(event) {
    const img = event.target.closest('.gallery-item img');

    if (!img) return;

    const modalImage = modal.querySelector('.gallery-modal-image');
    const modalTitle = modal.querySelector('.gallery-modal-title');

    modalImage.src = img.src;
    modalImage.alt = img.alt;

    modalTitle.textContent =
      img.closest('.gallery-item').querySelector('.gallery-caption h3')?.textContent || '';

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  });

  function closeGallery() {
    modal.classList.remove('show');
    document.body.style.overflow = '';
  }

  modal.querySelector('.gallery-close').addEventListener('click', closeGallery);

  modal.addEventListener('click', function(event) {
    if (event.target === modal) {
      closeGallery();
    }
  });

  document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
      closeGallery();
    }
  });
}

setupGalleryPreview();

// SAHIFA SCROLL ANIMATSIYASI
function setupAnimations() {
  const elements = document.querySelectorAll(
    '.section-heading, .news-card, .teacher-card, .achievement-card, .gallery-item, .timetable-section'
  );

  elements.forEach(element => {
    if (element.classList.contains('active')) return;
    element.classList.add('reveal');
  });

  if (!('IntersectionObserver' in window)) {
    elements.forEach(element => element.classList.add('active'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12
  });

  elements.forEach(element => {
    if (!element.classList.contains('active')) {
      observer.observe(element);
    }
  });
}

setupAnimations();
