import { buildWaHref, fmtCount, isPast, isUpcoming, lastDay, filterConcerts, sortConcerts, timeAgo, getGoogleCalendarUrl, getShareText } from './helpers';
import { Concert } from '../types';

const DAY = 86400000;
const mk = (o: Partial<Concert> = {}): Concert => ({
  id: 'c1', artist: 'Artist', tour: 'Tour', genre: 'pop', emoji: '🎵', dates: ['1 Jan 2030'], rawDate: new Date('2030-01-01T12:00:00Z'),
  time: '19:00', venue: 'GBK', city: 'Senayan, Jakarta Pusat', promotor: 'P', ticketPlatform: 'T', ticketUrl: '', priceRange: 'Rp 1jt', priceMin: 1000000, priceMax: 2000000,
  ticketCategories: [], confirmStatus: 'confirmed', hot: false, description: '', sources: [], ...o,
} as Concert);

describe('isPast / isUpcoming', () => {
  afterEach(() => jest.useRealTimers());
  it('future concert is upcoming', () => expect(isUpcoming(mk())).toBe(true));
  it('cancelled concert is never upcoming, even in the future', () => {
    expect(isPast(mk({ confirmStatus: 'cancelled' }))).toBe(true);
  });
  it('uses the current time on every call (not frozen at import)', () => {
    const c = mk({ rawDate: new Date('2030-01-01T00:00:00Z') });
    jest.useFakeTimers().setSystemTime(new Date('2029-12-31T00:00:00Z'));
    expect(isPast(c)).toBe(false);
    jest.setSystemTime(new Date('2030-01-03T00:00:00Z'));
    expect(isPast(c)).toBe(true);
  });
  it('stays upcoming until 24:00 WIB (17:00 UTC) of the last day', () => {
    const c = mk({ rawDate: new Date('2030-01-01T00:00:00Z') });
    jest.useFakeTimers().setSystemTime(new Date('2030-01-01T16:59:00Z'));
    expect(isPast(c)).toBe(false);
    jest.setSystemTime(new Date('2030-01-01T17:01:00Z'));
    expect(isPast(c)).toBe(true);
  });
  it('multi-date concert ends on the last listed date', () => {
    const c = mk({ dates: ['1', '2', '3'], rawDate: new Date('2030-01-01T00:00:00Z') });
    expect(lastDay(c).getTime()).toBe(new Date('2030-01-01T00:00:00Z').getTime() + 2 * DAY);
  });
  it('explicit endDate wins', () => {
    const end = new Date('2030-02-01T00:00:00Z');
    expect(lastDay(mk({ endDate: end, dates: ['a', 'b'] }))).toBe(end);
  });
});

describe('buildWaHref', () => {
  it.each([
    ['0812-3456-7890', 'https://wa.me/6281234567890'],
    ['+62 812 3456 7890', 'https://wa.me/6281234567890'],
    ['6281234567890', 'https://wa.me/6281234567890'],
    ['81234567890', 'https://wa.me/6281234567890'],
  ])('%s', (input, out) => expect(buildWaHref(input)).toBe(out));
  it.each(['', 'abc', '12345'])('rejects %j', (input) => expect(buildWaHref(input)).toBeNull());
});

describe('fmtCount', () => {
  it.each([[0, '0'], [999, '999'], [1000, '1k'], [1500, '1.5k'], [12345, '12.3k']])('%i -> %s', (n, out) => expect(fmtCount(n)).toBe(out));
});

describe('timeAgo', () => {
  afterEach(() => jest.useRealTimers());
  it('formats minutes, hours, days and old dates', () => {
    jest.useFakeTimers().setSystemTime(new Date('2030-06-01T12:00:00Z'));
    expect(timeAgo('2030-06-01T11:59:50Z')).toBe('Baru saja');
    expect(timeAgo('2030-06-01T11:30:00Z')).toBe('30 menit lalu');
    expect(timeAgo('2030-06-01T09:00:00Z')).toBe('3 jam lalu');
    expect(timeAgo('2030-05-29T12:00:00Z')).toBe('3 hari lalu');
    expect(timeAgo('2030-01-01T12:00:00Z')).toMatch(/Jan/);
  });
  it('future dates show Baru saja', () => {
    jest.useFakeTimers().setSystemTime(new Date('2030-06-01T12:00:00Z'));
    expect(timeAgo('2030-06-02T12:00:00Z')).toBe('Baru saja');
  });
});

describe('filterConcerts', () => {
  const list = [
    mk({ id: 'a', artist: 'Coldplay', city: 'Jakarta', genre: 'rock' }),
    mk({ id: 'b', artist: 'BTS', city: 'Bali', genre: 'kpop', confirmStatus: 'rumor' }),
    mk({ id: 'c', artist: 'Old', confirmStatus: 'cancelled' }),
  ];
  it('searches artist, venue, city case-insensitively', () => {
    expect(filterConcerts(list, 'all' as never, 'cold', new Set()).map((c) => c.id)).toEqual(['a']);
    expect(filterConcerts(list, 'all' as never, 'BALI', new Set()).map((c) => c.id)).toEqual(['b']);
  });
  it('ignores blank search', () => expect(filterConcerts(list, 'all' as never, '   ', new Set())).toHaveLength(3));
  it('filters by status, genre, wishlist, past', () => {
    expect(filterConcerts(list, 'rumor', '', new Set()).map((c) => c.id)).toEqual(['b']);
    expect(filterConcerts(list, 'kpop', '', new Set()).map((c) => c.id)).toEqual(['b']);
    expect(filterConcerts(list, 'wishlist', '', new Set(['a'])).map((c) => c.id)).toEqual(['a']);
    expect(filterConcerts(list, 'past', '', new Set()).map((c) => c.id)).toEqual(['c']);
  });
  it('does not mutate input', () => {
    const copy = [...list];
    filterConcerts(list, 'rumor', '', new Set());
    expect(list).toEqual(copy);
  });
});

describe('sortConcerts', () => {
  const l = [
    mk({ id: 'x', artist: 'B', rawDate: new Date('2030-03-01'), priceMin: 500, priceMax: 900 }),
    mk({ id: 'y', artist: 'A', rawDate: new Date('2030-01-01'), priceMin: 100, priceMax: 3000 }),
    mk({ id: 'z', artist: 'C', rawDate: new Date('2030-02-01'), priceMin: 0, priceMax: 0 }),
  ];
  it('by date', () => {
    expect(sortConcerts(l, 'date-asc').map((c) => c.id)).toEqual(['y', 'z', 'x']);
    expect(sortConcerts(l, 'date-desc').map((c) => c.id)).toEqual(['x', 'z', 'y']);
  });
  it('by price puts unknown (0) prices last when ascending', () => {
    expect(sortConcerts(l, 'price-asc').map((c) => c.id)).toEqual(['y', 'x', 'z']);
    expect(sortConcerts(l, 'price-desc').map((c) => c.id)).toEqual(['y', 'x', 'z']);
  });
  it('by name and without mutating input', () => {
    expect(sortConcerts(l, 'name-asc').map((c) => c.id)).toEqual(['y', 'x', 'z']);
    expect(l.map((c) => c.id)).toEqual(['x', 'y', 'z']);
  });
});

describe('getGoogleCalendarUrl / getShareText', () => {
  it('returns null for rumors', () => expect(getGoogleCalendarUrl(mk({ confirmStatus: 'rumor' }))).toBeNull());
  it('uses the concert city, not a hardcoded one', () => {
    const url = getGoogleCalendarUrl(mk({ city: 'Tangerang' }))!;
    expect(decodeURIComponent(url)).toContain('Live in Tangerang');
    expect(decodeURIComponent(getGoogleCalendarUrl(mk())!)).toContain('Live in Jakarta Pusat');
  });
  it('encodes a 3-hour window in UTC basic format', () => {
    const url = getGoogleCalendarUrl(mk({ rawDate: new Date('2030-01-01T12:00:00Z') }))!;
    expect(url).toContain('dates=20300101T120000Z/20300101T150000Z');
  });
  it('share text reflects status', () => {
    expect(getShareText(mk({ confirmStatus: 'cancelled' }))).toContain('Dibatalkan');
    expect(getShareText(mk({ confirmStatus: 'rumor' }))).toContain('Rumor');
  });
});
