import { Transform } from "class-transformer";
import { IsEmail, MaxLength } from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

import { normalizeEmail } from "../../common/transforms";

export class ResendVerificationDto {
  @ApiProperty({ example: "mika@hexwhisk.app" })
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email: string;
}
