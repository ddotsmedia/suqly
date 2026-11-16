import { MessagesGateway } from './messages.gateway';

describe('MessagesGateway auth', () => {
  const jwt = { verify: jest.fn() };
  const blocks = { isBlocked: jest.fn() };
  const userRepo = { findOne: jest.fn() };
  const gateway = new MessagesGateway({} as any, jwt as any, blocks as any, userRepo as any);

  const makeClient = (token?: string) => ({
    id: 's1',
    userId: undefined as number | undefined,
    handshake: { auth: token ? { token } : {}, headers: {} },
    emit: jest.fn(),
    disconnect: jest.fn(),
  });

  beforeEach(() => {
    jest.clearAllMocks();
    userRepo.findOne.mockResolvedValue({ id: 7, username: 'ahmed' });
  });

  it('disconnects a client with an invalid token', async () => {
    jwt.verify.mockImplementation(() => {
      throw new Error('invalid');
    });
    const client = makeClient('bad');
    await gateway.handleConnection(client as any);
    expect(client.disconnect).toHaveBeenCalledWith(true);
    expect(client.userId).toBeUndefined();
  });

  it('takes userId from the token, not from the join payload', async () => {
    jwt.verify.mockReturnValue({ sub: 7 });
    const client = makeClient('good');
    await gateway.handleConnection(client as any);
    expect(client.userId).toBe(7);
    gateway.handleJoin(client as any);
    expect(client.emit).toHaveBeenCalledWith('joined', { userId: 7 });
  });

  it('disconnects a deleted account even with a valid token', async () => {
    jwt.verify.mockReturnValue({ sub: 7 });
    userRepo.findOne.mockResolvedValue({ id: 7, username: 'deleted-7-abc' });
    const client = makeClient('good');
    await gateway.handleConnection(client as any);
    expect(client.disconnect).toHaveBeenCalledWith(true);
    expect(client.userId).toBeUndefined();
  });

  it('refuses join for an unauthenticated socket', () => {
    const client = makeClient();
    gateway.handleJoin(client as any);
    expect(client.emit).toHaveBeenCalledWith('error', { message: 'Not authenticated' });
  });
});
