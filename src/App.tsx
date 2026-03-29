import { FormEvent, useEffect, useMemo, useState } from 'react';
import { initialCustomerForm, initialEntryForm, type CustomerForm, type EntryForm } from './domain/forms';
import { sampleState } from './domain/sample-data';
import {
  buildAiJobSummaryText,
  buildInvoiceSummary,
  buildCustomerStorySummary,
  countPhotoEvidence,
  diffDays,
  getBillingQueue,
  getCustomerInsight,
  getCustomerReport,
  getCustomerReports,
  getMetrics,
  getRecentEntries,
  getSignals,
  groupEntriesByCustomer,
  hoursFromMinutes,
  makeId,
  money,
} from './domain/selectors';
import { loadState, persistState } from './domain/storage';
import type { AppState, Customer, CustomerStage, InvoiceSnapshot, WorkEntry } from './domain/types';

function parsePhotoEvidence(photoLines: string, date: string) {
  return photoLines
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [labelPart, ...focusParts] = line.split('|');
      const label = labelPart?.trim() ?? '';
      const focus = focusParts.join('|').trim();

      return {
        id: makeId('photo'),
        label,
        focus: focus || label,
        takenAt: `${date}T12:00:00.000Z`,
      };
    });
}

function createEntryFormForCustomer(customerId: string, customers: Customer[]) {
  const customer = customers.find((candidate) => candidate.id === customerId);

  return {
    ...initialEntryForm(customerId),
    jobsite: customer?.siteName ?? '',
  };
}

function getInitialState() {
  const state = loadState();
  const firstCustomerId = state.customers[0]?.id ?? '';

  return {
    state,
    selectedCustomerId: firstCustomerId,
    entryForm: createEntryFormForCustomer(firstCustomerId, state.customers),
  };
}

export default function App() {
  const [initialState] = useState(getInitialState);
  const [state, setState] = useState<AppState>(initialState.state);
  const [customerForm, setCustomerForm] = useState<CustomerForm>(initialCustomerForm);
  const [entryForm, setEntryForm] = useState<EntryForm>(initialState.entryForm);
  const [selectedCustomerId, setSelectedCustomerId] = useState(initialState.selectedCustomerId);
  const [copiedSummaryId, setCopiedSummaryId] = useState<string | null>(null);
  const [copiedStoryId, setCopiedStoryId] = useState<string | null>(null);
  const [copiedAiBriefId, setCopiedAiBriefId] = useState<string | null>(null);

  useEffect(() => {
    persistState(state);
  }, [state]);

  useEffect(() => {
    if (!state.customers.some((customer) => customer.id === entryForm.customerId)) {
      setEntryForm(createEntryFormForCustomer(state.customers[0]?.id ?? '', state.customers));
    }
  }, [entryForm.customerId, state.customers]);

  useEffect(() => {
    if (!state.customers.some((customer) => customer.id === selectedCustomerId)) {
      setSelectedCustomerId(state.customers[0]?.id ?? '');
    }
  }, [selectedCustomerId, state.customers]);

  const customerMap = useMemo(() => new Map(state.customers.map((customer) => [customer.id, customer])), [state.customers]);
  const entriesByCustomer = useMemo(() => groupEntriesByCustomer(state.entries), [state.entries]);
  const recentEntries = useMemo(() => getRecentEntries(state.entries), [state.entries]);
  const billingQueue = useMemo(() => getBillingQueue(state), [state]);
  const customerReports = useMemo(() => getCustomerReports(state), [state]);
  const signals = useMemo(() => getSignals(state), [state]);
  const metrics = useMemo(() => getMetrics(state, signals), [signals, state]);
  const selectedCustomerInsight = useMemo(() => getCustomerInsight(state, selectedCustomerId), [selectedCustomerId, state]);
  const selectedCustomerReport = useMemo(
    () => getCustomerReport(state, selectedCustomerId),
    [selectedCustomerId, state],
  );
  const selectedCustomer = selectedCustomerInsight.customer ?? state.customers[0] ?? null;
  const selectedCustomerEntries = selectedCustomerInsight.entries;
  const selectedCustomerBillableMinutes = selectedCustomerInsight.billableMinutes;
  const selectedCustomerUnbilledValue = selectedCustomerInsight.unbilledValue;
  const selectedCustomerPhotoCount = selectedCustomerInsight.photoCount;
  const hasCustomers = state.customers.length > 0;
  const parsedCustomerRate = Number(customerForm.defaultRate);
  const parsedEntryMinutes = Number(entryForm.minutes);
  const selectedEntryCustomer = customerMap.get(entryForm.customerId);
  const parsedEntryRate = entryForm.rate
    ? Number(entryForm.rate)
    : selectedEntryCustomer?.defaultRate ?? 0;
  const canSubmitCustomer =
    customerForm.name.trim().length > 0 &&
    customerForm.owner.trim().length > 0 &&
    customerForm.siteName.trim().length > 0 &&
    customerForm.siteAddress.trim().length > 0 &&
    Number.isFinite(parsedCustomerRate) &&
    parsedCustomerRate > 0;
  const canSubmitEntry =
    hasCustomers &&
    Boolean(selectedEntryCustomer) &&
    entryForm.title.trim().length > 0 &&
    entryForm.jobsite.trim().length > 0 &&
    entryForm.scope.trim().length > 0 &&
    entryForm.siteStatus.trim().length > 0 &&
    entryForm.nextStep.trim().length > 0 &&
    parsePhotoEvidence(entryForm.photos, entryForm.date).length > 0 &&
    Number.isFinite(parsedEntryMinutes) &&
    parsedEntryMinutes > 0 &&
    Number.isFinite(parsedEntryRate) &&
    parsedEntryRate >= 0;

  function submitCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const customer: Customer = {
      id: makeId('cust'),
      name: customerForm.name.trim(),
      owner: customerForm.owner.trim(),
      stage: customerForm.stage,
      defaultRate: Number(customerForm.defaultRate),
      focus: customerForm.focus.trim(),
      siteName: customerForm.siteName.trim(),
      siteAddress: customerForm.siteAddress.trim(),
      accessNotes: customerForm.accessNotes.trim(),
    };

    if (!canSubmitCustomer) {
      return;
    }

    setState((current) => ({
      ...current,
      customers: [customer, ...current.customers],
    }));
    setSelectedCustomerId(customer.id);
    setCustomerForm(initialCustomerForm);
    setEntryForm(createEntryFormForCustomer(customer.id, [customer, ...state.customers]));
  }

  function submitEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmitEntry || !selectedEntryCustomer) {
      return;
    }

    const entry: WorkEntry = {
      id: makeId('entry'),
      customerId: entryForm.customerId,
      date: entryForm.date,
      title: entryForm.title.trim(),
      minutes: parsedEntryMinutes,
      billable: entryForm.billable,
      rate: parsedEntryRate,
      tags: entryForm.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      jobsite: entryForm.jobsite.trim(),
      scope: entryForm.scope.trim(),
      siteStatus: entryForm.siteStatus.trim(),
      nextStep: entryForm.nextStep.trim(),
      photos: parsePhotoEvidence(entryForm.photos, entryForm.date),
      billedAt: null,
    };

    setState((current) => ({
      ...current,
      entries: [entry, ...current.entries],
    }));
    setSelectedCustomerId(entry.customerId);
    setEntryForm(createEntryFormForCustomer(entryForm.customerId, state.customers));
  }

  function updateCustomer(customerId: string, updates: Partial<Customer>) {
    setState((current) => ({
      ...current,
      customers: current.customers.map((customer) =>
        customer.id === customerId ? { ...customer, ...updates } : customer,
      ),
    }));
  }

  function createInvoiceSnapshot(customerId: string) {
    const entries = state.entries.filter(
      (entry) => entry.customerId === customerId && entry.billable && !entry.billedAt,
    );

    if (entries.length === 0) {
      return;
    }

    const createdAt = new Date().toISOString();
    const totalAmount = entries.reduce((sum, entry) => sum + (entry.minutes / 60) * entry.rate, 0);
    const totalHours = hoursFromMinutes(entries.reduce((sum, entry) => sum + entry.minutes, 0));

    const snapshot: InvoiceSnapshot = {
      id: makeId('invoice'),
      customerId,
      createdAt,
      entryIds: entries.map((entry) => entry.id),
      totalAmount,
      totalHours,
    };

    setState((current) => ({
      ...current,
      invoices: [snapshot, ...current.invoices],
      entries: current.entries.map((entry) =>
        snapshot.entryIds.includes(entry.id) ? { ...entry, billedAt: createdAt } : entry,
      ),
    }));
  }

  async function copyInvoiceSummary(customerId: string) {
    const group = billingQueue.find((candidate) => candidate.customer.id === customerId);

    if (!group || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(
      buildInvoiceSummary(group.customer, group.entries, group.totalMinutes, group.totalAmount),
    );
    setCopiedSummaryId(customerId);
    window.setTimeout(() => {
      setCopiedSummaryId((current) => (current === customerId ? null : current));
    }, 1800);
  }

  async function copyCustomerStory(customerId: string) {
    const customer = customerMap.get(customerId);
    const report = customerReports.find((candidate) => candidate.customerId === customerId);

    if (!customer || !report || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(buildCustomerStorySummary(customer, report));
    setCopiedStoryId(customerId);
    window.setTimeout(() => {
      setCopiedStoryId((current) => (current === customerId ? null : current));
    }, 1800);
  }

  async function copyAiBrief(customerId: string) {
    const customer = customerMap.get(customerId);
    const report = customerReports.find((candidate) => candidate.customerId === customerId);
    const entries = entriesByCustomer[customerId] ?? [];

    if (!customer || !report || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(buildAiJobSummaryText(customer, report, entries));
    setCopiedAiBriefId(customerId);
    window.setTimeout(() => {
      setCopiedAiBriefId((current) => (current === customerId ? null : current));
    }, 1800);
  }

  function resetSampleData() {
    setState(sampleState);
    setCustomerForm(initialCustomerForm);
    setEntryForm(createEntryFormForCustomer(sampleState.customers[0]?.id ?? '', sampleState.customers));
    setSelectedCustomerId(sampleState.customers[0]?.id ?? '');
    setCopiedSummaryId(null);
    setCopiedStoryId(null);
    setCopiedAiBriefId(null);
  }

  return (
    <div className="shell">
      <header className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Story Ledger</p>
          <h1>Track the job. Bill the job. Reuse the history to win the next one.</h1>
          <p className="hero__lede">
            A narrow operating console for remodelers, detailers, maintenance crews, and other
            field-service operators who need daily logging, invoice-ready summaries, and simple
            follow-up signals.
          </p>
        </div>
        <div className="hero__actions">
          <button className="ghost-button" onClick={resetSampleData} type="button">
            Restore sample data
          </button>
          <p className="microcopy">Local-first MVP. Data persists in your browser.</p>
        </div>
      </header>

      <section className="stats-grid">
        <article className="stat-card">
          <span>Active customers</span>
          <strong>{metrics.activeCustomers}</strong>
        </article>
        <article className="stat-card">
          <span>Tracked labor hours</span>
          <strong>{metrics.trackedHours}</strong>
        </article>
        <article className="stat-card">
          <span>Unbilled pipeline</span>
          <strong>{money(metrics.unbilledValue)}</strong>
        </article>
        <article className="stat-card">
          <span>Follow-up signals</span>
          <strong>{metrics.signalCount}</strong>
        </article>
      </section>

      <main className="main-grid">
        <section className="panel">
          <div className="panel__heading">
            <div>
              <p className="eyebrow">Customers</p>
              <h2>Create the customer record once</h2>
            </div>
          </div>

          <form className="form" onSubmit={submitCustomer}>
            <label>
              Customer name
              <input
                value={customerForm.name}
                onChange={(event) =>
                  setCustomerForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Parkside Dental"
              />
            </label>
            <label>
              Primary contact
              <input
                value={customerForm.owner}
                onChange={(event) =>
                  setCustomerForm((current) => ({ ...current, owner: event.target.value }))
                }
                placeholder="Jamie Rivera"
              />
            </label>
            <div className="form__row">
              <label>
                Primary jobsite
                <input
                  value={customerForm.siteName}
                  onChange={(event) =>
                    setCustomerForm((current) => ({ ...current, siteName: event.target.value }))
                  }
                  placeholder="Rivera residence"
                />
              </label>
              <label>
                Site address
                <input
                  value={customerForm.siteAddress}
                  onChange={(event) =>
                    setCustomerForm((current) => ({ ...current, siteAddress: event.target.value }))
                  }
                  placeholder="18 North Elm, Wheaton, IL"
                />
              </label>
            </div>
            <div className="form__row">
              <label>
                Stage
                <select
                  value={customerForm.stage}
                  onChange={(event) =>
                    setCustomerForm((current) => ({
                      ...current,
                      stage: event.target.value as CustomerStage,
                    }))
                  }
                >
                  <option value="lead">Lead</option>
                  <option value="active">Active</option>
                  <option value="at-risk">At risk</option>
                  <option value="past">Past</option>
                </select>
              </label>
              <label>
                Default hourly rate
                <input
                  value={customerForm.defaultRate}
                  onChange={(event) =>
                    setCustomerForm((current) => ({ ...current, defaultRate: event.target.value }))
                  }
                  inputMode="numeric"
                  placeholder="125"
                />
              </label>
            </div>
            <label>
              Current scope
              <textarea
                value={customerForm.focus}
                onChange={(event) =>
                  setCustomerForm((current) => ({ ...current, focus: event.target.value }))
                }
                rows={3}
                placeholder="Kitchen repaint, vacant-unit turnover, weekly fleet detail..."
              />
            </label>
            <label>
              Access and site notes
              <textarea
                value={customerForm.accessNotes}
                onChange={(event) =>
                  setCustomerForm((current) => ({ ...current, accessNotes: event.target.value }))
                }
                rows={3}
                placeholder="Gate code, parking notes, floors to protect, arrival instructions..."
              />
            </label>
            <button className="primary-button" disabled={!canSubmitCustomer} type="submit">
              Add customer
            </button>
          </form>

          <div className="stack">
            {state.customers.map((customer) => {
              const customerEntries = entriesByCustomer[customer.id] ?? [];

              return (
                <article
                  className={`customer-card ${
                    customer.id === selectedCustomer?.id ? 'customer-card--selected' : ''
                  }`}
                  key={customer.id}
                  onClick={() => setSelectedCustomerId(customer.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedCustomerId(customer.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <div className="customer-card__top">
                    <div>
                      <h3>{customer.name}</h3>
                      <p>{customer.siteName || customer.owner}</p>
                    </div>
                    <span className={`badge badge--${customer.stage}`}>{customer.stage}</span>
                  </div>
                  <p>{customer.focus}</p>
                  <div className="customer-card__meta">
                    <span>{money(customer.defaultRate)}/hr default</span>
                    <span>{customer.owner}</span>
                    <span>{customerEntries.length} logged entries</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <div className="panel__heading">
            <div>
              <p className="eyebrow">Daily logging</p>
              <h2>Capture a field work item in under a minute</h2>
            </div>
          </div>

          <form className="form" onSubmit={submitEntry}>
            <label>
              Customer
              <select
                disabled={!hasCustomers}
                value={entryForm.customerId}
                onChange={(event) =>
                  setEntryForm((current) => ({
                    ...current,
                    customerId: event.target.value,
                    jobsite:
                      state.customers.find((customer) => customer.id === event.target.value)?.siteName ??
                      current.jobsite,
                  }))
                }
              >
                {state.customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="form__row">
              <label>
                Date
                <input
                  disabled={!hasCustomers}
                  type="date"
                  value={entryForm.date}
                  onChange={(event) =>
                    setEntryForm((current) => ({ ...current, date: event.target.value }))
                  }
                />
              </label>
              <label>
                Minutes
                <input
                  disabled={!hasCustomers}
                  value={entryForm.minutes}
                  onChange={(event) =>
                    setEntryForm((current) => ({ ...current, minutes: event.target.value }))
                  }
                  inputMode="numeric"
                />
              </label>
            </div>
            <label>
              Work summary
              <input
                disabled={!hasCustomers}
                value={entryForm.title}
                onChange={(event) =>
                  setEntryForm((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="Finished cabinet doors, reset hardware, and cleaned the site"
              />
            </label>
            <div className="form__row">
              <label>
                Jobsite
                <input
                  disabled={!hasCustomers}
                  value={entryForm.jobsite}
                  onChange={(event) =>
                    setEntryForm((current) => ({ ...current, jobsite: event.target.value }))
                  }
                  placeholder={selectedEntryCustomer?.siteName || 'Front office, bay 2, unit 14...'}
                />
              </label>
              <label>
                Site status
                <input
                  disabled={!hasCustomers}
                  value={entryForm.siteStatus}
                  onChange={(event) =>
                    setEntryForm((current) => ({ ...current, siteStatus: event.target.value }))
                  }
                  placeholder="Site cleaned, ready for owner review"
                />
              </label>
            </div>
            <label>
              Scope completed
              <textarea
                disabled={!hasCustomers}
                value={entryForm.scope}
                onChange={(event) =>
                  setEntryForm((current) => ({ ...current, scope: event.target.value }))
                }
                rows={3}
                placeholder="What got done on site, what condition it was left in, and what changed."
              />
            </label>
            <div className="form__row">
              <label>
                Rate override
                <input
                  disabled={!hasCustomers}
                  value={entryForm.rate}
                  onChange={(event) =>
                    setEntryForm((current) => ({ ...current, rate: event.target.value }))
                  }
                  inputMode="numeric"
                  placeholder="Use customer default"
                />
              </label>
              <label>
                Tags
                <input
                  disabled={!hasCustomers}
                  value={entryForm.tags}
                  onChange={(event) =>
                    setEntryForm((current) => ({ ...current, tags: event.target.value }))
                  }
                  placeholder="paint, detail, estimate"
                />
              </label>
            </div>
            <label>
              Next step
              <input
                disabled={!hasCustomers}
                value={entryForm.nextStep}
                onChange={(event) =>
                  setEntryForm((current) => ({ ...current, nextStep: event.target.value }))
                }
                placeholder="Schedule final walkthrough, send estimate, return for install..."
              />
            </label>
            <label>
              Photo evidence notes
              <textarea
                disabled={!hasCustomers}
                value={entryForm.photos}
                onChange={(event) =>
                  setEntryForm((current) => ({ ...current, photos: event.target.value }))
                }
                rows={4}
                placeholder={'before-kitchen | Masked floors before spray\nafter-kitchen | Final cabinet finish after cleanup'}
              />
            </label>
            <p className="form-note">
              One photo note per line. Use `label | what the photo proves`. Files can come later.
            </p>
            <label className="toggle">
              <input
                disabled={!hasCustomers}
                type="checkbox"
                checked={entryForm.billable}
                onChange={(event) =>
                  setEntryForm((current) => ({ ...current, billable: event.target.checked }))
                }
              />
              Billable work
            </label>
            {!hasCustomers && (
              <p className="form-note">Add the first customer before logging field work.</p>
            )}
            <button className="primary-button" disabled={!canSubmitEntry} type="submit">
              Log entry
            </button>
          </form>

          <div className="stack">
            {recentEntries.map((entry) => {
              const customer = customerMap.get(entry.customerId);
              return (
                <article className="entry-card" key={entry.id}>
                  <div className="entry-card__top">
                    <div>
                      <h3>{entry.title}</h3>
                      <p>
                        {customer?.name} • {entry.jobsite || customer?.siteName || 'No jobsite'} • {entry.date}
                      </p>
                    </div>
                    <span className={`badge ${entry.billable ? 'badge--billable' : 'badge--internal'}`}>
                      {entry.billable ? 'billable' : 'non-billable'}
                    </span>
                  </div>
                  <p>{entry.scope}</p>
                  <div className="entry-card__meta">
                    <span>{hoursFromMinutes(entry.minutes)}h</span>
                    <span>{money(entry.rate)}/hr</span>
                    <span>{entry.photos.length} photo notes</span>
                    <span>{entry.tags.join(', ') || 'untagged'}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="panel panel--wide">
          <div className="panel__heading">
            <div>
              <p className="eyebrow">Field account workspace</p>
              <h2>Manage the customer record and recent job story in one place</h2>
            </div>
          </div>

          {selectedCustomer ? (
            <div className="detail-grid">
              <div className="stack">
                <div className="detail-stats">
                  <article className="detail-stat">
                    <span>Billable hours</span>
                    <strong>{hoursFromMinutes(selectedCustomerBillableMinutes)}h</strong>
                  </article>
                  <article className="detail-stat">
                    <span>Unbilled value</span>
                    <strong>{money(selectedCustomerUnbilledValue)}</strong>
                  </article>
                  <article className="detail-stat">
                    <span>Proof logged</span>
                    <strong>{selectedCustomerPhotoCount}</strong>
                  </article>
                  <article className="detail-stat">
                    <span>Last touch</span>
                    <strong>
                      {selectedCustomerEntries[0]
                        ? `${diffDays(selectedCustomerEntries[0].date)}d ago`
                        : 'No work yet'}
                    </strong>
                  </article>
                </div>

                <form className="form">
                  <div className="form__row">
                    <label>
                      Customer name
                      <input
                        value={selectedCustomer.name}
                        onChange={(event) =>
                          updateCustomer(selectedCustomer.id, { name: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Primary contact
                      <input
                        value={selectedCustomer.owner}
                        onChange={(event) =>
                          updateCustomer(selectedCustomer.id, { owner: event.target.value })
                        }
                      />
                    </label>
                  </div>
                  <div className="form__row">
                    <label>
                      Primary jobsite
                      <input
                        value={selectedCustomer.siteName}
                        onChange={(event) =>
                          updateCustomer(selectedCustomer.id, { siteName: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Site address
                      <input
                        value={selectedCustomer.siteAddress}
                        onChange={(event) =>
                          updateCustomer(selectedCustomer.id, { siteAddress: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Stage
                      <select
                        value={selectedCustomer.stage}
                        onChange={(event) =>
                          updateCustomer(selectedCustomer.id, {
                            stage: event.target.value as CustomerStage,
                          })
                        }
                      >
                        <option value="lead">Lead</option>
                        <option value="active">Active</option>
                        <option value="at-risk">At risk</option>
                        <option value="past">Past</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Default hourly rate
                    <input
                      inputMode="numeric"
                      value={String(selectedCustomer.defaultRate)}
                      onChange={(event) => {
                        const parsedRate = Number(event.target.value);
                        updateCustomer(selectedCustomer.id, {
                          defaultRate: Number.isNaN(parsedRate) ? 0 : parsedRate,
                        });
                      }}
                    />
                  </label>
                  <label>
                    Access and site notes
                    <textarea
                      rows={3}
                      value={selectedCustomer.accessNotes}
                      onChange={(event) =>
                        updateCustomer(selectedCustomer.id, { accessNotes: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Current scope
                    <textarea
                      rows={3}
                      value={selectedCustomer.focus}
                      onChange={(event) =>
                        updateCustomer(selectedCustomer.id, { focus: event.target.value })
                      }
                    />
                  </label>
                </form>
              </div>

              <div className="stack">
                <article className="summary-card">
                  <p className="eyebrow">Jobsite record</p>
                  <h3>{selectedCustomer.siteName || 'No primary jobsite yet'}</h3>
                  <p>{selectedCustomer.siteAddress || 'Add the site address or area to keep field visits grounded.'}</p>
                  <ul className="story-points">
                    <li>{selectedCustomer.owner}</li>
                    <li>{selectedCustomer.accessNotes || 'No access notes recorded yet.'}</li>
                    <li>{selectedCustomerEntries.length} visits logged, {countPhotoEvidence(selectedCustomerEntries)} photo notes captured</li>
                  </ul>
                </article>

                <article className="summary-card">
                  <p className="eyebrow">What the work history is telling you</p>
                  <h3>{selectedCustomerReport?.headline ?? selectedCustomer.name}</h3>
                  <p>{selectedCustomerReport?.summary}</p>
                  {selectedCustomerReport && (
                    <>
                      <div className="summary-card__meta">
                        <span className={`badge badge--momentum-${selectedCustomerReport.momentum}`}>
                          {selectedCustomerReport.momentum}
                        </span>
                        <span>{selectedCustomerReport.periodLabel}</span>
                        <span>
                          {selectedCustomerReport.lastTouchDays === null
                            ? 'No touch yet'
                            : `${selectedCustomerReport.lastTouchDays}d since last touch`}
                        </span>
                      </div>
                      <p className="summary-card__next">
                        <strong>Next move:</strong> {selectedCustomerReport.nextAction}
                      </p>
                      <ul className="story-points">
                        {selectedCustomerReport.proofPoints.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                      <button
                        className="ghost-button"
                        onClick={() => copyCustomerStory(selectedCustomer.id)}
                        type="button"
                      >
                        {copiedStoryId === selectedCustomer.id ? 'Copied service report' : 'Copy service report'}
                      </button>
                    </>
                  )}
                </article>

                {selectedCustomerReport && (
                  <article className="summary-card">
                    <p className="eyebrow">AI-ready brief</p>
                    <h3>Structured job summary for later automation</h3>
                    <p>
                      This ships as deterministic JSON so a later backend or AI worker can reuse
                      the field history without re-parsing freeform notes.
                    </p>
                    <textarea
                      className="summary-output"
                      readOnly
                      rows={12}
                      value={buildAiJobSummaryText(
                        selectedCustomer,
                        selectedCustomerReport,
                        selectedCustomerEntries,
                      )}
                    />
                    <button
                      className="ghost-button"
                      onClick={() => copyAiBrief(selectedCustomer.id)}
                      type="button"
                    >
                      {copiedAiBriefId === selectedCustomer.id ? 'Copied AI brief' : 'Copy AI brief'}
                    </button>
                  </article>
                )}

                <div className="stack">
                  {selectedCustomerEntries.slice(0, 4).map((entry) => (
                    <article className="entry-card" key={entry.id}>
                      <div className="entry-card__top">
                        <div>
                          <h3>{entry.title}</h3>
                          <p>
                            {entry.jobsite || selectedCustomer.siteName || 'No jobsite'} • {entry.date}
                          </p>
                        </div>
                        <span className={`badge ${entry.billable ? 'badge--billable' : 'badge--internal'}`}>
                          {entry.billable ? 'billable' : 'non-billable'}
                        </span>
                      </div>
                      <p>{entry.scope}</p>
                      <div className="entry-card__meta">
                        <span>{hoursFromMinutes(entry.minutes)}h</span>
                        <span>{entry.siteStatus || 'No site status'}</span>
                        <span>{entry.nextStep || 'No next step logged'}</span>
                        <span>{entry.photos.length} photo notes</span>
                        <span>{entry.tags.join(', ') || 'untagged'}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <article className="empty-state">
              <h3>No customer selected</h3>
              <p>Add a customer to start managing the field account record.</p>
            </article>
          )}
        </section>

        <section className="panel panel--wide">
          <div className="panel__heading">
            <div>
              <p className="eyebrow">Billing queue</p>
              <h2>Convert completed work into invoice-ready summaries</h2>
            </div>
          </div>

          <div className="billing-grid">
            {billingQueue.length === 0 ? (
              <article className="empty-state">
                <h3>No unbilled work</h3>
                <p>Log billable work and it will appear here, grouped by customer.</p>
              </article>
            ) : (
              billingQueue.map((group) => (
                <article className="invoice-card" key={group.customer.id}>
                  <div className="invoice-card__top">
                    <div>
                      <h3>{group.customer.name}</h3>
                      <p>{hoursFromMinutes(group.totalMinutes)} unbilled hours</p>
                    </div>
                    <strong>{money(group.totalAmount)}</strong>
                  </div>
                  <ul className="line-items">
                    {group.entries.map((entry) => (
                      <li key={entry.id}>
                        <span>
                          {entry.date} • {entry.title} {entry.jobsite ? `• ${entry.jobsite}` : ''}
                        </span>
                        <span>{money((entry.minutes / 60) * entry.rate)}</span>
                      </li>
                    ))}
                  </ul>
                  <textarea
                    className="summary-output"
                    readOnly
                    rows={7}
                    value={buildInvoiceSummary(
                      group.customer,
                      group.entries,
                      group.totalMinutes,
                      group.totalAmount,
                    )}
                  />
                  <div className="button-row">
                    <button
                      className="ghost-button"
                      onClick={() => copyInvoiceSummary(group.customer.id)}
                      type="button"
                    >
                      {copiedSummaryId === group.customer.id ? 'Copied summary' : 'Copy summary'}
                    </button>
                    <button
                      className="primary-button"
                      onClick={() => createInvoiceSnapshot(group.customer.id)}
                      type="button"
                    >
                      Create billing snapshot
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          <div className="stack">
            {state.invoices.length > 0 && (
              <>
                <div className="panel__heading">
                  <div>
                    <p className="eyebrow">Snapshot history</p>
                    <h2>Closed billing runs</h2>
                  </div>
                </div>
                {state.invoices.map((invoice) => (
                  <article className="history-card" key={invoice.id}>
                    <div>
                      <h3>{customerMap.get(invoice.customerId)?.name}</h3>
                      <p>{new Date(invoice.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="history-card__meta">
                      <span>{invoice.totalHours}h</span>
                      <strong>{money(invoice.totalAmount)}</strong>
                    </div>
                  </article>
                ))}
              </>
            )}
          </div>
        </section>

        <section className="panel panel--wide">
          <div className="panel__heading">
            <div>
              <p className="eyebrow">Repeat-work loop</p>
              <h2>Use recent work to drive follow-up and rebooking</h2>
            </div>
          </div>

          <div className="signal-grid">
            {customerReports.length === 0 ? (
              <article className="empty-state">
                <h3>No signals yet</h3>
                <p>Signals appear once a customer has enough work history to interpret.</p>
              </article>
            ) : (
              customerReports.map((report) => (
                <article
                  className={`signal-card signal-card--${
                    report.momentum === 'expand'
                      ? 'good'
                      : report.momentum === 'recover'
                        ? 'warn'
                        : 'neutral'
                  }`}
                  key={report.customerId}
                >
                  <p className="signal-card__label">
                    {report.momentum === 'expand'
                      ? 'Repeat-work opening'
                      : report.momentum === 'recover'
                        ? 'Dormant customer risk'
                        : 'Customer follow-up'}
                  </p>
                  <h3>{customerMap.get(report.customerId)?.name}</h3>
                  <p>{report.summary}</p>
                  <p className="signal-card__next">
                    <strong>Next move:</strong> {report.nextAction}
                  </p>
                  <ul className="story-points">
                    {report.proofPoints.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <div className="signal-card__footer">
                    <span>{report.themes.join(', ') || 'No themes yet'}</span>
                    <button
                      className="ghost-button"
                      onClick={() => copyCustomerStory(report.customerId)}
                      type="button"
                    >
                      {copiedStoryId === report.customerId ? 'Copied report' : 'Copy report'}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
