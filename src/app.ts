import express from "express";
import routes from "./routes.js";

class App {
  server: express.Application;

  constructor() {
    this.server = express();
    this.middleware();
    this.routes();
  }

  middleware(): void {
    this.server.use(express.json());
  }

  routes(): void {
    this.server.use(routes);
  }
}

export default new App().server;
