import { HttpExceptionFilter } from './http-exception.filter';

const host = () => {
  const res: any = { status: jest.fn(() => res), json: jest.fn() };
  return { res, host: { switchToHttp: () => ({ getResponse: () => res, getRequest: () => ({ method: 'GET', url: '/users/abc' }) }) } as any };
};

describe('HttpExceptionFilter', () => {
  it('turns a Postgres invalid-input error (bad id) into 400', () => {
    const { res, host: h } = host();
    new HttpExceptionFilter().catch(Object.assign(new Error('invalid input syntax for type integer: "NaN"'), { driverError: { code: '22P02' } }), h);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('keeps other unknown errors as 500', () => {
    const { res, host: h } = host();
    new HttpExceptionFilter().catch(new Error('boom'), h);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
