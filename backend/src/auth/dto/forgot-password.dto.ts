import { Transform } from "class-transformer";
import { IsEmail, MaxLength } from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

import { normalizeEmail } from "../../common/transforms";

export class ForgotPasswordDto {
  @ApiProperty({ example: "mika@hexwhisk.app", description: "Email of the account to reset" })
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email: string;
}
