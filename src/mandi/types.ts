export interface MandiRecord {
  id: string;
  state: string;
  district: string;
  mandiNo: string;
  market: string;
  commodity: string;
  variety: string;
  category: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalQtl: number;
  weeklyTrend: { day: string; price: number }[];
  arrivalDate: string;
  arrivalIsoDate: string;
  changePct: string;
  trend: 'up' | 'down';
  source: string;
}

export interface LocalBuyer {
  id: string;
  name: string;
  phone: string;
  cropFocus: string;
  district: string;
  subMandi: string;
}
