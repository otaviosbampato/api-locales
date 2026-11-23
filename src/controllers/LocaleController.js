/* 
    index: lists all locales
    show: lists a single session
    update: update a locale
    store: creates a locale
    destroy: deletes a locale
*/

import Locale from "../models/Locale.js";

class LocaleController {
  // creates a locale; returns 201 with the created document
  async store(req, res) {
    const { name, category, environment, description, lat, lon } = req.body;

    const toCoordinate = (value) =>
      value === null || value === undefined || value === ""
        ? NaN
        : Number(value);

    try {
      const locale = await Locale.create({
        name,
        category,
        environment,
        description,
        location: {
          type: "Point",
          coordinates: [toCoordinate(lon), toCoordinate(lat)],
        },
      });

      return res.status(201).json(locale);
    } catch (err) {
      if (err.name === "ValidationError") {
        return res.status(400).json({ error: "Validation error" });
      }

      return res.status(500).json({ error: "Internal error" });
    }
  }
  // lists all locales; paginates by 10 by default (page, limit query params)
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
  // shows a single locale by id; 400 if the id is invalid, 404 if not found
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
}

export default new LocaleController();
