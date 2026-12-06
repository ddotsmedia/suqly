import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private logger = new Logger('HttpException');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    // new HttpException('text', status) has a plain string response; it used to come out as "Error".
    const body = exception instanceof HttpException ? exception.getResponse() : null;
    let message = exception instanceof HttpException ? (typeof body === 'string' ? body : (body as any)?.message) || exception.message || 'Error' : 'Internal server error';

    // Postgres "invalid input syntax" (e.g. /users/abc reaching an integer column) is a bad request, not a crash.
    const pgCode = (exception as { code?: string; driverError?: { code?: string } })?.driverError?.code ?? (exception as { code?: string })?.code;
    if (!(exception instanceof HttpException) && (pgCode === '22P02' || pgCode === '22003')) {
      status = HttpStatus.BAD_REQUEST;
      message = 'Invalid id or value in the request';
    }

    this.logger.error(`${request.method} ${request.url} - ${status}: ${message}`);
    // Unexpected errors reach visitors as a generic 500; log what actually failed (name, message,
    // top of the stack) so it can be diagnosed. Never sent to the client.
    if (status >= 500 && !(exception instanceof HttpException)) {
      const err = exception as { name?: string; message?: string; stack?: string; Code?: string; $metadata?: { httpStatusCode?: number } };
      const extra = [err?.Code && `code=${err.Code}`, err?.$metadata?.httpStatusCode && `upstream=${err.$metadata.httpStatusCode}`].filter(Boolean).join(' ');
      this.logger.error(`  cause: ${err?.name ?? 'Error'}: ${String(err?.message ?? exception).slice(0, 500)}${extra ? ` (${extra})` : ''}`, err?.stack?.split('\n').slice(1, 6).join('\n'));
    }

    response.status(status).json({
      success: false,
      error: message,
      statusCode: status,
      // Admin sign-in: tells the login form to ask for the two-step code.
      ...((body as { mfaRequired?: boolean } | null)?.mfaRequired ? { mfaRequired: true } : {}),
      timestamp: new Date().toISOString(),
    });
  }
}
