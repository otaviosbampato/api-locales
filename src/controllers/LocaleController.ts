import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { LocaleService } from "../services/LocaleService.js";
import type {
  CreateLocaleBody,
  PaginationQuery,
  UpdateLocaleBody,
} from "../types/index.js";

@Controller("locales")
export class LocaleController {
  constructor(@Inject(LocaleService) private readonly locales: LocaleService) {}

  @Post()
  store(@Body() body: CreateLocaleBody) {
    return this.locales.store(body);
  }

  @Get()
  index(@Query() query: PaginationQuery) {
    return this.locales.index(query);
  }

  @Get(":id")
  show(@Param("id") id: string) {
    return this.locales.show(id);
  }

  @Get(":id/forecast")
  forecast(@Param("id") id: string) {
    return this.locales.forecast(id);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() body: UpdateLocaleBody) {
    return this.locales.update(id, body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  destroy(@Param("id") id: string) {
    return this.locales.destroy(id);
  }
}
