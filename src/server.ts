import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { connect } from "mongoose";
import { AppModule } from "./app.js";
import Locale from "./models/Locale.js";

const PORT = process.env.PORT || 3333;

await connect(process.env.MONGODB_URI!, { dbName: process.env.MONGODB_DB });
await Locale.init();

const app = await NestFactory.create(AppModule);
await app.listen(PORT);
console.log(`server running on port ${PORT}!`);
