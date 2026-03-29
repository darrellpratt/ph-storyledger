import { sampleState } from './sample-data';
import { buildInvoiceSummary, getBillingQueue } from './selectors';

describe('getBillingQueue', () => {
  it('sorts unbilled customers by descending total amount', () => {
    const queue = getBillingQueue(sampleState);

    expect(queue).toHaveLength(2);
    expect(queue.map((group) => group.customer.id)).toEqual(['cust-maple', 'cust-river']);
  });
});

describe('buildInvoiceSummary', () => {
  it('includes customer details and totals for invoice copy', () => {
    const [group] = getBillingQueue(sampleState);
    const summary = buildInvoiceSummary(
      group.customer,
      group.entries,
      group.totalMinutes,
      group.totalAmount,
    );

    expect(summary).toContain('Invoice summary for Maple Street Kitchen');
    expect(summary).toContain('Primary contact: Derrick Shaw');
    expect(summary).toContain('Total due: $608');
  });
});
