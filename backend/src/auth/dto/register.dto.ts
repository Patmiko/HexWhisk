import { Transform } from "class-transformer";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import { normalizeEmail, trimString } from "../../common/transforms";
import { IsOptionalNonNull } from "../../common/validators";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password-rules";

export class RegisterDto {
  @ApiProperty({ example: "mika@hexwhisk.app" })
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({ minLength: PASSWORD_MIN_LENGTH, maxLength: PASSWORD_MAX_LENGTH })
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;

  @ApiPropertyOptional({ example: "Mika Moon" })
  @IsOptionalNonNull()
  @Transform(trimString)
  @IsString()
  @MaxLength(40)
  name?: string;

  @ApiPropertyOptional({ example: "Soft heart. Spicy recipes." })
  @IsOptionalNonNull()
  @IsString()
  @MaxLength(300)
  bio?: string;
}
