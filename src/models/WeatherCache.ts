import { Schema, model, Document } from "mongoose";

export interface IWeatherCache extends Document {
  coordinatesKey: string;
  latitude: number;
  longitude: number;
  payload: Record<string, unknown>;
  expiresAt: Date;
}

const WeatherCacheSchema = new Schema<IWeatherCache>({
  coordinatesKey: { type: String, required: true, unique: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  payload: { type: Schema.Types.Mixed, required: true },
  expiresAt: { type: Date, required: true },
});

WeatherCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default model<IWeatherCache>("WeatherCache", WeatherCacheSchema);
