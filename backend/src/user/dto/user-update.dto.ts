import { Transform } from "class-transformer";
import { IsEmail, IsOptional, IsString, MaxLength } from "class-validator";

import { ApiPropertyOptional } from "@nestjs/swagger";

import { normalizeEmail } from "../../common/transforms";
import { IsOptionalNonNull } from "../../common/validators";

/** `null` clears the field. Only admins may send another account's `email`. */
export class UserUpdateDto {
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  newAboutMe?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(15)
  name?: string | null;

  @ApiPropertyOptional()
  @IsOptionalNonNull()
  @Transform(normalizeEmail)
  @IsEmail()
  email?: string;
}
