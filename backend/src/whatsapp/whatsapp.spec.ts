import { createHmac } from 'crypto';
import { parseAdText } from './whatsapp-text';
import { WhatsAppService } from './whatsapp.service';

describe('parseAdText', () => {
  it('reads title, price and emirate', () => {
    expect(parseAdText('Sofa 3 seater, AED 1,400\nSharjah Al Nahda')).toMatchObject({ title: 'Sofa 3 seater', price: 1400, emirate: 'sharjah' });
    expect(parseAdText('iPhone 13 900 dhs')).toMatchObject({ title: 'iPhone 13', price: 900, emirate: null });
    expect(parseAdText('Camry 2020 in Abu Dhabi')).toMatchObject({ price: null, emirate: 'abudhabi' });
  });
});

describe('WhatsAppService', () => {
  const make = (user: any = null) => {
    const users = { findOne: jest.fn(async () => user) };
    const listings = { create: jest.fn(async () => ({ id: 42 })), addImage: jest.fn() };
    const service = new WhatsAppService(users as any, listings as any, {} as any, {} as any, { draft: jest.fn() } as any);
    const reply = jest.spyOn(service as any, 'reply').mockResolvedValue(undefined);
    return { service, users, listings, reply };
  };
  const saved = { ...process.env };
  beforeEach(() => Object.assign(process.env, { WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_ID: '1', WHATSAPP_APP_SECRET: 's', WHATSAPP_VERIFY_TOKEN: 'v' }));
  afterEach(() => { process.env = { ...saved }; });

  it('is off without all four keys', () => {
    delete process.env.WHATSAPP_APP_SECRET;
    const { service } = make();
    expect(service.verify('subscribe', 'v')).toBe(false);
    expect(service.signatureOk(Buffer.from('{}'), 'sha256=x')).toBe(false);
  });

  it('accepts only correctly signed deliveries', () => {
    const { service } = make();
    const raw = Buffer.from('{"a":1}');
    const good = `sha256=${createHmac('sha256', 's').update(raw).digest('hex')}`;
    expect(service.signatureOk(raw, good)).toBe(true);
    expect(service.signatureOk(Buffer.from('{"a":2}'), good)).toBe(false);
  });

  it('asks an unknown number to sign in and creates nothing', async () => {
    const { service, users, listings, reply } = make();
    await service.process('971501234567', 'Sofa AED 400', []);
    expect(users.findOne).toHaveBeenCalledWith({ where: { phone: '+971501234567', phoneVerified: true } });
    expect(listings.create).not.toHaveBeenCalled();
    expect(reply.mock.calls[0][1]).toContain('sign in');
  });

  it('makes a private draft for a verified seller', async () => {
    const { service, listings, reply } = make({ id: 7, username: 'sam' });
    await service.process('971501234567', 'Sofa 3 seater, AED 400, Sharjah', []);
    expect(listings.create).toHaveBeenCalledWith(7, expect.objectContaining({ title: 'Sofa 3 seater, Sharjah', price: 400, emirate: 'sharjah', category: 'goods' }));
    expect(reply.mock.calls[0][1]).toContain('/listings/42/edit');
  });
});
