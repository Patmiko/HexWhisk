import { IsNotEmpty, IsString, MaxLength } from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

export class VerifyEmailQueryDto {
  @ApiProperty({ description: "Token from the verification link" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  token: string;
}
