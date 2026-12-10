import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
  } from '@nestjs/common';
  import { Request, Response } from 'express';
  
  @Catch()
  export class GlobalExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(GlobalExceptionFilter.name);
  
    catch(exception: unknown, host: ArgumentsHost): void {
      const context = host.switchToHttp();
      const response = context.getResponse<Response>();
      const request = context.getRequest<Request>();
  
      const status =
        exception instanceof HttpException
          ? exception.getStatus()
          : HttpStatus.INTERNAL_SERVER_ERROR;
  
      const exceptionResponse =
        exception instanceof HttpException ? exception.getResponse() : null;
      const message =
        typeof exceptionResponse === 'string'
          ? exceptionResponse
          : exceptionResponse && typeof exceptionResponse === 'object'
            ? exceptionResponse
            : 'Internal server error';
  
      const logMessage = `${request.method} ${request.url} ${status}`;
  
      this.logger.error(
        logMessage,
        exception instanceof Error ? exception.stack : String(exception),
      );
  
      response.status(status).json({
        statusCode: status,
        message,
        path: request.url,
        timestamp: new Date().toISOString(),
      });
    }
  }
  