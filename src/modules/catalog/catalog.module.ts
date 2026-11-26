import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductEntity } from './product/infrastructure/product.entity.js';
import { CreateProductUseCase } from './product/application/create-product.use-case.js';
import { UpdateProductUseCase } from './product/application/update-product.use-case.js';
import { ProductRepository } from './product/domain/product.repository.js';
import { TypeOrmProductRepository } from './product/infrastructure/typeorm-product.repository.js';
import { ProductController } from './product/presentation/controllers/product.controller.js';

@Module({
    // forFeature tetap dibutuhkan agar entity terdaftar lewat autoLoadEntities
    imports: [TypeOrmModule.forFeature([ProductEntity])],
    controllers: [ProductController],
    providers: [
        CreateProductUseCase,
        UpdateProductUseCase,
        {
            provide: ProductRepository,
            useClass: TypeOrmProductRepository,
        },
    ],
})
export class CatalogModule {}
