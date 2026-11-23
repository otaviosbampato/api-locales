import { Router } from "express";
import LocaleController from "./controllers/LocaleController.js";
const routes = new Router();

routes.post("/locales", LocaleController.store);

export default routes;
