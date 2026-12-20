import mongoose, { Schema, Model, Types } from "mongoose";

export interface IFinancialProfile {
  userId: Types.ObjectId | string;
  monthlyIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  existingEmis: number;
  currentSavings: number;
  existingInvestments: number;
  outstandingLoans: number;
  emergencyFund: number;
  dependents: number;
  monthlyInvestmentContribution: number;
  trustState?: Record<string, unknown>;
}

const FinancialProfileSchema = new Schema<IFinancialProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    monthlyIncome: { type: Number, required: true, min: 0, default: 0 },
    fixedExpenses: { type: Number, required: true, min: 0, default: 0 },
    variableExpenses: { type: Number, required: true, min: 0, default: 0 },
    existingEmis: { type: Number, required: true, min: 0, default: 0 },
    currentSavings: { type: Number, required: true, min: 0, default: 0 },
    existingInvestments: { type: Number, required: true, min: 0, default: 0 },
    outstandingLoans: { type: Number, required: true, min: 0, default: 0 },
    emergencyFund: { type: Number, required: true, min: 0, default: 0 },
    dependents: { type: Number, min: 0, default: 0 },
    monthlyInvestmentContribution: { type: Number, min: 0, default: 0 },
    trustState: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true }
);

export const FinancialProfileModel: Model<IFinancialProfile> =
  mongoose.models.FinancialProfile ||
  mongoose.model<IFinancialProfile>("FinancialProfile", FinancialProfileSchema);
