import { HttpException, HttpStatus, UnauthorizedException } from '@nestjs/common';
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
  it('passes plain-string HttpException messages through (rate limits, OTP resend wait)', () => {
    const { res, host: h } = host();
    new HttpExceptionFilter().catch(new HttpException('Please wait a minute before requesting another code', HttpStatus.TOO_MANY_REQUESTS), h);
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Please wait a minute before requesting another code' }));
  });

  it('tells the admin login form when a two-step code is needed', () => {
    const { res, host: h } = host();
    new HttpExceptionFilter().catch(new UnauthorizedException({ statusCode: 401, mfaRequired: true, message: 'Enter the 6-digit code' }), h);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Enter the 6-digit code', mfaRequired: true, statusCode: 401 }));
    const other = host();
    new HttpExceptionFilter().catch(new UnauthorizedException('Invalid admin email or password'), other.host);
    expect(other.res.json.mock.calls[0][0]).not.toHaveProperty('mfaRequired');
  });

  it('logs the real cause of a 500 (e.g. an R2 error) but sends visitors only a generic message', () => {
    const { res, host: h } = host();
    const filter = new HttpExceptionFilter();
    const logged: string[] = [];
    (filter as any).logger = { error: (m: string) => logged.push(m) };
    const r2 = Object.assign(new Error('The AWS Access Key Id you provided does not exist'), { name: 'InvalidAccessKeyId', Code: 'InvalidAccessKeyId', $metadata: { httpStatusCode: 403 } });
    filter.catch(r2, h);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Internal server error' }));
    expect(logged.join('\n')).toContain('InvalidAccessKeyId: The AWS Access Key Id you provided does not exist (code=InvalidAccessKeyId upstream=403)');
  });
});
