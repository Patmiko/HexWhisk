import { Controller, Get, HttpCode } from "@nestjs/common";

import { AppService } from "./app.service";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";

@Controller("")
@ApiTags("HexWhisk")
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get("")
  @HttpCode(418)
  @ApiOperation({ summary: "Get basic information about the HexWhisk API" })
  @ApiResponse({
    status: 200,
    description: "Returns the title and authors of the HexWhisk API.",
  })
  getHello(): {
    title: string;
    authors: string[];
  } {
    return this.appService.getHello();
  }
}
