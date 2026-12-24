import { Booking } from '../types';

export interface LocalCustomerRecord {
  id: string;
  name: string;
  phone: string;
  cnic: string;
  city: string;
  createdAtMs: number;
}

export interface LocalDriverRecord {
  id: string;
  carId: string;
  fullName: string;
  phone: string;
  cnic: string;
  cnicExpiry: string;
  licenseNumber: string;
  licenseExpiry: string;
  cnicFrontUrl: string;
  cnicBackUrl: string;
  licenseFrontUrl: string;
  licenseBackUrl: string;
  selfieUrl: string;
  carName: string;
  carVariant: string;
  carMake: string;
  carCategory: string;
  carYear: string;
  plateNumber: string;
  city: string;
  seats: number;
  transmission: string;
  fuelType: string;
  tenHourRate: number;
  carPhotoUrl: string;
  status: 'Pending Admin Approval' | 'Approved' | 'Rejected';
  rejectionReason: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LocalActivityRecord {
  id: string;
  type: string;
  title: string;
  detail: string;
  createdAtMs: number;
}

export interface LocalAdminStore {
  customers: LocalCustomerRecord[];
  drivers: LocalDriverRecord[];
  bookings: Array<Booking & { createdAtMs?: number }>;
  activityLog: LocalActivityRecord[];
}

const STORE_KEY = 'pakedrive_admin_local_registry_v1';
const LOCAL_PASS_SALT = 'ped_local_adm_v1:';
const LOCAL_PASS_DIGEST_HEX =
  'e8ce5de9d31978c24a54f4da948de79800a4ff14c543828f78481bafe1067c47';

function normalizePasscode(raw: string): string {
  return String(raw || '').toLowerCase().replace(/\s+/g, '');
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

export async function verifyLocalAdminPasscode(raw: string): Promise<boolean> {
  const normalized = normalizePasscode(raw);
  if (!normalized || normalized.length > 128) return false;
  const computed = await sha256Hex(`${LOCAL_PASS_SALT}${normalized}`);
  if (!computed || computed.length !== LOCAL_PASS_DIGEST_HEX.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i += 1) {
    diff |= computed.charCodeAt(i) ^ LOCAL_PASS_DIGEST_HEX.charCodeAt(i);
  }
  return diff === 0;
}

function emptyStore(): LocalAdminStore {
  return { customers: [], drivers: [], bookings: [], activityLog: [] };
}

export function loadLocalAdminStore(): LocalAdminStore {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<LocalAdminStore>;
    return {
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      drivers: Array.isArray(parsed.drivers) ? parsed.drivers : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : []
    };
  } catch {
    return emptyStore();
  }
}

function saveLocalAdminStore(store: LocalAdminStore): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Gracefully keep going if localStorage quota is full (e.g. large base64 photos)
    try {
      const compact: LocalAdminStore = {
        ...store,
        drivers: store.drivers.slice(0, 25),
        customers: store.customers.slice(0, 200),
        bookings: store.bookings.slice(0, 200),
        activityLog: store.activityLog.slice(0, 200)
      };
      localStorage.setItem(STORE_KEY, JSON.stringify(compact));
    } catch {}
  }
}

function pushActivity(
  store: LocalAdminStore,
  type: string,
  title: string,
  detail: string,
  createdAtMs = Date.now()
): void {
  store.activityLog.unshift({
    id: `act_${createdAtMs}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    title,
    detail,
    createdAtMs
  });
  store.activityLog = store.activityLog.slice(0, 500);
}

export function recordLocalCustomer(input: {
  name: string;
  phone: string;
  cnic: string;
  city: string;
}): LocalCustomerRecord {
  const store = loadLocalAdminStore();
  const idx = store.customers.findIndex((c) => c.cnic === input.cnic);
  const record: LocalCustomerRecord = {
    id: idx >= 0 ? store.customers[idx].id : `cust_${Date.now()}`,
    name: input.name || 'Customer',
    phone: input.phone || '',
    cnic: input.cnic,
    city: input.city || 'Karachi',
    createdAtMs: idx >= 0 ? store.customers[idx].createdAtMs : Date.now()
  };
  if (idx >= 0) {
    store.customers[idx] = record;
  } else {
    store.customers.unshift(record);
    pushActivity(store, 'CUSTOMER_JOINED', 'New Customer Joined', `${record.name} (${record.cnic}) • ${record.city}`);
  }
  saveLocalAdminStore(store);
  return record;
}

export function recordLocalDriver(input: Omit<LocalDriverRecord, 'status' | 'rejectionReason' | 'createdAtMs' | 'updatedAtMs'>): LocalDriverRecord {
  const store = loadLocalAdminStore();
  const now = Date.now();
  const record: LocalDriverRecord = {
    ...input,
    status: 'Pending Admin Approval',
    rejectionReason: '',
    createdAtMs: now,
    updatedAtMs: now
  };
  store.drivers.unshift(record);
  pushActivity(
    store,
    'DRIVER_JOINED',
    'New Driver / Car Owner Joined',
    `${record.fullName} • ${record.carName} (${record.plateNumber || 'No Plate'}) • ${record.city} • Rs. ${record.tenHourRate.toLocaleString()}/10h`,
    now
  );
  saveLocalAdminStore(store);
  return record;
}

export function recordLocalBooking(booking: Booking): void {
  const store = loadLocalAdminStore();
  const createdAtMs = Number(booking.createdAt || Date.now());
  const rec = { ...booking, createdAtMs };
  const idx = store.bookings.findIndex((b) => b.id === booking.id);
  if (idx >= 0) {
    store.bookings[idx] = rec;
  } else {
    store.bookings.unshift(rec);
    pushActivity(
      store,
      'BOOKING_CREATED',
      'New Booking Order',
      `${booking.customerName || 'Customer'} booked ${booking.carName} (${booking.pickupCity} → ${booking.dropCity}) • Rs. ${Number(booking.totalEstimatedPrice || 0).toLocaleString()}`,
      createdAtMs
    );
  }
  saveLocalAdminStore(store);
}

export function updateLocalDriverStatus(
  id: string,
  status: 'Pending Admin Approval' | 'Approved' | 'Rejected',
  reason = ''
): void {
  const store = loadLocalAdminStore();
  const target = store.drivers.find((d) => d.id === id);
  if (!target) return;
  target.status = status;
  target.rejectionReason = status === 'Rejected' ? reason : '';
  target.updatedAtMs = Date.now();
  pushActivity(
    store,
    status === 'Approved' ? 'DRIVER_APPROVED' : 'DRIVER_REJECTED',
    `Driver ${status}`,
    `${target.fullName} • ${target.carName}`
  );
  saveLocalAdminStore(store);
}

export function deleteLocalDriver(id: string): void {
  const store = loadLocalAdminStore();
  const target = store.drivers.find((d) => d.id === id);
  store.drivers = store.drivers.filter((d) => d.id !== id);
  if (target) {
    pushActivity(store, 'DRIVER_DELETED', 'Driver Removed', `${target.fullName} • ${target.carName}`);
  }
  saveLocalAdminStore(store);
}

export function deleteLocalCustomer(id: string): void {
  const store = loadLocalAdminStore();
  const target = store.customers.find((c) => c.id === id);
  store.customers = store.customers.filter((c) => c.id !== id);
  if (target) {
    pushActivity(store, 'CUSTOMER_DELETED', 'Customer Removed', `${target.name} (${target.cnic})`);
  }
  saveLocalAdminStore(store);
}

export function updateLocalBookingStatus(id: string, status: Booking['status']): void {
  const store = loadLocalAdminStore();
  const target = store.bookings.find((b) => b.id === id);
  if (!target) return;
  target.status = status;
  pushActivity(store, 'BOOKING_STATUS', `Booking ${status}`, `${target.id} • ${target.carName} • ${target.customerName}`);
  saveLocalAdminStore(store);
}

export function toMonthKey(ms: number): string {
  const d = new Date(Number.isFinite(ms) ? ms : Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function toDayKey(ms: number): string {
  const d = new Date(Number.isFinite(ms) ? ms : Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function buildLocalDashboardData(
  externalBookings: Booking[],
  externalProfile?: { name?: string; phone?: string; cnic?: string; city?: string }
) {
  const store = loadLocalAdminStore();

  // Merge external bookings cleanly so orders placed anywhere on this device show up
  const bookingMap = new Map<string, Booking & { createdAtMs?: number }>();
  store.bookings.forEach((b) => bookingMap.set(b.id, b));
  externalBookings.forEach((b) => {
    if (!bookingMap.has(b.id)) {
      bookingMap.set(b.id, { ...b, createdAtMs: Number(b.createdAt || Date.now()) });
    }
  });
  const bookings = Array.from(bookingMap.values()).sort(
    (a, b) => Number(b.createdAtMs || b.createdAt || 0) - Number(a.createdAtMs || a.createdAt || 0)
  );

  const customers = [...store.customers];
  if (
    externalProfile?.cnic &&
    externalProfile.cnic.replace(/\D/g, '').length === 13 &&
    !customers.some((c) => c.cnic === externalProfile.cnic)
  ) {
    customers.unshift({
      id: 'cust_current_profile',
      name: externalProfile.name || 'Customer',
      phone: externalProfile.phone || '',
      cnic: externalProfile.cnic,
      city: externalProfile.city || 'Karachi',
      createdAtMs: Date.now()
    });
  }

  const drivers = [...store.drivers];
  const activeBookings = bookings.filter((b) => b.status !== 'Cancelled');
  const totalRevenue = activeBookings.reduce((acc, b) => acc + Math.max(0, Number(b.totalEstimatedPrice) || 0), 0);
  const totalAdvance = activeBookings.reduce((acc, b) => acc + Math.max(0, Number(b.advancePaid) || 0), 0);
  const totalDiscounts = activeBookings.reduce((acc, b) => acc + Math.max(0, Number(b.discountAmount) || 0), 0);

  const monthSet = new Set<string>([toMonthKey(Date.now())]);
  customers.forEach((c) => monthSet.add(toMonthKey(c.createdAtMs)));
  drivers.forEach((d) => monthSet.add(toMonthKey(d.createdAtMs)));
  bookings.forEach((b) => monthSet.add(toMonthKey(Number(b.createdAtMs || b.createdAt || Date.now()))));

  return {
    ok: true,
    currentMonth: toMonthKey(Date.now()),
    availableMonths: Array.from(monthSet).sort((a, b) => b.localeCompare(a)),
    summary: {
      totalCustomers: customers.length,
      totalDrivers: drivers.length,
      pendingDrivers: drivers.filter((d) => d.status === 'Pending Admin Approval').length,
      approvedDrivers: drivers.filter((d) => d.status === 'Approved').length,
      rejectedDrivers: drivers.filter((d) => d.status === 'Rejected').length,
      totalBookings: bookings.length,
      completedBookings: bookings.filter((b) => b.status === 'Completed').length,
      cancelledBookings: bookings.filter((b) => b.status === 'Cancelled').length,
      totalRevenue,
      totalAdvance,
      totalBalanceDue: Math.max(0, totalRevenue - totalAdvance),
      totalDiscounts
    },
    customers,
    drivers,
    bookings,
    activityLog: store.activityLog
  };
}

export function buildLocalMonthlySheet(
  monthKey: string,
  externalBookings: Booking[],
  externalProfile?: { name?: string; phone?: string; cnic?: string; city?: string }
) {
  const dash = buildLocalDashboardData(externalBookings, externalProfile);
  const customers = dash.customers.filter((c) => toMonthKey(c.createdAtMs) === monthKey);
  const drivers = dash.drivers.filter((d) => toMonthKey(d.createdAtMs) === monthKey);
  const bookings = dash.bookings.filter(
    (b) => toMonthKey(Number(b.createdAtMs || b.createdAt || Date.now())) === monthKey
  );
  const activeBookings = bookings.filter((b) => b.status !== 'Cancelled');
  const totalRevenue = activeBookings.reduce((acc, b) => acc + Math.max(0, Number(b.totalEstimatedPrice) || 0), 0);
  const totalAdvance = activeBookings.reduce((acc, b) => acc + Math.max(0, Number(b.advancePaid) || 0), 0);
  const totalDiscounts = activeBookings.reduce((acc, b) => acc + Math.max(0, Number(b.discountAmount) || 0), 0);

  const dayMap = new Map<
    string,
    {
      date: string;
      customersJoined: number;
      driversJoined: number;
      bookingsCount: number;
      revenue: number;
      advanceCollected: number;
    }
  >();

  const ensureDay = (date: string) => {
    let r = dayMap.get(date);
    if (!r) {
      r = { date, customersJoined: 0, driversJoined: 0, bookingsCount: 0, revenue: 0, advanceCollected: 0 };
      dayMap.set(date, r);
    }
    return r;
  };

  customers.forEach((c) => {
    ensureDay(toDayKey(c.createdAtMs)).customersJoined += 1;
  });
  drivers.forEach((d) => {
    ensureDay(toDayKey(d.createdAtMs)).driversJoined += 1;
  });
  bookings.forEach((b) => {
    const r = ensureDay(toDayKey(Number(b.createdAtMs || b.createdAt || Date.now())));
    r.bookingsCount += 1;
    if (b.status !== 'Cancelled') {
      r.revenue += Math.max(0, Number(b.totalEstimatedPrice) || 0);
      r.advanceCollected += Math.max(0, Number(b.advancePaid) || 0);
    }
  });

  return {
    ok: true,
    month: monthKey,
    availableMonths: dash.availableMonths,
    totals: {
      customersJoined: customers.length,
      driversJoined: drivers.length,
      driversApproved: drivers.filter((d) => d.status === 'Approved').length,
      driversPending: drivers.filter((d) => d.status === 'Pending Admin Approval').length,
      driversRejected: drivers.filter((d) => d.status === 'Rejected').length,
      bookingsCount: bookings.length,
      bookingsCompleted: bookings.filter((b) => b.status === 'Completed').length,
      bookingsCancelled: bookings.filter((b) => b.status === 'Cancelled').length,
      totalRevenue,
      totalAdvance,
      totalBalanceDue: Math.max(0, totalRevenue - totalAdvance),
      totalDiscounts
    },
    dailyRows: Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date)),
    customers,
    drivers: drivers.map((d) => ({
      id: d.id,
      fullName: d.fullName,
      phone: d.phone,
      cnic: d.cnic,
      licenseNumber: d.licenseNumber,
      carName: d.carName,
      plateNumber: d.plateNumber,
      city: d.city,
      tenHourRate: d.tenHourRate,
      status: d.status,
      createdAtMs: d.createdAtMs
    })),
    bookings
  };
}

function csvCell(raw: unknown): string {
  let s = String(raw ?? '').replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadLocalMonthlySheetCsv(
  sheet: ReturnType<typeof buildLocalMonthlySheet>
): void {
  const lines: string[] = [];
  lines.push(['PAK E DRIVE - MONTHLY ADMIN SHEET', sheet.month].map(csvCell).join(','));
  lines.push('');
  lines.push(['SUMMARY METRIC', 'VALUE'].map(csvCell).join(','));
  lines.push(['Customers Joined', sheet.totals.customersJoined].map(csvCell).join(','));
  lines.push(['Drivers / Owners Joined', sheet.totals.driversJoined].map(csvCell).join(','));
  lines.push(['Drivers Approved', sheet.totals.driversApproved].map(csvCell).join(','));
  lines.push(['Drivers Pending', sheet.totals.driversPending].map(csvCell).join(','));
  lines.push(['Total Bookings', sheet.totals.bookingsCount].map(csvCell).join(','));
  lines.push(['Completed Bookings', sheet.totals.bookingsCompleted].map(csvCell).join(','));
  lines.push(['Cancelled Bookings', sheet.totals.bookingsCancelled].map(csvCell).join(','));
  lines.push(['Total Revenue (PKR)', sheet.totals.totalRevenue].map(csvCell).join(','));
  lines.push(['Advance Collected (PKR)', sheet.totals.totalAdvance].map(csvCell).join(','));
  lines.push(['Balance Due (PKR)', sheet.totals.totalBalanceDue].map(csvCell).join(','));
  lines.push(['Discounts Given (PKR)', sheet.totals.totalDiscounts].map(csvCell).join(','));
  lines.push('');

  lines.push(['DAILY BREAKDOWN'].map(csvCell).join(','));
  lines.push(['Date', 'Customers Joined', 'Drivers Joined', 'Bookings', 'Revenue (PKR)', 'Advance Collected (PKR)'].map(csvCell).join(','));
  sheet.dailyRows.forEach((r) => {
    lines.push([r.date, r.customersJoined, r.driversJoined, r.bookingsCount, r.revenue, r.advanceCollected].map(csvCell).join(','));
  });
  lines.push('');

  lines.push(['BOOKINGS & PAYMENTS LEDGER'].map(csvCell).join(','));
  lines.push(['Booking ID', 'Date', 'Customer', 'Phone', 'CNIC', 'Car', 'Route', 'Status', 'Total Fare (PKR)', 'Advance Paid (PKR)', 'Balance Due (PKR)', 'Discount (PKR)', 'Promo Code', 'Gateway', 'Pickup PIN'].map(csvCell).join(','));
  sheet.bookings.forEach((b) => {
    const balance = b.status === 'Cancelled' ? 0 : Math.max(0, Number(b.totalEstimatedPrice || 0) - Number(b.advancePaid || 0));
    lines.push([
      b.id,
      toDayKey(Number(b.createdAtMs || b.createdAt || Date.now())),
      b.customerName,
      b.customerPhone,
      b.customerCnic,
      b.carName,
      `${b.pickupCity} -> ${b.dropCity}`,
      b.status,
      b.totalEstimatedPrice,
      b.advancePaid || 0,
      balance,
      b.discountAmount || 0,
      b.promoCode || '',
      b.paymentGateway || 'Cash / Escrow',
      b.pickupOtp || ''
    ].map(csvCell).join(','));
  });
  lines.push('');

  lines.push(['DRIVERS & CAR OWNERS'].map(csvCell).join(','));
  lines.push(['Driver ID', 'Date', 'Full Name', 'Phone', 'CNIC', 'License No.', 'Car', 'Plate No.', 'City', 'Rate/10h (PKR)', 'Status'].map(csvCell).join(','));
  sheet.drivers.forEach((d) => {
    lines.push([d.id, toDayKey(d.createdAtMs), d.fullName, d.phone, d.cnic, d.licenseNumber, d.carName, d.plateNumber, d.city, d.tenHourRate, d.status].map(csvCell).join(','));
  });
  lines.push('');

  lines.push(['REGISTERED CUSTOMERS'].map(csvCell).join(','));
  lines.push(['Customer ID', 'Date', 'Name', 'Phone', 'CNIC', 'City'].map(csvCell).join(','));
  sheet.customers.forEach((c) => {
    lines.push([c.id, toDayKey(c.createdAtMs), c.name, c.phone, c.cnic, c.city].map(csvCell).join(','));
  });

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `PAK-E-DRIVE-Monthly-Sheet-${sheet.month}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
