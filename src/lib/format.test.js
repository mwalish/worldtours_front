import { addDays, money, nightsBetween, priceOf, titleCase } from './format';

describe('format helpers', () => {
  it('formats money with a symbol and trims whole numbers', () => {
    expect(money(120, 'USD')).toBe('$120');
    expect(money('1234.5', 'KES')).toBe('KSh 1,234.50');
    expect(money('x')).toBe('—');
  });
  it('prefers the converted display price', () => {
    expect(priceOf({ base_price: '100', currency: 'USD', display_price: { amount: '12900', currency: 'KES' } })).toBe('KSh 12,900');
    expect(priceOf({ base_price: '100', currency: 'USD' })).toBe('$100');
  });
  it('does date maths without timezone drift', () => {
    expect(nightsBetween('2026-12-01', '2026-12-04')).toBe(3);
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
  });
  it('title-cases api codes', () => expect(titleCase('awaiting_payment')).toBe('Awaiting Payment'));
});
