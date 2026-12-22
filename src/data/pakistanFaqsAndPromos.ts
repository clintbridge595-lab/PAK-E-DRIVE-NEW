export type FaqCategory = 'All' | 'Rental Terms' | 'Fuel Policies' | 'Toll Taxes' | 'Payments & Safety';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'All'>;
  question: string;
  answer: string;
  highlightBadge?: string;
}

export const PAKISTAN_FAQS: FaqItem[] = [
  // Rental Terms
  {
    id: 'faq_10hr_duty',
    category: 'Rental Terms',
    highlightBadge: 'City Standard',
    question: 'What is included in a standard 10-hour local city booking?',
    answer:
      'Local city bookings include the selected vehicle and a verified commercial chauffeur for up to 10 consecutive hours within city limits (Karachi, Lahore, Islamabad/Rawalpindi, Multan, Faisalabad, or Peshawar). Overtime beyond 10 hours is billed hourly based on vehicle class: Rs. 400–600/hr for Hatchbacks & Sedans, Rs. 1,000–1,500/hr for SUVs/Prado/Fortuner, and custom hourly standby rates for Bullet Proof B6+ vehicles.'
  },
  {
    id: 'faq_chauffeur_only',
    category: 'Rental Terms',
    question: 'Are vehicles provided with a chauffeur or self-drive?',
    answer:
      'Every vehicle on PAK E DRIVE comes with a company-verified commercial chauffeur holding an active LTV/HTV driving license. Chauffeur-driven service eliminates security deposit risk for vehicle bodywork, ensures local route & motorway compliance, and keeps passenger coverage active nationwide.'
  },
  {
    id: 'faq_intercity_nightstay',
    category: 'Rental Terms',
    question: 'How do intercity multi-day trips and chauffeur night-stay allowances work?',
    answer:
      'For multi-day outstation trips (e.g., Lahore to Murree/Nathia Gali or Karachi to Islamabad), clients either arrange clean accommodation & meals for the chauffeur or add a standard chauffeur night-stay & meal allowance of Rs. 2,500 per night to the booking settlement.'
  },
  {
    id: 'faq_wapsi_cars',
    category: 'Rental Terms',
    highlightBadge: 'Save up to 40%',
    question: 'What are "Wapsi Cars" and how are one-way return rates discounted?',
    answer:
      'Wapsi Cars are verified PAK E DRIVE vehicles returning empty to their home city after completing an intercity drop-off (for example, Karachi ➔ Hyderabad, Lahore ➔ Islamabad, or Multan ➔ Lahore). Because the car is already making the return journey, passengers receive heavily discounted one-way fares without paying round-trip return charges.'
  },
  {
    id: 'faq_cnic_cancel',
    category: 'Rental Terms',
    question: 'What CNIC rules and cancellation terms apply?',
    answer:
      'A valid 13-digit Pakistani CNIC / NIC number is required from the passenger before booking any ride, and verified by the chauffeur at pickup. Free cancellation or rescheduling is allowed up to 4 hours prior to pickup; cancellations within 4 hours of pickup after chauffeur dispatch incur a 20% dispatch fee.'
  },

  // Fuel Policies
  {
    id: 'faq_fuel_local_vs_drop',
    category: 'Fuel Policies',
    highlightBadge: 'Transparent Fuel',
    question: 'Who pays for Petrol or Diesel — the passenger or PAK E DRIVE?',
    answer:
      'It depends on the package type: (1) On Local City (10 Hours) and Multi-Day Rental bookings, the quoted rate covers the vehicle and chauffeur while fuel (Petrol / Diesel) is paid by the client based on actual trip consumption. (2) On fixed Motorway Intercity "Only Drop" routes marked "with toll & fuel" (such as Karachi ➔ Hyderabad Rs. 7,500 or Karachi ➔ Lahore Rs. 50,000), fuel and standard motorway tolls are already included in the package fare.'
  },
  {
    id: 'faq_fuel_tank_to_tank',
    category: 'Fuel Policies',
    question: 'How is fuel calculated fairly at pickup and drop-off?',
    answer:
      'PAK E DRIVE follows a strict Tank-to-Tank / Odometer Log policy. At pickup, the chauffeur shows you the starting fuel gauge and odometer reading. For local & custom trips, you may either refuel back to the starting mark at a PSO / Shell / Total Parco station or settle the consumed liters using the vehicle’s agreed per-km average.'
  },
  {
    id: 'faq_fuel_grade',
    category: 'Fuel Policies',
    question: 'What fuel type is required for Turbo, Hybrid, and Bullet Proof B6+ SUVs?',
    answer:
      'Standard sedans (Corolla GLi/Altis, Yaris, City, Alto) run on regular RON 92 Petrol. High-compression and armored vehicles (Civic 1.5 RS Turbo, Changan Oshan X7, Toyota Fortuner/Prado, and Armored Land Cruiser B6+) require Hi-Octane (RON 95+) or Euro-5 Diesel as specified in the vehicle details to prevent knocking.'
  },

  // Toll Taxes
  {
    id: 'faq_toll_responsibility',
    category: 'Toll Taxes',
    highlightBadge: 'NHA & M-Tag',
    question: 'Who pays Motorway M-Tag, Highway Tolls, Tunnel Taxes, and Parking?',
    answer:
      'For hourly, daily, and custom round-trip rentals, all NHA Motorway tolls (M-1, M-2, M-3, M-4, M-5, M-9), Expressways (Swat Expressway, Lyari Expressway, Islamabad Expressway), bridge/tunnel charges (Kohat & Lowari Tunnels), and airport/mall parking slips are paid by the passenger at actual receipt. For Intercity "Only Drop" routes labeled "with toll & fuel", one-way motorway tolls are included.'
  },
  {
    id: 'faq_toll_estimates',
    category: 'Toll Taxes',
    question: 'What are the estimated Motorway toll taxes across major Pakistani corridors?',
    answer:
      'Typical one-way car/jeep M-Tag motorway tolls under NHA slabs are: Karachi–Hyderabad (M-9): ~Rs. 450 • Lahore–Islamabad (M-2): ~Rs. 1,100 • Islamabad–Peshawar (M-1): ~Rs. 650 • Lahore–Faisalabad (M-3): ~Rs. 600 • Karachi–Multan (M-5): ~Rs. 3,200 • Karachi–Lahore (M-5/M-4): ~Rs. 4,200 • Karachi–Islamabad (M-5/M-4/M-2): ~Rs. 5,100. Exact amounts follow current NHA/FWO toll plaza tariffs and vehicle class.'
  },
  {
    id: 'faq_mtag_active',
    category: 'Toll Taxes',
    question: 'Do PAK E DRIVE intercity cars have active M-Tag stickers?',
    answer:
      'Yes. All intercity highway cars carry active NHA M-Tag balance so you pass smoothly through dedicated M-Tag lanes without cash delays at Sohrab Goth, Ravi, Babu Sabu, Faizpur, Kallar Kahar, and Peshawar toll plazas. M-Tag SMS/app deductions are shared directly with you for transparent settlement.'
  },

  // Payments & Safety
  {
    id: 'faq_escrow_payments',
    category: 'Payments & Safety',
    question: 'How do JazzCash, EasyPaisa, 1Link, and seasonal holiday promo codes work?',
    answer:
      'You can reserve with a 25% advance via JazzCash, EasyPaisa, PayFast Card, or 1Link IBFT—held safely in escrow—or pay via Cash/Escrow upon dispatch. During Pakistani holidays (Eid-ul-Fitr, Eid-ul-Adha, 14th August, Ramzan, Winter escapes), enter an active promo code in the booking checkout to receive an instant discount on your base rental fare.'
  },
  {
    id: 'faq_bulletproof_protocol',
    category: 'Payments & Safety',
    question: 'What is included with Bullet Proof B6+ armored rentals?',
    answer:
      'B6+ armored vehicles (Toyota Land Cruiser B6+, Hilux Revo B6+, Fortuner B6+, Mercedes/BMW Armored) come with certified ballistic glass, armored battery & fuel-tank shielding, run-flat tires, and an experienced security-trained chauffeur. Armed escort guards can be arranged separately upon request with valid security clearance.'
  }
];

export interface PromoCodeDefinition {
  code: string;
  title: string;
  badgeText: string;
  festivalTag: string;
  description: string;
  validUntil: string;
  accent: 'emerald' | 'indigo' | 'amber' | 'rose' | 'sky' | 'teal';
  discountType: 'percent' | 'flat';
  discountValue: number;
  maxDiscount?: number;
  minSubtotal?: number;
}

export const PAKISTAN_PROMO_CODES: PromoCodeDefinition[] = [
  {
    code: 'EID20',
    title: 'Eid-ul-Fitr & Eid-ul-Adha Special',
    badgeText: '20% OFF',
    festivalTag: 'Eid Mubarak',
    description: 'Celebrate Eid family visits & city tours with 20% off base fare (up to Rs. 8,000 savings).',
    validUntil: 'Valid all Eid holidays',
    accent: 'emerald',
    discountType: 'percent',
    discountValue: 20,
    maxDiscount: 8000
  },
  {
    code: 'PAKDAY14',
    title: '14th August Independence Day Offer',
    badgeText: '14% OFF',
    festivalTag: 'Azadi Offer',
    description: 'Save 14% across Karachi, Lahore, Islamabad & intercity motorway routes (max Rs. 5,000).',
    validUntil: 'August & national holidays',
    accent: 'teal',
    discountType: 'percent',
    discountValue: 14,
    maxDiscount: 5000
  },
  {
    code: 'RAMZAN15',
    title: 'Ramzan Kareem Family Discount',
    badgeText: '15% OFF',
    festivalTag: 'Ramzan Offer',
    description: 'Comfortable AC chauffeur rides for Iftar, Taraweeh & family travel (up to Rs. 4,500 off).',
    validUntil: 'Valid during Ramzan',
    accent: 'amber',
    discountType: 'percent',
    discountValue: 15,
    maxDiscount: 4500
  },
  {
    code: 'WEDDING10',
    title: 'Shadi / Barat & Walima VIP Offer',
    badgeText: '10% OFF',
    festivalTag: 'Wedding Season',
    description: '10% discount on Audi A6, Land Cruiser V8, Prado & Fortuner bridal bookings (up to Rs. 5,000).',
    validUntil: 'Year-round wedding bookings',
    accent: 'rose',
    discountType: 'percent',
    discountValue: 10,
    maxDiscount: 5000
  },
  {
    code: 'WINTER10',
    title: 'Winter & Northern Areas Season',
    badgeText: '10% OFF',
    festivalTag: 'Winter Trips',
    description: 'Save 10% on Murree, Swat, Hunza, Skardu & highway touring bookings (up to Rs. 4,000).',
    validUntil: 'Winter travel season',
    accent: 'sky',
    discountType: 'percent',
    discountValue: 10,
    maxDiscount: 4000
  },
  {
    code: 'WAPSI500',
    title: 'Wapsi One-Way Ride Bonus',
    badgeText: 'Rs. 500 OFF',
    festivalTag: 'Wapsi Bonus',
    description: 'Extra flat Rs. 500 off any booking fare of Rs. 4,000 or more across Pakistan.',
    validUntil: 'Active on all routes',
    accent: 'indigo',
    discountType: 'flat',
    discountValue: 500,
    minSubtotal: 4000
  }
];

export interface PromoEvaluationResult {
  valid: boolean;
  promo?: PromoCodeDefinition;
  discountAmount: number;
  error?: string;
}

export function evaluatePromoCode(rawCode: string, subtotal: number): PromoEvaluationResult {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      discountAmount: 0,
      error: 'Please enter a seasonal promo code (e.g. EID20 or PAKDAY14).'
    };
  }

  const promo = PAKISTAN_PROMO_CODES.find((p) => p.code === normalized);
  if (!promo) {
    return {
      valid: false,
      discountAmount: 0,
      error: `Promo code "${normalized}" is invalid or expired. Try EID20, PAKDAY14, RAMZAN15, WEDDING10, WINTER10, or WAPSI500.`
    };
  }

  if (promo.minSubtotal && subtotal < promo.minSubtotal) {
    return {
      valid: false,
      discountAmount: 0,
      error: `${promo.code} requires a minimum fare of PKR ${promo.minSubtotal.toLocaleString()}.`
    };
  }

  let discountAmount =
    promo.discountType === 'percent'
      ? Math.round((subtotal * promo.discountValue) / 100)
      : promo.discountValue;

  if (promo.maxDiscount) {
    discountAmount = Math.min(discountAmount, promo.maxDiscount);
  }
  discountAmount = Math.max(0, Math.min(subtotal, discountAmount));

  return {
    valid: true,
    promo,
    discountAmount
  };
}
