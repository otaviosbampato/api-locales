import { Schema, model } from "mongoose";

const LocaleSchema = new Schema({
  name: String,
  description: String,
  category: String,
  compatibleEnvironment: String,
  coordinates: {
    lon: Number,
    lat: Number,
  },
});

export default model("Locale", LocaleSchema);
