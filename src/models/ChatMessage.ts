import mongoose, { Schema, Model, Types } from "mongoose";

export interface IChatMessage {
  sessionId: Types.ObjectId | string;
  userId: Types.ObjectId | string;
  role: "user" | "assistant";
  content: string;
  citations?: Array<{
    docId: string;
    title: string;
    source: string;
    category: string;
    excerpt: string;
    score: number;
  }>;
  toolCalls?: Array<{
    toolName: string;
    label: string;
    inputs: Record<string, unknown>;
    outputs: Record<string, unknown>;
  }>;
  mode?: "openai" | "demo-rag";
  verification?: { checked: number; verified: number; unverified: string[] };
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: "ChatSession", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    citations: { type: Schema.Types.Mixed, default: [] },
    toolCalls: { type: Schema.Types.Mixed, default: [] },
    mode: { type: String, enum: ["openai", "demo-rag"], default: "demo-rag" },
    verification: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true }
);

ChatMessageSchema.index({ sessionId: 1, createdAt: 1 });

export const ChatMessageModel: Model<IChatMessage> =
  mongoose.models.ChatMessage || mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);
