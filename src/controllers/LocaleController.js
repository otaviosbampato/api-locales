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
    const obj = req.body;
    const locale = await Locale.create(obj);
    res.json(locale);
  }
  async show(req, res) {
    let name = req.body.name;
    const obj = await Locale.findOne({ name });
    res.json(obj);
  }
}

export default new LocaleController();
