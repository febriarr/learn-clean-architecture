import { Product } from './product.js';

export abstract class ProductRepository {
    abstract findById(id: string): Promise<Product | null>;

    /**
     * @param slug
     * @param excludeId abaikan product dengan id ini (dipakai saat update,
     *                  agar product tidak bentrok dengan dirinya sendiri)
     */
    abstract existsBySlug(slug: string, excludeId?: string): Promise<boolean>;

    /**
     * @throws ProductSlugAlreadyExistsException jika slug bentrok saat disimpan
     *         (race condition antara pengecekan dan penyimpanan)
     */
    abstract save(product: Product): Promise<void>;

    abstract findByIdForUpdate(id: string): Promise<Product | null>;

    /**
     * Kurangi stok secara atomik HANYA jika stok mencukupi.
     * @returns false jika tidak ada baris yang ter-update (produk tidak ada / stok kurang)
     */
    abstract decreaseStockIfAvailable(
        id: string,
        quantity: number,
    ): Promise<boolean>;
}
