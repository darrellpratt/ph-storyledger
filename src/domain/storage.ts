import { sampleState } from './sample-data';
import type { AppState, Customer, PhotoEvidence, WorkEntry } from './types';

export const STORAGE_KEY = 'story-ledger-state-v2';
const LEGACY_STORAGE_KEYS = ['story-ledger-state-v1'];

function normalizeCustomer(customer: Partial<Customer>): Customer {
  return {
    id: customer.id ?? '',
    name: customer.name ?? '',
    owner: customer.owner ?? '',
    stage: customer.stage ?? 'lead',
    defaultRate: customer.defaultRate ?? 0,
    focus: customer.focus ?? '',
    siteName: customer.siteName ?? '',
    siteAddress: customer.siteAddress ?? '',
    accessNotes: customer.accessNotes ?? '',
  };
}

function normalizePhoto(photo: Partial<PhotoEvidence>, index: number, date: string): PhotoEvidence {
  return {
    id: photo.id ?? `photo-${index + 1}`,
    label: photo.label ?? '',
    focus: photo.focus ?? '',
    takenAt: photo.takenAt ?? `${date}T00:00:00.000Z`,
  };
}

function normalizeEntry(entry: Partial<WorkEntry>, customers: Customer[]): WorkEntry {
  const matchingCustomer = customers.find((customer) => customer.id === entry.customerId);
  const date = entry.date ?? new Date().toISOString().slice(0, 10);

  return {
    id: entry.id ?? '',
    customerId: entry.customerId ?? '',
    date,
    title: entry.title ?? '',
    minutes: entry.minutes ?? 0,
    billable: entry.billable ?? true,
    rate: entry.rate ?? matchingCustomer?.defaultRate ?? 0,
    tags: entry.tags ?? [],
    jobsite: entry.jobsite ?? matchingCustomer?.siteName ?? '',
    scope: entry.scope ?? entry.title ?? '',
    siteStatus: entry.siteStatus ?? '',
    nextStep: entry.nextStep ?? '',
    photos: (entry.photos ?? []).map((photo, index) => normalizePhoto(photo, index, date)),
    billedAt: entry.billedAt ?? null,
  };
}

function normalizeState(state: Partial<AppState>): AppState {
  const customers = (state.customers ?? []).map(normalizeCustomer);

  return {
    customers,
    entries: (state.entries ?? []).map((entry) => normalizeEntry(entry, customers)),
    invoices: state.invoices ?? [],
  };
}

function getSavedState() {
  const keys = [STORAGE_KEY, ...LEGACY_STORAGE_KEYS];

  for (const key of keys) {
    const saved = window.localStorage.getItem(key);
    if (saved) {
      return saved;
    }
  }

  return null;
}

export function loadState(): AppState {
  if (typeof window === 'undefined') {
    return sampleState;
  }

  const saved = getSavedState();

  if (!saved) {
    return sampleState;
  }

  try {
    return normalizeState(JSON.parse(saved) as Partial<AppState>);
  } catch {
    return sampleState;
  }
}

export function persistState(state: AppState) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
