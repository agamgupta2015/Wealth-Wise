import mongoose, { Schema, Model } from "mongoose";

export interface IKnowledgeDocument {
  docId: string;
  title: string;
  source: string;
  sourceUrl?: string;
  category: string;
  chunkIndex: number;
  content: string;
  tags: string[];
  embedding?: number[];
}

const KnowledgeDocumentSchema = new Schema<IKnowledgeDocument>(
  {
    docId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    source: { type: String, required: true, trim: true },
    sourceUrl: { type: String, trim: true },
    category: { type: String, required: true, index: true },
    chunkIndex: { type: Number, default: 0 },
    content: { type: String, required: true },
    tags: [{ type: String }],
    embedding: [{ type: Number }],
  },
  { timestamps: true }
);

export const KnowledgeDocumentModel: Model<IKnowledgeDocument> =
  mongoose.models.KnowledgeDocument ||
  mongoose.model<IKnowledgeDocument>("KnowledgeDocument", KnowledgeDocumentSchema);
