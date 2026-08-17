import { computeOpportunityStatus, slugify } from '../src/utils/opportunityStatus';

describe('computeOpportunityStatus', () => {
  const now = new Date('2026-08-17T00:00:00.000Z');

  it('returns CLOSED when the deadline has passed', () => {
    const deadline = new Date('2026-08-16T00:00:00.000Z');
    expect(computeOpportunityStatus(deadline, now)).toBe('CLOSED');
  });

  it('returns URGENT when the deadline is within 3 days', () => {
    const deadline = new Date('2026-08-19T00:00:00.000Z');
    expect(computeOpportunityStatus(deadline, now)).toBe('URGENT');
  });

  it('returns CLOSING_SOON when the deadline is within 14 days', () => {
    const deadline = new Date('2026-08-28T00:00:00.000Z');
    expect(computeOpportunityStatus(deadline, now)).toBe('CLOSING_SOON');
  });

  it('returns OPEN when the deadline is far away', () => {
    const deadline = new Date('2026-12-01T00:00:00.000Z');
    expect(computeOpportunityStatus(deadline, now)).toBe('OPEN');
  });
});

describe('slugify', () => {
  it('produces a url-safe slug with a random suffix', () => {
    const slug = slugify('Mastercard Foundation Scholars Program!');
    expect(slug).toMatch(/^mastercard-foundation-scholars-program-[a-z0-9]{6}$/);
  });
});
