import { ApiProperty } from '@nestjs/swagger';
import { IsByteLength, IsEnum, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Role } from '@prisma/client';

export class LoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  username!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(200)
  password!: string;
}

export class ChangePasswordDto {
  @ApiProperty({ format: 'password', writeOnly: true, minLength: 8, maxLength: 200 })
  @IsString()
  @MinLength(8, { message: 'راجع كلمة المرور الحالية.' })
  @MaxLength(200)
  currentPassword!: string;

  @ApiProperty({ format: 'password', writeOnly: true, minLength: 12, description: 'At most 72 UTF-8 bytes.' })
  @IsString()
  @MinLength(12, { message: 'كلمة المرور الجديدة لازم تكون 12 حرف على الأقل.' })
  @Matches(/\S/, { message: 'كلمة المرور لا يمكن أن تتكون من مسافات فقط.' })
  @IsByteLength(0, 72, { message: 'كلمة المرور الجديدة طويلة جدًا. الحد الأقصى 72 بايت.' })
  newPassword!: string;
}

export class CreateUserDto {
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  username!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(200)
  password!: string;

  @IsEnum(Role)
  role!: Role;
}
