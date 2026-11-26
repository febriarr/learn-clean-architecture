import { ValidationPipe } from '@nestjs/common';
import {
    flattenValidationErrors,
    RequestValidationException,
} from './request-validation.exception.js';

export function createValidationPipe(): ValidationPipe {
    return new ValidationPipe({
        // buang property yang tidak ada di DTO...
        whitelist: true,
        // ...dan tolak request jika ada property asing
        forbidNonWhitelisted: true,
        // ubah body menjadi instance DTO (agar @Transform berjalan)
        transform: true,
        exceptionFactory: (errors) =>
            new RequestValidationException(flattenValidationErrors(errors)),
    });
}
