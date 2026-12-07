import { Role } from "@prisma/client";

import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { Roles } from "../auth/roles/role.decorator";
import { RoleGuard } from "../auth/roles/role.guard";
import type { UserMetadata } from "./dto/user-metadata";
import { UserUpdateResponseDto } from "./dto/user-update-response.dto";
import { UserUpdateDto } from "./dto/user-update.dto";
import { UserService } from "./user.service";

@Controller("user")
@ApiTags("user")
export class UserController {
  constructor(private userService: UserService) {}

  @ApiOperation({
    summary: "Update the personal data of a user",
  })
  @ApiResponse({
    status: 200,
    description: "Field(s) updated",
  })
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  @Patch("")
  @ApiBearerAuth("access-token")
  async updateUserData(
    @Request() request: { user: UserMetadata },
    @Body() updateRequest: UserUpdateDto,
  ): Promise<UserUpdateResponseDto> {
    if (updateRequest.newAboutMe === undefined && updateRequest.name === undefined) {
      throw new BadRequestException("Send newAboutMe or name to update");
    }

    updateRequest.email ??= request.user.email;

    if (
      request.user.role !== "ADMIN" &&
      updateRequest.email !== request.user.email
    ) {
      throw new ForbiddenException("You can only update your own account");
    }

    const updatedUser = await this.userService.updateUserData(
      updateRequest.email,
      updateRequest.newAboutMe,
      updateRequest.name,
    );

    return {
      email: updatedUser.email,
      name: updatedUser.name,
      bio: updatedUser.bio,
    };
  }

  @ApiOperation({
    summary: "Disable the given user account",
  })
  @ApiResponse({
    status: 204,
    description: "User disabled",
  })
  @ApiResponse({
    status: 400,
    description: "You can't disable your own account",
  })
  @ApiResponse({
    status: 403,
    description: "Missing privileges, the target is an admin, or a moderator targeting a moderator",
  })
  @ApiResponse({
    status: 404,
    description: "User not found",
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post("disable/:email")
  @UseGuards(AuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.MODERATOR)
  @ApiBearerAuth("access-token")
  async disableUser(@CurrentUser() actor: UserMetadata, @Param("email") email: string) {
    await this.userService.disableUser(actor, email);
  }

  @ApiOperation({
    summary: "Enable the given user account",
  })
  @ApiResponse({
    status: 204,
    description: "User enabled",
  })
  @ApiResponse({
    status: 403,
    description: "Missing privileges",
  })
  @ApiResponse({
    status: 404,
    description: "User not found",
  })
  @UseGuards(AuthGuard, RoleGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post("enable/:email")
  @Roles(Role.ADMIN)
  @ApiBearerAuth("access-token")
  async enableUser(@Param("email") email: string) {
    await this.userService.enableUser(email);
  }

  @ApiOperation({
    summary: "Get the metadata of the current user",
  })
  @ApiResponse({
    status: 200,
    description: "User metadata retrieved successfully",
  })
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth("access-token")
  @Get("me")
  async findMetadata(
    @Request() request: { user: UserMetadata },
  ): Promise<UserMetadata> {
    return this.userService.findMetadataOrFail(request.user.email);
  }
}
