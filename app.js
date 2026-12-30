'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const PAGE_TITLES = { home: 'يقين', quran: 'القرآن الكريم', reader: 'المصحف الشريف', adhkar: 'الأذكار', worship: 'العبادات', muezzins: 'مكتبة الأذان', more: 'المزيد' };
const state = { screen: 'home', adhkarCategory: 'morning', count: 0, toastTimer: null, location: null, nextPrayerAt: null, prayerTimer: null, reciters: [], selectedReciter: null, currentSurah: null, audioUrl: null, audioRepeat: false, sleepTimer: null, muezzinPlace: 'all', adhanTracks: [], selectedAdhanTrack: null, adhanFilter: 'all', adhanObjectUrl: null, quranObjectUrl: null };

const surahs = [
  ['الفاتحة',7],['البقرة',286],['آل عمران',200],['النساء',176],['المائدة',120],['الأنعام',165],['الأعراف',206],['الأنفال',75],['التوبة',129],['يونس',109],['هود',123],['يوسف',111],['الرعد',43],['إبراهيم',52],['الحجر',99],['النحل',128],['الإسراء',111],['الكهف',110],['مريم',98],['طه',135],['الأنبياء',112],['الحج',78],['المؤمنون',118],['النور',64],['الفرقان',77],['الشعراء',227],['النمل',93],['القصص',88],['العنكبوت',69],['الروم',60],['لقمان',34],['السجدة',30],['الأحزاب',73],['سبأ',54],['فاطر',45],['يس',83],['الصافات',182],['ص',88],['الزمر',75],['غافر',85],['فصلت',54],['الشورى',53],['الزخرف',89],['الدخان',59],['الجاثية',37],['الأحقاف',35],['محمد',38],['الفتح',29],['الحجرات',18],['ق',45],['الذاريات',60],['الطور',49],['النجم',62],['القمر',55],['الرحمن',78],['الواقعة',96],['الحديد',29],['المجادلة',22],['الحشر',24],['الممتحنة',13],['الصف',14],['الجمعة',11],['المنافقون',11],['التغابن',18],['الطلاق',12],['التحريم',12],['الملك',30],['القلم',52],['الحاقة',52],['المعارج',44],['نوح',28],['الجن',28],['المزمل',20],['المدثر',56],['القيامة',40],['الإنسان',31],['المرسلات',50],['النبأ',40],['النازعات',46],['عبس',42],['التكوير',29],['الانفطار',19],['المطففين',36],['الانشقاق',25],['البروج',22],['الطارق',17],['الأعلى',19],['الغاشية',26],['الفجر',30],['البلد',20],['الشمس',15],['الليل',21],['الضحى',11],['الشرح',8],['التين',8],['العلق',19],['القدر',5],['البينة',8],['الزلزلة',8],['العاديات',11],['القارعة',11],['التكاثر',8],['العصر',3],['الهمزة',9],['الفيل',5],['قريش',4],['الماعون',7],['الكوثر',3],['الكافرون',6],['النصر',3],['المسد',5],['الإخلاص',4],['الفلق',5],['الناس',6]
];

const adhkar = {
  morning: { title: 'سبحان الله', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', goal: 100, source: 'مائة مرة · صحيح البخاري وصحيح مسلم' },
  evening: { title: 'أذكار المساء', text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ', goal: 1, source: 'من أذكار المساء الواردة' },
  sleep: { title: 'أذكار النوم', text: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', goal: 1, source: 'صحيح البخاري' },
  prayer: { title: 'أستغفر الله', text: 'أَسْتَغْفِرُ اللَّهَ', goal: 3, source: 'ثلاثًا بعد الصلاة · صحيح مسلم' }
};

function storageGet(key, fallback) {
  try { const value = localStorage.getItem(key); return value === null ? fallback : value; }
  catch { return fallback; }
}
function storageSet(key, value) { try { localStorage.setItem(key, String(value)); } catch { /* storage may be unavailable */ } }
function normalizeArabic(value) {
  return value.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
}

function goTo(screen) {
  if (!$('#screen-' + screen)) return;
  state.screen = screen;
  $$('.screen').forEach(el => el.classList.toggle('active', el.dataset.screen === screen));
  const navScreen = screen === 'reader' ? 'quran' : screen === 'muezzins' ? 'worship' : screen;
  $$('.nav-item').forEach(el => {
    const active = el.dataset.tab === navScreen;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  $('#topbarTitle').textContent = PAGE_TITLES[screen] || 'يقين';
  if (screen === 'quran') filterSurahs();
  if (screen === 'muezzins') loadAdhanTracks();
  $('#mainContent').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove('show'), 2100);
}
function showModal(title, body) {
  $('#modalTitle').textContent = title;
  $('#modalBody').textContent = body;
  $('#modalBackdrop').hidden = false;
  $('#modalClose').focus();
}
function closeModal() { $('#modalBackdrop').hidden = true; }

function renderSurahs() {
  const list = $('#surahList');
  list.innerHTML = surahs.map(([name, verses], index) => `
    <button class="surah-row" data-surah="${name}" data-number="${index + 1}" data-verses="${verses}" aria-label="سورة ${name}، ${verses} آية">
      <span class="surah-medallion">${(index + 1).toLocaleString('ar-EG')}</span>
      <span class="surah-name"><strong>${name}</strong><small>${verses.toLocaleString('ar-EG')} آية</small></span>
      <svg class="surah-arrow" aria-hidden="true"><use href="#i-arrow"/></svg>
    </button>`).join('');
  $('#surahCount').textContent = `${surahs.length.toLocaleString('ar-EG')} سورة`;
}

function filterSurahs() {
  const input = $('#surahSearch');
  if (!input) return;
  const query = normalizeArabic(input.value.replace(/^سورة\s*/, ''));
  let visible = 0;
  $$('.surah-row').forEach(row => {
    const matched = normalizeArabic(row.dataset.surah).includes(query);
    row.hidden = !matched;
    if (matched) visible++;
  });
  $('#surahCount').textContent = `${visible.toLocaleString('ar-EG')} سورة`;
  $('#clearSearch').style.display = query ? 'block' : 'none';
}

function loadAdhkar(category, reset = false) {
  const item = adhkar[category];
  if (!item) return;
  state.adhkarCategory = category;
  const savedCount = Number(storageGet(`yaqeen-count-${category}`, '0')) || 0;
  state.count = reset ? 0 : Math.min(savedCount, item.goal);
  $('#adhkarTitle').textContent = item.title;
  $('#dhikrText').textContent = item.text;
  $('#dhikrSource').textContent = item.source;
  $('#counterValue').textContent = state.count.toLocaleString('ar-EG');
  $('#counterGoal').textContent = `من ${item.goal.toLocaleString('ar-EG')}`;
  $$('.adhkar-item').forEach(el => {
    const active = el.dataset.adhkar === category;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-pressed', 'true'); else el.setAttribute('aria-pressed', 'false');
  });
  storageSet(`yaqeen-count-${category}`, state.count);
}
function updateCounter() {
  const goal = adhkar[state.adhkarCategory].goal;
  $('#counterValue').textContent = state.count.toLocaleString('ar-EG');
  storageSet(`yaqeen-count-${state.adhkarCategory}`, state.count);
  if (state.count >= goal) showToast('أحسنت، تقبّل الله منك');
}
function countDhikr(delta = 1) {
  const goal = adhkar[state.adhkarCategory].goal;
  state.count = Math.max(0, Math.min(goal, state.count + delta));
  updateCounter();
}

function setHijriDate() {
  try {
    const formatter = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' });
    const value = formatter.format(new Date());
    ['#hijriDate', '#homeHijriDate'].forEach(selector => { const node = $(selector); if (node) node.textContent = value; });
  } catch {
    ['#hijriDate', '#homeHijriDate'].forEach(selector => { const node = $(selector); if (node) node.textContent = 'يُحدد حسب تقويم الجهاز'; });
  }
}

// Prayer calculation uses the Egyptian parameter set (Fajr 19.5°, Isha 17.5°).
// Times are calculated locally on-device; no location is sent to a server.
const PRAYERS = [
  { key: 'fajr', name: 'الفجر' }, { key: 'dhuhr', name: 'الظهر' },
  { key: 'asr', name: 'العصر' }, { key: 'maghrib', name: 'المغرب' },
  { key: 'isha', name: 'العشاء' }
];
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
function dayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date - start) / 86400000);
}
function solarData(date) {
  const gamma = 2 * Math.PI / 365 * (dayOfYear(date) - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const dec = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  return { equation: eq, declination: dec };
}
function hourAngleForAltitude(altitude, latitude, declination) {
  const lat = latitude * RAD;
  const alt = altitude * RAD;
  const cosHour = (Math.sin(alt) - Math.sin(lat) * Math.sin(declination)) / (Math.cos(lat) * Math.cos(declination));
  if (!Number.isFinite(cosHour) || cosHour < -1 || cosHour > 1) return null;
  return Math.acos(Math.max(-1, Math.min(1, cosHour))) * DEG / 15;
}
function prayerMinutes(date, latitude, longitude) {
  const solar = solarData(date);
  const timezone = -date.getTimezoneOffset() / 60;
  const noon = 12 + timezone - longitude / 15 - solar.equation / 60;
  const sunriseAngle = hourAngleForAltitude(-0.833, latitude, solar.declination);
  const fajrAngle = hourAngleForAltitude(-19.5, latitude, solar.declination);
  const ishaAngle = hourAngleForAltitude(-17.5, latitude, solar.declination);
  const asrAltitude = Math.atan(1 / (1 + Math.tan(Math.abs(latitude * RAD - solar.declination)))) * DEG;
  const asrAngle = hourAngleForAltitude(asrAltitude, latitude, solar.declination);
  if ([sunriseAngle, fajrAngle, ishaAngle, asrAngle].some(v => v === null)) return null;
  const round = value => Math.round(value * 60);
  return {
    fajr: round(noon - fajrAngle),
    sunrise: round(noon - sunriseAngle),
    dhuhr: round(noon + 1 / 60),
    asr: round(noon + asrAngle),
    maghrib: round(noon + sunriseAngle + 1 / 60),
    isha: round(noon + ishaAngle)
  };
}
function formatPrayerTime(minutes, date = new Date()) {
  if (!Number.isFinite(minutes)) return '—:—';
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, minutes, 0);
  return new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit' }).format(d);
}
function bearingToQibla(latitude, longitude) {
  const kaabaLat = 21.4225 * RAD;
  const kaabaLon = 39.8262 * RAD;
  const lat = latitude * RAD;
  const deltaLon = kaabaLon - longitude * RAD;
  const y = Math.sin(deltaLon);
  const x = Math.cos(lat) * Math.tan(kaabaLat) - Math.sin(lat) * Math.cos(deltaLon);
  return (Math.atan2(y, x) * DEG + 360) % 360;
}
function formatCountdown(target) {
  const seconds = Math.max(0, Math.floor((target - Date.now()) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = value => String(value).padStart(2, '0').replace(/[0-9]/g, digit => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
  return `متبقي ${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
}
function renderPrayerDashboard() {
  if (!state.location) return;
  const now = new Date();
  const today = prayerMinutes(now, state.location.latitude, state.location.longitude);
  if (!today) {
    $('#homePrayerStatus').textContent = 'تعذّر حساب المواقيت لهذا الموقع جغرافيًا.';
    return;
  }
  const homeTimeNodes = $$('.home-prayer-times .prayer-time');
  PRAYERS.forEach(prayer => {
    const time = today[prayer.key];
    const node = homeTimeNodes.find(el => el.dataset.prayer === prayer.key);
    if (node) node.querySelector('b').textContent = formatPrayerTime(time, now);
    const worshipNode = $(`.mini-prayer-grid span:nth-child(${PRAYERS.findIndex(p => p.key === prayer.key) + 1}) b`);
    if (worshipNode) worshipNode.textContent = formatPrayerTime(time, now);
  });
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  let next = PRAYERS.find(prayer => today[prayer.key] > currentMinutes);
  let nextDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let nextMinutes;
  if (next) nextMinutes = today[next.key];
  else {
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrowTimes = prayerMinutes(tomorrow, state.location.latitude, state.location.longitude);
    next = PRAYERS[0];
    nextMinutes = tomorrowTimes?.fajr;
    nextDate = tomorrow;
  }
  if (Number.isFinite(nextMinutes)) {
    state.nextPrayerAt = new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate(), 0, nextMinutes, 0);
    $('#homeNextPrayerName').textContent = next.name;
    $('#homeNextPrayerTime').textContent = formatPrayerTime(nextMinutes, nextDate);
    $('#homeCountdown').textContent = formatCountdown(state.nextPrayerAt);
  }
  homeTimeNodes.forEach(el => el.classList.toggle('is-next', el.dataset.prayer === next.key));
  const bearing = bearingToQibla(state.location.latitude, state.location.longitude);
  const bearingText = `${Math.round(bearing).toLocaleString('ar-EG')}° من الشمال`;
  $('#homeQiblaValue').textContent = bearingText;
  const worshipQibla = $('#worshipQiblaValue');
  if (worshipQibla) worshipQibla.textContent = `اتجاه القبلة ${bearingText}`;
  $('#homePrayerStatus').textContent = 'الحساب المحلي: زاوية الفجر ١٩٫٥° والعشاء ١٧٫٥°. قد تختلف الدقائق عن التقويم المحلي المعتمد.';
  $('#homeLocationName').textContent = 'الموقع محدد على هذا الجهاز';
  $('#homeLocationButton').textContent = 'تحديث الموقع';
}
async function requestLocation() {
  const button = $('#homeLocationButton');
  button.textContent = 'جارٍ التحديد…';
  const savePosition = position => {
    state.location = { latitude: position.coords.latitude, longitude: position.coords.longitude };
    storageSet('yaqeen-location', JSON.stringify(state.location));
    renderPrayerDashboard();
    button.textContent = 'تحديث الموقع';
    showToast('تم تحديد الموقع وحساب المواقيت');
  };
  const showLocationError = error => {
    button.textContent = state.location ? 'تحديث الموقع' : 'تحديد الموقع';
    const code = String(error?.code || '');
    let message = 'حدث خطأ أثناء تحديد الموقع. تأكد من تشغيل خدمة الموقع وحاول مرة أخرى.';
    if (code === '1' || code.includes('0003') || code.toLowerCase().includes('denied')) {
      message = 'لم يتم السماح بإذن الموقع. يمكنك تفعيله لاحقًا من إعدادات التطبيق. لن يتوقف باقي التطبيق عن العمل.';
    } else if (code === '3' || code.includes('0010') || code.includes('0002')) {
      message = 'تعذّر تحديد موقعك في الوقت الحالي. تأكد من تشغيل الموقع وحاول مرة أخرى.';
    } else if (code.includes('0007') || code.includes('0017')) {
      message = 'خدمة الموقع في الهاتف متوقفة. شغّل الموقع من إعدادات الهاتف ثم أعد المحاولة.';
    }
    showModal('تعذّر تحديد الموقع', message);
  };

  // Native Android: request approximate location only, and only after the user taps the button.
  if (window.YaqeenIsNative && window.YaqeenGeolocation) {
    try {
      const permissions = await window.YaqeenGeolocation.checkPermissions();
      if (permissions.coarseLocation !== 'granted' && permissions.location !== 'granted') {
        const requested = await window.YaqeenGeolocation.requestPermissions({ permissions: ['coarseLocation'] });
        if (requested.coarseLocation !== 'granted' && requested.location !== 'granted') {
          throw new Error('OS-PLUG-GLOC-0003');
        }
      }
      const position = await window.YaqeenGeolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 900000,
        enableLocationFallback: true
      });
      savePosition(position);
    } catch (error) {
      showLocationError(error);
    }
    return;
  }

  // Browser/PWA fallback.
  if (!navigator.geolocation) {
    button.textContent = state.location ? 'تحديث الموقع' : 'تحديد الموقع';
    showModal('تحديد الموقع', 'المتصفح لا يدعم تحديد الموقع. افتح التطبيق عبر HTTPS أو ثبّت نسخة أندرويد.');
    return;
  }
  navigator.geolocation.getCurrentPosition(savePosition, showLocationError, {
    enableHighAccuracy: false, timeout: 15000, maximumAge: 900000
  });
}
function openQiblaDetails() {
  if (!state.location) { requestLocation(); return; }
  const bearing = Math.round(bearingToQibla(state.location.latitude, state.location.longitude));
  showModal('اتجاه القبلة', `اتجاه القبلة من موقعك هو ${bearing.toLocaleString('ar-EG')} درجة من اتجاه الشمال الحقيقي. هذه زاوية الاتجاه المحسوبة؛ توجيه سهم حيّ يحتاج إلى حساس بوصلة ومعايرته على الجهاز.`);
}


// Small IndexedDB media cache for user-requested offline audio only.
const MEDIA_DB_NAME = 'yaqeen-media';
const MEDIA_STORE = 'audio';
let mediaDbPromise = null;
function openMediaDb() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('التخزين المحلي غير مدعوم'));
  if (!mediaDbPromise) mediaDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(MEDIA_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(MEDIA_STORE)) request.result.createObjectStore(MEDIA_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('تعذّر فتح التخزين المحلي'));
  });
  return mediaDbPromise;
}
async function mediaGet(key) {
  try { const db = await openMediaDb(); return await new Promise((resolve, reject) => {
    const request = db.transaction(MEDIA_STORE, 'readonly').objectStore(MEDIA_STORE).get(key);
    request.onsuccess = () => resolve(request.result || null); request.onerror = () => reject(request.error);
  }); } catch { return null; }
}
async function mediaPut(key, value) {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(MEDIA_STORE, 'readwrite').objectStore(MEDIA_STORE).put(value, key);
    request.onsuccess = () => resolve(true); request.onerror = () => reject(request.error || new Error('تعذّر حفظ الملف'));
  });
}
async function downloadSurahAudioOffline() {
  if (!state.audioUrl || !state.currentSurah || !state.selectedReciter) return;
  const quality = $('#audioQuality').value;
  const url = state.audioUrl[quality] || state.audioUrl.original;
  const key = `quran-audio-${state.selectedReciter.code}-${state.currentSurah.number}-${quality}`;
  const button = $('#audioDownloadButton');
  button.disabled = true; button.textContent = 'جارٍ التنزيل…';
  try {
    const alreadySaved = await mediaGet(key);
    if (alreadySaved) {
      button.textContent = 'محفوظ دون إنترنت';
      showToast('التلاوة محفوظة بالفعل على هذا الجهاز');
      return;
    }
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    if (!blob.size || (!blob.type.includes('audio') && !url.toLowerCase().includes('.mp3'))) throw new Error('ملف الصوت غير صالح');
    await mediaPut(key, blob);
    if (state.quranObjectUrl) URL.revokeObjectURL(state.quranObjectUrl);
    state.quranObjectUrl = URL.createObjectURL(blob);
    const audio = $('#surahAudio');
    const wasPlaying = !audio.paused;
    const current = audio.currentTime || 0;
    audio.src = state.quranObjectUrl; audio.load();
    audio.addEventListener('loadedmetadata', () => { audio.currentTime = Math.min(current, audio.duration || current); if (wasPlaying) audio.play().catch(() => {}); }, { once: true });
    button.textContent = 'محفوظ دون إنترنت';
    showToast('تم حفظ التلاوة على هذا الجهاز');
  } catch (error) {
    button.textContent = 'فتح التحميل';
    showToast('تعذّر الحفظ داخل التطبيق؛ افتح رابط الملف من المصدر');
    window.open(url, '_blank', 'noopener');
  } finally { button.disabled = false; }
}

// ---------- Quran text and audio ----------
const QURAN_TEXT_API = 'https://api.alquran.cloud/v1';
const MP3QURAN_API = 'https://api.mp3quran.net/v4';
const quranApiCache = new Map();

function formatAudioTime(seconds) {
  if (!Number.isFinite(seconds)) return '٠٠:٠٠';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return [mins, secs].map(v => String(v).padStart(2, '0')).join(':').replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function renderAyahs(ayahs) {
  const container = $('#readerVerses');
  container.replaceChildren();
  const fragment = document.createDocumentFragment();
  ayahs.forEach(ayah => {
    const word = document.createElement('span');
    word.className = 'ayah-text';
    word.textContent = ayah.text;
    const marker = document.createElement('span');
    marker.className = 'ayah-number';
    marker.textContent = `۞ ${Number(ayah.numberInSurah).toLocaleString('ar-EG')} ۞`;
    marker.setAttribute('aria-label', `الآية ${Number(ayah.numberInSurah).toLocaleString('ar-EG')}`);
    const wrapper = document.createElement('span');
    wrapper.className = 'ayah-unit';
    wrapper.append(word, marker);
    fragment.append(wrapper, document.createTextNode(' '));
  });
  container.append(fragment);
}

async function openSurah(number) {
  const entry = surahs[number - 1];
  if (!entry) return;
  state.currentSurah = { number, name: entry[0], verses: entry[1] };
  storageSet('yaqeen-last-surah', number);
  goTo('reader');
  $('#topbarTitle').textContent = `سورة ${entry[0]}`;
  $('#readerSurahTitle').textContent = `سورة ${entry[0]}`;
  $('#readerSurahMeta').textContent = `${number < 10 || number > 86 ? 'مكية' : 'مدنية'} · ${entry[1].toLocaleString('ar-EG')} آية`;
  $('#readerBasmala').hidden = number === 1 || number === 9;
  $('#readerVerses').replaceChildren();
  $('#readerStatus').hidden = false;
  $('#readerStatus').textContent = 'جارٍ تحميل نص السورة بالرسم العثماني…';
  $('#readerStatus').classList.remove('error');
  $('#prepareAudioButton').disabled = !state.selectedReciter;
  $('#audioStatus').textContent = state.selectedReciter ? 'اضغط «تجهيز التلاوة» للحصول على رابط الصوت.' : 'اختر قارئًا من صفحة القرآن أولًا.';
  try {
    let ayahs = quranApiCache.get(number);
    if (!ayahs) {
      const cacheKey = `yaqeen-quran-uthmani-${number}`;
      const stored = storageGet(cacheKey, '');
      if (stored) {
        try { ayahs = JSON.parse(stored); } catch { ayahs = null; }
      }
      if (!Array.isArray(ayahs) || ayahs.length !== entry[1]) {
        const payload = await fetchJson(`${QURAN_TEXT_API}/surah/${number}/quran-uthmani`);
        ayahs = payload?.data?.ayahs;
        if (!Array.isArray(ayahs) || ayahs.length !== entry[1]) throw new Error('تعذّر التحقق من عدد الآيات المستلمة.');
        ayahs = ayahs.map(item => ({ numberInSurah: item.numberInSurah, text: item.text }));
        try { storageSet(cacheKey, JSON.stringify(ayahs)); } catch { /* cache is optional */ }
      }
      quranApiCache.set(number, ayahs);
    }
    renderAyahs(ayahs);
    $('#readerStatus').hidden = true;
    $('#readerStatus').textContent = '';
  } catch (error) {
    const cacheKey = `yaqeen-quran-uthmani-${number}`;
    let cached = null;
    try { cached = JSON.parse(storageGet(cacheKey, 'null')); } catch { /* ignore */ }
    if (Array.isArray(cached) && cached.length === entry[1]) {
      renderAyahs(cached);
      $('#readerStatus').hidden = true;
    } else {
      $('#readerStatus').textContent = 'تعذّر تحميل نص السورة. تأكد من اتصال الإنترنت وحاول مرة أخرى.';
      $('#readerStatus').classList.add('error');
    }
  }
  const audio = $('#surahAudio');
  audio.pause();
  audio.removeAttribute('src');
  if (state.quranObjectUrl) { URL.revokeObjectURL(state.quranObjectUrl); state.quranObjectUrl = null; }
  audio.load();
  state.audioUrl = null;
  $('#audioPlayButton').disabled = true;
  $('#audioDownloadButton').disabled = true;
  $('#audioDownloadButton').textContent = 'تحميل دون إنترنت';
  $('#audioCurrentTime').textContent = '٠٠:٠٠';
  $('#audioDuration').textContent = '٠٠:٠٠';
  $('#audioSeek').value = '0';
  $('#readerAudioTitle').textContent = state.selectedReciter?.name || 'اختر قارئًا';
  $('#readerAudioSubtitle').textContent = `سورة ${entry[0]}`;
}

function resumeLastSurah() {
  const last = Number(storageGet('yaqeen-last-surah', '1')) || 1;
  openSurah(Math.max(1, Math.min(114, last)));
}

async function loadReciters() {
  if (state.reciters.length) return state.reciters;
  const list = $('#reciterList');
  list.innerHTML = '<p class="inline-status">جارٍ تحميل قائمة القراء…</p>';
  try {
    let payload = await fetchJson(`${MP3QURAN_API}/reciters?all=true`);
    let reciters = Array.isArray(payload.data) ? payload.data : [];
    let next = payload.links?.next;
    let guard = 0;
    while (next && guard < 8) {
      const nextUrl = typeof next === 'string' ? next : (next.href || next.url || '');
      if (!nextUrl) break;
      const nextPayload = await fetchJson(nextUrl);
      if (Array.isArray(nextPayload.data)) reciters = reciters.concat(nextPayload.data);
      next = nextPayload.links?.next;
      guard++;
    }
    const unique = new Map();
    reciters.forEach(item => { if (item?.code && item?.name) unique.set(item.code, item); });
    state.reciters = [...unique.values()].sort((a,b) => a.name.localeCompare(b.name, 'ar'));
    if (!state.selectedReciter) {
      const savedCode = storageGet('yaqeen-reciter-code', 'mahmoud-husary');
      state.selectedReciter = state.reciters.find(item => item.code === savedCode) || null;
      if (state.selectedReciter) updateSelectedReciterLabel();
    }
    renderReciterList();
    return state.reciters;
  } catch (error) {
    list.innerHTML = '<p class="inline-status error">تعذّر الاتصال بمكتبة القراء. تحقق من الإنترنت ثم حاول مرة أخرى.</p>';
    return [];
  }
}

function renderReciterList() {
  const list = $('#reciterList');
  if (!list) return;
  const query = normalizeArabic($('#reciterSearch')?.value || '');
  const filtered = state.reciters.filter(item => normalizeArabic(item.name).includes(query));
  list.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'inline-status';
    empty.textContent = state.reciters.length ? 'لا توجد نتائج بهذا الاسم.' : 'قائمة القراء غير متاحة حاليًا.';
    list.append(empty);
    return;
  }
  const fragment = document.createDocumentFragment();
  filtered.slice(0, 120).forEach(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'reciter-row' + (state.selectedReciter?.code === item.code ? ' selected' : '');
    button.dataset.reciterCode = item.code;
    const name = document.createElement('strong');
    name.textContent = item.name;
    const detail = document.createElement('small');
    detail.textContent = `${Number(item.recitation_count || 0).toLocaleString('ar-EG')} رواية/تسجيل`;
    const icon = document.createElement('span');
    icon.textContent = state.selectedReciter?.code === item.code ? '✓' : '›';
    button.append(name, detail, icon);
    fragment.append(button);
  });
  list.append(fragment);
}

function updateHomeAdhanVoice() {
  const label = $('#homeAdhanVoiceLabel');
  if (label) label.textContent = storageGet('yaqeen-default-adhan-name', 'لم يتم اختيار مؤذن');
}

function updateSelectedReciterLabel() {
  const name = state.selectedReciter?.name || 'اختر قارئًا للتلاوة';
  const label = $('#selectedReciterName');
  if (label) label.textContent = name;
  const readerTitle = $('#readerAudioTitle');
  if (readerTitle) readerTitle.textContent = name;
  const button = $('#prepareAudioButton');
  if (button) button.disabled = !state.selectedReciter;
}

function selectReciter(reciter) {
  state.selectedReciter = reciter;
  storageSet('yaqeen-reciter-code', reciter.code);
  storageSet('yaqeen-reciter-name', reciter.name);
  updateSelectedReciterLabel();
  renderReciterList();
  $('#reciterPicker').hidden = true;
  if (state.currentSurah) {
    $('#readerAudioTitle').textContent = reciter.name;
    $('#readerAudioSubtitle').textContent = `سورة ${state.currentSurah.name} · اضغط تجهيز التلاوة`;
    $('#audioStatus').textContent = 'تم اختيار القارئ. اضغط «تجهيز التلاوة».';
  }
  showToast(`تم اختيار ${reciter.name}`);
}

async function prepareSurahAudio() {
  if (!state.currentSurah) return;
  if (!state.selectedReciter) {
    $('#reciterPicker').hidden = false;
    await loadReciters();
    showToast('اختر القارئ أولًا');
    return;
  }
  const button = $('#prepareAudioButton');
  button.disabled = true;
  button.textContent = 'جارٍ تجهيز الصوت…';
  $('#audioStatus').textContent = 'جارٍ العثور على الرواية والتسجيل…';
  try {
    const reciterCode = encodeURIComponent(state.selectedReciter.code);
    const recitationPayload = await fetchJson(`${MP3QURAN_API}/recitations?reciter=${reciterCode}&all=true`);
    const recitations = Array.isArray(recitationPayload.data) ? recitationPayload.data : [];
    if (!recitations.length) throw new Error('لا توجد روايات متاحة لهذا القارئ.');
    const preferred = recitations.find(item => (item.riwayahs || []).some(r => r.code === 'hafs_an_asim')) || recitations[0];
    const recitationCode = preferred.code;
    const audioPayload = await fetchJson(`${MP3QURAN_API}/recitations/${recitationCode}/surahs/${state.currentSurah.number}`);
    const files = audioPayload?.data?.files || {};
    const url = files.original?.url || files.mp3_64?.url;
    if (!url) throw new Error('تسجيل هذه السورة غير متاح لهذا القارئ.');
    state.audioUrl = { original: files.original?.url || url, mp3_64: files.mp3_64?.url || url };
    const quality = $('#audioQuality')?.value || 'original';
    const audio = $('#surahAudio');
    if (state.quranObjectUrl) { URL.revokeObjectURL(state.quranObjectUrl); state.quranObjectUrl = null; }
    const offlineKey = `quran-audio-${recitationCode}-${state.currentSurah.number}-${quality}`;
    const offlineBlob = await mediaGet(offlineKey);
    if (offlineBlob) { state.quranObjectUrl = URL.createObjectURL(offlineBlob); audio.src = state.quranObjectUrl; $('#audioDownloadButton').textContent = 'محفوظ دون إنترنت'; }
    else { audio.src = state.audioUrl[quality] || state.audioUrl.original; $('#audioDownloadButton').textContent = 'تحميل دون إنترنت'; }
    audio.load();
    audio.addEventListener('loadedmetadata', () => {
      const savedPosition = Number(storageGet(`yaqeen-audio-pos-${state.currentSurah.number}`, '0')) || 0;
      if (savedPosition > 2 && savedPosition < audio.duration - 2) audio.currentTime = savedPosition;
    }, { once: true });
    $('#audioPlayButton').disabled = false;
    $('#audioDownloadButton').disabled = false;
    $('#readerAudioTitle').textContent = state.selectedReciter.name;
    $('#readerAudioSubtitle').textContent = `سورة ${state.currentSurah.name} · ${preferred.riwayahs?.[0]?.name || 'رواية متاحة'}`;
    $('#audioStatus').textContent = 'التلاوة جاهزة. اضغط تشغيل للاستماع.';
    showToast('تم تجهيز التلاوة');
  } catch (error) {
    $('#audioStatus').textContent = error.message || 'تعذّر تجهيز التلاوة. حاول مرة أخرى.';
    showToast('لم نتمكن من تجهيز هذا التسجيل');
  } finally {
    button.disabled = !state.selectedReciter;
    button.textContent = 'تجهيز التلاوة';
  }
}

function updateAudioProgress() {
  const audio = $('#surahAudio');
  if (!audio) return;
  const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  $('#audioCurrentTime').textContent = formatAudioTime(current);
  $('#audioDuration').textContent = formatAudioTime(duration);
  if (duration > 0 && !$('#audioSeek').matches(':active')) $('#audioSeek').value = String(Math.round(current / duration * 1000));
  if (state.currentSurah && current > 0) storageSet(`yaqeen-audio-pos-${state.currentSurah.number}`, current.toFixed(1));
}

function toggleAudioPlayback() {
  const audio = $('#surahAudio');
  if (!audio.src) { showToast('جهّز التلاوة أولًا'); return; }
  if (audio.paused) {
    audio.play().then(() => {
      $('#audioPlayButton').innerHTML = '<span aria-hidden="true">Ⅱ</span>';
      $('#audioStatus').textContent = 'التلاوة قيد التشغيل.';
    }).catch(() => showToast('تعذّر تشغيل الصوت. اضغط تشغيل مرة أخرى.'));
  } else {
    audio.pause();
    $('#audioPlayButton').innerHTML = '<svg><use href="#i-play"/></svg>';
    $('#audioStatus').textContent = 'تم إيقاف التلاوة مؤقتًا.';
  }
}

async function updateAudioQuality() {
  if (!state.audioUrl || !state.currentSurah || !state.selectedReciter) return;
  const audio = $('#surahAudio');
  const position = audio.currentTime || 0;
  const wasPlaying = !audio.paused;
  const quality = $('#audioQuality').value;
  const key = `quran-audio-${state.selectedReciter.code}-${state.currentSurah.number}-${quality}`;
  if (state.quranObjectUrl) { URL.revokeObjectURL(state.quranObjectUrl); state.quranObjectUrl = null; }
  const saved = await mediaGet(key);
  if (saved) { state.quranObjectUrl = URL.createObjectURL(saved); audio.src = state.quranObjectUrl; $('#audioDownloadButton').textContent = 'محفوظ دون إنترنت'; }
  else { audio.src = state.audioUrl[quality] || state.audioUrl.original; $('#audioDownloadButton').textContent = 'تحميل دون إنترنت'; }
  audio.load();
  audio.addEventListener('loadedmetadata', () => {
    audio.currentTime = Math.min(position, audio.duration || position);
    if (wasPlaying) audio.play().catch(() => {});
  }, { once: true });
}

// ---------- Adhan audio catalogue (external streaming) ----------
const ADHAN_REPO_API = 'https://api.github.com/repos/Kiwifu/adhan-mp3/contents?ref=main';
const ADHAN_REPO_PAGE = 'https://github.com/Kiwifu/adhan-mp3';
function displayAdhanFilename(filename) {
  const arabic = filename.match(/\(([^()]*)\)\.mp3$/i)?.[1];
  const base = filename.replace(/\.mp3$/i, '');
  const label = (arabic || base).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const known = [
    [/Ali Ibn Ahmad Mala|علي بن أحمد ملا/i, 'علي بن أحمد ملا'],
    [/Abdulbasit Abdusamad|عبد الباسط عبد الصمد/i, 'عبد الباسط عبد الصمد'],
    [/Mishary Rashid Alafasy|مشاري راشد العفاسي/i, 'مشاري راشد العفاسي'],
    [/Mahmoud Khalil Al Hussary|محمود خليل الحصري/i, 'محمود خليل الحصري'],
    [/Mohamed Siddiq El Minshawi|محمد صديق المنشاوي/i, 'محمد صديق المنشاوي'],
    [/Muhammad Refaat|محمد رفعت/i, 'محمد رفعت'],
    [/Mahmoud Ali Al Banna|محمود علي البنا/i, 'محمود علي البنا'],
    [/Mustafa Ismail|مصطفى إسماعيل/i, 'مصطفى إسماعيل'],
    [/Nasser Al Qatami|ناصر القطامي/i, 'ناصر القطامي'],
    [/Yasser Al Dosari|ياسر الدوسري/i, 'ياسر الدوسري'],
    [/Abdul Majid Al Surehi|عبدالمجيد السريحي/i, 'عبدالمجيد السريحي'],
    [/Nayf Fedah|نايف فداح/i, 'نايف فيده'],
    [/Faruq Abdul Rahman Hadrawe|فاروق عبدالرحمن حضراوي/i, 'فاروق حضراوي'],
    [/Ahmed Nuinaa|أحمد نعناعة|أحمد نعينع/i, 'أحمد نعينع'],
    [/Abul Ainain Shuaisha|أبو العينين شعيشع/i, 'أبو العينين شعيشع']
  ];
  for (const [pattern, name] of known) if (pattern.test(filename)) return name;
  return label.replace(/ - (مصر|القاهرة|السعودية|الكويت|قطر|الحرم المكي|المدينة المنورة)$/,'');
}
function classifyAdhanTrack(filename) {
  const value = normalizeArabic(filename.toLowerCase());
  if (value.includes('fajr') || value.includes('فجر')) return 'fajr';
  if (/egypt|cairo|مصر|القاهره|نعينع|رفعت|المنشاوي|البنا|الحصري|عبد الباسط/.test(value)) return 'egypt';
  if (/haram|makkah|madinah|مكه|المدينه|الحرم|ملا|السريحي|فيهه|في ده|خوجه/.test(value)) return 'haramain';
  return 'other';
}
async function loadAdhanTracks(force = false) {
  if (state.adhanTracks.length && !force) { renderAdhanTracks(); return state.adhanTracks; }
  const list = $('#adhanTrackList');
  if (list) list.innerHTML = '<p class="inline-status">جارٍ تحميل أسماء التسجيلات…</p>';
  try {
    const cached = storageGet('yaqeen-adhan-catalog', '');
    const cachedAt = Number(storageGet('yaqeen-adhan-catalog-time', '0')) || 0;
    if (!force && cached && Date.now() - cachedAt < 12 * 60 * 60 * 1000) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length) state.adhanTracks = parsed;
    }
    if (!state.adhanTracks.length) {
      const response = await fetch(ADHAN_REPO_API, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const files = await response.json();
      state.adhanTracks = files.filter(item => item.type === 'file' && /\.mp3$/i.test(item.name) && item.download_url)
        .map(item => ({ name: displayAdhanFilename(item.name), file: item.name, url: item.download_url, category: classifyAdhanTrack(item.name), size: item.size || 0 }))
        .sort((a,b) => a.name.localeCompare(b.name, 'ar'));
      if (!state.adhanTracks.length) throw new Error('لا توجد تسجيلات صوتية في المصدر');
      storageSet('yaqeen-adhan-catalog', JSON.stringify(state.adhanTracks));
      storageSet('yaqeen-adhan-catalog-time', Date.now());
    }
    renderAdhanTracks();
    return state.adhanTracks;
  } catch (error) {
    const count = $('#adhanTrackCount'); if (count) count.textContent = 'غير متاحة';
    if (list) list.innerHTML = '<p class="inline-status error">تعذّر تحميل المكتبة الآن. تأكد من الإنترنت، أو افتح مصدر التسجيلات مباشرة.</p><a class="source-link" href="https://github.com/Kiwifu/adhan-mp3" target="_blank" rel="noopener">فتح مصدر مكتبة الأذان</a>';
    return [];
  }
}
function renderAdhanTracks() {
  const list = $('#adhanTrackList');
  if (!list) return;
  const query = normalizeArabic($('#adhanSearch')?.value || '');
  const filter = state.adhanFilter;
  const visible = state.adhanTracks.filter(track => {
    const matchesQuery = normalizeArabic(`${track.name} ${track.file}`).includes(query);
    const matchesFilter = filter === 'all' || track.category === filter;
    return matchesQuery && matchesFilter;
  });
  const count = $('#adhanTrackCount');
  if (count) count.textContent = `${state.adhanTracks.length.toLocaleString('ar-EG')} تسجيل`;
  if (!state.selectedAdhanTrack) {
    const preferredUrl = storageGet('yaqeen-default-adhan-url', '');
    state.selectedAdhanTrack = state.adhanTracks.find(track => track.url === preferredUrl) || null;
    if (state.selectedAdhanTrack) {
      $('#adhanNowTitle').textContent = state.selectedAdhanTrack.name;
      $('#adhanNowMeta').textContent = 'الصوت المفضل المحفوظ على هذا الجهاز';
      $('#adhanDownloadButton').disabled = false; $('#adhanPlayButton').disabled = false; $('#adhanSetDefaultButton').disabled = false;
      $('#adhanSetDefaultButton').textContent = 'الصوت المعتمد';
    }
  }
  list.replaceChildren();
  if (!visible.length) { const empty = document.createElement('p'); empty.className = 'inline-status'; empty.textContent = state.adhanTracks.length ? 'لا توجد تسجيلات مطابقة.' : 'لا توجد تسجيلات متاحة.'; list.append(empty); return; }
  const fragment = document.createDocumentFragment();
  visible.slice(0, 160).forEach((track, index) => {
    const row = document.createElement('article'); row.className = 'muezzin-row adhan-track-row';
    const icon = document.createElement('span'); icon.className = 'muezzin-row-icon'; icon.textContent = track.category === 'fajr' ? 'ف' : '♪';
    const copy = document.createElement('span'); copy.className = 'muezzin-row-copy';
    const title = document.createElement('strong'); title.textContent = track.name;
    const meta = document.createElement('small'); meta.textContent = `${track.category === 'fajr' ? 'تسجيل أذان الفجر' : track.category === 'egypt' ? 'تسجيل مصري' : track.category === 'haramain' ? 'تسجيل من الحرمين' : 'تسجيل أذان'} · ${track.size ? `${(track.size / 1024 / 1024).toFixed(1)} MB` : 'MP3'}`;
    copy.append(title, meta);
    const play = document.createElement('button'); play.type = 'button'; play.className = 'muezzin-listen-link'; play.textContent = state.selectedAdhanTrack?.url === track.url ? 'المحدد' : 'استمع'; play.setAttribute('aria-label', `استمع إلى أذان ${track.name}`); play.addEventListener('click', () => playAdhanTrack(track));
    row.append(icon, copy, play); fragment.append(row);
  });
  list.append(fragment);
  if (visible.length > 160) { const note = document.createElement('p'); note.className = 'inline-status'; note.textContent = `يظهر أول ١٦٠ تسجيلًا من أصل ${visible.length.toLocaleString('ar-EG')} نتيجة؛ استخدم البحث لتضييق القائمة.`; list.append(note); }
}
function playAdhanTrack(track) {
  const audio = $('#adhanAudio');
  if (state.adhanObjectUrl) { URL.revokeObjectURL(state.adhanObjectUrl); state.adhanObjectUrl = null; }
  state.selectedAdhanTrack = track;
  audio.pause(); audio.src = track.url; audio.load();
  $('#adhanNowTitle').textContent = track.name;
  $('#adhanNowMeta').textContent = track.category === 'fajr' ? 'أذان الفجر' : track.category === 'egypt' ? 'تسجيل مصري' : track.category === 'haramain' ? 'من تسجيلات الحرمين' : 'تسجيل أذان';
  $('#adhanPlayerStatus').textContent = 'جارٍ تشغيل التسجيل من المصدر الخارجي…';
  $('#adhanDownloadButton').disabled = false; $('#adhanPlayButton').disabled = false; $('#adhanSetDefaultButton').disabled = false;
  const preferred = storageGet('yaqeen-default-adhan-url', '');
  $('#adhanSetDefaultButton').textContent = preferred === track.url ? 'الصوت المعتمد' : 'اعتماد هذا الصوت';
  renderAdhanTracks();
  audio.play().then(() => { $('#adhanPlayButton').innerHTML = '<span aria-hidden="true">Ⅱ</span>'; $('#adhanPlayerStatus').textContent = 'التسجيل قيد التشغيل.'; }).catch(() => { $('#adhanPlayerStatus').textContent = 'اضغط زر التشغيل لبدء الاستماع.'; });
}
function toggleAdhanPlayback() {
  const audio = $('#adhanAudio');
  if (!audio.src) return;
  if (audio.paused) audio.play().then(() => { $('#adhanPlayButton').innerHTML = '<span aria-hidden="true">Ⅱ</span>'; }).catch(() => showToast('تعذّر تشغيل الأذان'));
  else audio.pause();
}
function updateAdhanProgress() {
  const audio = $('#adhanAudio'); if (!audio) return;
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
  $('#adhanCurrentTime').textContent = formatAudioTime(current);
  $('#adhanDuration').textContent = formatAudioTime(duration);
  if (duration > 0 && !$('#adhanSeek').matches(':active')) $('#adhanSeek').value = String(Math.round(current / duration * 1000));
}
function setAdhanTab(tab) {
  const library = tab === 'library';
  $('#adhanLibraryPane').hidden = !library; $('#haramainPane').hidden = library;
  $$('[data-adhan-tab]').forEach(button => { const active = button.dataset.adhanTab === tab; button.classList.toggle('active', active); button.setAttribute('aria-selected', String(active)); });
  if (library) loadAdhanTracks();
}

// ---------- Haramain muezzin directory ----------
const HAR_MAIN = 'https://haramain.info';
const MUEZZINS = [
  ['محمد مؤذن','makkah','/ar/muadhins/muhammad-muazzin/'],
  ['علي بن أحمد ملا','makkah','/ar/muadhins/ali-ahmed-mulla/'],
  ['محمد شاكر','makkah','/ar/muadhins/muhammad-shakir/'],
  ['أحمد بصنوي','makkah','/ar/muadhins/ahmad-basnawi/'],
  ['نايف بن صالح فيده','makkah','/ar/muadhins/nayif-fidah/'],
  ['توفيق خوج','makkah','/ar/muadhins/tawfiq-khoj/'],
  ['ماجد العباس','makkah','/ar/muadhins/majid-al-abbas/'],
  ['أحمد نحاس','makkah','/ar/muadhins/ahmad-nahhas/'],
  ['حسين شحات','makkah','/ar/muadhins/hussain-shahhat/'],
  ['عصام خان','makkah','/ar/muadhins/isam-khan/'],
  ['سامي ريس','makkah','/ar/muadhins/sami-rayyis/'],
  ['إبراهيم المدني','makkah','/ar/muadhins/ibrahim-al-madani/'],
  ['سعيد فلاته','makkah','/ar/muadhins/saeed-fallatah/'],
  ['تركي الحسني','makkah','/ar/muadhins/turki-al-hasani/'],
  ['أحمد خوجة','makkah','/ar/muadhins/ahmad-khoja/'],
  ['حمد دغريري','makkah','/ar/muadhins/hamad-daghriri/'],
  ['عماد بقري','makkah','/ar/muadhins/imad-baqri/'],
  ['سهيل حافظ','makkah','/ar/muadhins/suhail-hafiz/'],
  ['هاشم السقاف','makkah','/ar/muadhins/hashim-al-saqqaf/'],
  ['محمد العمري','makkah','/ar/muadhins/muhammad-al-amri/'],
  ['عبدالله باعفيف','makkah','/ar/muadhins/abdullah-baafif/'],
  ['محمد باسعد','makkah','/ar/muadhins/muhammad-basaad/'],
  ['محمد المغربي','makkah','/ar/muadhins/'],
  ['عبدالمجيد السريحي','madinah','/ar/muadhins/md-abdul-majeed-surayhi/'],
  ['أحمد الأنصاري','madinah','/ar/muadhins/md-ahmed-ansari/'],
  ['حسن خاشقجي','madinah','/ar/muadhins/md-hassan-kashuqji/'],
  ['أشرف عفيفي','madinah','/ar/muadhins/md-ashraf-afifi/'],
  ['أسامة الأخضر','madinah','/ar/muadhins/md-usaamah-akhdar/'],
  ['أنس الشريف','madinah','/ar/muadhins/md-anas-shareef/'],
  ['عادل كاتب','madinah','/ar/muadhins/md-adil-katib/'],
  ['عبدالله خطاب الحنيني','madinah','/ar/muadhins/md-abdullah-hattab-al-hunayni/'],
  ['إياد شكري','madinah','/ar/muadhins/md-iyad-shukri/'],
  ['سعود بخاري','madinah','/ar/muadhins/md-saud-bukhari/'],
  ['سامي ديولي','madinah','/ar/muadhins/md-sami-dewali/'],
  ['أحمد عفيفي','madinah','/ar/muadhins/md-ahmed-affeefee/'],
  ['محمد ماجد حكيم','madinah','/ar/muadhins/md-muhammad-majid-hakeem/'],
  ['عمر كمال','madinah','/ar/muadhins/md-umar-kamaal/'],
  ['محمد قصاص','madinah','/ar/muadhins/md-mohammad-qassaas/'],
  ['عمر سنبل','madinah','/ar/muadhins/md-umar-sunbul/'],
  ['مهدي بري','madinah','/ar/muadhins/md-mahdi-bari/'],
  ['فيصل نعمان','madinah','/ar/muadhins/'],
  ['عصام بخاري','madinah','/ar/muadhins/md-esam-bukhari/'],
  ['عبدالرحمن خاشقجي','madinah','/ar/muadhins/md-abdul-rahman-khashuqji/']
].map(([name, place, path]) => ({ name, place, url: `${HAR_MAIN}${path.replace('/ar/muadhins/', '/muadhins/')}` }));

function renderMuezzins() {
  const list = $('#muezzinList');
  if (!list) return;
  const query = normalizeArabic($('#muezzinSearch')?.value || '');
  const visible = MUEZZINS.filter(item => (state.muezzinPlace === 'all' || item.place === state.muezzinPlace) && normalizeArabic(item.name).includes(query));
  list.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement('p');
    empty.className = 'inline-status';
    empty.textContent = 'لا توجد نتائج مطابقة.';
    list.append(empty);
    return;
  }
  const fragment = document.createDocumentFragment();
  visible.forEach(item => {
    const card = document.createElement('article');
    card.className = 'muezzin-row';
    const icon = document.createElement('span');
    icon.className = 'muezzin-row-icon';
    icon.textContent = item.place === 'makkah' ? 'م' : 'د';
    const text = document.createElement('span');
    text.className = 'muezzin-row-copy';
    const name = document.createElement('strong');
    name.textContent = item.name;
    const mosque = document.createElement('small');
    mosque.textContent = item.place === 'makkah' ? 'مؤذن المسجد الحرام · مكة' : 'مؤذن المسجد النبوي · المدينة';
    text.append(name, mosque);
    const link = document.createElement('a');
    link.className = 'muezzin-listen-link';
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'استمع';
    link.setAttribute('aria-label', `استمع إلى تسجيلات ${item.name} في أرشيف الحرمين`);
    card.append(icon, text, link);
    fragment.append(card);
  });
  list.append(fragment);
}

const actions = {
  'reflection-info': () => showModal('وقفة تدبّر', 'قال الله تعالى: ﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ [الرعد: ٢٨]. تذكير بمعنى الطمأنينة في ذكر الله. سيُضاف شرح موثق مع اسم المصدر والمرجع قبل نشر المحتوى.'),
  'location-info': () => openQiblaDetails(),
  'calendar-info': () => showModal('التاريخ الهجري', 'التاريخ المعروض وفق تقويم أم القرى في المتصفح، وقد يختلف عن التقويم المحلي المعتمد على رؤية الهلال.'),
  'reader-unavailable': () => resumeLastSurah(),
  about: () => showModal('عن يقين', 'يقين مساحة إيمانية تجمع القرآن والأذكار والعبادات والأذان والتدبّر في تجربة عربية هادئة.'),
  notifications: () => showModal('التنبيهات والتذكير', 'يمكن تفعيل تذكيرات اختيارية للأذكار ومواقيت الصلاة بعد استكمال ربط مواقيت موثوقة وإضافة أذونات الإشعارات.'),
  privacy: () => showModal('الخصوصية والإعدادات', 'لا تحتاج إلى إنشاء حساب. عند موافقتك على تحديد الموقع تُحفظ الإحداثيات محليًا على جهازك لحساب المواقيت واتجاه القبلة، ولا تُرسل إلى خادم. يمكنك مسح بيانات الموقع من إعدادات المتصفح أو التطبيق.')
};

document.addEventListener('click', event => {
  const tab = event.target.closest('[data-tab]');
  if (tab) { goTo(tab.dataset.tab); return; }
  const go = event.target.closest('[data-go]');
  if (go) { goTo(go.dataset.go); return; }
  const action = event.target.closest('[data-action]');
  if (action) { actions[action.dataset.action]?.(); return; }
  const category = event.target.closest('[data-adhkar]');
  if (category) { loadAdhkar(category.dataset.adhkar); return; }
  const surah = event.target.closest('.surah-row');
  if (surah) {
    openSurah(Number(surah.dataset.number));
    return;
  }
  const placeFilter = event.target.closest('[data-muezzin-place]');
  if (placeFilter) {
    state.muezzinPlace = placeFilter.dataset.muezzinPlace;
    $$('[data-muezzin-place]').forEach(button => button.classList.toggle('active', button === placeFilter));
    renderMuezzins();
    return;
  }
  const chooseReciter = event.target.closest('[data-reciter-code]');
  if (chooseReciter) {
    const selected = state.reciters.find(item => item.code === chooseReciter.dataset.reciterCode);
    if (selected) selectReciter(selected);
  }
});

$('#countButton').addEventListener('click', () => countDhikr(1));
$('#decreaseCounter').addEventListener('click', () => countDhikr(-1));
$('#resetCounter').addEventListener('click', () => { state.count = 0; updateCounter(); showToast('تمت إعادة العداد'); });
$('#surahSearch').addEventListener('input', filterSurahs);
$('#clearSearch').addEventListener('click', () => { $('#surahSearch').value = ''; filterSurahs(); $('#surahSearch').focus(); });
$('#modalClose').addEventListener('click', closeModal);
$('#modalConfirm').addEventListener('click', closeModal);
$('#modalBackdrop').addEventListener('click', event => { if (event.target === $('#modalBackdrop')) closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });
$('#searchShortcut').addEventListener('click', () => { goTo('quran'); $('#surahSearch').focus(); });
$('#settingsShortcut').addEventListener('click', () => goTo('more'));
$('#homeLocationButton').addEventListener('click', requestLocation);
$('#homeQiblaButton').addEventListener('click', openQiblaDetails);

// Quran and audio UI events.
$('#chooseReciterButton').addEventListener('click', async () => {
  $('#reciterPicker').hidden = !$('#reciterPicker').hidden;
  if (!$('#reciterPicker').hidden) await loadReciters();
});
$('#openReciterPicker').addEventListener('click', async () => {
  $('#reciterPicker').hidden = false;
  await loadReciters();
  $('#reciterSearch').focus();
});
$('#reciterSearch').addEventListener('input', renderReciterList);
$('#prepareAudioButton').addEventListener('click', prepareSurahAudio);
$('#audioPlayButton').addEventListener('click', toggleAudioPlayback);
$('#audioRepeatButton').addEventListener('click', () => {
  state.audioRepeat = !state.audioRepeat;
  $('#surahAudio').loop = state.audioRepeat;
  $('#audioRepeatButton').classList.toggle('active', state.audioRepeat);
  $('#audioRepeatButton').setAttribute('aria-pressed', String(state.audioRepeat));
  showToast(state.audioRepeat ? 'تكرار السورة مفعّل' : 'تم إيقاف التكرار');
});
$('#audioSpeed').addEventListener('change', event => { $('#surahAudio').playbackRate = Number(event.target.value) || 1; });
$('#audioQuality').addEventListener('change', updateAudioQuality);
$('#audioSeek').addEventListener('input', event => {
  const audio = $('#surahAudio');
  if (Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = Number(event.target.value) / 1000 * audio.duration;
});
$('#audioDownloadButton').addEventListener('click', downloadSurahAudioOffline);
$('#audioSleep').addEventListener('change', event => {
  if (state.sleepTimer) clearTimeout(state.sleepTimer);
  state.sleepTimer = null;
  const minutes = Number(event.target.value);
  if (minutes > 0) {
    state.sleepTimer = setTimeout(() => {
      $('#surahAudio').pause();
      $('#audioPlayButton').innerHTML = '<svg><use href="#i-play"/></svg>' ;
      $('#audioStatus').textContent = 'توقف الصوت بانتهاء مؤقت النوم.';
      $('#audioSleep').value = '0';
      showToast('انتهى مؤقت النوم');
    }, minutes * 60000);
    showToast(`سيتوقف الصوت بعد ${minutes} دقيقة`);
  }
});
$('#surahAudio').addEventListener('timeupdate', updateAudioProgress);
$('#surahAudio').addEventListener('loadedmetadata', updateAudioProgress);
$('#surahAudio').addEventListener('play', () => { $('#audioPlayButton').innerHTML = '<span aria-hidden="true">Ⅱ</span>'; });
$('#surahAudio').addEventListener('pause', () => { $('#audioPlayButton').innerHTML = '<svg><use href="#i-play"/></svg>'; });
$('#surahAudio').addEventListener('ended', () => { if (!state.audioRepeat) $('#audioStatus').textContent = 'انتهت التلاوة.'; });
$('#muezzinSearch').addEventListener('input', renderMuezzins);
$('#adhanSearch').addEventListener('input', renderAdhanTracks);
$$('[data-adhan-tab]').forEach(button => button.addEventListener('click', () => setAdhanTab(button.dataset.adhanTab)));
$$('[data-adhan-filter]').forEach(button => button.addEventListener('click', () => {
  state.adhanFilter = button.dataset.adhanFilter;
  $$('[data-adhan-filter]').forEach(item => item.classList.toggle('active', item === button));
  renderAdhanTracks();
}));
$('#adhanPlayButton').addEventListener('click', toggleAdhanPlayback);
$('#adhanVolume').addEventListener('input', event => { $('#adhanAudio').volume = Number(event.target.value); });
$('#adhanSeek').addEventListener('input', event => { const audio = $('#adhanAudio'); if (Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = Number(event.target.value) / 1000 * audio.duration; });
$('#adhanDownloadButton').addEventListener('click', () => { if (state.selectedAdhanTrack?.url) window.open(state.selectedAdhanTrack.url, '_blank', 'noopener'); });
$('#adhanSetDefaultButton').addEventListener('click', () => {
  if (!state.selectedAdhanTrack) return;
  storageSet('yaqeen-default-adhan-url', state.selectedAdhanTrack.url);
  storageSet('yaqeen-default-adhan-name', state.selectedAdhanTrack.name);
  updateHomeAdhanVoice();
  $('#adhanSetDefaultButton').textContent = 'الصوت المعتمد';
  showToast('تم حفظ صوت الأذان المفضل على الجهاز');
});
$('#adhanAudio').addEventListener('timeupdate', updateAdhanProgress);
$('#adhanAudio').addEventListener('loadedmetadata', updateAdhanProgress);
$('#adhanAudio').addEventListener('play', () => { $('#adhanPlayButton').innerHTML = '<span aria-hidden="true">Ⅱ</span>'; });
$('#adhanAudio').addEventListener('pause', () => { $('#adhanPlayButton').innerHTML = '<svg><use href="#i-play"/></svg>'; });
$('#adhanAudio').addEventListener('ended', () => { $('#adhanPlayerStatus').textContent = 'انتهى تسجيل الأذان.'; });
$('#adhanAudio').addEventListener('error', () => { $('#adhanPlayerStatus').textContent = 'تعذّر تشغيل هذا الملف من المصدر. جرّب تسجيلًا آخر.'; });

renderSurahs();
loadAdhkar('morning');
setHijriDate();
renderMuezzins();
updateHomeAdhanVoice();
const savedReciterCode = storageGet('yaqeen-reciter-code', 'mahmoud-husary');
const savedReciterName = storageGet('yaqeen-reciter-name', 'محمود خليل الحصري');
state.selectedReciter = { code: savedReciterCode, name: savedReciterName };
updateSelectedReciterLabel();
try {
  const savedLocation = JSON.parse(storageGet('yaqeen-location', 'null'));
  if (savedLocation && Number.isFinite(savedLocation.latitude) && Number.isFinite(savedLocation.longitude)) {
    state.location = savedLocation;
    renderPrayerDashboard();
  }
} catch { /* ignore invalid saved location */ }
state.prayerTimer = window.setInterval(() => {
  if (state.location) {
    renderPrayerDashboard();
    if (state.nextPrayerAt) $('#homeCountdown').textContent = formatCountdown(state.nextPrayerAt);
  }
}, 30000);

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.YaqeenIsNative) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
