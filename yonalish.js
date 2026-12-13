
const STORE_KEY = 'maktab17_data_v1';

const directions = {
  fanlar: {
    title: 'Asosiy fanlar',
    description: 'Asosiy fanlar orqali bilim va mustaqil fikrlashni rivojlantirish.',
    text: 'Ushbu yo‘nalishda o‘quvchilarning asosiy fanlar bo‘yicha bilimlarini mustahkamlashga e’tibor qaratiladi.',
    items: [
      'Matematika',
      'Ona tili va adabiyot',
      'Tarix',
      'Tabiiy fanlar'
    ],
    icon: '📚',
    listTitle: 'Asosiy fanlar'
  },

  raqamli: {
    title: 'Raqamli ko‘nikmalar',
    description: 'Zamonaviy texnologiyalar va raqamli savodxonlikni rivojlantirish.',
    text: 'Raqamli ko‘nikmalar yo‘nalishi o‘quvchilarning kompyuter savodxonligi va zamonaviy texnologiyalardan foydalanish bilimlarini rivojlantirishga xizmat qiladi.',
    items: [
      'Kompyuter savodxonligi',
      'Dasturlash asoslari',
      'Raqamli texnologiyalar',
      'Internetdan to‘g‘ri foydalanish'
    ],
    icon: '💻',
    listTitle: 'Mashg‘ulotlar'
  },

  ijod: {
    title: 'Ijod va sport',
    description: 'Ijodkorlik, jismoniy faollik va jamoada ishlash ko‘nikmalarini rivojlantirish.',
    text: 'Ijod va sport yo‘nalishi o‘quvchilarning qiziqishlari, iste’dodlari va ijodiy imkoniyatlarini rivojlantirishga qaratilgan.',
    items: [
      'Rasm chizish',
      'Sport mashg‘ulotlari',
      'Musiqa',
      'Ijodiy to‘garaklar'
    ],
    icon: '🎨',
    listTitle: 'To‘garaklar va mashg‘ulotlar'
  }
};

// LOCALSTORAGE MA’LUMOTLARINI O‘QISH
function getSavedData() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch {
    return {};
  }
}

// URL ORQALI YO‘NALISHNI ANIQLASH
const params = new URLSearchParams(window.location.search);
const type = params.get('tur');

const defaultDirection = directions[type];

if (!defaultDirection) {
  document.getElementById('directionTitle').textContent =
    'Yo‘nalish topilmadi';

  document.getElementById('directionDescription').textContent =
    'Bunday ta’lim yo‘nalishi mavjud emas. Bosh sahifaga qayting.';

  document.getElementById('directionText').textContent = '';

  document.getElementById('directionList').innerHTML = '';

  document.getElementById('directionIcon').textContent = '❔';

} else {
  const savedData = getSavedData();
  const savedDirection = savedData.directions?.[type] || {};

  // ADMIN MA’LUMOTI BO‘LSA, SHUNI ISHLATAMIZ
  const direction = {
    ...defaultDirection,
    ...savedDirection
  };

  // SARLAVHA
  document.getElementById('directionTitle').textContent =
    direction.title || defaultDirection.title;

  // QISQA TAVSIF
  document.getElementById('directionDescription').textContent =
    direction.description || defaultDirection.description;

  // BATAFSIL MATN
  document.getElementById('directionText').textContent =
    direction.text || defaultDirection.text;

  // RO‘YXAT SARLAVHASI
  document.getElementById('directionListTitle').textContent =
    defaultDirection.listTitle;

  // YO‘NALISH BELGISI
  document.getElementById('directionIcon').textContent =
    defaultDirection.icon;

  // RO‘YXATNI CHIQARISH
  const list = document.getElementById('directionList');

  list.innerHTML = '';

  const items = Array.isArray(direction.items)
    ? direction.items
    : defaultDirection.items;

  items.forEach(item => {
    const div = document.createElement('div');

    div.className = 'direction-item';
    div.textContent = item;

    list.appendChild(div);
  });

  // YO‘NALISH RASMI
  const imageBox = document.getElementById('directionImageBox');
  const image = document.getElementById('directionImage');

  if (direction.image) {
    image.src = direction.image;
    image.alt = direction.title || 'Ta’lim yo‘nalishi rasmi';
    imageBox.hidden = false;
  } else {
    imageBox.hidden = true;
    image.removeAttribute('src');
  }

  // SAHIFA NOMI
  document.title =
    `${direction.title || defaultDirection.title} | 17-Maktab`;
}
