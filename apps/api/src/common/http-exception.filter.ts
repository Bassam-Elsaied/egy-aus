import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message =
        typeof payload === 'string'
          ? payload
          : Array.isArray((payload as { message?: unknown }).message)
            ? ((payload as { message: string[] }).message).join(' ')
            : ((payload as { message?: string }).message ?? exception.message);
      response.status(status).json({ error: message, statusCode: status });
      return;
    }
    this.logger.error(exception instanceof Error ? exception.message : 'Unexpected error');
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: 'تعذر إكمال الطلب.',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}
