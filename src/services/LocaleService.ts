import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Error as MongooseError } from "mongoose";
import Locale from "../models/Locale.js";
import {
  localeIdSchema,
  localeInputSchema,
  paginationSchema,
} from "../schemas/LocaleSchema.js";
import type {
  CreateLocaleBody,
  PaginationQuery,
  UpdateLocaleBody,
} from "../types/index.js";
import { z } from "zod";

const DUPLICATE_RADIUS_METERS =
  Number(process.env.DUPLICATE_RADIUS_METERS) || 100;

const normalizeName = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

const getUtcDayStart = (date = new Date()): Date =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

@Injectable()
export class LocaleService {
  private readonly logger = new Logger(LocaleService.name);

  async store(body: CreateLocaleBody) {
    try {
      const parsed = localeInputSchema.parse(body);
      const { name, category, environment, description, lat, lon } = parsed;
      const locale = new Locale({
        name,
        category,
        environment,
        description,
        location: {
          type: "Point",
          coordinates: [lon, lat],
        },
      });

      await locale.validate();

      const nearby = await Locale.find({
        category: locale.category,
        location: {
          $near: {
            $geometry: {
              type: "Point",
              coordinates: locale.location.coordinates,
            },
            $maxDistance: DUPLICATE_RADIUS_METERS,
          },
        },
      }).select("name");

      if (
        nearby.some((other) => normalizeName(other.name) === normalizeName(locale.name))
      ) {
        throw new ConflictException({ error: "Duplicate locale!" });
      }

      await locale.save();
      return locale;
    } catch (error) {
      this.handleError(error);
    }
  }

  async index(query: PaginationQuery) {
    try {
      const parsed = paginationSchema.parse(query);
      const page = parsed.page ?? 1;
      const limit = parsed.limit ?? 10;

      const [data, total] = await Promise.all([
        Locale.find()
          .sort({ _id: 1 })
          .skip((page - 1) * limit)
          .limit(limit),
        Locale.countDocuments(),
      ]);

      return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
    } catch (error) {
      this.handleError(error);
    }
  }

  async show(id: string) {
    try {
      if (!localeIdSchema.safeParse(id).success) {
        throw new BadRequestException({ error: "Invalid ID!" });
      }
      const locale = await Locale.findById(id);
      if (!locale) {
        throw new NotFoundException({ error: "Locale not found!" });
      }
      return locale;
    } catch (error) {
      this.handleError(error, true);
    }
  }

  async update(id: string, body: UpdateLocaleBody) {
    try {
      if (!localeIdSchema.safeParse(id).success) {
        throw new BadRequestException({ error: "Invalid ID!" });
      }

      const parsed = localeInputSchema.parse(body);
      const { name, category, environment, description, lat, lon } = parsed;
      const locale = await Locale.findById(id);
      if (!locale) {
        throw new NotFoundException({ error: "Locale not found!" });
      }

      locale.name = name;
      locale.category = category;
      locale.environment = environment;
      locale.description = description;
      locale.location = {
        type: "Point",
        coordinates: [lon, lat],
      };

      await locale.validate();
      const updated = await Locale.findOneAndUpdate(
        {
          _id: locale._id,
          $or: [
            { lastEditedAt: { $exists: false } },
            { lastEditedAt: { $lt: getUtcDayStart() } },
          ],
        },
        {
          $set: {
            name: locale.name,
            category: locale.category,
            environment: locale.environment,
            description: locale.description,
            location: locale.location,
            lastEditedAt: new Date(),
          },
        },
        { returnDocument: "after", runValidators: true }
      );

      if (!updated) {
        throw new ConflictException({
          error: "Locale was already edited today!",
        });
      }
      return updated;
    } catch (error) {
      this.handleError(error, true);
    }
  }

  async destroy(id: string) {
    try {
      if (!localeIdSchema.safeParse(id).success) {
        throw new BadRequestException({ error: "Invalid ID!" });
      }

      const locale = await Locale.findByIdAndDelete(id);
      if (!locale) {
        throw new NotFoundException({ error: "Locale not found!" });
      }
    } catch (error) {
      this.handleError(error, true);
    }
  }

  private handleError(error: unknown, handleCastError = false): never {
    if (error instanceof HttpException) {
      throw error;
    }
    if (error instanceof z.ZodError) {
      throw new BadRequestException({ error: "Validation error" });
    }
    if (handleCastError && error instanceof MongooseError.CastError) {
      throw new BadRequestException({ error: "Invalid ID!" });
    }
    if (error instanceof MongooseError.ValidationError) {
      throw new BadRequestException({ error: "Validation error" });
    }
    this.logger.error("Erro ao processar local", error);
    throw new InternalServerErrorException({ error: "Internal error" });
  }
}
