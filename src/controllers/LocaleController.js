/* 
    index: listar todas as sessões
    show: mostrar uma única sessão
    update: alterar alguma sessão
    store: criar uma sessão
    destroy: quando queremos deletar uma sessão
*/

import Locale from "../models/Locale.js";

class LocaleController {
  async store(req, res) {
    const { name, category, environment, description, lat, lon } = req.body;

    // Number(null) e Number("") viram 0; aqui viram NaN para serem recusados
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
        return res.status(400).json({ error: err.message });
      }

      return res.status(500).json({ error: "erro interno" });
    }
  }
  async index(req, res) {
    let locales = undefined;
    try {
      locales = await Locale.find();
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
    return res.status(201).json(locales);
  }
}

export default new LocaleController();
