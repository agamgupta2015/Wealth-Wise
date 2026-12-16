import mongoose, { Schema, Model, Types } from "mongoose";

export interface ILearningProgress {
  userId: Types.ObjectId | string;
  lessonId: string;
  completed: boolean;
  quizScore?: number;
  completedAt?: Date;
}

const LearningProgressSchema = new Schema<ILearningProgress>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    lessonId: { type: String, required: true, trim: true },
    completed: { type: Boolean, default: false },
    quizScore: { type: Number, min: 0, max: 100 },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

LearningProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

export const LearningProgressModel: Model<ILearningProgress> =
  mongoose.models.LearningProgress ||
  mongoose.model<ILearningProgress>("LearningProgress", LearningProgressSchema);
