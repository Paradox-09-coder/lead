import mongoose, { Schema } from "mongoose";

// App-wide settings an admin can change, one document per key (e.g. "subscriptionPrices").
export interface SettingDocument extends mongoose.Document {
  key: string;
  value: unknown;
}

const settingSchema = new Schema<SettingDocument>(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

export const Setting =
  (mongoose.models.Setting as mongoose.Model<SettingDocument>) ??
  mongoose.model<SettingDocument>("Setting", settingSchema);
