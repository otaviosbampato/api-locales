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

    try {
      const locale = await Locale.create({
        name,
        category,
        environment,
        description,
        location: { type: "Point", coordinates: [Number(lon), Number(lat)] },
      });

      return res.status(201).json(locale);
    } catch (err) {
      if (err.name === "ValidationError") {
        return res.status(400).json({ error: err.message });
      }

      return res.status(500).json({ error: "erro interno" });
    }
  }
}

export default new LocaleController();
