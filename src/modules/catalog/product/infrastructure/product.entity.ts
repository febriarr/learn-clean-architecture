import { Column, Entity, PrimaryColumn } from 'typeorm';

const bigintTransformer = {
    to: (value: number): number => value,
    from: (value: string | number | null): number | null =>
        value === null ? null : Number(value),
};

@Entity('products')
export class ProductEntity {
    @PrimaryColumn('uuid')
    id: string;

    @Column({
        type: 'varchar',
        length: 150,
    })
    name: string;

    @Column({
        type: 'varchar',
        length: 180,
        unique: true,
    })
    slug: string;

    @Column({
        type: 'bigint',
        transformer: bigintTransformer,
    })
    price: number;

    @Column({
        type: 'boolean',
        default: true,
    })
    isActive: boolean;

    @Column({
        type: 'integer',
        default: 0,
    })
    stock: number;

    @Column({
        type: 'timestamptz',
    })
    createdAt: Date;
}
