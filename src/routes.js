import { Router } from "express";
import LocaleController from "./controllers/LocaleController.js";
const routes = new Router();

routes.post("/createLocale", LocaleController.store);
routes.get("/test", LocaleController.show);

export default routes;
