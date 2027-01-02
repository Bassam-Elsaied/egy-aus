import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const consultStatuses = ['NEW', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const;

const bool = ({ value }: { value: unknown }) => value === true || value === 'true';

export class UpsertCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(600)
  body!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1200)
  image?: string;

  @IsOptional()
  @Transform(bool)
  @IsBoolean()
  hidden?: boolean;
}

export class UpsertPackageDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(600)
  body!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  duration?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10000000)
  price!: number;

  @IsOptional()
  @Transform(bool)
  @IsBoolean()
  requiresPhoto?: boolean;

  @IsOptional()
  @Transform(bool)
  @IsBoolean()
  hidden?: boolean;
}

export class UpsertExpertDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  specialty!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(70)
  years!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1200)
  image?: string;

  @IsOptional()
  @Transform(bool)
  @IsBoolean()
  available?: boolean;

  @IsOptional()
  @Transform(bool)
  @IsBoolean()
  hidden?: boolean;
}

export class UpdateConsultVisibilityDto {
  @Transform(bool)
  @IsBoolean()
  showConsult!: boolean;
}

export class UpdateConsultStatusDto {
  @IsString()
  @Matches(/^(NEW|CONFIRMED|COMPLETED|CANCELLED)$/)
  status!: (typeof consultStatuses)[number];
}

export class HideDto {
  @Transform(bool)
  @IsBoolean()
  hidden!: boolean;
}
