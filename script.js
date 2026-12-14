const KEY = 'maktab17_data_v1';

const $ = id => document.getElementById(id);

const DIRECTION_NAMES = {
  fanlar: 'Asosiy fanlar',
  raqamli: 'Raqamli ko‘nikmalar',
  ijod: 'Ijod va sport'
};

const WEEK_DAYS = [
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba'
];

const empty = () => ({
  news: [],
  teachers: [],
  timetable: [],
  gallery: [],
  achievements: [],
  school: {},
  directions: {}
});

// MA’LUMOTLARNI O‘QISH
function data() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};

    return {
      news: Array.isArray(saved.news) ? saved.news : [],
      teachers: Array.isArray(saved.teachers) ? saved.teachers : [],
      timetable: Array.isArray(saved.timetable) ? saved.timetable : [],
      gallery: Array.isArray(saved.gallery) ? saved.gallery : [],
      achievements: Array.isArray(saved.achievements) ? saved.achievements : [],
      school: saved.school || {},
      directions: saved.directions || {}
    };
  } catch {
    return empty();
  }
}

// MA’LUMOTLARNI SAQLASH

// SUPABASE VA LOCALSTORAGE'GA SAQLASH
let saveQueue = Promise.resolve();

function save(d) {
  // Avval kompyuterda saqlaymiz
  localStorage.setItem(KEY, JSON.stringify(d));

  // Keyin Supabase'ga yuboramiz
  saveQueue = saveQueue.then(async () => {
    try {
      const { data: rows, error: readError } =
        await supabaseClient
          .from("school_data")
          .select("id")
          .order("id", { ascending: true })
          .limit(1);

      if (readError) throw readError;

      let result;

      if (rows && rows.length > 0) {
        result = await supabaseClient
          .from("school_data")
          .update({
            data: d,
            updated_at: new Date().toISOString()
          })
          .eq("id", rows[0].id);
      } else {
        result = await supabaseClient
          .from("school_data")
          .insert({ data: d });
      }

      if (result.error) throw result.error;

      console.log("Ma'lumot Supabase'ga saqlandi!");

    } catch (error) {
      console.error(
        "Supabase saqlash xatosi:",
        error.message
      );
    }
  });

  return saveQueue;
}


// AUTH


// RASMNI TEKSHIRISH VA O‘QISH
function imageToDataURL(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Faqat rasm faylini tanlang!'));
      return;
    }

    if (file.size > 1024 * 1024) {
      reject(new Error('Rasm hajmi 1 MB dan oshmasin!'));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);

    reader.onerror = () => reject(
      new Error('Rasmni o‘qishda xatolik yuz berdi.')
    );

    reader.readAsDataURL(file);
  });
}

// SUPABASE AUTH — KIRISH VA CHIQISH

function show() {
  $('setup').classList.add('hidden');
  $('login').classList.remove('hidden');
  $('dashboard').classList.add('hidden');
}


async function openDash() {
  // Avval Supabase'dan maktab ma'lumotlarini olamiz
  const { data: result, error } = await supabaseClient
    .from('school_data')
    .select('data')
    .order('id', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !result) {
    console.error(
      'Ma’lumotlarni yuklashda xatolik:',
      error?.message || 'Bazadan ma’lumot topilmadi.'
    );

    $('loginError').textContent =
      'Maktab ma’lumotlarini yuklab bo‘lmadi. Qayta urinib ko‘ring.';
    return;
  }

  // Supabase ma'lumotlarini lokal xotiraga ham yozamiz
  localStorage.setItem(KEY, JSON.stringify(result.data));

  // Admin panelni ochamiz
  $('setup').classList.add('hidden');
  $('login').classList.add('hidden');
  $('dashboard').classList.remove('hidden');

  fillSchoolForm();
  fillDirectionsForm();
  render();
}


// FOYDALANUVCHI ADMIN EKANINI TEKSHIRISH
async function checkAdmin(user) {
  const { data: admin, error } = await supabaseClient
    .from('school_admins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !admin) {
    await supabaseClient.auth.signOut();
    return false;
  }

  return true;
}

// LOGIN
$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();

  const email = $('user').value.trim();
  const password = $('pass').value;

  $('loginError').textContent = '';

  const button = e.target.querySelector('button');
  button.disabled = true;
  button.textContent = 'Tekshirilmoqda...';

  try {
    const { data: result, error } =
      await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

    if (error) {
      throw error;
    }

    const allowed = await checkAdmin(result.user);

    if (!allowed) {
      $('loginError').textContent =
        'Bu foydalanuvchiga admin ruxsati berilmagan.';
      return;
    }

    $('pass').value = '';
    openDash();

  } catch (error) {
    $('loginError').textContent =
      'Email yoki parol noto‘g‘ri. Qayta urinib ko‘ring.';
  } finally {
    button.disabled = false;
    button.textContent = 'Kirish';
  }
});

// LOGOUT
$('logout').onclick = async () => {
  await supabaseClient.auth.signOut();
  $('pass').value = '';
  show();
};

// SAHIFA OCHILGANDA SESSIONNI TEKSHIRISH

async function initializeAdmin() {
  show();

  const { data: sessionData, error } =
    await supabaseClient.auth.getSession();

  if (error || !sessionData.session) {
    return;
  }

  const allowed = await checkAdmin(sessionData.session.user);

  if (allowed) {
    await openDash();
  }
}

// MENYU TUGMALARI
document.querySelectorAll('[data-tab]').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('[data-tab]').forEach(x => {
      x.classList.toggle('active', x === b);
    });

    document.querySelectorAll('.tab').forEach(x => {
      x.classList.toggle(
        'hidden',
        x.id !== 'tab-' + b.dataset.tab
      );
    });
  };
});

// UMUMIY MA’LUMOT QO‘SHISH
function add(form, type) {
  const formElement = $(form);
  if (!formElement) return;

  formElement.addEventListener('submit', async e => {
    e.preventDefault();

    const d = data();

    const v = Object.fromEntries(
      new FormData(e.target).entries()
    );

    delete v.imageFile;

    if (['news', 'teachers', 'gallery', 'achievements'].includes(type)) {
      const file = e.target.elements.imageFile?.files?.[0];

      if (file) {
        try {
          v.image = await imageToDataURL(file);
        } catch (error) {
          alert(error.message);
          return;
        }
      }
    }

    d[type].push({
      ...v,
      id: crypto.randomUUID()
    });

    try {
      save(d);
      e.target.reset();
      render();
      alert('Ma’lumot muvaffaqiyatli saqlandi!');
    } catch {
      alert('Brauzer xotirasi to‘ldi. Kichikroq rasm tanlang.');
    }
  });
}

add('newsForm', 'news');
add('teacherForm', 'teachers');
add('galleryForm', 'gallery');
add('achievementForm', 'achievements');

// ======================================
// YANGI DARSLAR JADVALI
// ======================================

const scheduleGrade = $('scheduleGrade');
const scheduleGroup = $('scheduleGroup');
const scheduleDay = $('scheduleDay');
const lessonCount = $('lessonCount');
const lessonsContainer = $('lessonsContainer');
const scheduleForm = $('scheduleForm');

// 1 DAN 11 GACHA SINFLARNI YARATISH
if (scheduleGrade) {
  for (let i = 1; i <= 11; i++) {
    const option = document.createElement('option');

    option.value = String(i);
    option.textContent = `${i}-sinf`;

    scheduleGrade.append(option);
  }
}

// TANLANGAN SINF NOMI
function selectedGrade() {
  if (!scheduleGrade || !scheduleGroup) return '';

  return `${scheduleGrade.value}-${scheduleGroup.value}`;
}

// DARS MAYDONLARINI YARATISH
function renderLessonFields(count, existing = []) {
  if (!lessonsContainer) return;

  lessonsContainer.innerHTML = '';

  for (let i = 1; i <= count; i++) {
    const old = existing[i - 1] || {};

    const box = document.createElement('div');
    box.className = 'lesson-editor item';

    const heading = document.createElement('h3');
    heading.textContent = `${i}-dars`;

    box.append(heading);

    const fields = [
      {
        name: 'subject',
        label: 'Fan',
        placeholder: 'Masalan: Matematika',
        required: true
      },
      {
        name: 'teacher',
        label: 'O‘qituvchi',
        placeholder: 'O‘qituvchi F.I.Sh.',
        required: false
      },
      {
        name: 'time',
        label: 'Dars vaqti',
        placeholder: '08:00–08:45',
        required: true
      },
      {
        name: 'room',
        label: 'Xona',
        placeholder: 'Masalan: 12-xona',
        required: false
      }
    ];

    fields.forEach(field => {
      const label = document.createElement('label');
      label.textContent = field.label;

      const input = document.createElement('input');

      input.type = 'text';
      input.name = `${field.name}_${i}`;
      input.placeholder = field.placeholder;
      input.value = old[field.name] || '';
      input.required = field.required;

      label.append(input);
      box.append(label);
    });

    lessonsContainer.append(box);
  }
}

// TANLANGAN SINF VA KUN JADVALINI OCHISH
function loadSelectedSchedule() {
  if (!scheduleGrade || !scheduleGroup || !scheduleDay || !lessonCount) {
    return;
  }

  if (!scheduleGrade.value) {
    renderLessonFields(Number(lessonCount.value) || 5);
    return;
  }

  const grade = selectedGrade();
  const day = scheduleDay.value;

  const existing = data().timetable
    .filter(item => item.grade === grade && item.day === day)
    .sort((a, b) => Number(a.lesson || 0) - Number(b.lesson || 0));

  const count = existing.length || Number(lessonCount.value) || 5;

  lessonCount.value = count;
  renderLessonFields(count, existing);
}

// SINF, GURUH VA KUN O‘ZGARGANDA
if (scheduleGrade) {
  scheduleGrade.addEventListener('change', loadSelectedSchedule);
}

if (scheduleGroup) {
  scheduleGroup.addEventListener('change', loadSelectedSchedule);
}

if (scheduleDay) {
  scheduleDay.addEventListener('change', loadSelectedSchedule);
}

// DARS SONI O‘ZGARGANDA
if (lessonCount) {
  lessonCount.addEventListener('input', () => {
    const count = Math.min(
      10,
      Math.max(1, Number(lessonCount.value) || 1)
    );

    const current = [];

    if (lessonsContainer) {
      for (let i = 1; i <= lessonsContainer.children.length; i++) {
        const get = name =>
          lessonsContainer.querySelector(
            `[name="${name}_${i}"]`
          )?.value || '';

        current.push({
          subject: get('subject'),
          teacher: get('teacher'),
          time: get('time'),
          room: get('room')
        });
      }
    }

    renderLessonFields(count, current);
  });
}

// JADVALNI SAQLASH
if (scheduleForm) {
  scheduleForm.addEventListener('submit', e => {
    e.preventDefault();

    if (!scheduleGrade.value) {
      alert('Avval sinfni tanlang.');
      return;
    }

    const grade = selectedGrade();
    const day = scheduleDay.value;
    const count = Number(lessonCount.value);

    if (!WEEK_DAYS.includes(day)) {
      alert('Hafta kunini to‘g‘ri tanlang.');
      return;
    }

    if (!count || count < 1 || count > 10) {
      alert('Darslar soni 1 dan 10 gacha bo‘lishi kerak.');
      return;
    }

    const lessons = [];

    for (let i = 1; i <= count; i++) {
      const get = name =>
        scheduleForm.querySelector(
          `[name="${name}_${i}"]`
        )?.value.trim() || '';

      const subject = get('subject');
      const time = get('time');

      if (!subject || !time) {
        alert(`${i}-dars uchun fan va vaqtni kiriting.`);
        return;
      }

      lessons.push({
        id: crypto.randomUUID(),
        grade,
        day,
        lesson: i,
        subject,
        teacher: get('teacher'),
        time,
        room: get('room')
      });
    }

    const d = data();

    // FAQAT TANLANGAN SINF VA KUNNI YANGILASH
    d.timetable = d.timetable.filter(
      item => !(item.grade === grade && item.day === day)
    );

    d.timetable.push(...lessons);

    try {
      save(d);
      render();
      alert(`${grade} sinfining ${day} kungi jadvali saqlandi!`);
    } catch {
      alert('Jadvalni saqlashda xatolik yuz berdi.');
    }
  });
}

// ======================================
// MAKTAB HAQIDA
// ======================================

// MAKTAB HAQIDA FORMAGA MA’LUMOT CHIQARISH
function fillSchoolForm() {
  const form = $('schoolForm');
  if (!form) return;

  const school = data().school || {};

  const fields = [
    'founded',
    'history',
    'mission',
    'tasks',
    'values',
    'facilities',
    'director',
    'message'
  ];

  fields.forEach(name => {
    if (form.elements[name]) {
      form.elements[name].value = school[name] || '';
    }
  });
}

// MAKTAB HAQIDA MA’LUMOTLARNI SAQLASH
const schoolForm = $('schoolForm');

if (schoolForm) {
  schoolForm.addEventListener('submit', async e => {
    e.preventDefault();

    const d = data();
    const old = d.school || {};
    const form = e.target;

    const school = {
      founded: form.elements.founded.value.trim(),
      history: form.elements.history.value.trim(),
      mission: form.elements.mission.value.trim(),
      tasks: form.elements.tasks.value.trim(),
      values: form.elements.values.value.trim(),
      facilities: form.elements.facilities.value.trim(),
      director: form.elements.director.value.trim(),
      message: form.elements.message.value.trim(),
      schoolImage: old.schoolImage || '',
      directorImage: old.directorImage || ''
    };

    const schoolFile = form.elements.schoolImage.files[0];
    const directorFile = form.elements.directorImage.files[0];

    try {
      if (schoolFile) {
        school.schoolImage = await imageToDataURL(schoolFile);
      }

      if (directorFile) {
        school.directorImage = await imageToDataURL(directorFile);
      }

      d.school = school;
      save(d);

      form.elements.schoolImage.value = '';
      form.elements.directorImage.value = '';

      render();
      alert('Maktab haqida ma’lumotlar saqlandi!');
    } catch (error) {
      alert(error.message || 'Saqlashda xatolik yuz berdi.');
    }
  });
}

// ======================================
// TA’LIM YO‘NALISHLARI
// ======================================

// YO‘NALISHLAR FORMASINI TO‘LDIRISH
function fillDirectionsForm() {
  const form = $('directionsForm');
  if (!form) return;

  const directions = data().directions || {};

  Object.keys(DIRECTION_NAMES).forEach(key => {
    const direction = directions[key] || {};

    const title = form.elements[key + 'Title'];
    const description = form.elements[key + 'Description'];
    const text = form.elements[key + 'Text'];
    const items = form.elements[key + 'Items'];

    if (title) title.value = direction.title || '';
    if (description) description.value = direction.description || '';
    if (text) text.value = direction.text || '';

    if (items) {
      items.value = Array.isArray(direction.items)
        ? direction.items.join('\n')
        : '';
    }
  });
}

// YO‘NALISHLARNI SAQLASH
const directionsForm = $('directionsForm');

if (directionsForm) {
  directionsForm.addEventListener('submit', async e => {
    e.preventDefault();

    const form = e.target;
    const d = data();

    if (!d.directions) {
      d.directions = {};
    }

    const nextDirections = { ...d.directions };

    try {
      for (const key of Object.keys(DIRECTION_NAMES)) {
        const old = nextDirections[key] || {};

        const title = form.elements[key + 'Title'].value.trim();
        const description = form.elements[key + 'Description'].value.trim();
        const text = form.elements[key + 'Text'].value.trim();

        const itemsText = form.elements[key + 'Items'].value;

        const items = itemsText
          .split('\n')
          .map(item => item.trim())
          .filter(Boolean);

        const imageFile = form.elements[key + 'ImageFile'].files[0];

        let image = old.image || '';

        if (imageFile) {
          image = await imageToDataURL(imageFile);
        }

        nextDirections[key] = {
          title,
          description,
          text,
          items,
          image
        };
      }

      d.directions = nextDirections;
      save(d);

      Object.keys(DIRECTION_NAMES).forEach(key => {
        form.elements[key + 'ImageFile'].value = '';
      });

      render();
      alert('Ta’lim yo‘nalishlari muvaffaqiyatli saqlandi!');
    } catch (error) {
      alert(error.message || 'Yo‘nalishlarni saqlashda xatolik yuz berdi.');
    }
  });
}

// ======================================
// RO‘YXATLARNI CHIQARISH
// ======================================

function renderList(id, type, titleFn, detailFn, showImage = false) {
  const el = $(id);
  if (!el) return;

  const d = data();

  el.innerHTML = '';

  d[type].forEach(item => {
    const row = document.createElement('div');
    row.className = 'item';

    const info = document.createElement('div');
    const title = document.createElement('strong');
    const detail = document.createElement('p');
    const del = document.createElement('button');

    title.textContent = titleFn(item);
    detail.textContent = detailFn(item);

    if (showImage && item.image) {
      const img = document.createElement('img');

      img.src = item.image;
      img.alt = item.title || item.name || 'Rasm';
      img.style.width = '90px';
      img.style.height = '75px';
      img.style.objectFit = 'cover';
      img.style.borderRadius = '8px';
      img.style.display = 'block';
      img.style.marginBottom = '8px';

      info.append(img);
    }

    del.textContent = 'O‘chirish';
    del.className = 'delete';
    del.type = 'button';

    del.onclick = () => {
      if (!confirm('Bu ma’lumotni o‘chirmoqchimisiz?')) return;

      const next = data();

      next[type] = next[type].filter(x => x.id !== item.id);

      try {
        save(next);
        render();
      } catch {
        alert('O‘chirishda xatolik yuz berdi.');
      }
    };

    info.append(title, detail);
    row.append(info, del);
    el.append(row);
  });
}

// DARS JADVALINI KO‘RSATISH
function renderTimetable() {
  const el = $('timeItems');
  if (!el) return;

  const timetable = data().timetable;

  el.innerHTML = '';

  if (!timetable.length) {
    el.textContent = 'Hozircha dars jadvali kiritilmagan.';
    return;
  }

  const groups = {};

  timetable.forEach(item => {
    const key = `${item.grade || 'Sinf ko‘rsatilmagan'}__${item.day || 'Kun ko‘rsatilmagan'}`;

    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(item);
  });

  Object.entries(groups).forEach(([key, lessons]) => {
    lessons.sort((a, b) => Number(a.lesson || 0) - Number(b.lesson || 0));

    const [grade, day] = key.split('__');

    const section = document.createElement('div');
    section.className = 'item timetable-group';

    const heading = document.createElement('h3');
    heading.textContent = `${grade} — ${day}`;

    section.append(heading);

    lessons.forEach(item => {
      const line = document.createElement('div');
      line.className = 'timetable-admin-line';

      const info = document.createElement('p');

      const lessonNumber = item.lesson
        ? `${item.lesson}-dars`
        : 'Dars';

      info.textContent =
        `${lessonNumber}: ${item.subject || ''} | ` +
        `${item.time || ''} | ` +
        `O‘qituvchi: ${item.teacher || 'Ko‘rsatilmagan'} | ` +
        `Xona: ${item.room || 'Ko‘rsatilmagan'}`;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'delete';
      del.textContent = 'O‘chirish';

      del.onclick = () => {
        if (!confirm('Ushbu darsni o‘chirmoqchimisiz?')) return;

        const d = data();
        d.timetable = d.timetable.filter(x => x.id !== item.id);

        try {
          save(d);
          render();
          loadSelectedSchedule();
        } catch {
          alert('Darsni o‘chirishda xatolik yuz berdi.');
        }
      };

      line.append(info, del);
      section.append(line);
    });

    el.append(section);
  });
}

// MAKTAB HAQIDA SAQLANGAN MA’LUMOTLARNI KO‘RSATISH
function renderSchool() {
  const el = $('schoolItems');
  if (!el) return;

  const school = data().school || {};

  el.innerHTML = '';

  const hasData = Object.values(school).some(value =>
    typeof value === 'string' && value.trim() !== ''
  );

  if (!hasData) {
    el.textContent = 'Hozircha maktab haqida ma’lumot kiritilmagan.';
    return;
  }

  const title = document.createElement('h3');
  title.textContent = 'Saqlangan maktab ma’lumotlari';

  const detail = document.createElement('p');
  detail.textContent =
    'Ma’lumotlar saqlangan. Tahrirlash uchun yuqoridagi formadan foydalaning.';

  el.append(title, detail);

  if (school.schoolImage || school.directorImage) {
    const images = document.createElement('div');
    images.style.display = 'flex';
    images.style.gap = '12px';
    images.style.flexWrap = 'wrap';

    [
      [school.schoolImage, 'Maktab rasmi'],
      [school.directorImage, 'Direktor rasmi']
    ].forEach(([src, alt]) => {
      if (!src) return;

      const img = document.createElement('img');
      img.src = src;
      img.alt = alt;
      img.style.width = '110px';
      img.style.height = '90px';
      img.style.objectFit = 'cover';
      img.style.borderRadius = '10px';

      images.append(img);
    });

    el.append(images);
  }

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Maktab ma’lumotlarini o‘chirish';
  del.className = 'delete';

  del.onclick = () => {
    if (!confirm('Maktab haqidagi barcha ma’lumotlarni o‘chirmoqchimisiz?')) {
      return;
    }

    const d = data();
    d.school = {};

    try {
      save(d);
      fillSchoolForm();
      render();
      alert('Maktab ma’lumotlari o‘chirildi.');
    } catch {
      alert('O‘chirishda xatolik yuz berdi.');
    }
  };

  el.append(del);
}

// SAQLANGAN YO‘NALISHLARNI KO‘RSATISH
function renderDirections() {
  const el = $('directionsItems');
  if (!el) return;

  const directions = data().directions || {};

  el.innerHTML = '';

  let hasDirections = false;

  Object.keys(DIRECTION_NAMES).forEach(key => {
    const direction = directions[key];

    if (!direction) return;

    hasDirections = true;

    const row = document.createElement('div');
    row.className = 'item';

    const info = document.createElement('div');

    const title = document.createElement('strong');
    title.textContent = direction.title || DIRECTION_NAMES[key];

    const description = document.createElement('p');
    description.textContent =
      direction.description || 'Qisqa tavsif kiritilmagan.';

    const count = document.createElement('p');
    count.textContent =
      `Ro‘yxatdagi bandlar: ${
        Array.isArray(direction.items) ? direction.items.length : 0
      } ta`;

    info.append(title, description, count);

    if (direction.image) {
      const img = document.createElement('img');
      img.src = direction.image;
      img.alt = direction.title || DIRECTION_NAMES[key];
      img.style.width = '120px';
      img.style.height = '85px';
      img.style.objectFit = 'cover';
      img.style.borderRadius = '8px';
      img.style.display = 'block';
      img.style.marginTop = '8px';

      info.append(img);
    }

    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = 'O‘chirish';
    del.className = 'delete';

    del.onclick = () => {
      if (!confirm(`“${DIRECTION_NAMES[key]}” ma’lumotlarini o‘chirmoqchimisiz?`)) {
        return;
      }

      const next = data();
      delete next.directions[key];

      try {
        save(next);
        fillDirectionsForm();
        render();
        alert('Yo‘nalish ma’lumotlari o‘chirildi.');
      } catch {
        alert('O‘chirishda xatolik yuz berdi.');
      }
    };

    row.append(info, del);
    el.append(row);
  });

  if (!hasDirections) {
    el.textContent = 'Hozircha ta’lim yo‘nalishlari saqlanmagan.';
  }
}

// BARCHA RO‘YXATLARNI YANGILASH
function render() {
  renderList(
    'newsItems',
    'news',
    x => x.title || 'Sarlavhasiz yangilik',
    x => x.text || '',
    true
  );

  renderList(
    'teacherItems',
    'teachers',
    x => x.name || 'Ism ko‘rsatilmagan',
    x => x.subject || '',
    true
  );

  renderList(
    'galleryItems',
    'gallery',
    x => x.title || 'Nomsiz rasm',
    x => 'Maktab galereyasi',
    true
  );

  renderTimetable();

  renderList(
    'achievementItems',
    'achievements',
    x => x.name || 'Nomsiz yutuq',
    x => `${x.grade || ''} · ${x.competition || ''} · ${x.place || ''} ${x.info ? '· ' + x.info : ''}`,
    true
  );

  renderSchool();
  renderDirections();
}

// DASTLABKI DARS MAYDONLARINI KO‘RSATISH
if (scheduleGrade && lessonsContainer) {
  renderLessonFields(Number(lessonCount?.value) || 5);
}

// BOSHLANG‘ICH HOLAT
initializeAdmin();

// ======================================
// MA'LUMOTLARNI ZAXIRALASH VA TIKLASH
// ======================================

function createBackupPanel() {
  const dashboard = $('dashboard');
  if (!dashboard || $('backupPanel')) return;

  const panel = document.createElement('div');
  panel.id = 'backupPanel';
  panel.style.cssText = `
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    border-radius: 14px;
    padding: 18px;
    margin: 15px 0;
  `;

  const heading = document.createElement('h3');
  heading.textContent = 'Ma’lumotlarni zaxiralash';

  const description = document.createElement('p');
  description.textContent =
    'Barcha yangiliklar, o‘qituvchilar, rasmlar va boshqa ma’lumotlarni saqlang yoki tiklang.';

  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.textContent = 'Zaxira nusxasini yuklab olish';

  const importButton = document.createElement('button');
  importButton.type = 'button';
  importButton.textContent = 'Zaxira nusxasini tiklash';
  importButton.style.marginLeft = '10px';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;

  const status = document.createElement('p');
  status.id = 'backupStatus';

  exportButton.onclick = () => {
    try {
      const saved = localStorage.getItem(KEY);

      if (!saved) {
        alert('Saqlangan ma’lumot topilmadi.');
        return;
      }

      const backup = {
        version: 1,
        createdAt: new Date().toISOString(),
        data: JSON.parse(saved)
      };

      const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: 'application/json' }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = '17-maktab-zaxira.json';
      link.click();

      URL.revokeObjectURL(url);

      status.textContent = 'Zaxira nusxasi yuklab olindi!';
    } catch (error) {
      alert('Zaxiralashda xatolik yuz berdi.');
    }
  };

  importButton.onclick = () => {
    fileInput.click();
  };

  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const backup = JSON.parse(text);
      const restored = backup.data || backup;

      const arrayFields = [
        'news',
        'teachers',
        'timetable',
        'gallery',
        'achievements'
      ];

      for (const field of arrayFields) {
        if (!Array.isArray(restored[field])) {
          throw new Error('Zaxira fayli noto‘g‘ri formatda.');
        }
      }

      if (
        typeof restored.school !== 'object' ||
        restored.school === null ||
        typeof restored.directions !== 'object' ||
        restored.directions === null
      ) {
        throw new Error('Zaxira fayli noto‘g‘ri formatda.');
      }

      if (!confirm(
        'Hozirgi ma’lumotlar zaxira faylidagi ma’lumotlar bilan almashtiriladi. Davom etasizmi?'
      )) {
        return;
      }

      save({
        news: restored.news,
        teachers: restored.teachers,
        timetable: restored.timetable,
        gallery: restored.gallery,
        achievements: restored.achievements,
        school: restored.school,
        directions: restored.directions
      });

      fillSchoolForm();
      fillDirectionsForm();
      render();

      status.textContent = 'Ma’lumotlar muvaffaqiyatli tiklandi!';
      alert('Zaxira nusxasi tiklandi!');
    } catch (error) {
      alert(error.message || 'Faylni tiklashda xatolik yuz berdi.');
    } finally {
      fileInput.value = '';
    }
  };

  panel.append(
    heading,
    description,
    exportButton,
    importButton,
    fileInput,
    status
  );

  dashboard.prepend(panel);
}

// ADMIN PANEL OCHILGANDA ZAXIRA BO‘LIMINI YARATISH
const originalOpenDash = openDash;

openDash = function () {
  originalOpenDash();
  createBackupPanel();
};
