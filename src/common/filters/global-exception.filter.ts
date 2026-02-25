import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';

interface ValidationError {
  property: string;
  constraints?: Record<string, string>;
  children?: ValidationError[];
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: Record<string, unknown> = {
      message: 'Internal server error.',
    };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (status === HttpStatus.UNPROCESSABLE_ENTITY || status === HttpStatus.BAD_REQUEST) {
        body = this.handleValidationException(exceptionResponse);
        status = HttpStatus.UNPROCESSABLE_ENTITY;
      } else if (status === HttpStatus.UNAUTHORIZED) {
        body = { message: 'Unauthenticated.' };
      } else if (status === HttpStatus.NOT_FOUND) {
        body = { message: 'Resource not found.' };
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        body = exceptionResponse as Record<string, unknown>;
      } else {
        body = { message: String(exceptionResponse) };
      }
    }

    response.status(status).json(body);
  }

  private handleValidationException(exceptionResponse: unknown): Record<string, unknown> {
    if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      const response = exceptionResponse as Record<string, unknown>;

      // Already formatted by our custom exception
      if (response['errors'] && response['message'] === 'Validation failed.') {
        return response;
      }

      // class-validator errors from ValidationPipe
      if (response['message'] && Array.isArray(response['message'])) {
        const errors: Record<string, string[]> = {};

        for (const msg of response['message'] as (string | ValidationError)[]) {
          if (typeof msg === 'string') {
            // class-validator messages typically start with the property name
            // e.g., "title should not be empty", "title must be a string"
            const words = msg.split(' ');
            const field = words[0];
            if (field && field.length > 0) {
              if (!errors[field]) {
                errors[field] = [];
              }
              errors[field].push(msg);
            } else {
              if (!errors['general']) {
                errors['general'] = [];
              }
              errors['general'].push(msg);
            }
          }
        }

        return {
          message: 'Validation failed.',
          errors,
        };
      }
    }

    return {
      message: 'Validation failed.',
      errors: {},
    };
  }
}

