import express from "express";
import { connect } from "mongoose";

import routes from "./routes.js";

class App {
  constructor() {
    this.server = express();

    // connect()

    this.middleware();
    this.routes();
  }
  middleware() {
    this.server.use(express.json());
    console.log("middleware");
  }
  routes() {
    this.server.use(routes);
  }
}

export default new App().server;
