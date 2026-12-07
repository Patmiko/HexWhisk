import { Injectable } from "@nestjs/common";

@Injectable()
export class AppService {
  getHello(): {
    title: string;
    authors: string[];
  } {
    return {
      title: "HexWhisk API",
      authors: ["Patryk Mikołajewicz", "Urszula Chmielewska"],
    };
  }
}
