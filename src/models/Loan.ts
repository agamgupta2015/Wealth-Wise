import mongoose, { Schema, Model, Types } from "mongoose";

export interface ILoan {
  userId: Types.ObjectId | string;
  name: string;
  loanType: string;
  principalAmount: number;
  outstandingBalance: number;
  interestRate: number;
  monthlyEmi: number;
  remainingMonths: number;
}

const LoanSchema = new Schema<ILoan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    loanType: { type: String, required: true, trim: true },
    principalAmount: { type: Number, required: true, min: 0 },
    outstandingBalance: { type: Number, required: true, min: 0 },
    interestRate: { type: Number, required: true, min: 0, max: 50 },
    monthlyEmi: { type: Number, required: true, min: 0 },
    remainingMonths: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

export const LoanModel: Model<ILoan> =
  mongoose.models.Loan || mongoose.model<ILoan>("Loan", LoanSchema);
