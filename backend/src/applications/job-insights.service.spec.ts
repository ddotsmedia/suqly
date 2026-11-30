import { JobInsightsService } from './job-insights.service';

function setup() {
  const query = jest.fn(async (sql: string) => {
    if (sql.includes('AS "newToday"')) return [{ jobs: 12, newToday: 3, withVisa: 5, remote: 1, walkIns: 2 }];
    if (sql.includes("attributes->>'sector'")) return [{ key: 'driving', n: '7' }, { key: 'sales', n: '5' }];
    if (sql.includes('emirate AS key')) return [{ key: 'dubai', n: '9' }];
    if (sql.includes('JOIN listings')) return [{ slug: 'acme', companyName: 'Acme', emirate: 'dubai', jobs: '4' }];
    if (sql.includes('FROM employer_profiles WHERE')) return [{ n: '2' }];
    if (sql.includes('SELECT id FROM listings')) return [{ id: '1' }];
    return [];
  });
  const repo = { query, find: jest.fn(async () => [{ id: 1, title: 'Walk-in: drivers' }]) };
  return { service: new JobInsightsService(repo as any), query };
}

describe('JobInsightsService.overview', () => {
  it('returns hub numbers with counts as numbers, and caches them', async () => {
    const { service, query } = setup();
    const data: any = await service.overview();
    expect(data.totals).toEqual({ jobs: 12, newToday: 3, withVisa: 5, remote: 1, walkIns: 2, verifiedEmployers: 2 });
    expect(data.bySector).toEqual([{ key: 'driving', count: 7 }, { key: 'sales', count: 5 }]);
    expect(data.employers[0]).toEqual({ slug: 'acme', companyName: 'Acme', emirate: 'dubai', jobs: 4 });
    expect(data.walkIns).toHaveLength(1);
    const calls = query.mock.calls.length;
    await service.overview();
    expect(query.mock.calls.length).toBe(calls);
  });
});
