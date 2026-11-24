import { Router } from "express";
import LocaleController from "./controllers/LocaleController.js";
const routes = Router();
routes.post("/locales", (req, res) => LocaleController.store(req, res));
routes.get("/locales", (req, res) => LocaleController.index(req, res));
routes.get("/locales/:id", (req, res) => LocaleController.show(req, res));
routes.put("/locales/:id", (req, res) => LocaleController.update(req, res));
export default routes;
//# sourceMappingURL=routes.js.map