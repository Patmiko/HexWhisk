import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";

import { HOUR, MINUTE, RateLimit } from "../common/rate-limit";
import type { UserMetadata } from "../user/dto/user-metadata";
import { AuthGuard } from "./auth.guard";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { LoginResponseDto } from "./dto/login-response.dto";
import { LoginDto } from "./dto/login.dto";
import { MessageResponseDto } from "./dto/message-response.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResendVerificationDto } from "./dto/resend-verification.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { VerifyEmailQueryDto } from "./dto/verify-email-query.dto";

@Controller("auth")
@ApiTags("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  @ApiOperation({ summary: "Log in and get an access token (valid 1 hour)" })
  @ApiResponse({ status: 200, type: LoginResponseDto })
  @ApiResponse({ status: 401, description: "Wrong email or password" })
  @ApiResponse({ status: 403, description: "Account disabled or email not verified yet" })
  @ApiResponse({ status: 429, description: "Too many attempts" })
  @HttpCode(HttpStatus.OK)
  @RateLimit(20, 15 * MINUTE)
  async signIn(@Body() dto: LoginDto): Promise<LoginResponseDto> {
    return this.authService.signIn(dto.email, dto.password);
  }

  @Post("register")
  @ApiOperation({ summary: "Create an account and send the verification email" })
  @ApiResponse({ status: 201, type: MessageResponseDto })
  @ApiResponse({ status: 409, description: "A verified account with this email exists" })
  @ApiResponse({ status: 503, description: "The verification email could not be sent" })
  @RateLimit(10, HOUR)
  async signUp(@Body() dto: RegisterDto): Promise<MessageResponseDto> {
    return this.authService.signUp(dto);
  }

  @Post("resend-verification")
  @ApiOperation({ summary: "Send a new verification link" })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @HttpCode(HttpStatus.OK)
  @RateLimit(5, HOUR)
  async resendVerification(@Body() dto: ResendVerificationDto): Promise<MessageResponseDto> {
    return this.authService.resendVerification(dto.email);
  }

  @Get("verify-email")
  @ApiOperation({ summary: "Verify an email with the token from the link" })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @ApiResponse({ status: 400, description: "Invalid or expired link" })
  @RateLimit(30, HOUR)
  async verify(@Query() query: VerifyEmailQueryDto): Promise<MessageResponseDto> {
    return this.authService.verifyEmail(query.token);
  }

  @Post("forgot-password")
  @ApiOperation({ summary: "Email a password reset link (same answer whether the email exists or not)" })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @HttpCode(HttpStatus.OK)
  @RateLimit(5, HOUR)
  async forgot(@Body() dto: ForgotPasswordDto): Promise<MessageResponseDto> {
    return this.authService.forgotPassword(dto.email);
  }

  @Post("reset-password")
  @ApiOperation({ summary: "Set a new password with the token from the reset link; logs out every device" })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @ApiResponse({ status: 400, description: "Invalid, expired or already used link" })
  @HttpCode(HttpStatus.OK)
  @RateLimit(10, HOUR)
  async reset(@Body() dto: ResetPasswordDto): Promise<MessageResponseDto> {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Get("profile")
  @ApiOperation({ summary: "The signed-in user's id, email and role" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  getProfile(@CurrentUser() user: UserMetadata): UserMetadata {
    return user;
  }
}
