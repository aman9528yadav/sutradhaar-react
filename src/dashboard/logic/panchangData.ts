const now = new Date();
export const TODAY_ISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export type EventCategory = 'Work' | 'Personal' | 'Festival' | 'Reminder';

export interface CalendarEvent {
  id: string;
  title: string;
  time: string;
  category: EventCategory;
}

export interface FestivalInfo {
  name: string;
  badge: string;
  note: string;
}

export interface PanchangInfo {
  tithi: string;
  nakshatra: string;
  paksha: string;
  sunrise: string;
  sunset: string;
  rahuKaal: string;
  muhurat: string;
}

export interface TimelineDay {
  iso: string;
  label: string;
  num: number;
  month: string;
  year: number;
  isToday: boolean;
  full: string;
  panchang: PanchangInfo;
  festival: FestivalInfo | null;
  events: CalendarEvent[];
}

const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const FULL_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu',
  'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta',
  'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha',
  'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada',
  'Uttara Bhadrapada', 'Revati',
];

const TITHI_CYCLE = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami',
  'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami',
  'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
];

const RAHU_BY_DOW = [
  '04:03 PM – 05:22 PM',
  '08:12 AM – 09:31 AM',
  '02:44 PM – 04:03 PM',
  '12:08 PM – 01:26 PM',
  '01:26 PM – 02:44 PM',
  '10:50 AM – 12:09 PM',
  '09:32 AM – 10:51 AM',
];

const SPECIAL_FESTIVALS: Record<string, FestivalInfo> = {
  '2026-11-24': { name: 'Kartik Purnima & Dev Deepawali', badge: 'Major Festival', note: 'Sacred Ganga Snan & evening Deepdaan lighting.' },
  '2026-11-27': { name: 'Sankashti Chaturthi', badge: 'Ganesh Vrat', note: 'Moonrise Puja at 08:42 PM.' },
  '2026-12-03': { name: 'Guru Pushya Yog', badge: 'Auspicious Day', note: 'Favorable day for new investments, gold & ledger openings.' },
  '2026-12-04': { name: 'Utpanna Ekadashi', badge: 'Vrat & Festival', note: 'Sacred Vishnu fasting day • Parana tomorrow morning.' },
  '2026-12-06': { name: 'Ravi Pradosh Vrat', badge: 'Shiva Puja', note: 'Pradosh Kaal worship window: 05:24 PM – 08:06 PM.' },
  '2026-12-08': { name: 'Margashirsha Amavasya', badge: 'Pitru & Daan', note: 'Auspicious morning bath, charity & peace prayers.' },
  '2026-12-14': { name: 'Vivah Panchami', badge: 'Auspicious Festival', note: 'Celebration of Shri Ram & Mata Sita Vivah Utsav.' },
  '2026-12-20': { name: 'Mokshada Ekadashi & Gita Jayanti', badge: 'Sacred Vrat', note: 'Bhagavad Gita recitation & Ekadashi fasting.' },
  '2026-12-24': { name: 'Margashirsha Purnima & Dattatreya Jayanti', badge: 'Purnima Vrat', note: 'Full moon Satyanarayan Katha & evening Arghya.' },
  '2026-12-25': { name: 'Christmas Day', badge: 'Holiday', note: 'Public holiday • Festive family & community day.' },
  '2027-01-01': { name: 'New Year 2027', badge: 'New Year', note: 'Fresh annual budget goals, resolutions & calendar reset.' },
  '2027-01-03': { name: 'Saphala Ekadashi', badge: 'Vrat & Festival', note: 'First Ekadashi of 2027 • Auspicious for new beginnings.' },
  '2027-01-14': { name: 'Makar Sankranti & Uttarayan', badge: 'Harvest Festival', note: 'Sun enters Capricorn • Til-Gud Daan & Kite festival.' },
};

const PRESET_EVENTS: Record<string, CalendarEvent[]> = {
  '2026-11-24': [{ id: 'ev-1124', title: 'Dev Deepawali Evening Diya Lighting', time: '06:30 PM', category: 'Festival' }],
  '2026-11-30': [{ id: 'ev-1130', title: 'November Expense & GST Closing', time: '05:30 PM', category: 'Work' }],
  '2026-12-02': [{ id: 'e21', title: 'Monthly Budget Reconciliation', time: '05:00 PM', category: 'Work' }],
  '2026-12-03': [
    { id: 'e31', title: 'Supplier Udhaar Settlement', time: '03:15 PM', category: 'Work' },
    { id: 'e32', title: 'Guru Pushya Gold Muhurat', time: '12:00 PM', category: 'Festival' },
  ],
  '2026-12-04': [
    { id: 'e41', title: 'Client GST & Khata Review', time: '11:30 AM', category: 'Work' },
    { id: 'e42', title: 'Utpanna Ekadashi Puja & Vrat', time: '06:30 PM', category: 'Festival' },
    { id: 'e43', title: 'Renew ThinkPad Warranty Reminder', time: '08:00 PM', category: 'Reminder' },
  ],
  '2026-12-05': [
    { id: 'e51', title: 'Mandi Rate Check & Grocery Run', time: '10:00 AM', category: 'Personal' },
    { id: 'e52', title: 'ThinkPad Warranty Expiry Alert', time: '04:00 PM', category: 'Reminder' },
  ],
  '2026-12-06': [
    { id: 'e61', title: 'Pradosh Kaal Shiva Abhishek', time: '05:45 PM', category: 'Festival' },
    { id: 'e62', title: 'Family Dinner', time: '08:00 PM', category: 'Personal' },
  ],
  '2026-12-10': [{ id: 'ev-1210', title: 'Lenovo ThinkPad Warranty Final Day', time: '11:00 AM', category: 'Reminder' }],
  '2026-12-14': [{ id: 'ev-1214', title: 'Vivah Panchami Temple Visit', time: '06:00 PM', category: 'Festival' }],
  '2026-12-20': [{ id: 'ev-1220', title: 'Gita Jayanti Parayan', time: '09:30 AM', category: 'Festival' }],
  '2027-01-01': [{ id: 'ev-0101', title: '2027 Financial & Habit Goal Setup', time: '10:00 AM', category: 'Personal' }],
  '2027-01-14': [{ id: 'ev-0114', title: 'Makar Sankranti Khichdi & Daan', time: '09:00 AM', category: 'Festival' }],
};

export const generateTimelineDays = (): TimelineDay[] => {
  const start = new Date(2026, 10, 20);
  const end = new Date(2027, 0, 15);
  const days: TimelineDay[] = [];
  let idx = 0;

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const y = d.getFullYear();
    const m = d.getMonth();
    const dateNum = d.getDate();
    const dow = d.getDay();
    const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(dateNum).padStart(2, '0')}`;
    const isToday = iso === TODAY_ISO;

    const cyclePos = (((idx - 14 + 10) % 30) + 30) % 30;
    const isShukla = cyclePos >= 15;
    const paksha = isShukla ? 'Shukla Paksha' : 'Krishna Paksha';
    const masa =
      m === 10 && dateNum <= 24 ? 'Kartika' : m === 11 && dateNum >= 25 ? 'Pausha' : m === 0 ? 'Pausha' : 'Margashirsha';
    const tithiName = TITHI_CYCLE[cyclePos];
    const nakIndex = (((idx - 14 + 13) % 27) + 27) % 27;

    const sunriseMin = Math.min(59, 44 + Math.floor(idx * 0.45));
    const sunsetMin = Math.max(21, 28 - Math.floor(Math.min(idx, 25) * 0.25));

    days.push({
      iso,
      label: isToday ? 'TODAY' : DAY_NAMES[dow],
      num: dateNum,
      month: MONTH_SHORT[m],
      year: y,
      isToday,
      full: `${FULL_DAY_NAMES[dow]}, ${dateNum} ${MONTH_SHORT[m]} ${y}`,
      panchang: {
        tithi: `${masa} ${isShukla ? 'Shukla' : 'Krishna'} ${tithiName}`,
        nakshatra: NAKSHATRAS[nakIndex],
        paksha,
        sunrise: `06:${String(sunriseMin).padStart(2, '0')} AM`,
        sunset: `05:${String(sunsetMin).padStart(2, '0')} PM`,
        rahuKaal: RAHU_BY_DOW[dow],
        muhurat: '11:48 AM – 12:30 PM',
      },
      festival: SPECIAL_FESTIVALS[iso] || null,
      events: PRESET_EVENTS[iso] || [],
    });
    idx += 1;
  }

  return days;
};
