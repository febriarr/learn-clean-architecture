import { Transform } from 'class-transformer';
import { ValidateIf, type ValidationOptions } from 'class-validator';

/** Trim string sebelum divalidasi. */
export const Trim = (): PropertyDecorator =>
    Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim() : value,
    );

/**
 * Seperti @IsOptional(), tapi HANYA melewatkan `undefined`.
 * `null` tetap divalidasi (dan ditolak), cocok untuk PATCH:
 * field boleh tidak dikirim, tapi tidak boleh di-set null.
 */
export const IsUndefinable = (options?: ValidationOptions): PropertyDecorator =>
    ValidateIf((_object: object, value: unknown) => value !== undefined, options);
