import { HttpException, ServiceUnavailableException } from '@nestjs/common';
import sharp from 'sharp';
import { costUsd, parseDraft } from './ai-draft';
import { AiDraftService } from './ai-draft.service';

describe('parseDraft', () => {
  it('keeps known categories and fields and strips contacts', () => {
    const d = parseDraft('Sure! {"title":"Toyota Land Cruiser 2019 call 0501234567","description":"White SUV. See www.x.com","category":"motors","condition":"used","attributes":{"make":"Toyota","year":2019,"hack":"x"}}');
    expect(d).toEqual({ title: 'Toyota Land Cruiser 2019 call', description: 'White SUV. See', category: 'motors', condition: 'used', attributes: { make: 'Toyota', year: 2019 } });
  });
  it('falls back safely', () => {
    expect(parseDraft('no json')).toBeNull();
    expect(parseDraft('{"title":""}')).toBeNull();
    expect(parseDraft('{"title":"Sofa","category":"weapons","condition":"used"}')).toMatchObject({ category: 'goods', condition: 'used' });
    expect(parseDraft('{"title":"Flat","category":"property","condition":"new"}')).toMatchObject({ condition: null });
  });
  it('prices tokens', () => {
    expect(costUsd(5000, 400, 0.1, 0.5)).toBe(0.0007);
  });
});

describe('AiDraftService', () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; });

  function make(spent = 0, today = 0) {
    const usage = {
      count: jest.fn().mockResolvedValue(today),
      createQueryBuilder: jest.fn(() => ({ select: jest.fn().mockReturnThis(), addSelect: jest.fn().mockReturnThis(), where: jest.fn().mockReturnThis(), getRawOne: jest.fn().mockResolvedValue({ usd: String(spent), n: '3' }) })),
      save: jest.fn(),
      create: jest.fn((x) => x),
    };
    return { svc: new AiDraftService(usage as any), usage };
  }
  const photo = async () => ({ mimetype: 'image/png', buffer: await sharp({ create: { width: 20, height: 20, channels: 3, background: '#888' } }).png().toBuffer() }) as any;

  it('treats empty settings (as compose passes them) as defaults', () => {
    process.env.ANTHROPIC_API_KEY = 'k';
    process.env.AI_MONTHLY_CAP_USD = '';
    process.env.AI_DRAFTS_PER_DAY = '';
    process.env.AI_MODEL = '';
    const { svc } = make();
    expect(svc.enabled).toBe(true);
    expect(svc.settings).toMatchObject({ monthlyCapUsd: 5, perDay: 10, model: 'claude-haiku-5-5' });
  });

  it('is off without a key or with a zero cap', () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(make().svc.enabled).toBe(false);
    process.env.ANTHROPIC_API_KEY = 'k';
    process.env.AI_MONTHLY_CAP_USD = '0';
    expect(make().svc.enabled).toBe(false);
  });

  it('stops at the daily and monthly limits before calling the model', async () => {
    process.env.ANTHROPIC_API_KEY = 'k';
    await expect(make(0, 10).svc.draft(1, [await photo()])).rejects.toBeInstanceOf(HttpException);
    await expect(make(5, 0).svc.draft(1, [await photo()])).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('records usage and returns the cleaned draft', async () => {
    process.env.ANTHROPIC_API_KEY = 'k';
    const { svc, usage } = make();
    const create = jest.fn().mockResolvedValue({ usage: { input_tokens: 4000, output_tokens: 300 }, content: [{ type: 'text', text: '{"title":"Grey sofa","description":"Three seats.","category":"goods","condition":"like-new","attributes":{}}' }] });
    (svc as any).client = { messages: { create } };
    await expect(svc.draft(1, [await photo()])).resolves.toMatchObject({ title: 'Grey sofa', category: 'goods' });
    expect(create.mock.calls[0][0].messages[0].content[0]).toMatchObject({ type: 'image', source: { media_type: 'image/jpeg' } });
    expect(usage.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 1, inputTokens: 4000, outputTokens: 300, costUsd: '0.00055', ok: true }));
  });
});
