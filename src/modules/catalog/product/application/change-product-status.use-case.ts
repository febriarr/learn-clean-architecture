import { ProductRepository } from '../domain/product.repository.js';
import { TransactionManager } from '../../../../core/database/application/ports/transaction.manager.js';
import { ProductNotFoundException } from '../domain/exceptions/product.exception.js';

export interface ChangeProductStatusCommand {
    id: string;
    isActive: boolean;
}

export class ChangeProductStatusUseCase {
    constructor(
        private readonly products: ProductRepository,
        private readonly transaction: TransactionManager,
    ) {}

    execute({ id, isActive }: ChangeProductStatusCommand): Promise<void> {
        return this.transaction.run(async () => {
            const product = await this.products.findById(id);
            if (product === null) {
                throw new ProductNotFoundException(id);
            }
            if (isActive) product.activate();
            else product.deactivate();
            await this.products.save(product);
        });
    }
}