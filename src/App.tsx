import { FormEvent, useEffect, useMemo, useState } from 'react';
import { initialCustomerForm, initialEntryForm, type CustomerForm, type EntryForm } from './domain/forms';
import { sampleState } from './domain/sample-data';
import {
  buildInvoiceSummary,
  buildCustomerStorySummary,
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

function getInitialState() {
  const state = loadState();
  const firstCustomerId = state.customers[0]?.id ?? '';

  return {
    state,
    selectedCustomerId: firstCustomerId,
    entryForm: initialEntryForm(firstCustomerId),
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

  useEffect(() => {
    persistState(state);
  }, [state]);

  useEffect(() => {
    if (!state.customers.some((customer) => customer.id === entryForm.customerId)) {
      setEntryForm(initialEntryForm(state.customers[0]?.id ?? ''));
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
  const selectedCustomerUnbilledMinutes = selectedCustomerInsight.unbilledMinutes;
  const selectedCustomerUnbilledValue = selectedCustomerInsight.unbilledValue;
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
    Number.isFinite(parsedCustomerRate) &&
    parsedCustomerRate > 0;
  const canSubmitEntry =
    hasCustomers &&
    Boolean(selectedEntryCustomer) &&
    entryForm.title.trim().length > 0 &&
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
    setEntryForm(initialEntryForm(customer.id));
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
      billedAt: null,
    };

    setState((current) => ({
      ...current,
      entries: [entry, ...current.entries],
    }));
    setSelectedCustomerId(entry.customerId);
    setEntryForm(initialEntryForm(entryForm.customerId));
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

  function resetSampleData() {
    setState(sampleState);
    setCustomerForm(initialCustomerForm);
    setEntryForm(initialEntryForm(sampleState.customers[0]?.id ?? ''));
    setSelectedCustomerId(sampleState.customers[0]?.id ?? '');
    setCopiedSummaryId(null);
    setCopiedStoryId(null);
  }

  return (
    <div className="shell">
      <header className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Story Ledger</p>
          <h1>Track the work. Bill the work. Reuse the history to grow the account.</h1>
          <p className="hero__lede">
            A narrow operating console for small service businesses that need daily logging,
            invoice-ready summaries, and the first layer of customer follow-up signals.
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
          <span>Tracked billable hours</span>
          <strong>{metrics.trackedHours}</strong>
        </article>
        <article className="stat-card">
          <span>Unbilled pipeline</span>
          <strong>{money(metrics.unbilledValue)}</strong>
        </article>
        <article className="stat-card">
          <span>Growth signals</span>
          <strong>{metrics.signalCount}</strong>
        </article>
      </section>

      <main className="main-grid">
        <section className="panel">
          <div className="panel__heading">
            <div>
              <p className="eyebrow">Customers</p>
              <h2>Create the account record once</h2>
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
                placeholder="Northwind Advisory"
              />
            </label>
            <label>
              Primary owner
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
                  placeholder="150"
                />
              </label>
            </div>
            <label>
              Current focus
              <textarea
                value={customerForm.focus}
                onChange={(event) =>
                  setCustomerForm((current) => ({ ...current, focus: event.target.value }))
                }
                rows={3}
                placeholder="What are they trying to achieve next?"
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
                      <p>{customer.owner}</p>
                    </div>
                    <span className={`badge badge--${customer.stage}`}>{customer.stage}</span>
                  </div>
                  <p>{customer.focus}</p>
                  <div className="customer-card__meta">
                    <span>{money(customer.defaultRate)}/hr default</span>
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
              <h2>Capture a work item in under a minute</h2>
            </div>
          </div>

          <form className="form" onSubmit={submitEntry}>
            <label>
              Customer
              <select
                disabled={!hasCustomers}
                value={entryForm.customerId}
                onChange={(event) =>
                  setEntryForm((current) => ({ ...current, customerId: event.target.value }))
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
                placeholder="Drafted ad angles for the win-back campaign"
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
                  placeholder="retention, offer, copy"
                />
              </label>
            </div>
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
              <p className="form-note">Add the first customer record before logging work.</p>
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
                        {customer?.name} • {entry.date}
                      </p>
                    </div>
                    <span className={`badge ${entry.billable ? 'badge--billable' : 'badge--internal'}`}>
                      {entry.billable ? 'billable' : 'non-billable'}
                    </span>
                  </div>
                  <div className="entry-card__meta">
                    <span>{hoursFromMinutes(entry.minutes)}h</span>
                    <span>{money(entry.rate)}/hr</span>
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
              <p className="eyebrow">Account workspace</p>
              <h2>Manage the customer record and recent story in one place</h2>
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
                      Primary owner
                      <input
                        value={selectedCustomer.owner}
                        onChange={(event) =>
                          updateCustomer(selectedCustomer.id, { owner: event.target.value })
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
                    Current focus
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
                  <p className="eyebrow">What the account is telling you</p>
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
                        {copiedStoryId === selectedCustomer.id ? 'Copied story report' : 'Copy story report'}
                      </button>
                    </>
                  )}
                </article>

                <div className="stack">
                  {selectedCustomerEntries.slice(0, 4).map((entry) => (
                    <article className="entry-card" key={entry.id}>
                      <div className="entry-card__top">
                        <div>
                          <h3>{entry.title}</h3>
                          <p>{entry.date}</p>
                        </div>
                        <span className={`badge ${entry.billable ? 'badge--billable' : 'badge--internal'}`}>
                          {entry.billable ? 'billable' : 'non-billable'}
                        </span>
                      </div>
                      <div className="entry-card__meta">
                        <span>{hoursFromMinutes(entry.minutes)}h</span>
                        <span>{money(entry.rate)}/hr</span>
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
              <p>Add a customer to start managing the account record.</p>
            </article>
          )}
        </section>

        <section className="panel panel--wide">
          <div className="panel__heading">
            <div>
              <p className="eyebrow">Billing queue</p>
              <h2>Convert work history into invoice-ready summaries</h2>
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
                          {entry.date} • {entry.title}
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
                      Create invoice snapshot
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
                    <h2>Closed billing moments</h2>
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
              <p className="eyebrow">Customer story loop</p>
              <h2>Use recent work to drive growth follow-up</h2>
            </div>
          </div>

          <div className="signal-grid">
            {customerReports.length === 0 ? (
              <article className="empty-state">
                <h3>No signals yet</h3>
                <p>Signals appear once customer history has enough activity to interpret.</p>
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
                      ? 'Upsell opening'
                      : report.momentum === 'recover'
                        ? 'Remarketing risk'
                        : 'Account follow-up'}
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
