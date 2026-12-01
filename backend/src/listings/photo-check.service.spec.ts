import { PhotoCheckService, COPIED_PHOTO_REASON } from './photo-check.service';

function make(opts: { own?: string[]; match?: number | null; open?: boolean; queryFails?: boolean } = {}) {
  const query = jest.fn(async (...args: [string, unknown[]?]) => {
    const [sql] = args;
    if (opts.queryFails) throw new Error('db down');
    if (sql.includes('WHERE i."listingId" = $1')) return (opts.own ?? []).map((hash) => ({ hash }));
    return opts.match == null ? [] : [{ id: String(opts.match) }];
  });
  const hashes = { query, upsert: jest.fn() };
  const moderation = { hasOpenFlagLike: jest.fn(async () => !!opts.open), flagListing: jest.fn() };
  const svc = new PhotoCheckService(hashes as any, {} as any, moderation as any);
  return { svc, hashes, moderation, query };
}

const DISTINCT = 'a5c3f00f3c5a0ff0';

describe('PhotoCheckService', () => {
  it('flags an ad whose photo is in another seller\'s ad', async () => {
    const { svc, moderation, query } = make({ own: [DISTINCT], match: 42 });
    await svc.flagIfCopied(7, 3);
    expect(moderation.flagListing).toHaveBeenCalledWith(7, `${COPIED_PHOTO_REASON} (#42)`);
    // The owner and the ad itself are excluded from the search.
    expect(query.mock.calls[1][1]).toEqual([3, 7, DISTINCT, 10]);
  });

  it('does nothing when no other seller uses the photo', async () => {
    const { svc, moderation } = make({ own: [DISTINCT], match: null });
    await svc.flagIfCopied(7, 3);
    expect(moderation.flagListing).not.toHaveBeenCalled();
  });

  it('does not compare plain photos', async () => {
    const { svc, moderation, query } = make({ own: ['0000000000000000'], match: 42 });
    await svc.flagIfCopied(7, 3);
    expect(query).toHaveBeenCalledTimes(1);
    expect(moderation.flagListing).not.toHaveBeenCalled();
  });

  it('does not add a second open flag', async () => {
    const { svc, moderation } = make({ own: [DISTINCT], match: 42, open: true });
    await svc.flagIfCopied(7, 3);
    expect(moderation.flagListing).not.toHaveBeenCalled();
  });

  it('never throws, so publishing and uploads keep working', async () => {
    const { svc } = make({ queryFails: true });
    await expect(svc.flagIfCopied(7, 3)).resolves.toBeUndefined();
    const { svc: svc2, hashes } = make();
    hashes.upsert.mockRejectedValue(new Error('db down'));
    await expect(svc2.record(3, '/uploads/x.webp', Buffer.from('not an image'))).resolves.toBeUndefined();
  });
});
