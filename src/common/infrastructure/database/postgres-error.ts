import { QueryFailedError } from 'typeorm';

/** SQLSTATE PostgreSQL yang relevan. https://www.postgresql.org/docs/current/errcodes-appendix.html */
export const PostgresErrorCode = {
    UNIQUE_VIOLATION: '23505',
    FOREIGN_KEY_VIOLATION: '23503',
    NOT_NULL_VIOLATION: '23502',
    CHECK_VIOLATION: '23514',
    EXCLUSION_VIOLATION: '23P01',
    STRING_DATA_RIGHT_TRUNCATION: '22001',
    NUMERIC_VALUE_OUT_OF_RANGE: '22003',
    INVALID_DATETIME_FORMAT: '22007',
    DATETIME_FIELD_OVERFLOW: '22008',
    INVALID_TEXT_REPRESENTATION: '22P02',
    SERIALIZATION_FAILURE: '40001',
    DEADLOCK_DETECTED: '40P01',
    LOCK_NOT_AVAILABLE: '55P03',
    QUERY_CANCELED: '57014',
    TOO_MANY_CONNECTIONS: '53300',
    ADMIN_SHUTDOWN: '57P01',
    CRASH_SHUTDOWN: '57P02',
    CANNOT_CONNECT_NOW: '57P03',
} as const;

/** Bentuk error dari driver `pg` (DatabaseError) yang kita butuhkan. */
export interface PostgresDriverError {
    code?: string;
    detail?: string;
    constraint?: string;
    column?: string;
    table?: string;
}

export function getPostgresError(error: unknown): PostgresDriverError | null {
    if (!(error instanceof QueryFailedError)) return null;

    const driverError: unknown = error.driverError;
    if (typeof driverError !== 'object' || driverError === null) return null;

    return driverError as PostgresDriverError;
}

export function isPostgresError(error: unknown, code: string): boolean {
    return getPostgresError(error)?.code === code;
}

/**
 * Ambil nama kolom dari `detail`, contoh:
 *   'Key (slug)=(baju-merah) already exists.'           -> ['slug']
 *   'Key (order_id, sku)=(1, A) already exists.'        -> ['order_id', 'sku']
 *   'Key (category_id)=(9) is not present in table ...' -> ['category_id']
 */
export function extractKeyColumns(detail?: string): string[] {
    const match = detail?.match(/^Key \((.+?)\)=/);
    if (!match) return [];

    return match[1]
        .split(',')
        .map((column) => column.trim().replace(/^"|"$/g, ''))
        .filter(Boolean);
}

const CONNECTION_ERROR_CODES = new Set<string>([
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'ENOTFOUND',
    'EAI_AGAIN',
    PostgresErrorCode.TOO_MANY_CONNECTIONS,
    PostgresErrorCode.ADMIN_SHUTDOWN,
    PostgresErrorCode.CRASH_SHUTDOWN,
    PostgresErrorCode.CANNOT_CONNECT_NOW,
]);

/** True jika error berasal dari koneksi DB yang putus / tidak tersedia. */
export function isDatabaseConnectionError(error: unknown): boolean {
    const code =
        getPostgresError(error)?.code ??
        (typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code: unknown }).code)
            : undefined);

    if (!code) return false;

    // Class 08 = Connection Exception
    return CONNECTION_ERROR_CODES.has(code) || code.startsWith('08');
}
