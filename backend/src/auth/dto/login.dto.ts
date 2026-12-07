import { Transform } from "class-transformer";
import { IsEmail, IsString, MaxLength } from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

import { normalizeEmail } from "../../common/transforms";

export class LoginDto {
  @ApiProperty({ example: "mika@hexwhisk.app" })
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  password: string;
}
