import { SafeTypeOrmLogger, summarizeQuery } from './safe-typeorm.logger';
import { databaseConfig } from './database.config';

// Audit T3: database logs must not contain query parameters.
describe('SafeTypeOrmLogger', () => {
  const secret = '$2b$10$secretPasswordHashValue';
  const sink = { log: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const logger = new SafeTypeOrmLogger(sink as any);
  const allOutput = () => JSON.stringify([...sink.log.mock.calls, ...sink.warn.mock.calls, ...sink.error.mock.calls]);

  beforeEach(() => jest.clearAllMocks());

  it('does not log routine queries', () => {
    logger.logQuery();
    expect(sink.log).not.toHaveBeenCalled();
  });

  it('logs failed queries without parameters', () => {
    const err = Object.assign(new Error('duplicate key value violates unique constraint "users_email_key"'), {
      detail: 'Key (email)=(person@example.com) already exists.',
    });
    (logger.logQueryError as any)(err, 'INSERT INTO users (email, password_hash) VALUES ($1, $2)', ['person@example.com', secret]);
    expect(sink.error).toHaveBeenCalledTimes(1);
    expect(allOutput()).toContain('duplicate key value');
    expect(allOutput()).not.toContain(secret);
    expect(allOutput()).not.toContain('person@example.com');
  });

  it('logs slow queries at warn level without parameters', () => {
    (logger.logQuerySlow as any)(6200, 'SELECT * FROM users WHERE phone = $1', ['+971500000000']);
    expect(sink.warn).toHaveBeenCalledWith(expect.stringContaining('Slow query (6200 ms)'));
    expect(allOutput()).not.toContain('+971500000000');
  });

  it('truncates long SQL and collapses whitespace', () => {
    const out = summarizeQuery(`SELECT\n   ${'x, '.repeat(400)}y FROM t`);
    expect(out.length).toBeLessThanOrEqual(501);
    expect(out).not.toMatch(/\s{2,}/);
  });

  it('is wired into the app database config with query logging off', () => {
    expect((databaseConfig as any).logger).toBeInstanceOf(SafeTypeOrmLogger);
    expect((databaseConfig as any).logging).not.toBe(true);
    expect((databaseConfig as any).logging).not.toContain('query');
  });
});
