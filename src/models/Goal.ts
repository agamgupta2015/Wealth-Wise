import mongoose, { Schema, Model, Types } from "mongoose";

export interface IGoal {
  userId: Types.ObjectId | string;
  name: string;
  category: string;
  targetAmount: number;
  currentSaved: number;
  targetDate: Date;
  priority: "High" | "Medium" | "Low";
  monthlyContribution: number;
  notes?: string;
}

const GoalSchema = new Schema<IGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, default: "Other" },
    targetAmount: { type: Number, required: true, min: 1 },
    currentSaved: { type: Number, required: true, min: 0, default: 0 },
    targetDate: { type: Date, required: true },
    priority: { type: String, enum: ["High", "Medium", "Low"], default: "Medium" },
    monthlyContribution: { type: Number, required: true, min: 0, default: 0 },
    notes: { type: String, trim: true, maxlength: 400 },
  },
  { timestamps: true }
);

GoalSchema.index({ userId: 1, priority: 1 });

export const GoalModel: Model<IGoal> =
  mongoose.models.Goal || mongoose.model<IGoal>("Goal", GoalSchema);
