import OpenAI from "openai";
import { db } from "@/lib/db";
import { ensureKnowledgeBaseSeeded } from "@/lib/seed-data";
import { CitationItem, KnowledgeDocumentRecord } from "@/types";

/**
 * Deterministic text chunking utility for RAG document ingestion.
 */
export function chunkDocumentText(text: string, maxChunkSize = 550, overlap = 80): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxChunkSize) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    let end = Math.min(start + maxChunkSize, cleaned.length);
    if (end < cleaned.length) {
      const lastPeriod = cleaned.lastIndexOf(". ", end);
      if (lastPeriod > start + maxChunkSize * 0.5) {
        end = lastPeriod + 1;
      }
    }
    chunks.push(cleaned.slice(start, end).trim());
    if (end >= cleaned.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

const STOP_WORDS = new Set([
  "the", "is", "are", "was", "were", "a", "an", "and", "or", "to", "of", "in",
  "on", "for", "with", "at", "by", "from", "as", "it", "this", "that", "how",
  "what", "should", "can", "i", "my", "me", "do", "does", "about", "into", "be",
  "have", "has", "will", "would", "could", "your", "you", "their", "they", "we",
]);

const SYNONYM_MAP: Record<string, string[]> = {
  sip: ["systematic", "mutual", "fund", "monthly", "rupee", "averaging"],
  emi: ["loan", "debt", "repayment", "interest", "prepayment", "dti"],
  loan: ["emi", "debt", "borrowing", "prepayment", "mortgage", "interest"],
  budget: ["budgeting", "expenses", "surplus", "50/30/20", "saving", "income", "plan", "money"],
  surplus: ["budget", "remaining", "savings", "emergency", "allocate", "plan"],
  emergency: ["contingency", "buffer", "liquid", "months", "safety", "fund"],
  fd: ["fixed", "deposit", "rd", "dicgc", "bank", "safe"],
  inflation: ["purchasing", "power", "rising", "cost", "real"],
  retirement: ["pension", "nps", "ppf", "epf", "corpus", "old"],
  risk: ["volatility", "diversification", "riskometer", "allocation", "insurance", "sebi"],
  goal: ["goals", "target", "house", "car", "education", "horizon"],
  advisor: ["sebi", "ria", "guaranteed", "scam", "fraud", "safety"],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9/\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function expandQueryTokens(tokens: string[]): Map<string, number> {
  const weighted = new Map<string, number>();
  for (const token of tokens) {
    weighted.set(token, (weighted.get(token) || 0) + 1.0);
    const syns = SYNONYM_MAP[token];
    if (syns) {
      for (const s of syns) {
        weighted.set(s, Math.max(weighted.get(s) || 0, 0.55));
      }
    }
  }
  return weighted;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function lexicalSemanticScore(query: string, doc: KnowledgeDocumentRecord): number {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return 0;
  const weightedQuery = expandQueryTokens(qTokens);

  const titleTokens = new Set(tokenize(doc.title));
  const tagTokens = new Set(doc.tags.flatMap((t) => tokenize(t)));
  const categoryTokens = new Set(tokenize(doc.category));
  const bodyTokens = tokenize(doc.content);
  const bodyFreq = new Map<string, number>();
  for (const bt of bodyTokens) {
    bodyFreq.set(bt, (bodyFreq.get(bt) || 0) + 1);
  }

  let score = 0;
  let maxPossible = 0;

  for (const [term, weight] of weightedQuery.entries()) {
    maxPossible += weight * 3;
    let termScore = 0;
    if (titleTokens.has(term)) termScore += 2.2;
    if (tagTokens.has(term)) termScore += 2.0;
    if (categoryTokens.has(term)) termScore += 1.6;
    const tf = bodyFreq.get(term) || 0;
    if (tf > 0) {
      termScore += Math.min(1.8, 0.9 + Math.log1p(tf) * 0.5);
    } else {
      // Partial stem match
      for (const bt of bodyFreq.keys()) {
        if (bt.length >= 4 && term.length >= 4 && (bt.startsWith(term) || term.startsWith(bt))) {
          termScore += 0.7;
          break;
        }
      }
    }
    score += termScore * weight;
  }

  return maxPossible > 0 ? Math.min(1, Number((score / maxPossible).toFixed(3))) : 0;
}

async function tryGenerateOpenAIEmbedding(text: string): Promise<number[] | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const client = new OpenAI({ apiKey });
    const model = process.env.OPENAI_EMBEDDING_MODEL?.trim() || "text-embedding-3-small";
    const resp = await client.embeddings.create({ model, input: text });
    return resp.data[0]?.embedding || null;
  } catch {
    return null;
  }
}

/**
 * Optional ChromaDB vector search when CHROMA_URL is configured.
 * Fails gracefully back to local/MongoDB vector search if ChromaDB is unavailable.
 */
async function tryQueryChromaDB(
  queryEmbedding: number[],
  topK: number
): Promise<CitationItem[] | null> {
  const chromaUrl = process.env.CHROMA_URL?.trim();
  if (!chromaUrl) return null;
  const collectionName = process.env.CHROMA_COLLECTION?.trim() || "wealthwise_knowledge";

  try {
    const colResp = await fetch(`${chromaUrl}/api/v1/collections/${collectionName}`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!colResp.ok) return null;
    const col = (await colResp.json()) as { id?: string };
    if (!col.id) return null;

    const queryResp = await fetch(`${chromaUrl}/api/v1/collections/${col.id}/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query_embeddings: [queryEmbedding],
        n_results: topK,
      }),
      signal: AbortSignal.timeout(2500),
    });
    if (!queryResp.ok) return null;

    const data = (await queryResp.json()) as {
      ids?: string[][];
      documents?: string[][];
      metadatas?: Array<Array<Record<string, string>>>;
      distances?: number[][];
    };

    const ids = data.ids?.[0] || [];
    const docs = data.documents?.[0] || [];
    const metas = data.metadatas?.[0] || [];
    const distances = data.distances?.[0] || [];

    if (ids.length === 0) return null;

    return ids.map((id, i) => ({
      docId: metas[i]?.docId || id,
      title: metas[i]?.title || "Financial Knowledge Resource",
      source: metas[i]?.source || "Curated Financial Education",
      category: metas[i]?.category || "General",
      excerpt: docs[i] || "",
      score: Number(Math.max(0, 1 - (distances[i] ?? 0.5)).toFixed(3)),
    }));
  } catch {
    return null;
  }
}

export async function searchFinancialKnowledge(params: {
  query: string;
  topK?: number;
  category?: string;
}): Promise<{
  results: CitationItem[];
  retrievalMethod: "chromadb" | "openai-embeddings" | "local-semantic-rag";
}> {
  const { query, topK = 4, category } = params;
  await ensureKnowledgeBaseSeeded();

  let docs = await db.listKnowledgeDocuments();
  if (category && category !== "All") {
    docs = docs.filter((d) => d.category.toLowerCase() === category.toLowerCase());
  }

  // Attempt OpenAI embeddings + ChromaDB / vector cosine retrieval when configured
  const queryEmbedding = await tryGenerateOpenAIEmbedding(query);
  if (queryEmbedding) {
    const chromaResults = await tryQueryChromaDB(queryEmbedding, topK);
    if (chromaResults && chromaResults.length > 0) {
      return { results: chromaResults, retrievalMethod: "chromadb" };
    }

    // Check if documents already have embeddings; generate & persist lazily if missing
    const docsMissingEmbeddings = docs.filter((d) => !d.embedding || d.embedding.length === 0);
    if (docsMissingEmbeddings.length > 0 && docsMissingEmbeddings.length <= 20) {
      const enriched: Array<Omit<KnowledgeDocumentRecord, "_id" | "createdAt" | "updatedAt">> = [];
      for (const d of docsMissingEmbeddings) {
        const emb = await tryGenerateOpenAIEmbedding(`${d.title}. ${d.content}`);
        if (emb) {
          d.embedding = emb;
          enriched.push({
            docId: d.docId,
            title: d.title,
            source: d.source,
            sourceUrl: d.sourceUrl,
            category: d.category,
            chunkIndex: d.chunkIndex,
            content: d.content,
            tags: d.tags,
            embedding: emb,
          });
        }
      }
      if (enriched.length > 0) {
        await db.upsertKnowledgeDocuments(enriched);
      }
    }

    const docsWithEmbeddings = docs.filter((d) => d.embedding && d.embedding.length > 0);
    if (docsWithEmbeddings.length > 0) {
      const scored = docsWithEmbeddings
        .map((doc) => {
          const embScore = cosineSimilarity(queryEmbedding, doc.embedding!);
          const lexScore = lexicalSemanticScore(query, doc);
          const hybrid = Number((embScore * 0.72 + lexScore * 0.28).toFixed(3));
          return { doc, score: hybrid };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);

      return {
        results: scored.map(({ doc, score }) => ({
          docId: doc.docId,
          title: doc.title,
          source: doc.source,
          category: doc.category,
          excerpt: doc.content,
          score,
        })),
        retrievalMethod: "openai-embeddings",
      };
    }
  }

  // Deterministic Local Semantic + TF-IDF RAG fallback
  const scored = docs
    .map((doc) => ({
      doc,
      score: lexicalSemanticScore(query, doc),
    }))
    .sort((a, b) => b.score - a.score)
    .filter((item, idx) => item.score > 0.04 || idx < 2)
    .slice(0, topK);

  return {
    results: scored.map(({ doc, score }) => ({
      docId: doc.docId,
      title: doc.title,
      source: doc.source,
      category: doc.category,
      excerpt: doc.content,
      score: Math.max(0.15, score),
    })),
    retrievalMethod: "local-semantic-rag",
  };
}
