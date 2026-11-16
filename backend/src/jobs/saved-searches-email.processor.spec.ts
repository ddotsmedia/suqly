import { SavedSearchesEmailProcessor } from './saved-searches-email.processor';
import { browseFilters } from '../listings/saved-searches.service';

describe('saved search alerts', () => {
  it('turns stored query and filters into browse filters', () => {
    expect(browseFilters({ q: ' camry ' }, { emirate: 'dubai', page: 3 })).toEqual({ emirate: 'dubai', q: 'camry' });
    expect(browseFilters('iphone', null)).toEqual({ q: 'iphone' });
    expect(browseFilters({}, { category: 'motors' })).toEqual({ category: 'motors' });
  });

  function setup(fresh: any[]) {
    const search = { id: 4, userId: 5, name: 'Toyota Dubai', query: { q: 'toyota' }, filters: { emirate: 'dubai' }, lastAlertSent: null, createdAt: new Date('2026-11-10'), user: { email: 'b@x.ae' } };
    const saved = { findDueForEmailAlert: jest.fn(async () => [search]), newListingsFor: jest.fn(async () => fresh), markAlertSent: jest.fn() };
    const email = { sendSavedSearchAlert: jest.fn() };
    const notifications = { create: jest.fn((x) => x), save: jest.fn(async (x) => x) };
    const job = new SavedSearchesEmailProcessor(saved as any, email as any, notifications as any);
    return { job, saved, email, notifications, search };
  }

  it('notifies in the app and by email, then records the alert', async () => {
    const { job, saved, email, notifications, search } = setup([{ title: 'Camry 2020' }, { title: 'Corolla 2019' }]);
    expect(await job.processDailyEmailAlerts()).toEqual({ checked: 1, alerted: 1 });
    expect(saved.newListingsFor).toHaveBeenCalledWith(search, search.createdAt);
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 5, title: '2 new ads for "Toyota Dubai"', body: 'Camry 2020 · Corolla 2019' }));
    expect(email.sendSavedSearchAlert).toHaveBeenCalledWith('b@x.ae', 'Toyota Dubai', 2, expect.any(Array));
    expect(saved.markAlertSent).toHaveBeenCalledWith(4);
  });

  it('stays quiet when nothing new matched', async () => {
    const { job, notifications, saved } = setup([]);
    expect(await job.processDailyEmailAlerts()).toEqual({ checked: 1, alerted: 0 });
    expect(notifications.save).not.toHaveBeenCalled();
    expect(saved.markAlertSent).not.toHaveBeenCalled();
  });
});
