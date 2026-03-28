import type { CustomerStage } from './types';

export type CustomerForm = {
  name: string;
  owner: string;
  stage: CustomerStage;
  defaultRate: string;
  focus: string;
};

export type EntryForm = {
  customerId: string;
  date: string;
  title: string;
  minutes: string;
  billable: boolean;
  rate: string;
  tags: string;
};

export const today = new Date().toISOString().slice(0, 10);

export const initialCustomerForm: CustomerForm = {
  name: '',
  owner: '',
  stage: 'lead',
  defaultRate: '150',
  focus: '',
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
  };
}
