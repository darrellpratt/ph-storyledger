import type {
  AiJobSummary,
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
  const lines = sortedEntries.map((entry) => {
    const lineHours = hoursFromMinutes(entry.minutes);
    const lineAmount = money((entry.minutes / 60) * entry.rate);
    const jobsiteLabel = entry.jobsite ? ` @ ${entry.jobsite}` : '';
    return `- ${entry.date}: ${entry.title}${jobsiteLabel} (${lineHours}h @ ${money(entry.rate)}/hr) ${lineAmount}`;
  });

  return [
    `Invoice summary for ${customer.name}`,
    `Primary contact: ${customer.owner}`,
    `Jobsite: ${customer.siteName || 'No jobsite recorded'}`,
    `Billing window: ${dateRange}`,
    `Current scope: ${customer.focus || 'No scope recorded'}`,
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

export function countPhotoEvidence(entries: WorkEntry[]) {
  return entries.reduce((sum, entry) => sum + entry.photos.length, 0);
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
      headline: `${customer.name} has no job history yet`,
      summary: `No work has been logged for ${customer.name}. Start with the first completed visit, estimate follow-up, or site touchpoint so billing and repeat-work follow-up can build from real history.`,
      nextAction: 'Log the first completed work item, estimate visit, or customer check-in.',
      proofPoints: [
        `Stage: ${customer.stage}`,
        `Default rate: ${money(customer.defaultRate)}/hr`,
        `Primary jobsite: ${customer.siteName || 'No jobsite recorded'}`,
        `Current scope: ${customer.focus || 'No scope recorded'}`,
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
      headline: `${customer.name} needs a follow-up call`,
      summary: `${customer.name} has gone ${lastTouchDays} days without a touch while the account still reflects ${totalHours} hours of prior field work. Use the existing job history to reopen a concrete conversation.`,
      nextAction: `Send a check-in anchored in ${themes.join(', ') || 'the latest completed work'} and offer a low-friction next service step.`,
      proofPoints: [
        `${totalHours} total logged hours across ${entries.length} entries`,
        `${nonBillableHours} non-billable hours suggest estimate or follow-up work`,
        `${countPhotoEvidence(entries)} photo evidence notes captured`,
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
      headline: `${customer.name} is ready for the next job`,
      summary: `${customer.name} has recent field traction with ${billableHours} billable hours logged in the latest work window. Turn that momentum into a repeat booking, maintenance plan, or adjacent service offer.`,
      nextAction: `Propose a follow-on job around ${themes.join(', ') || 'the strongest recent work theme'}.`,
      proofPoints: [
        `${openBillableHours} unbilled hours currently open`,
        `${money(openBillableAmount)} still available to invoice`,
        `${countPhotoEvidence(entries)} proof photos logged across recent visits`,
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
    headline: `${customer.name} is in a maintain-and-book-again phase`,
    summary: `${customer.name} has enough recent history to support both billing and customer management, but the account still needs a clear next service move.`,
    nextAction: `Turn ${themes.join(', ') || 'recent field work'} into a defined next step, maintenance reminder, or follow-on estimate.`,
    proofPoints: [
      `${billableHours} billable hours and ${nonBillableHours} non-billable hours logged`,
      `${money(openBillableAmount)} remains unbilled`,
      `${countPhotoEvidence(entries)} photo evidence notes on file`,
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
    `${customer.name} service story report`,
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

export function buildAiJobSummary(
  customer: Customer,
  report: CustomerStoryReport,
  entries: WorkEntry[],
): AiJobSummary {
  return {
    customer: {
      id: customer.id,
      name: customer.name,
      owner: customer.owner,
      stage: customer.stage,
    },
    jobsite: {
      name: customer.siteName,
      address: customer.siteAddress,
      accessNotes: customer.accessNotes,
    },
    reportingWindow: report.periodLabel,
    story: {
      momentum: report.momentum,
      headline: report.headline,
      summary: report.summary,
      nextAction: report.nextAction,
      proofPoints: report.proofPoints,
      themes: report.themes,
    },
    billing: {
      openBillableHours: report.openBillableHours,
      openBillableAmount: report.openBillableAmount,
      totalTrackedHours: report.totalHours,
    },
    recentEntries: sortEntriesByDateDesc(entries).slice(0, 5).map((entry) => ({
      id: entry.id,
      date: entry.date,
      title: entry.title,
      billable: entry.billable,
      hours: hoursFromMinutes(entry.minutes),
      rate: entry.rate,
      jobsite: entry.jobsite,
      scope: entry.scope,
      siteStatus: entry.siteStatus,
      nextStep: entry.nextStep,
      tags: entry.tags,
      photoProof: entry.photos.map((photo) => `${photo.label}: ${photo.focus}`),
    })),
  };
}

export function buildAiJobSummaryText(
  customer: Customer,
  report: CustomerStoryReport,
  entries: WorkEntry[],
) {
  return JSON.stringify(buildAiJobSummary(customer, report, entries), null, 2);
}

export function getSignals(state: AppState): CustomerSignal[] {
  return getCustomerReports(state)
    .filter((report) => report.momentum !== 'steady')
    .map((report) => ({
      customerId: report.customerId,
      label: report.momentum === 'expand' ? 'Repeat-work opening' : 'Dormant customer risk',
      detail: report.nextAction,
      tone: report.momentum === 'expand' ? 'good' : 'warn',
    }));
}

export function getMetrics(state: AppState, signals: CustomerSignal[]) {
  const trackedMinutes = state.entries.reduce((sum, entry) => sum + entry.minutes, 0);
  const unbilledValue = state.entries
    .filter((entry) => entry.billable && !entry.billedAt)
    .reduce((sum, entry) => sum + (entry.minutes / 60) * entry.rate, 0);

  return {
    activeCustomers: state.customers.filter((customer) => customer.stage === 'active').length,
    trackedHours: hoursFromMinutes(trackedMinutes),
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
      photoCount: 0,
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
    photoCount: countPhotoEvidence(entries),
    themes: summarizeTags(entries, 3),
  };
}
