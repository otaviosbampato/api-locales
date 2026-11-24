import { Module } from "@nestjs/common";
import { LocaleController } from "./controllers/LocaleController.js";
import { LocaleService } from "./services/LocaleService.js";

@Module({
  controllers: [LocaleController],
  providers: [LocaleService],
})
export class AppModule {}
