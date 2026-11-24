import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { connect } from "mongoose";
import { AppModule } from "./app.js";
const PORT = process.env.PORT || 3333;
await connect(process.env.MONGODB_URI);
const app = await NestFactory.create(AppModule);
await app.listen(PORT);
console.log(`server running on port ${PORT}!`);
//# sourceMappingURL=server.js.map