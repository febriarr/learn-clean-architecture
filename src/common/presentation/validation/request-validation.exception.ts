import { BadRequestException, ValidationError } from '@nestjs/common';
import type { FieldErrors } from '../../domain/domain.exception.js';

/**
 * Dilempar oleh ValidationPipe ketika DTO tidak valid.
 * Membawa error per field supaya format response sama dengan error domain.
 */
export class RequestValidationException extends BadRequestException {
    constructor(readonly errors: FieldErrors) {
        super('Request validation failed');
    }
}

/**
 * Ubah ValidationError[] (bisa bersarang) menjadi map datar:
 *   { "name": ["name should not be empty"], "items.0.qty": ["qty must be an integer"] }
 */
export function flattenValidationErrors(
    errors: ValidationError[],
    parentPath = '',
): FieldErrors {
    const result: FieldErrors = {};

    for (const error of errors) {
        const path = parentPath
            ? `${parentPath}.${error.property}`
            : error.property;

        if (error.constraints) {
            result[path] = Object.values(error.constraints);
        }

        if (error.children?.length) {
            Object.assign(result, flattenValidationErrors(error.children, path));
        }
    }

    return result;
}
