import type {
  AppState,
  BillingGroup,
  Customer,
  CustomerInsight,
  CustomerSignal,
  CustomerStoryReport,
  WorkEntry,
} from './types';

export function money(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function hoursFromMinutes(minutes: number) {
  return Math.round((minutes / 60) * 10) / 10;
}

export function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function diffDays(dateString: string) {
  const now = new Date();
  const target = new Date(dateString);
  return Math.floor((now.getTime() - target.getTime()) / (24 * 60 * 60 * 1000));
}

export function buildInvoiceSummary(
  customer: Customer,
  entries: WorkEntry[],
  totalMinutes: number,
  totalAmount: number,
) {
  const sortedEntries = sortEntriesByDateDesc(entries);
  const dateRange = getEntryDateRangeLabel(sortedEntries);
  const lines = entries.map((entry) => {
    const lineHours = hoursFromMinutes(entry.minutes);
    const lineAmount = money((entry.minutes / 60) * entry.rate);
    return `- ${entry.date}: ${entry.title} (${lineHours}h @ ${money(entry.rate)}/hr) ${lineAmount}`;
  });

  return [
    `Invoice summary for ${customer.name}`,
    `Primary contact: ${customer.owner}`,
    `Billing window: ${dateRange}`,
    `Current focus: ${customer.focus || 'No focus recorded'}`,
    '',
    ...lines,
    '',
    `Total hours: ${hoursFromMinutes(totalMinutes)}h`,
    `Total due: ${money(totalAmount)}`,
  ].join('\n');
}

export function groupEntriesByCustomer(entries: WorkEntry[]) {
  return entries.reduce<Record<string, WorkEntry[]>>((groups, entry) => {
    groups[entry.customerId] = groups[entry.customerId] ? [...groups[entry.customerId], entry] : [entry];
    return groups;
  }, {});
}

export function sortEntriesByDateDesc(entries: WorkEntry[]) {
  return [...entries].sort((left, right) => right.date.localeCompare(left.date));
}

export function getRecentEntries(entries: WorkEntry[], limit = 6) {
  return sortEntriesByDateDesc(entries).slice(0, limit);
}

function getEntryDateRangeLabel(entries: WorkEntry[]) {
  if (entries.length === 0) {
    return 'No logged work';
  }

  const sortedEntries = sortEntriesByDateDesc(entries);
  const latest = sortedEntries[0].date;
  const earliest = sortedEntries[sortedEntries.length - 1].date;

  return latest === earliest ? latest : `${earliest} to ${latest}`;
}

function summarizeTags(entries: WorkEntry[], limit: number) {
  return Object.entries(
    entries.flatMap((entry) => entry.tags).reduce<Record<string, number>>((accumulator, tag) => {
      accumulator[tag] = (accumulator[tag] ?? 0) + 1;
      return accumulator;
    }, {}),
  )
    .sort((left, right) => right[1] - left[1])
    .slice(0, limit)
    .map(([tag]) => tag);
}

export function getBillingQueue(state: AppState): BillingGroup[] {
  return state.customers
    .map((customer) => {
      const unbilledEntries = state.entries.filter(
        (entry) => entry.customerId === customer.id && entry.billable && !entry.billedAt,
      );
      const totalMinutes = unbilledEntries.reduce((sum, entry) => sum + entry.minutes, 0);
      const totalAmount = unbilledEntries.reduce((sum, entry) => sum + (entry.minutes / 60) * entry.rate, 0);

      return {
        customer,
        entries: sortEntriesByDateDesc(unbilledEntries),
        totalMinutes,
        totalAmount,
      };
    })
    .filter((group) => group.entries.length > 0)
    .sort((left, right) => right.totalAmount - left.totalAmount);
}

export function getCustomerReport(state: AppState, customerId: string): CustomerStoryReport | null {
  const customer = state.customers.find((candidate) => candidate.id === customerId);

  if (!customer) {
    return null;
  }

  const entries = sortEntriesByDateDesc(state.entries.filter((entry) => entry.customerId === customer.id));
  const billableMinutes = entries
    .filter((entry) => entry.billable)
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const nonBillableMinutes = entries
    .filter((entry) => !entry.billable)
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const openBillableMinutes = entries
    .filter((entry) => entry.billable && !entry.billedAt)
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const openBillableAmount = entries
    .filter((entry) => entry.billable && !entry.billedAt)
    .reduce((sum, entry) => sum + (entry.minutes / 60) * entry.rate, 0);
  const lastTouchDays = entries[0] ? diffDays(entries[0].date) : null;
  const themes = summarizeTags(entries, 3);
  const billableHours = hoursFromMinutes(billableMinutes);
  const nonBillableHours = hoursFromMinutes(nonBillableMinutes);
  const openBillableHours = hoursFromMinutes(openBillableMinutes);
  const totalHours = hoursFromMinutes(billableMinutes + nonBillableMinutes);
  const periodLabel = getEntryDateRangeLabel(entries);

  if (entries.length === 0) {
    return {
      customerId: customer.id,
      momentum: 'steady',
      headline: `${customer.name} has no delivery story yet`,
      summary: `No work has been logged for ${customer.name}. Start with the first scoped delivery or relationship touchpoint so billing and follow-up can build from real history.`,
      nextAction: 'Log the first scoped work item or check-in against this customer.',
      proofPoints: [
        `Stage: ${customer.stage}`,
        `Default rate: ${money(customer.defaultRate)}/hr`,
        `Focus: ${customer.focus || 'No focus recorded'}`,
      ],
      themes: [],
      lastTouchDays: null,
      openBillableHours: 0,
      openBillableAmount: 0,
      totalHours: 0,
      periodLabel,
    };
  }

  if ((customer.stage === 'at-risk' || (lastTouchDays ?? 0) >= 14) && totalHours > 0) {
    return {
      customerId: customer.id,
      momentum: 'recover',
      headline: `${customer.name} needs a reactivation move`,
      summary: `${customer.name} has gone ${lastTouchDays} days without a touch while the account still reflects ${totalHours} hours of prior delivery. Use the existing work to reopen a concrete conversation.`,
      nextAction: `Send a check-in anchored in ${themes.join(', ') || 'the latest delivered work'} and offer a low-friction next step.`,
      proofPoints: [
        `${totalHours} total logged hours across ${entries.length} entries`,
        `${nonBillableHours} non-billable hours suggest relationship maintenance work`,
        `Most recent activity window: ${periodLabel}`,
      ],
      themes,
      lastTouchDays,
      openBillableHours,
      openBillableAmount,
      totalHours,
      periodLabel,
    };
  }

  if (customer.stage === 'active' && billableHours >= 3 && (lastTouchDays ?? 99) <= 7) {
    return {
      customerId: customer.id,
      momentum: 'expand',
      headline: `${customer.name} has expansion momentum`,
      summary: `${customer.name} has recent delivery traction with ${billableHours} billable hours logged in the latest work window. Package the momentum into the next upsell or scope expansion conversation.`,
      nextAction: `Propose a follow-on package around ${themes.join(', ') || 'the strongest recent work theme'}.`,
      proofPoints: [
        `${openBillableHours} unbilled hours currently open`,
        `${money(openBillableAmount)} still available to invoice`,
        `Recent work window: ${periodLabel}`,
      ],
      themes,
      lastTouchDays,
      openBillableHours,
      openBillableAmount,
      totalHours,
      periodLabel,
    };
  }

  return {
    customerId: customer.id,
    momentum: 'steady',
    headline: `${customer.name} is in a maintain-and-convert phase`,
    summary: `${customer.name} has enough recent history to support both billing and account management, but the account still needs a clear next commercial move.`,
    nextAction: `Turn ${themes.join(', ') || 'recent delivery'} into a defined next step or retainer conversation.`,
    proofPoints: [
      `${billableHours} billable hours and ${nonBillableHours} non-billable hours logged`,
      `${money(openBillableAmount)} remains unbilled`,
      `Recent work window: ${periodLabel}`,
    ],
    themes,
    lastTouchDays,
    openBillableHours,
    openBillableAmount,
    totalHours,
    periodLabel,
  };
}

export function getCustomerReports(state: AppState): CustomerStoryReport[] {
  return state.customers
    .map((customer) => getCustomerReport(state, customer.id))
    .filter((report): report is CustomerStoryReport => Boolean(report))
    .sort((left, right) => {
      const score = { recover: 0, expand: 1, steady: 2 } as const;
      return score[left.momentum] - score[right.momentum];
    });
}

export function buildCustomerStorySummary(customer: Customer, report: CustomerStoryReport) {
  return [
    `${customer.name} story report`,
    `Primary contact: ${customer.owner}`,
    `Stage: ${customer.stage}`,
    `Momentum: ${report.momentum}`,
    `Recent work window: ${report.periodLabel}`,
    '',
    report.headline,
    report.summary,
    '',
    `Next move: ${report.nextAction}`,
    '',
    'Proof points:',
    ...report.proofPoints.map((point) => `- ${point}`),
    '',
    `Themes: ${report.themes.join(', ') || 'No recurring themes yet'}`,
    `Open billable pipeline: ${report.openBillableHours}h / ${money(report.openBillableAmount)}`,
  ].join('\n');
}

export function getSignals(state: AppState): CustomerSignal[] {
  return getCustomerReports(state)
    .filter((report) => report.momentum !== 'steady')
    .map((report) => ({
      customerId: report.customerId,
      label: report.momentum === 'expand' ? 'Upsell opening' : 'Remarketing risk',
      detail: report.nextAction,
      tone: report.momentum === 'expand' ? 'good' : 'warn',
    }));
}

export function getMetrics(state: AppState, signals: CustomerSignal[]) {
  const billableMinutes = state.entries
    .filter((entry) => entry.billable)
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const unbilledValue = state.entries
    .filter((entry) => entry.billable && !entry.billedAt)
    .reduce((sum, entry) => sum + (entry.minutes / 60) * entry.rate, 0);

  return {
    activeCustomers: state.customers.filter((customer) => customer.stage === 'active').length,
    trackedHours: hoursFromMinutes(billableMinutes),
    unbilledValue,
    signalCount: signals.length,
  };
}

export function getCustomerInsight(state: AppState, customerId: string): CustomerInsight {
  const customer = state.customers.find((candidate) => candidate.id === customerId) ?? null;

  if (!customer) {
    return {
      customer: null,
      entries: [],
      billableMinutes: 0,
      unbilledMinutes: 0,
      unbilledValue: 0,
      themes: [],
    };
  }

  const entries = sortEntriesByDateDesc(state.entries.filter((entry) => entry.customerId === customer.id));
  const billableMinutes = entries
    .filter((entry) => entry.billable)
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const unbilledMinutes = entries
    .filter((entry) => entry.billable && !entry.billedAt)
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const unbilledValue = entries
    .filter((entry) => entry.billable && !entry.billedAt)
    .reduce((sum, entry) => sum + (entry.minutes / 60) * entry.rate, 0);

  return {
    customer,
    entries,
    billableMinutes,
    unbilledMinutes,
    unbilledValue,
    themes: summarizeTags(entries, 3),
  };
}
