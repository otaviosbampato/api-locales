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
import type {
  CreateLocaleBody,
  PaginationQuery,
  UpdateLocaleBody,
} from "../types/index.js";

const DUPLICATE_RADIUS_METERS =
  Number(process.env.DUPLICATE_RADIUS_METERS) || 100;

const normalizeName = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

const toCoordinate = (value: string | number | null | undefined): number =>
  value === null || value === undefined || value === "" ? NaN : Number(value);

const getUtcDayStart = (date = new Date()): Date =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

@Injectable()
export class LocaleService {
  private readonly logger = new Logger(LocaleService.name);

  async store(body: CreateLocaleBody) {
    try {
      const { name, category, environment, description, lat, lon } = body;
      const locale = new Locale({
        name,
        category,
        environment,
        description,
        location: {
          type: "Point",
          coordinates: [toCoordinate(lon), toCoordinate(lat)],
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
    const page = Math.max(parseInt(String(query.page), 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(String(query.limit), 10) || 10, 1),
      100
    );

    try {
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
      const { name, category, environment, description, lat, lon } = body;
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
        coordinates: [toCoordinate(lon), toCoordinate(lat)],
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

  private handleError(error: unknown, handleCastError = false): never {
    if (error instanceof HttpException) {
      throw error;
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
