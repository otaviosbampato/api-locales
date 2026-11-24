import { Request, Response } from "express";
import Locale from "../models/Locale.js";
import {
  CreateLocaleBody,
  UpdateLocaleBody,
  LocaleParams,
  PaginationQuery,
} from "../types/index.js";
import { Document } from "mongoose";

const DUPLICATE_RADIUS_METERS =
  Number(process.env.DUPLICATE_RADIUS_METERS) || 100;

const normalizeName = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

const findDuplicate = async (locale: any): Promise<Document | undefined> => {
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

  return nearby.find(
    (other) => normalizeName(other.name) === normalizeName(locale.name)
  );
};

class LocaleController {
  async store(
    req: Request<{}, {}, CreateLocaleBody>,
    res: Response
  ): Promise<Response> {
    const { name, category, environment, description, lat, lon } = req.body;

    const toCoordinate = (value: string | number | null | undefined): number =>
      value === null || value === undefined || value === ""
        ? NaN
        : Number(value);

    try {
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

      if (await findDuplicate(locale)) {
        return res.status(409).json({ error: "Duplicate locale!" });
      }

      await locale.save();

      return res.status(201).json(locale);
    } catch (err: any) {
      if (err.name === "ValidationError") {
        return res.status(400).json({ error: "Validation error" });
      }

      return res.status(500).json({ error: "Internal error" });
    }
  }

  async index(
    req: Request<{}, {}, {}, PaginationQuery>,
    res: Response
  ): Promise<Response> {
    const page = Math.max(parseInt(String(req.query.page), 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(String(req.query.limit), 10) || 10, 1),
      100
    );

    try {
      const [locales, total] = await Promise.all([
        Locale.find()
          .sort({ _id: 1 })
          .skip((page - 1) * limit)
          .limit(limit),
        Locale.countDocuments(),
      ]);

      return res.status(200).json({
        data: locales,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      });
    } catch (err) {
      return res.status(500).json({ error: "Internal error" });
    }
  }

  async show(
    req: Request<LocaleParams>,
    res: Response
  ): Promise<Response> {
    const { id } = req.params;
    let locale;

    try {
      locale = await Locale.findById(id);
    } catch (err: any) {
      if (err.name === "CastError") {
        return res.status(400).json({ error: "Invalid ID!" });
      }

      return res.status(500).json({ error: "Internal error" });
    }

    if (!locale) {
      return res.status(404).json({ error: "Locale not found!" });
    }

    return res.status(200).json(locale);
  }

  async update(
    req: Request<LocaleParams, {}, UpdateLocaleBody>,
    res: Response
  ): Promise<Response> {
    const { id } = req.params;
    const { name, category, environment, description, lat, lon } = req.body;

    const toCoordinate = (value: string | number | null | undefined): number =>
      value === null || value === undefined || value === ""
        ? NaN
        : Number(value);

    try {
      const locale = await Locale.findById(id);

      if (!locale) {
        return res.status(404).json({ error: "Locale not found!" });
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
      await locale.save();

      return res.status(200).json(locale);
    } catch (err: any) {
      if (err.name === "CastError") {
        return res.status(400).json({ error: "Invalid ID!" });
      }

      if (err.name === "ValidationError") {
        return res.status(400).json({ error: "Validation error" });
      }

      return res.status(500).json({ error: "Internal error" });
    }
  }
}

export default new LocaleController();
