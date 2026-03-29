import { sampleState } from './sample-data';
import { loadState, persistState, STORAGE_KEY } from './storage';

describe('storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns sample state when nothing has been saved yet', () => {
    expect(loadState()).toEqual(sampleState);
  });

  it('persists and reloads the current state', () => {
    persistState(sampleState);

    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(loadState()).toEqual(sampleState);
  });

  it('normalizes legacy saved entries with missing derived fields', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        customers: [
          {
            id: 'cust-1',
            name: 'Customer One',
            owner: 'Owner One',
            defaultRate: 150,
            siteName: 'Main Site',
          },
        ],
        entries: [
          {
            id: 'entry-1',
            customerId: 'cust-1',
            date: '2026-03-01',
            title: 'Repair visit',
            minutes: 60,
            photos: [{}],
          },
        ],
        invoices: [],
      }),
    );

    const state = loadState();

    expect(state.entries[0].rate).toBe(150);
    expect(state.entries[0].jobsite).toBe('Main Site');
    expect(state.entries[0].scope).toBe('Repair visit');
    expect(state.entries[0].photos[0].id).toBe('photo-1');
  });
});
