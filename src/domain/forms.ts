import type { CustomerStage } from './types';

export type CustomerForm = {
  name: string;
  owner: string;
  stage: CustomerStage;
  defaultRate: string;
  focus: string;
  siteName: string;
  siteAddress: string;
  accessNotes: string;
};

export type EntryForm = {
  customerId: string;
  date: string;
  title: string;
  minutes: string;
  billable: boolean;
  rate: string;
  tags: string;
  jobsite: string;
  scope: string;
  siteStatus: string;
  nextStep: string;
  photos: string;
};

export const today = new Date().toISOString().slice(0, 10);

export const initialCustomerForm: CustomerForm = {
  name: '',
  owner: '',
  stage: 'lead',
  defaultRate: '125',
  focus: '',
  siteName: '',
  siteAddress: '',
  accessNotes: '',
};

export function initialEntryForm(customerId: string): EntryForm {
  return {
    customerId,
    date: today,
    title: '',
    minutes: '60',
    billable: true,
    rate: '',
    tags: '',
    jobsite: '',
    scope: '',
    siteStatus: '',
    nextStep: '',
    photos: '',
  };
}
