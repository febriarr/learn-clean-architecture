import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { EntityNotFoundError, QueryFailedError } from 'typeorm';
import {
    DomainErrorKind,
    DomainException,
    type FieldErrors,
} from '../../domain/domain.exception.js';
import {
    extractKeyColumns,
    getPostgresError,
    isDatabaseConnectionError,
    PostgresErrorCode,
} from '../../infrastructure/database/postgres-error.js';
import { RequestValidationException } from '../validation/request-validation.exception.js';

/** Format response error yang sama untuk SEMUA jenis error. */
export interface ErrorResponseBody {
    statusCode: number;
    code: string;
    message: string;
    errors?: FieldErrors;
    path: string;
    timestamp: string;
}

interface ResolvedError {
    status: number;
    code: string;
    message: string;
    errors?: FieldErrors;
}

const DOMAIN_STATUS: Record<DomainErrorKind, HttpStatus> = {
    [DomainErrorKind.NOT_FOUND]: HttpStatus.NOT_FOUND,
    [DomainErrorKind.CONFLICT]: HttpStatus.CONFLICT,
    [DomainErrorKind.VALIDATION]: HttpStatus.UNPROCESSABLE_ENTITY,
    [DomainErrorKind.BUSINESS_RULE]: HttpStatus.UNPROCESSABLE_ENTITY,
};

/**
 * Override status untuk error code tertentu, jika suatu error domain
 * butuh status yang berbeda dari default `kind`-nya.
 * Contoh: [ProductErrorCode.OUT_OF_STOCK]: HttpStatus.CONFLICT
 */
const DOMAIN_STATUS_OVERRIDES: Partial<Record<string, HttpStatus>> = {};

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(GlobalExceptionFilter.name);

    constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

    catch(exception: unknown, host: ArgumentsHost): void {
        const { httpAdapter } = this.httpAdapterHost;
        const ctx = host.switchToHttp();
        const request: unknown = ctx.getRequest();

        const resolved = this.resolve(exception);
        const path = String(httpAdapter.getRequestUrl(request));
        const method = String(httpAdapter.getRequestMethod(request));

        this.log(resolved, exception, `${method} ${path}`);

        const body: ErrorResponseBody = {
            statusCode: resolved.status,
            code: resolved.code,
            message: resolved.message,
            ...(resolved.errors && { errors: resolved.errors }),
            path,
            timestamp: new Date().toISOString(),
        };

        httpAdapter.reply(ctx.getResponse(), body, resolved.status);
    }

    private resolve(exception: unknown): ResolvedError {
        // 1. Error domain (aturan bisnis)
        if (exception instanceof DomainException) {
            return {
                status:
                    DOMAIN_STATUS_OVERRIDES[exception.code] ??
                    DOMAIN_STATUS[exception.kind],
                code: exception.code,
                message: exception.message,
                errors: exception.errors,
            };
        }

        // 2. Validasi DTO (harus sebelum HttpException karena turunannya)
        if (exception instanceof RequestValidationException) {
            return {
                status: HttpStatus.BAD_REQUEST,
                code: 'VALIDATION_FAILED',
                message: exception.message,
                errors: exception.errors,
            };
        }

        // 3. HttpException bawaan Nest (ParseUUIDPipe, NotFound route, Forbidden, dll)
        if (exception instanceof HttpException) {
            return this.resolveHttpException(exception);
        }

        // 4. Database
        if (exception instanceof QueryFailedError) {
            return this.resolveQueryFailedError(exception);
        }

        if (exception instanceof EntityNotFoundError) {
            return {
                status: HttpStatus.NOT_FOUND,
                code: 'RESOURCE_NOT_FOUND',
                message: 'Resource not found',
            };
        }

        if (isDatabaseConnectionError(exception)) {
            return {
                status: HttpStatus.SERVICE_UNAVAILABLE,
                code: 'DATABASE_UNAVAILABLE',
                message: 'Service temporarily unavailable, please try again later',
            };
        }

        // 5. Error dari body-parser (JSON rusak, payload terlalu besar)
        const bodyParserError = this.resolveBodyParserError(exception);
        if (bodyParserError) return bodyParserError;

        // 6. Sisanya: bug / error tak terduga. Jangan bocorkan detail ke client.
        return {
            status: HttpStatus.INTERNAL_SERVER_ERROR,
            code: 'INTERNAL_SERVER_ERROR',
            message: 'An unexpected error occurred',
        };
    }

    private resolveHttpException(exception: HttpException): ResolvedError {
        const status = exception.getStatus();
        const response = exception.getResponse();

        let message = exception.message;
        if (typeof response === 'object' && response !== null && 'message' in response) {
            const raw = (response as { message: unknown }).message;
            if (Array.isArray(raw)) message = raw.map(String).join('; ');
            else if (typeof raw === 'string') message = raw;
        }

        return {
            status,
            code: HttpStatus[status] ?? 'HTTP_ERROR',
            message: status >= 500 ? 'An unexpected error occurred' : message,
        };
    }

    private resolveQueryFailedError(exception: QueryFailedError): ResolvedError {
        const pg = getPostgresError(exception);
        const columns = extractKeyColumns(pg?.detail);
        const fieldErrors = (text: string, fallback?: string): FieldErrors | undefined => {
            const keys = columns.length ? columns : fallback ? [fallback] : [];
            return keys.length
                ? Object.fromEntries(keys.map((key) => [key, [text]]))
                : undefined;
        };

        switch (pg?.code) {
            case PostgresErrorCode.UNIQUE_VIOLATION:
                return {
                    status: HttpStatus.CONFLICT,
                    code: 'DUPLICATE_RESOURCE',
                    message: 'Resource already exists',
                    errors: fieldErrors('already exists'),
                };

            case PostgresErrorCode.FOREIGN_KEY_VIOLATION:
                // Hapus/ubah data yang masih dipakai tabel lain
                if (pg.detail?.includes('is still referenced')) {
                    return {
                        status: HttpStatus.CONFLICT,
                        code: 'RESOURCE_IN_USE',
                        message: 'Resource is still referenced by other data',
                    };
                }
                // Insert/update yang menunjuk data yang tidak ada
                return {
                    status: HttpStatus.UNPROCESSABLE_ENTITY,
                    code: 'RELATED_RESOURCE_NOT_FOUND',
                    message: 'Referenced resource does not exist',
                    errors: fieldErrors('references a resource that does not exist'),
                };

            case PostgresErrorCode.NOT_NULL_VIOLATION:
                return {
                    status: HttpStatus.UNPROCESSABLE_ENTITY,
                    code: 'REQUIRED_FIELD_MISSING',
                    message: 'A required field is missing',
                    errors: fieldErrors('is required', pg.column),
                };

            case PostgresErrorCode.CHECK_VIOLATION:
            case PostgresErrorCode.EXCLUSION_VIOLATION:
                return {
                    status: HttpStatus.UNPROCESSABLE_ENTITY,
                    code: 'CONSTRAINT_VIOLATION',
                    message: 'Data violates a database constraint',
                };

            case PostgresErrorCode.STRING_DATA_RIGHT_TRUNCATION:
                return {
                    status: HttpStatus.UNPROCESSABLE_ENTITY,
                    code: 'VALUE_TOO_LONG',
                    message: 'A value exceeds the maximum allowed length',
                };

            case PostgresErrorCode.NUMERIC_VALUE_OUT_OF_RANGE:
                return {
                    status: HttpStatus.UNPROCESSABLE_ENTITY,
                    code: 'NUMERIC_OUT_OF_RANGE',
                    message: 'A numeric value is out of range',
                };

            case PostgresErrorCode.INVALID_TEXT_REPRESENTATION:
            case PostgresErrorCode.INVALID_DATETIME_FORMAT:
            case PostgresErrorCode.DATETIME_FIELD_OVERFLOW:
                return {
                    status: HttpStatus.BAD_REQUEST,
                    code: 'INVALID_INPUT_FORMAT',
                    message: 'A value has an invalid format',
                };

            case PostgresErrorCode.SERIALIZATION_FAILURE:
            case PostgresErrorCode.DEADLOCK_DETECTED:
                return {
                    status: HttpStatus.CONFLICT,
                    code: 'TRANSACTION_CONFLICT',
                    message: 'The request conflicted with another operation, please retry',
                };

            case PostgresErrorCode.LOCK_NOT_AVAILABLE:
                return {
                    status: HttpStatus.CONFLICT,
                    code: 'RESOURCE_LOCKED',
                    message: 'Resource is currently locked, please retry',
                };

            case PostgresErrorCode.QUERY_CANCELED:
                return {
                    status: HttpStatus.SERVICE_UNAVAILABLE,
                    code: 'QUERY_TIMEOUT',
                    message: 'The operation took too long, please try again later',
                };
        }

        if (isDatabaseConnectionError(exception)) {
            return {
                status: HttpStatus.SERVICE_UNAVAILABLE,
                code: 'DATABASE_UNAVAILABLE',
                message: 'Service temporarily unavailable, please try again later',
            };
        }

        return {
            status: HttpStatus.INTERNAL_SERVER_ERROR,
            code: 'DATABASE_ERROR',
            message: 'An unexpected error occurred',
        };
    }

    private resolveBodyParserError(exception: unknown): ResolvedError | null {
        if (typeof exception !== 'object' || exception === null) return null;

        const { type, status } = exception as { type?: unknown; status?: unknown };
        if (typeof type !== 'string' || typeof status !== 'number') return null;

        if (type === 'entity.parse.failed') {
            return {
                status: HttpStatus.BAD_REQUEST,
                code: 'MALFORMED_REQUEST_BODY',
                message: 'Request body is not valid JSON',
            };
        }

        if (type === 'entity.too.large') {
            return {
                status: HttpStatus.PAYLOAD_TOO_LARGE,
                code: 'PAYLOAD_TOO_LARGE',
                message: 'Request body is too large',
            };
        }

        return null;
    }

    private log(resolved: ResolvedError, exception: unknown, route: string): void {
        if (resolved.status >= 500) {
            this.logger.error(
                `${route} -> ${resolved.status} ${resolved.code}`,
                exception instanceof Error ? exception.stack : String(exception),
            );
            return;
        }

        // Error database 4xx tetap dicatat (warn) karena bisa menandakan validasi yang bolong
        if (exception instanceof QueryFailedError) {
            this.logger.warn(`${route} -> ${resolved.status} ${resolved.code}: ${exception.message}`);
        }
    }
}
