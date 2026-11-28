import { IsInt, Min } from 'class-validator';

export class DecreaseStockProductDto {
    @IsInt()
    @Min(1)
    quantity: number;
}
