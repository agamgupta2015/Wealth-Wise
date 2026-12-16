import mongoose, { Schema, Model, Types } from "mongoose";

export interface IMcpActionLog {
  userId: Types.ObjectId | string;
  toolName: string;
  title: string;
  connector: string;
  status: "analyzed" | "executed";
  summary: string;
  estimatedImpactInr: number;
  requestPayload: Record<string, unknown>;
  resultPayload: Record<string, unknown>;
}

const McpActionLogSchema = new Schema<IMcpActionLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    toolName: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    connector: { type: String, required: true, trim: true },
    status: { type: String, enum: ["analyzed", "executed"], default: "analyzed" },
    summary: { type: String, required: true },
    estimatedImpactInr: { type: Number, default: 0 },
    requestPayload: { type: Schema.Types.Mixed, default: {} },
    resultPayload: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

McpActionLogSchema.index({ userId: 1, createdAt: -1 });

export const McpActionLogModel: Model<IMcpActionLog> =
  mongoose.models.McpActionLog ||
  mongoose.model<IMcpActionLog>("McpActionLog", McpActionLogSchema);
