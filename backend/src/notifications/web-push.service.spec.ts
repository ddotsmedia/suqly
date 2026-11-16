import { packSubscription, unpackSubscription, WebPushService } from './web-push.service';
import { pushPreview } from '../messages/messages.service';

const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc123', keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } };

describe('web push', () => {
  it('packs and unpacks a browser subscription', () => {
    const packed = packSubscription(sub)!;
    expect(packed.split(' ')).toHaveLength(3);
    expect(unpackSubscription(packed)).toEqual(sub);
  });

  it('rejects bad subscriptions', () => {
    expect(packSubscription(null)).toBeNull();
    expect(packSubscription({ ...sub, endpoint: 'http://insecure.example/x' })).toBeNull();
    expect(packSubscription({ ...sub, endpoint: 'not a url' })).toBeNull();
    expect(packSubscription({ ...sub, keys: { p256dh: 'has space', auth: 'x' } })).toBeNull();
    expect(packSubscription({ ...sub, endpoint: 'https://e.example/' + 'a'.repeat(500) })).toBeNull();
  });

  it('does nothing until VAPID keys are configured', async () => {
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    const repo = { find: jest.fn() };
    const service = new WebPushService(repo as any);
    expect(service.enabled).toBe(false);
    expect(await service.sendToUser(5, { title: 't', body: 'b' })).toBe(0);
    expect(repo.find).not.toHaveBeenCalled();
  });

  it('writes a short lock-screen preview', () => {
    expect(pushPreview('Is it still available?', 7)).toEqual({ title: 'New message on Suqly', body: 'Is it still available?', url: '/messages/7' });
    expect(pushPreview('Offer: AED 1,200 for the sofa', 7).title).toBe('New offer on Suqly');
    expect(pushPreview('x'.repeat(200), 7).body).toHaveLength(88);
  });
});
