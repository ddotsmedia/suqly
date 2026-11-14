import { Logger as NestLogger } from '@nestjs/common';
import { Logger as TypeOrmLogger } from 'typeorm';

const MAX_QUERY_CHARS = 500;

// Collapses whitespace and truncates SQL text so log lines stay short.
export function summarizeQuery(query: string): string {
  const flat = String(query ?? '').replace(/\s+/g, ' ').trim();
  return flat.length > MAX_QUERY_CHARS ? `${flat.slice(0, MAX_QUERY_CHARS)}…` : flat;
}

/**
 * TypeORM logger that never writes query parameters (passwords, tokens, emails, phone numbers)
 * and skips routine queries. Only failed queries, slow queries, schema and migration messages,
 * and warnings are logged. Postgres error `detail` is omitted because it can echo row values.
 */
export class SafeTypeOrmLogger implements TypeOrmLogger {
  constructor(private readonly logger = new NestLogger('Database')) {}

  logQuery(): void {
    // Intentionally silent: per-query logging exposed parameters and added I/O (audit T3).
  }

  logQueryError(error: string | Error, query: string): void {
    const message = typeof error === 'string' ? error : error?.message;
    this.logger.error(`Query failed: ${message} -- ${summarizeQuery(query)}`);
  }

  logQuerySlow(time: number, query: string): void {
    this.logger.warn(`Slow query (${time} ms): ${summarizeQuery(query)}`);
  }

  logSchemaBuild(message: string): void {
    this.logger.log(message);
  }

  logMigration(message: string): void {
    this.logger.log(message);
  }

  log(level: 'log' | 'info' | 'warn', message: any): void {
    if (level === 'warn') this.logger.warn(message);
    else this.logger.log(message);
  }
}
