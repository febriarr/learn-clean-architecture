import {
    BusinessRuleViolationException,
    DomainValidationException,
    ResourceConflictException,
    ResourceNotFoundException,
    type DomainExceptionOptions,
} from '../../../../../common/domain/domain.exception.js';
import { ProductErrorCode } from './product-error-code.js';

export class ProductNotFoundException extends ResourceNotFoundException {
    constructor(id: string) {
        super(`Product with id ${id} not found`, ProductErrorCode.NOT_FOUND);
    }
}

export class ProductStatusUnchangedException extends ResourceConflictException {
    constructor(status: 'active' | 'inactive') {
        super(
            `Product is already ${status}`,
            ProductErrorCode.STATUS_UNCHANGED,
        );
    }
}

export class ProductSlugAlreadyExistsException extends ResourceConflictException {
    constructor(
        slug: string,
        options: Pick<DomainExceptionOptions, 'cause'> = {},
    ) {
        super(
            `Product with slug "${slug}" already exists`,
            ProductErrorCode.SLUG_TAKEN,
            {
                ...options,
                // slug diturunkan dari name, jadi field yang perlu diperbaiki client adalah name
                errors: {
                    name: ['A product with a similar name already exists'],
                },
            },
        );
    }
}

export class ProductOutOfStockException extends BusinessRuleViolationException {
    constructor() {
        super('Product out of stock', ProductErrorCode.OUT_OF_STOCK);
    }
}

export class ProductInvalidPriceException extends DomainValidationException {
    constructor(reason: string) {
        super(
            `Product price is invalid: ${reason}`,
            ProductErrorCode.INVALID_PRICE,
            {
                errors: { price: [reason] },
            },
        );
    }
}

export class ProductInvalidStockException extends DomainValidationException {
    constructor(reason: string) {
        super(
            `Product stock is invalid: ${reason}`,
            ProductErrorCode.INVALID_STOCK,
            {
                errors: { stock: [reason] },
            },
        );
    }
}

export class ProductInvalidNameException extends DomainValidationException {
    constructor(reason: string) {
        super(
            `Product name is invalid: ${reason}`,
            ProductErrorCode.INVALID_NAME,
            {
                errors: { name: [reason] },
            },
        );
    }
}

export class ProductInvalidQuantityException extends DomainValidationException {
    constructor(reason: string) {
        super(
            `Quantity is invalid: ${reason}`,
            ProductErrorCode.INVALID_QUANTITY,
            {
                errors: { quantity: [reason] },
            },
        );
    }
}
