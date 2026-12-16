import mongoose, { Schema, Model, Types } from "mongoose";

export interface IInvestment {
  userId: Types.ObjectId | string;
  name: string;
  category: string;
  investedAmount: number;
  currentValue: number;
  monthlySip: number;
  expectedReturnRate: number;
  notes?: string;
}

const InvestmentSchema = new Schema<IInvestment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true },
    investedAmount: { type: Number, required: true, min: 0 },
    currentValue: { type: Number, required: true, min: 0 },
    monthlySip: { type: Number, min: 0, default: 0 },
    expectedReturnRate: { type: Number, min: 0, max: 40, default: 10 },
    notes: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

export const InvestmentModel: Model<IInvestment> =
  mongoose.models.Investment || mongoose.model<IInvestment>("Investment", InvestmentSchema);
