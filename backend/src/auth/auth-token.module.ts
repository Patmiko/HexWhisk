import { Global, Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { PrismaModule } from "../prisma/prisma.module";
import { AuthTokenService } from "./auth-token.service";

/** Global so the auth guards work in every module. */
@Global()
@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      global: true,
      useFactory: () => {
        const secret = process.env.JWTSECRET;
        if (secret === undefined || secret.length === 0) {
          throw new Error("JWTSECRET is not set. Add it to backend/.env.");
        }
        return { secret };
      },
    }),
  ],
  providers: [AuthTokenService],
  exports: [AuthTokenService],
})
export class AuthTokenModule {}
