export function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function positiveMod(val: number, mod: number) {
  return ((val % mod) + mod) % mod;
}

export function toDateKey(year: number, monthIndex0: number, day: number) {
  return `${year}-${pad2(monthIndex0 + 1)}-${pad2(day)}`;
}

export function dateObjToKey(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseDateKey(dateKey: string) {
  if (!dateKey || typeof dateKey !== 'string') return new Date();
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return new Date();
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function getOffsetDateKey(offsetDays: number) {
  const d = new Date();
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offsetDays);
  return dateObjToKey(target);
}

export function isAllDay(evt: any) {
  return evt && evt.startTime === '00:00' && evt.endTime === '23:59';
}

export function formatTime12h(time24: string) {
  if (!time24 || typeof time24 !== 'string') return '';
  const parts = time24.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return time24;
  const h = parts[0];
  const m = parts[1];
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad2(m)} ${suffix}`;
}

export function formatMinutesTo12h(totalMins: number) {
  const m = positiveMod(Math.round(totalMins), 1440);
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  const suffix = hrs >= 12 ? 'PM' : 'AM';
  const h12 = hrs % 12 === 0 ? 12 : hrs % 12;
  return `${h12}:${pad2(mins)} ${suffix}`;
}

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatFriendlyDate(dateKey: string) {
  const d = parseDateKey(dateKey);
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

// ==========================================
// CATEGORIES & REGION TOKENS (Hex Colors)
// ==========================================
export const CATEGORIES: Record<string, any> = {
  work: {
    id: 'work',
    label: 'Work',
    dot: '#6366f1',
    accentBorder: '#6366f1',
    pillBg: '#eef2ff',
    pillText: '#4338ca',
    pillBorder: '#c7d2fe',
    darkPillBg: 'rgba(99, 102, 241, 0.15)',
    darkPillText: '#a5b4fc',
    darkPillBorder: 'rgba(99, 102, 241, 0.3)',
  },
  personal: {
    id: 'personal',
    label: 'Personal',
    dot: '#10b981',
    accentBorder: '#10b981',
    pillBg: '#ecfdf5',
    pillText: '#047857',
    pillBorder: '#a7f3d0',
    darkPillBg: 'rgba(16, 185, 129, 0.15)',
    darkPillText: '#6ee7b7',
    darkPillBorder: 'rgba(16, 185, 129, 0.3)',
  },
  health: {
    id: 'health',
    label: 'Health',
    dot: '#f43f5e',
    accentBorder: '#f43f5e',
    pillBg: '#fff1f2',
    pillText: '#be123c',
    pillBorder: '#fecdd3',
    darkPillBg: 'rgba(244, 63, 94, 0.15)',
    darkPillText: '#fda4af',
    darkPillBorder: 'rgba(244, 63, 94, 0.3)',
  },
  social: {
    id: 'social',
    label: 'Social',
    dot: '#f59e0b',
    accentBorder: '#f59e0b',
    pillBg: '#fffbeb',
    pillText: '#b45309',
    pillBorder: '#fde68a',
    darkPillBg: 'rgba(245, 158, 11, 0.15)',
    darkPillText: '#fcd34d',
    darkPillBorder: 'rgba(245, 158, 11, 0.3)',
  },
  festival: {
    id: 'festival',
    label: 'Festival',
    dot: '#f97316',
    accentBorder: '#f97316',
    pillBg: '#fff7ed',
    pillText: '#c2410c',
    pillBorder: '#fed7aa',
    darkPillBg: 'rgba(249, 115, 22, 0.15)',
    darkPillText: '#fdba74',
    darkPillBorder: 'rgba(249, 115, 22, 0.3)',
  },
};

export function getCategoryStyle(categoryId: string) {
  return CATEGORIES[categoryId] || CATEGORIES.personal;
}

export const USER_CATEGORIES = Object.values(CATEGORIES).filter((c) => c.id !== 'festival');
export const YEARS_2020_2050 = Array.from({ length: 31 }, (_, i) => 2020 + i);

export const REGION_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'north', label: 'North' },
  { id: 'south', label: 'South' },
  { id: 'east', label: 'East' },
  { id: 'west', label: 'West' },
];

export const REGION_LABELS: Record<string, string> = {
  all: 'All India',
  north: 'North',
  south: 'South',
  east: 'East',
  west: 'West',
};

// ==========================================
// 2020–2050 INDIAN FESTIVALS (Read-Only)
// ==========================================
export const FIXED_HOLIDAYS = [
  { md: '01-01', title: "New Year's Day", festivalType: 'Cultural', regions: ['all'], note: 'First day of the Gregorian calendar year.' },
  { md: '01-13', title: 'Lohri', festivalType: 'Cultural', regions: ['north'], note: 'Winter bonfire festival celebrated across Punjab and North India.' },
  { md: '01-14', title: 'Makar Sankranti / Pongal', festivalType: 'Cultural', regions: ['all', 'north', 'south', 'west'], note: "Harvest festival marking the sun's transition into Capricorn (Makara)." },
  { md: '01-26', title: 'Republic Day', festivalType: 'National Holiday', regions: ['all'], note: 'Commemorates the Constitution of India coming into effect in 1950.' },
  { md: '04-14', title: 'Ambedkar Jayanti / Baisakhi', festivalType: 'National Holiday', regions: ['all', 'north'], note: 'Birth anniversary of Dr. B. R. Ambedkar & spring harvest festival.' },
  { md: '08-15', title: 'Independence Day', festivalType: 'National Holiday', regions: ['all'], note: "Celebrates India's independence from British rule in 1947." },
  { md: '10-02', title: 'Gandhi Jayanti', festivalType: 'National Holiday', regions: ['all'], note: 'Honors the birthday of Mahatma Gandhi, Father of the Nation.' },
  { md: '12-25', title: 'Christmas', festivalType: 'National Holiday', regions: ['all'], note: 'Celebrates the birth of Jesus Christ.' },
];

export const EXTRA_REGIONAL_FESTIVALS = [
  { md: '03-30', title: 'Ugadi / Gudi Padwa', festivalType: 'Cultural', regions: ['south', 'west'], note: 'Traditional New Year celebrated in Maharashtra, Karnataka, Andhra Pradesh & Telangana.' },
  { md: '08-29', title: 'Onam', festivalType: 'Cultural', regions: ['south'], note: 'Harvest festival of Kerala celebrating the homecoming of King Mahabali.' },
  { md: '10-18', title: 'Durga Ashtami', festivalType: 'Religious Festival', regions: ['east', 'north'], note: 'Eighth day of Durga Puja celebrated with grand pandals and Pushpanjali.' },
];

export const LUNAR_FESTIVAL_META = [
  { key: 'shivaratri', title: 'Maha Shivaratri', festivalType: 'Religious Festival', regions: ['all', 'north', 'south'], note: 'The Great Night of Shiva, observed with fasting and night-long prayers.' },
  { key: 'holi', title: 'Holi', festivalType: 'Cultural', regions: ['all', 'north', 'west'], note: 'The vibrant Festival of Colors celebrating spring, love, and new beginnings.' },
  { key: 'ramnavami', title: 'Ram Navami', festivalType: 'Religious Festival', regions: ['all', 'north'], note: 'Celebrates the birth of Lord Rama, the seventh avatar of Lord Vishnu.' },
  { key: 'hanuman', title: 'Hanuman Jayanti', festivalType: 'Religious Festival', regions: ['all', 'north', 'west'], note: 'Celebrates the birth of Lord Hanuman.' },
  { key: 'eidfitr', title: 'Eid-ul-Fitr', festivalType: 'Religious Festival', regions: ['all'], note: 'Festival of Breaking the Fast marking the end of Ramadan (date subject to moon sighting).' },
  { key: 'buddha', title: 'Buddha Purnima', festivalType: 'Religious Festival', regions: ['all', 'east'], note: 'Celebrates the birth, enlightenment, and Mahaparinirvana of Gautama Buddha.' },
  { key: 'eidadha', title: 'Eid-ul-Adha', festivalType: 'Religious Festival', regions: ['all'], note: 'Festival of Sacrifice honoring Prophet Ibrahim (date subject to moon sighting).' },
  { key: 'rakhi', title: 'Raksha Bandhan', festivalType: 'Cultural', regions: ['all', 'north', 'west'], note: 'Celebrates the bond between brothers and sisters with the tying of rakhi.' },
  { key: 'janmashtami', title: 'Janmashtami', festivalType: 'Religious Festival', regions: ['all', 'north', 'west'], note: 'Celebrates the birth of Lord Krishna with midnight prayers and Dahi Handi.' },
  { key: 'ganesh', title: 'Ganesh Chaturthi', festivalType: 'Religious Festival', regions: ['west', 'south'], note: 'Ten-day festival honoring Lord Ganesha, the remover of obstacles.' },
  { key: 'navratri', title: 'Navratri / Durga Puja Start', festivalType: 'Religious Festival', regions: ['all', 'north', 'east', 'west'], note: 'Beginning of nine nights dedicated to Goddess Durga.' },
  { key: 'dussehra', title: 'Dussehra / Vijayadashami', festivalType: 'Religious Festival', regions: ['all', 'north', 'east', 'south'], note: 'Marks the victory of Lord Rama over Ravana and Goddess Durga over Mahishasura.' },
  { key: 'karwa', title: 'Karwa Chauth', festivalType: 'Cultural', regions: ['north'], note: 'Day-long fast observed from sunrise to moonrise.' },
  { key: 'dhanteras', title: 'Dhanteras', festivalType: 'Cultural', regions: ['all', 'north', 'west'], note: 'Marks the beginning of Diwali festivities; auspicious for buying gold or utensils.' },
  { key: 'diwali', title: 'Diwali', festivalType: 'Religious Festival', regions: ['all', 'north', 'west', 'east', 'south'], note: 'The Festival of Lights celebrating the victory of light over darkness.' },
  { key: 'govardhan', title: 'Govardhan Puja', festivalType: 'Religious Festival', regions: ['north', 'west'], note: 'Dedicated to Lord Krishna lifting Mount Govardhan.' },
  { key: 'bhaidooj', title: 'Bhai Dooj', festivalType: 'Cultural', regions: ['north', 'west', 'east'], note: 'Celebrates the bond between brothers and sisters with tilak ceremonies.' },
  { key: 'chhath', title: 'Chhath Puja', festivalType: 'Religious Festival', regions: ['east', 'north'], note: 'Ancient festival dedicated to the Sun God (Surya) and Chhathi Maiya.' },
  { key: 'gurunanak', title: 'Guru Nanak Jayanti', festivalType: 'Religious Festival', regions: ['all', 'north'], note: 'Celebrates the birth of Guru Nanak Dev Ji, founder of Sikhism.' },
];

export const LUNAR_FESTIVALS_BY_YEAR: Record<number, string[]> = {
  2020: ['02-21','03-10','04-02','04-08','05-24','05-07','07-31','08-03','08-12','08-22','10-17','10-25','11-04','11-13','11-14','11-15','11-16','11-20','11-30'],
  2021: ['03-11','03-29','04-21','04-27','05-14','05-26','07-21','08-22','08-30','09-10','10-07','10-15','10-24','11-02','11-04','11-05','11-06','11-10','11-19'],
  2022: ['03-01','03-18','04-10','04-16','05-03','05-16','07-10','08-11','08-19','08-31','09-26','10-05','10-13','10-23','10-24','10-25','10-26','10-30','11-08'],
  2023: ['02-18','03-08','03-30','04-06','04-22','05-05','06-29','08-30','09-07','09-19','10-15','10-24','11-01','11-10','11-12','11-13','11-14','11-19','11-27'],
  2024: ['03-08','03-25','04-17','04-23','04-11','05-23','06-17','08-19','08-26','09-07','10-03','10-12','10-20','10-29','10-31','11-02','11-03','11-07','11-15'],
  2025: ['02-26','03-14','04-06','04-12','03-31','05-12','06-07','08-09','08-16','08-27','09-22','10-02','10-10','10-18','10-20','10-22','10-23','10-27','11-05'],
  2026: ['02-15','03-04','03-26','04-02','03-20','05-01','05-27','08-28','09-04','09-14','10-11','10-20','10-29','11-06','11-08','11-09','11-11','11-15','11-24'],
  2027: ['03-06','03-22','04-15','04-20','03-10','05-20','05-17','08-17','08-25','09-04','09-30','10-09','10-18','10-27','10-29','10-30','10-31','11-04','11-14'],
  2028: ['02-23','03-11','04-03','04-09','02-27','05-08','05-05','08-05','08-13','08-23','09-19','09-28','10-07','10-15','10-17','10-18','10-19','10-23','11-02'],
  2029: ['02-12','03-01','03-23','03-29','02-15','04-27','04-24','08-23','09-01','09-11','10-07','10-17','10-25','11-03','11-05','11-06','11-07','11-11','11-21'],
  2030: ['03-02','03-19','04-11','04-18','02-05','05-17','04-14','08-13','08-21','09-01','09-27','10-06','10-15','10-24','10-26','10-27','10-28','11-01','11-10'],
  2031: ['02-20','03-09','04-01','04-07','01-25','05-06','04-03','08-02','08-10','08-21','09-16','09-25','10-04','10-13','10-15','10-16','10-17','10-21','10-30'],
  2032: ['03-10','03-27','04-19','04-25','01-14','05-24','03-22','08-20','08-28','09-08','10-04','10-13','10-22','10-31','11-02','11-03','11-04','11-08','11-17'],
  2033: ['02-27','03-16','04-08','04-14','01-03','05-14','03-12','08-10','08-17','08-28','09-24','10-03','10-11','10-20','10-22','10-23','10-24','10-28','11-06'],
  2034: ['02-17','03-05','03-29','04-04','12-23','05-03','03-01','08-28','09-05','09-16','10-12','10-21','10-30','11-08','11-10','11-11','11-12','11-16','11-25'],
  2035: ['03-07','03-24','04-16','04-22','12-12','05-22','02-18','08-18','08-26','09-06','10-02','10-11','10-20','10-28','10-30','10-31','11-01','11-05','11-15'],
  2036: ['02-25','03-12','04-05','04-11','12-01','05-10','02-08','08-06','08-14','08-25','09-20','09-29','10-08','10-17','10-19','10-20','10-21','10-25','11-03'],
  2037: ['02-13','03-02','03-25','03-31','11-19','04-30','01-27','08-25','09-02','09-13','10-09','10-18','10-27','11-05','11-07','11-08','11-09','11-13','11-22'],
  2038: ['03-04','03-21','04-13','04-19','11-09','05-18','01-17','08-14','08-22','09-02','09-28','10-08','10-16','10-25','10-27','10-28','10-29','11-02','11-11'],
  2039: ['02-22','03-10','04-02','04-08','10-29','05-08','01-06','08-04','08-12','08-23','09-18','09-27','10-06','10-15','10-17','10-18','10-19','10-23','11-01'],
  2040: ['03-11','03-28','04-20','04-26','10-18','05-26','12-25','08-22','08-30','09-10','10-06','10-15','10-24','11-02','11-04','11-05','11-06','11-10','11-19'],
  2041: ['03-01','03-18','04-09','04-16','10-07','05-15','12-14','08-11','08-19','08-30','09-25','10-04','10-13','10-22','10-24','10-25','10-26','10-30','11-08'],
  2042: ['02-18','03-07','03-30','04-05','09-26','05-05','12-03','08-30','09-07','09-18','10-14','10-23','11-01','11-10','11-12','11-13','11-14','11-18','11-27'],
  2043: ['03-09','03-26','04-18','04-24','09-15','05-23','11-22','08-19','08-27','09-07','10-03','10-12','10-21','10-30','11-01','11-02','11-03','11-07','11-16'],
  2044: ['02-26','03-14','04-06','04-12','09-04','05-12','11-11','08-08','08-16','08-27','09-22','10-01','10-10','10-19','10-21','10-22','10-23','10-27','11-05'],
  2045: ['02-15','03-03','03-27','04-02','08-24','05-01','10-31','08-27','09-04','09-15','10-11','10-20','10-29','11-07','11-09','11-10','11-11','11-15','11-24'],
  2046: ['03-06','03-22','04-15','04-21','08-13','05-20','10-20','08-16','08-24','09-04','09-30','10-09','10-18','10-27','10-29','10-30','10-31','11-04','11-13'],
  2047: ['02-23','03-12','04-04','04-10','08-03','05-10','10-10','08-05','08-13','08-24','09-19','09-28','10-07','10-16','10-18','10-19','10-20','10-24','11-02'],
  2048: ['03-12','03-29','04-21','04-27','07-22','05-27','09-28','08-23','08-31','09-11','10-07','10-16','10-25','11-03','11-05','11-06','11-07','11-11','11-20'],
  2049: ['03-02','03-19','04-11','04-17','07-12','05-17','09-18','08-13','08-21','09-01','09-27','10-06','10-15','10-23','10-25','10-26','10-27','10-31','11-09'],
  2050: ['02-19','03-08','03-31','04-06','07-01','05-06','09-07','08-02','08-10','08-21','09-16','09-25','10-04','10-13','10-15','10-16','10-17','10-21','10-30'],
};

export function buildAllFestivals2020To2050() {
  const list: any[] = [];
  for (let year = 2020; year <= 2050; year++) {
    FIXED_HOLIDAYS.forEach((f, idx) => {
      list.push({
        id: `ind-fix-${year}-${idx}`,
        title: f.title,
        date: `${year}-${f.md}`,
        startTime: '00:00',
        endTime: '23:59',
        category: 'festival',
        festivalType: f.festivalType,
        regions: f.regions || ['all'],
        note: f.note,
        readOnly: true,
      });
    });

    const dates = LUNAR_FESTIVALS_BY_YEAR[year] || [];
    dates.forEach((md, idx) => {
      const meta = LUNAR_FESTIVAL_META[idx];
      if (!meta || !md) return;
      list.push({
        id: `ind-lun-${year}-${meta.key}`,
        title: meta.title,
        date: `${year}-${md}`,
        startTime: '00:00',
        endTime: '23:59',
        category: 'festival',
        festivalType: meta.festivalType,
        regions: meta.regions || ['all'],
        note: meta.note,
        readOnly: true,
      });
    });

    EXTRA_REGIONAL_FESTIVALS.forEach((f, idx) => {
      list.push({
        id: `ind-reg-${year}-${idx}`,
        title: f.title,
        date: `${year}-${f.md}`,
        startTime: '00:00',
        endTime: '23:59',
        category: 'festival',
        festivalType: f.festivalType,
        regions: f.regions || ['all'],
        note: f.note,
        readOnly: true,
      });
    });
  }
  return list;
}

export const INDIAN_FESTIVALS = buildAllFestivals2020To2050();

export function detectLongWeekends(festivalsList: any[]) {
  const map: Record<string, string> = {};
  festivalsList.forEach((f) => {
    if (f.category !== 'festival') return;
    if (
      f.festivalType !== 'National Holiday' &&
      f.title !== 'Diwali' &&
      f.title !== 'Holi' &&
      f.title !== 'Dussehra / Vijayadashami'
    ) {
      return;
    }
    const d = parseDateKey(f.date);
    const dow = d.getDay();

    const markDay = (offset: number, label: string) => {
      const target = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset);
      const key = dateObjToKey(target);
      if (!map[key]) {
        map[key] = label;
      }
    };

    if (dow === 5) {
      markDay(0, `3-day Long Weekend (${f.title})`);
      markDay(1, `3-day Long Weekend (${f.title})`);
      markDay(2, `3-day Long Weekend (${f.title})`);
    } else if (dow === 1) {
      markDay(-2, `3-day Long Weekend (${f.title})`);
      markDay(-1, `3-day Long Weekend (${f.title})`);
      markDay(0, `3-day Long Weekend (${f.title})`);
    } else if (dow === 4) {
      markDay(0, `4-day Long Weekend (${f.title})`);
      markDay(1, `4-day Long Weekend bridge (${f.title})`);
      markDay(2, `4-day Long Weekend (${f.title})`);
      markDay(3, `4-day Long Weekend (${f.title})`);
    } else if (dow === 2) {
      markDay(-3, `4-day Long Weekend (${f.title})`);
      markDay(-2, `4-day Long Weekend (${f.title})`);
      markDay(-1, `4-day Long Weekend bridge (${f.title})`);
      markDay(0, `4-day Long Weekend (${f.title})`);
    }
  });
  return map;
}

export const LONG_WEEKEND_MAP = detectLongWeekends(INDIAN_FESTIVALS);

export const DEFAULT_CUSTOM_EVENTS = [
  {
    id: 'evt-1',
    title: 'Design Standup',
    date: getOffsetDateKey(0),
    startTime: '09:30',
    endTime: '10:00',
    category: 'work',
    note: 'Sync with product & engineering on mobile prototype polish.',
    readOnly: false,
  },
  {
    id: 'evt-2',
    title: 'Evening Run',
    date: getOffsetDateKey(0),
    startTime: '18:00',
    endTime: '18:45',
    category: 'health',
    note: '5K easy pace loop at the park.',
    readOnly: false,
  },
  {
    id: 'evt-3',
    title: 'Weekly Planning',
    date: getOffsetDateKey(1),
    startTime: '10:00',
    endTime: '11:00',
    category: 'personal',
    note: 'Set goals and priorities for the upcoming week.',
    readOnly: false,
  },
  {
    id: 'evt-4',
    title: 'Coffee Catch-up',
    date: getOffsetDateKey(3),
    startTime: '16:00',
    endTime: '17:00',
    category: 'social',
    note: 'Meet Arjun to discuss the side project.',
    readOnly: false,
  },
];

export const CUSTOM_EVENTS_STORAGE_KEY = 'mobile_calendar_custom_events_v1';

// ==========================================
// DETERMINISTIC DAILY PANCHANG ENGINE (Hindi)
// ==========================================
export const TITHI_NAMES = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
];

export const VAAR_NAMES = [
  'रविवार', 'सोमवार', 'मंगलवार',
  'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार',
];

export const NAKSHATRA_NAMES = [
  'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा',
  'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वाफाल्गुनी', 'उत्तराफाल्गुनी',
  'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
  'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा',
  'शतभिषा', 'पूर्वाभाद्रपद', 'उत्तराभाद्रपद', 'रेवती',
];

export const YOGA_NAMES = [
  'विष्कुम्भ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगण्ड',
  'सुकर्मा', 'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव',
  'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान',
  'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल',
  'ब्रह्म', 'इन्द्र', 'वैधृति',
];

export const KARANA_REPEATING = ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि (भद्रा)'];

export const MAAS_NAMES = [
  'चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़',
  'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक',
  'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन',
];

export const RAHU_KAAL_SLOTS = [
  'सायं 4:30 – 6:00',
  'प्रातः 7:30 – 9:00',
  'दोपहर 3:00 – 4:30',
  'दोपहर 12:00 – 1:30',
  'दोपहर 1:30 – 3:00',
  'प्रातः 10:30 – 12:00',
  'प्रातः 9:00 – 10:30',
];

export const CHOGHADIYA_META: Record<string, any> = {
  उद्वेग: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)', rowBg: 'rgba(255,241,242,0.5)', darkRowBg: 'rgba(244,63,94,0.1)' },
  चर: { quality: 'सामान्य', badgeBg: '#e0f2fe', badgeText: '#0369a1', badgeBorder: '#bae6fd', darkBadgeBg: 'rgba(14,165,233,0.2)', darkBadgeText: '#7dd3fc', darkBadgeBorder: 'rgba(14,165,233,0.3)', rowBg: 'rgba(240,249,255,0.5)', darkRowBg: 'rgba(14,165,233,0.1)' },
  लाभ: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)', rowBg: 'rgba(236,253,245,0.5)', darkRowBg: 'rgba(16,185,129,0.1)' },
  अमृत: { quality: 'सर्वोत्तम', badgeBg: '#d1fae5', badgeText: '#065f46', badgeBorder: '#6ee7b7', darkBadgeBg: 'rgba(16,185,129,0.25)', darkBadgeText: '#a7f3d0', darkBadgeBorder: 'rgba(16,185,129,0.4)', rowBg: 'rgba(236,253,245,0.7)', darkRowBg: 'rgba(16,185,129,0.15)' },
  काल: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)', rowBg: 'rgba(255,241,242,0.5)', darkRowBg: 'rgba(244,63,94,0.1)' },
  शुभ: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)', rowBg: 'rgba(236,253,245,0.5)', darkRowBg: 'rgba(16,185,129,0.1)' },
  रोग: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)', rowBg: 'rgba(255,241,242,0.5)', darkRowBg: 'rgba(244,63,94,0.1)' },
};

export const DAY_CHOGHADIYA_SEQ = [
  ['उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग'],
  ['अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत'],
  ['रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग'],
  ['लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ'],
  ['शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ'],
  ['चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर'],
  ['काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल'],
];

export const NIGHT_CHOGHADIYA_SEQ = [
  ['शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ'],
  ['चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर'],
  ['काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल'],
  ['उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग'],
  ['अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत'],
  ['रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग'],
  ['लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ'],
];

export const HORA_ORDER = ['सूर्य', 'शुक्र', 'बुध', 'चंद्र', 'शनि', 'गुरु', 'मंगल'];
export const HORA_START_INDEX_BY_DOW = [0, 3, 6, 2, 5, 1, 4];
export const HORA_META: Record<string, any> = {
  सूर्य: { quality: 'मध्यम', badgeBg: '#fef3c7', badgeText: '#92400e', badgeBorder: '#fde68a', darkBadgeBg: 'rgba(245,158,11,0.2)', darkBadgeText: '#fcd34d', darkBadgeBorder: 'rgba(245,158,11,0.3)' },
  शुक्र: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)' },
  बुध: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)' },
  चंद्र: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)' },
  शनि: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)' },
  गुरु: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#065f46', badgeBorder: '#6ee7b7', darkBadgeBg: 'rgba(16,185,129,0.25)', darkBadgeText: '#a7f3d0', darkBadgeBorder: 'rgba(16,185,129,0.4)' },
  मंगल: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)' },
};

export const SYNODIC_MONTH = 29.53058867;
export const SIDEREAL_MONTH = 27.321661;
export const REF_NEW_MOON_JD = 2451550.09765;

export function toJulianDay(year: number, month1to12: number, day: number, hourUtc: number) {
  let y = year;
  let m = month1to12;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + (hourUtc || 0.5) / 24 + B - 1524.5;
}

export function getMoonEmoji(tithiNum: number) {
  if (tithiNum === 30) return '🌑';
  if (tithiNum >= 1 && tithiNum <= 5) return '🌒';
  if (tithiNum >= 6 && tithiNum <= 9) return '🌓';
  if (tithiNum >= 10 && tithiNum <= 14) return '🌔';
  if (tithiNum === 15) return '🌕';
  if (tithiNum >= 16 && tithiNum <= 20) return '🌖';
  if (tithiNum >= 21 && tithiNum <= 24) return '🌗';
  return '🌘';
}

export function buildChoghadiyaPeriods(startMins: number, totalDurationMins: number, names: string[]) {
  const slotLen = totalDurationMins / 8;
  return names.map((name, i) => {
    const s = startMins + i * slotLen;
    const e = s + slotLen;
    const meta = CHOGHADIYA_META[name] || CHOGHADIYA_META.चर;
    return {
      id: `ch-${i}`,
      name,
      range: `${formatMinutesTo12h(s)} – ${formatMinutesTo12h(e)}`,
      ...meta,
    };
  });
}

export function buildHoraPeriods(sunriseMins: number, dayDurationMins: number, dow: number) {
  const slotLen = dayDurationMins / 12;
  const startIdx = HORA_START_INDEX_BY_DOW[dow] || 0;
  return Array.from({ length: 12 }, (_, i) => {
    const planet = HORA_ORDER[positiveMod(startIdx + i, 7)];
    const meta = HORA_META[planet] || HORA_META.सूर्य;
    const s = sunriseMins + i * slotLen;
    const e = s + slotLen;
    return {
      id: `hora-${i}`,
      planet,
      range: `${formatMinutesTo12h(s)} – ${formatMinutesTo12h(e)}`,
      ...meta,
    };
  });
}

export function getPanchangForDate(dateKey: string) {
  const d = parseDateKey(dateKey);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const dow = positiveMod(d.getDay(), 7);

  const jd = toJulianDay(year, month, day, 0.5);
  const daysSinceRef = jd - REF_NEW_MOON_JD;

  const lunarAge = positiveMod(daysSinceRef, SYNODIC_MONTH);
  const cycleFraction = lunarAge / SYNODIC_MONTH;

  const tithiIndex = Math.floor(cycleFraction * 30);
  const tithiNum = tithiIndex + 1;
  const isShukla = tithiNum <= 15;
  const paksha = isShukla ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
  const tithiInPaksha = isShukla ? tithiNum : tithiNum - 15;
  const tithiName =
    tithiNum === 30
      ? 'अमावस्या'
      : tithiNum === 15
      ? 'पूर्णिमा'
      : TITHI_NAMES[positiveMod(tithiInPaksha - 1, 15)] || 'प्रतिपदा';

  const illumination = Math.round(((1 - Math.cos(2 * Math.PI * cycleFraction)) / 2) * 100);

  const siderealFraction = positiveMod(daysSinceRef, SIDEREAL_MONTH) / SIDEREAL_MONTH;
  const nakshatraIndex = positiveMod(Math.floor(siderealFraction * 27), 27);
  const nakshatra = NAKSHATRA_NAMES[nakshatraIndex] || 'अश्विनी';

  const solarDayFraction = positiveMod((month - 1) * 30.437 + day - 104, 365.2422) / 365.2422;
  const yogaIndex = positiveMod(Math.floor(positiveMod(solarDayFraction + siderealFraction, 1) * 27), 27);
  const yoga = YOGA_NAMES[yogaIndex] || 'सिद्धि';

  const karanaHalf = Math.floor(cycleFraction * 60);
  let karana = 'बव';
  if (karanaHalf === 0) karana = 'किंस्तुघ्न';
  else if (karanaHalf === 57) karana = 'शकुनि';
  else if (karanaHalf === 58) karana = 'चतुष्पाद';
  else if (karanaHalf === 59) karana = 'नाग';
  else karana = KARANA_REPEATING[positiveMod(karanaHalf - 1, 7)] || 'बव';

  const maasIndex = positiveMod(Math.floor(positiveMod(solarDayFraction, 1) * 12), 12);
  const maas = MAAS_NAMES[maasIndex] || 'चैत्र';

  const startOfYear = new Date(year, 0, 1);
  const dayOfYear = Math.floor((d.getTime() - startOfYear.getTime()) / 86400000) + 1;
  const season = Math.cos(((dayOfYear - 172) / 365) * 2 * Math.PI);
  const sunriseMins = 372 - 52 * season;
  const sunsetMins = 1092 + 52 * season;
  const dayDuration = sunsetMins - sunriseMins;
  const nightDuration = 1440 - dayDuration;

  const dayChoghadiya = buildChoghadiyaPeriods(sunriseMins, dayDuration, DAY_CHOGHADIYA_SEQ[dow]);
  const nightChoghadiya = buildChoghadiyaPeriods(sunsetMins, nightDuration, NIGHT_CHOGHADIYA_SEQ[dow]);
  const horaList = buildHoraPeriods(sunriseMins, dayDuration, dow);

  const vrats: { id: string; label: string; desc: string }[] = [];
  if (tithiNum === 11 || tithiNum === 26) {
    vrats.push({ id: 'ekadashi', label: 'एकादशी व्रत', desc: 'भगवान विष्णु को समर्पित पावन उपवास एवं पूजन दिवस।' });
  }
  if (tithiNum === 15) {
    vrats.push({ id: 'purnima', label: 'पूर्णिमा', desc: 'सत्यनारायण पूजा, स्नान और दान के लिए अत्यंत शुभ दिवस।' });
  }
  if (tithiNum === 30) {
    vrats.push({ id: 'amavasya', label: 'अमावस्या', desc: 'पितृ तर्पण, स्नान और दान के लिए विशेष दिवस।' });
  }
  if (tithiNum === 13 || tithiNum === 28) {
    vrats.push({ id: 'pradosh', label: 'प्रदोष व्रत', desc: 'भगवान शिव को समर्पित संध्याकालीन त्रयोदशी व्रत।' });
  }
  if (tithiNum === 19) {
    vrats.push({ id: 'sankashti', label: 'संकष्टी चतुर्थी', desc: 'भगवान गणेश की आराधना के लिए कृष्ण पक्ष चतुर्थी व्रत।' });
  }

  return {
    dateKey,
    tithiNum,
    tithiName,
    paksha,
    isShukla,
    illumination,
    moonEmoji: getMoonEmoji(tithiNum),
    vaar: VAAR_NAMES[dow] || 'रविवार',
    nakshatra,
    yoga,
    karana,
    maas,
    rahuKaal: RAHU_KAAL_SLOTS[dow] || 'दोपहर 12:00 – 1:30',
    abhijitMuhurat: 'दोपहर 11:45 – 12:35',
    sunrise: formatMinutesTo12h(sunriseMins),
    sunset: formatMinutesTo12h(sunsetMins),
    dayChoghadiya,
    nightChoghadiya,
    horaList,
    vrats,
    isPurnima: tithiNum === 15,
    isAmavasya: tithiNum === 30,
    isEkadashi: tithiNum === 11 || tithiNum === 26,
  };
}

// ==========================================
// MAIN CALENDAR COMPONENT
// ==========================================
