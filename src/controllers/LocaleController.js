/* 
    index: listar todas as sessões
    show: mostrar uma única sessão
    update: alterar alguma sessão
    store: criar uma sessão
    destroy: quando queremos deletar uma sessão
*/

import Locale from "../models/Locale.js";

class LocaleController {
  store(req, res) {
    res.json("local 'criado'!");
  }
}

export default new LocaleController();
