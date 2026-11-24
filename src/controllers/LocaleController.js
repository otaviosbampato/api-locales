/* 
    index: lists all locales
    show: lists a single session
    update: update a locale
    store: creates a locale
    destroy: deletes a locale
*/

import Locale from "../models/Locale.js";

const DUPLICATE_RADIUS_METERS =
  Number(process.env.DUPLICATE_RADIUS_METERS) || 100;

// ignores case, accents and extra spaces
const normalizeName = (name) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

// finds a locale of the same category within the radius with the same name
const findDuplicate = async (locale) => {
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
    (other) => normalizeName(other.name) === normalizeName(locale.name),
  );
};

class LocaleController {
  // * creates a locale; 201 with the created document, 400 if invalid, 409 if duplicated
  async store(req, res) {
    const { name, category, environment, description, lat, lon } = req.body;

    const toCoordinate = (value) =>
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

      // validates before the duplicate check so invalid payloads never get a 409
      await locale.validate();

      if (await findDuplicate(locale)) {
        return res.status(409).json({ error: "Duplicate locale!" });
      }

      await locale.save();

      return res.status(201).json(locale);
    } catch (err) {
      if (err.name === "ValidationError") {
        return res.status(400).json({ error: "Validation error" });
      }

      return res.status(500).json({ error: "Internal error" });
    }
  }
  // * lists all locales; paginates by 10 by default (page, limit query params)
  async index(req, res) {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    // caps limit to avoid oversized responses
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100,
    );

    try {
      const [locales, total] = await Promise.all([
        // sorting by _id keeps page results stable between requests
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
  // * shows a single locale by id; 400 if the id is invalid, 404 if not found
  async show(req, res) {
    const { id } = req.params;
    let locale = undefined;
    try {
      locale = await Locale.findById(id);
    } catch (err) {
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
  // * updates a locale; 200 with the updated document, 400 if invalid, 404 if not found
  async update(req, res) {
    const { id } = req.params;
    const { name, category, environment, description, lat, lon } = req.body;

    const toCoordinate = (value) =>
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
    } catch (err) {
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
