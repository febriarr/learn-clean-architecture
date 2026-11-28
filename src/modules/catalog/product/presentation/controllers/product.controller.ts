import {
    Body,
    Controller,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
} from '@nestjs/common';
import { CreateProductUseCase } from '../../application/create-product.use-case.js';
import { UpdateProductUseCase } from '../../application/update-product.use-case.js';
import { CreateProductDto } from '../dto/create-product.dto.js';
import { UpdateProductDto } from '../dto/update-product.dto.js';
import { ChangeProductStatusUseCase } from '../../application/change-product-status.use-case.js';
import { ChangeProductStatusDto } from '../dto/change-product-status.dto.js';
import { DecreaseStockProductDto } from '../dto/decrease-stock-product.dto.js';
import { DecreaseStockProductUseCase } from '../../application/decrease-with-pessimistic.use-case.js';
import { DecreaseStockAtomicProductUseCase } from '../../application/decrease-with-atomic-update.use-case.js';

@Controller('products')
export class ProductController {
    constructor(
        private readonly createProduct: CreateProductUseCase,
        private readonly updateProduct: UpdateProductUseCase,
        private readonly changeProductStatus: ChangeProductStatusUseCase,
        private readonly decreaseStockProduct: DecreaseStockProductUseCase,
        private readonly atomic: DecreaseStockAtomicProductUseCase,
    ) {}

    @Patch(':id/status')
    @HttpCode(HttpStatus.NO_CONTENT)
    async changeStatus(
        @Param('id', new ParseUUIDPipe()) id: string,
        @Body() dto: ChangeProductStatusDto,
    ): Promise<void> {
        await this.changeProductStatus.execute({ id, ...dto });
    }

    @Patch(':id/decrease')
    @HttpCode(HttpStatus.NO_CONTENT)
    async decrease(
        @Param('id', new ParseUUIDPipe()) id: string,
        @Body() dto: DecreaseStockProductDto,
    ): Promise<void> {
        await this.decreaseStockProduct.execute({ id, ...dto });
    }

    @Patch(':id/decrease/atomic')
    @HttpCode(HttpStatus.NO_CONTENT)
    async decreaseAtomic(
        @Param('id', new ParseUUIDPipe()) id: string,
        @Body() dto: DecreaseStockProductDto,
    ): Promise<void> {
        await this.atomic.execute({ id, ...dto });
    }

    @Post()
    async create(@Body() dto: CreateProductDto): Promise<{ id: string }> {
        const id = await this.createProduct.execute(dto);
        return { id };
    }

    @Patch(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async update(
        @Param('id', new ParseUUIDPipe()) id: string,
        @Body() dto: UpdateProductDto,
    ): Promise<void> {
        await this.updateProduct.execute({ id, ...dto });
    }
}
