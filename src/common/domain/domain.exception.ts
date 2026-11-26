/**
 * Shared kernel: base exception untuk semua domain.
 *
 * File ini HARUS tetap murni (tanpa import NestJS / TypeORM / HTTP).
 * Penerjemahan ke status HTTP dilakukan di layer presentation
 * (lihat common/presentation/filters/global-exception.filter.ts).
 */

export type FieldErrors = Record<string, string[]>;

export const DomainErrorKind = {
    NOT_FOUND: 'NOT_FOUND',
    CONFLICT: 'CONFLICT',
    VALIDATION: 'VALIDATION',
    BUSINESS_RULE: 'BUSINESS_RULE',
} as const;

export type DomainErrorKind =
    (typeof DomainErrorKind)[keyof typeof DomainErrorKind];

export interface DomainExceptionOptions {
    errors?: FieldErrors;
    cause?: unknown;
}

export abstract class DomainException extends Error {
    readonly errors?: FieldErrors;

    protected constructor(
        message: string,
        readonly code: string,
        readonly kind: DomainErrorKind,
        options: DomainExceptionOptions = {},
    ) {
        super(message, { cause: options.cause });
        this.name = new.target.name;
        this.errors = options.errors;
    }
}

/** Resource yang dicari tidak ada. */
export class ResourceNotFoundException extends DomainException {
    constructor(message: string, code: string, options?: DomainExceptionOptions) {
        super(message, code, DomainErrorKind.NOT_FOUND, options);
    }
}

/** Bentrok dengan state yang sudah ada (duplikat, status sudah sama, dll). */
export class ResourceConflictException extends DomainException {
    constructor(message: string, code: string, options?: DomainExceptionOptions) {
        super(message, code, DomainErrorKind.CONFLICT, options);
    }
}

/** Input melanggar invariant domain (nama kosong, harga negatif, dll). */
export class DomainValidationException extends DomainException {
    constructor(message: string, code: string, options?: DomainExceptionOptions) {
        super(message, code, DomainErrorKind.VALIDATION, options);
    }
}

/** Input valid, tapi aturan bisnis menolak aksinya (stok habis, dll). */
export class BusinessRuleViolationException extends DomainException {
    constructor(message: string, code: string, options?: DomainExceptionOptions) {
        super(message, code, DomainErrorKind.BUSINESS_RULE, options);
    }
}
