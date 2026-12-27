import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const employmentTypes = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'] as const;
const applicationStatuses = ['NEW', 'REVIEWED', 'SHORTLISTED', 'REJECTED', 'HIRED'] as const;

export class UpsertJobDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  department!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  location!: string;

  @IsString()
  @IsIn(employmentTypes)
  employmentType!: (typeof employmentTypes)[number];

  @IsString()
  @MinLength(10)
  @MaxLength(8000)
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  requirements?: string;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  published?: boolean;
}

export class UpdateApplicationStatusDto {
  @IsString()
  @Matches(/^(NEW|REVIEWED|SHORTLISTED|REJECTED|HIRED)$/)
  status!: (typeof applicationStatuses)[number];
}

export class UpdateCareersVisibilityDto {
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  showCareers!: boolean;
}

export class PublishJobDto {
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  published!: boolean;
}
