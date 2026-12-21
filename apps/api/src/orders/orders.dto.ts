import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class OrderItemDto {
  @IsString()
  @Matches(/^[a-z0-9-]{1,48}$/)
  productId!: string;

  @IsInt()
  @Min(1)
  @Max(999)
  quantity!: number;
}

export class CreateOrderDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  customerName!: string;

  @IsString()
  @Matches(/^\+?[0-9 ()-]{6,28}$/)
  phone!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(300)
  address!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsString()
  @MinLength(8)
  @MaxLength(80)
  idempotencyKey!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];
}

export class UpdateOrderStatusDto {
  @IsString()
  @Matches(/^(NEW|CONFIRMED|COMPLETED|CANCELLED)$/)
  status!: 'NEW' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
}
