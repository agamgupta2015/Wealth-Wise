import mongoose, { Schema, Model } from "mongoose";

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  occupation?: string;
  age?: number;
  riskProfile: "Conservative" | "Moderate" | "Growth";
  preferences: {
    currencyFormat: "INR" | "COMPACT";
    aiContextEnabled: boolean;
    emailDigest: boolean;
    budgetAlerts: boolean;
  };
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, trim: true },
    occupation: { type: String, trim: true },
    age: { type: Number, min: 18, max: 110 },
    riskProfile: {
      type: String,
      enum: ["Conservative", "Moderate", "Growth"],
      default: "Moderate",
    },
    preferences: {
      currencyFormat: { type: String, enum: ["INR", "COMPACT"], default: "INR" },
      aiContextEnabled: { type: Boolean, default: true },
      emailDigest: { type: Boolean, default: true },
      budgetAlerts: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export const UserModel: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
