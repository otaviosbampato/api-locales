import express from "express";
import { connect } from "mongoose";

import routes from "./routes.js";

class App {
  constructor() {
    this.server = express();

    connect("mongodb+srv://admin:admin@cluster0.p6nxy8f.mongodb.net/");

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
