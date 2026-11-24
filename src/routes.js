import { Router } from "express";
import LocaleController from "./controllers/LocaleController.js";
const routes = new Router();

routes.post("/locales", LocaleController.store);
routes.get("/locales", LocaleController.index);
routes.get("/locales/:id", LocaleController.show);
routes.put("/locales/:id", LocaleController.update);

export default routes;
