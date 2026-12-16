import mongoose, { Schema, Model, Types } from "mongoose";

export interface IFinancialTransaction {
  userId: Types.ObjectId | string;
  title: string;
  amount: number;
  type: "income" | "expense" | "investment" | "emi";
  category: string;
  date: Date;
  paymentMethod?: string;
  notes?: string;
}

const FinancialTransactionSchema = new Schema<IFinancialTransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    amount: { type: Number, required: true, min: 0 },
    type: {
      type: String,
      enum: ["income", "expense", "investment", "emi"],
      required: true,
      index: true,
    },
    category: { type: String, required: true, trim: true, index: true },
    date: { type: Date, required: true, default: Date.now, index: true },
    paymentMethod: { type: String, trim: true, default: "UPI" },
    notes: { type: String, trim: true, maxlength: 400 },
  },
  { timestamps: true }
);

FinancialTransactionSchema.index({ userId: 1, date: -1 });

export const FinancialTransactionModel: Model<IFinancialTransaction> =
  mongoose.models.FinancialTransaction ||
  mongoose.model<IFinancialTransaction>("FinancialTransaction", FinancialTransactionSchema);
