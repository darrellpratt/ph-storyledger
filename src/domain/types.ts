export type CustomerStage = 'lead' | 'active' | 'at-risk' | 'past';

export type Customer = {
  id: string;
  name: string;
  owner: string;
  stage: CustomerStage;
  defaultRate: number;
  focus: string;
  siteName: string;
  siteAddress: string;
  accessNotes: string;
};

export type PhotoEvidence = {
  id: string;
  label: string;
  focus: string;
  takenAt: string;
};

export type WorkEntry = {
  id: string;
  customerId: string;
  date: string;
  title: string;
  minutes: number;
  billable: boolean;
  rate: number;
  tags: string[];
  jobsite: string;
  scope: string;
  siteStatus: string;
  nextStep: string;
  photos: PhotoEvidence[];
  billedAt: string | null;
};

export type InvoiceSnapshot = {
  id: string;
  customerId: string;
  createdAt: string;
  entryIds: string[];
  totalAmount: number;
  totalHours: number;
};

export type AppState = {
  customers: Customer[];
  entries: WorkEntry[];
  invoices: InvoiceSnapshot[];
};

export type CustomerSignal = {
  customerId: string;
  label: string;
  detail: string;
  tone: 'good' | 'warn' | 'neutral';
};

export type CustomerStoryReport = {
  customerId: string;
  momentum: 'expand' | 'steady' | 'recover';
  headline: string;
  summary: string;
  nextAction: string;
  proofPoints: string[];
  themes: string[];
  lastTouchDays: number | null;
  openBillableHours: number;
  openBillableAmount: number;
  totalHours: number;
  periodLabel: string;
};

export type AiJobSummary = {
  customer: {
    id: string;
    name: string;
    owner: string;
    stage: CustomerStage;
  };
  jobsite: {
    name: string;
    address: string;
    accessNotes: string;
  };
  reportingWindow: string;
  story: {
    momentum: CustomerStoryReport['momentum'];
    headline: string;
    summary: string;
    nextAction: string;
    proofPoints: string[];
    themes: string[];
  };
  billing: {
    openBillableHours: number;
    openBillableAmount: number;
    totalTrackedHours: number;
  };
  recentEntries: Array<{
    id: string;
    date: string;
    title: string;
    billable: boolean;
    hours: number;
    rate: number;
    jobsite: string;
    scope: string;
    siteStatus: string;
    nextStep: string;
    tags: string[];
    photoProof: string[];
  }>;
};

export type BillingGroup = {
  customer: Customer;
  entries: WorkEntry[];
  totalMinutes: number;
  totalAmount: number;
};

export type CustomerInsight = {
  customer: Customer | null;
  entries: WorkEntry[];
  billableMinutes: number;
  unbilledMinutes: number;
  unbilledValue: number;
  photoCount: number;
  themes: string[];
};
