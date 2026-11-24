import assert from "node:assert/strict";
import test, { before, after } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.js";
import Locale from "../dist/models/Locale.js";

let mongo;
let app;
let baseUrl;

const body = {
  name: "Parque Ibirapuera",
  category: "park",
  environment: "urban",
  description: "Parque do bairro",
  lat: -23.5874,
  lon: -46.6576,
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Locale.init();
  app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, "127.0.0.1");
  const address = app.getHttpServer().address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await app?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

test("RN-03: recusa duplicidade próxima com nome semelhante", async () => {
  await Locale.deleteMany({});
  const first = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(first.status, 201);

  const duplicate = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...body,
      name: "  parque   IBIRAPUERA ",
      lat: -23.5877,
      lon: -46.6576,
    }),
  });
  assert.equal(duplicate.status, 409);
  assert.deepEqual(await duplicate.json(), { error: "Duplicate locale!" });
});

test("RN-03: permite nome semelhante em categoria diferente", async () => {
  await Locale.deleteMany({});
  const first = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(first.status, 201);

  const differentCategory = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...body,
      category: "viewpoint",
      environment: "urban",
    }),
  });
  assert.equal(differentCategory.status, 201);
});

test("RN-03: permite local próximo com nome diferente", async () => {
  await Locale.deleteMany({});
  const first = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(first.status, 201);

  const differentName = await fetch(`${baseUrl}/locales`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...body,
      name: "Praça próxima",
      lat: -23.5877,
      lon: -46.6576,
    }),
  });
  assert.equal(differentName.status, 201);
});
