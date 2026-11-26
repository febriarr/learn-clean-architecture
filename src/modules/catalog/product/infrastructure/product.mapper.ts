import { Product, ProductProps } from '../domain/product.js';
import { ProductEntity } from './product.entity.js';

export class ProductMapper {
    static toDomain(entity: ProductEntity): Product {
        const props: ProductProps = {
            id: entity.id,
            name: entity.name,
            slug: entity.slug,
            price: entity.price,
            isActive: entity.isActive,
            stock: entity.stock,
            createdAt: entity.createdAt,
        };

        return Product.restore(props);
    }

    static toPersistence(product: Product): ProductEntity {
        const entity = new ProductEntity();

        entity.id = product.id;
        entity.name = product.name;
        entity.slug = product.slug;
        entity.price = product.price;
        entity.isActive = product.isActive;
        entity.stock = product.stock;
        entity.createdAt = product.createdAt;

        return entity;
    }
}
