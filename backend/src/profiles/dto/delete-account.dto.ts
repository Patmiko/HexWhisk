import { IsString, MaxLength } from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

import { PASSWORD_MAX_LENGTH } from "../../auth/dto/password-rules";

/** Deleting an account asks for the current password, so a borrowed phone can't do it. */
export class DeleteAccountDto {
  @ApiProperty({ description: "Your current password" })
  @IsString()
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;
}
