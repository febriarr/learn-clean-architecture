import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductEntity } from './product/infrastructure/product.entity.js';
import { CreateProductUseCase } from './product/application/create-product.use-case.js';
import { UpdateProductUseCase } from './product/application/update-product.use-case.js';
import { ProductRepository } from './product/domain/product.repository.js';
import { TypeOrmProductRepository } from './product/infrastructure/typeorm-product.repository.js';
import { ProductController } from './product/presentation/controllers/product.controller.js';
import { DecreaseStockProductUseCase } from './product/application/decrease-with-pessimistic.use-case.js';
import { DecreaseStockAtomicProductUseCase } from './product/application/decrease-with-atomic-update.use-case.js';
import { ChangeProductStatusUseCase } from './product/application/change-product-status.use-case.js';

@Module({
    // forFeature tetap dibutuhkan agar entity terdaftar lewat autoLoadEntities
    imports: [TypeOrmModule.forFeature([ProductEntity])],
    controllers: [ProductController],
    providers: [
        CreateProductUseCase,
        UpdateProductUseCase,
        DecreaseStockProductUseCase,
        DecreaseStockAtomicProductUseCase,
        ChangeProductStatusUseCase,
        {
            provide: ProductRepository,
            useClass: TypeOrmProductRepository,
        },
    ],
})
export class CatalogModule {}
