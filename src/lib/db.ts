import fs from "fs";
import path from "path";
import crypto from "crypto";
import { connectMongoDB } from "./mongodb";
import {
  UserModel,
  FinancialProfileModel,
  FinancialTransactionModel,
  GoalModel,
  InvestmentModel,
  LoanModel,
  ChatSessionModel,
  ChatMessageModel,
  LearningProgressModel,
  KnowledgeDocumentModel,
  McpActionLogModel,
} from "@/models";
import {
  UserRecord,
  FinancialProfileRecord,
  FinancialTransactionRecord,
  GoalRecord,
  InvestmentRecord,
  LoanRecord,
  ChatSessionRecord,
  ChatMessageRecord,
  LearningProgressRecord,
  KnowledgeDocumentRecord,
  McpActionLogRecord,
} from "@/types";

interface LocalStoreSchema {
  users: UserRecord[];
  financialProfiles: FinancialProfileRecord[];
  transactions: FinancialTransactionRecord[];
  goals: GoalRecord[];
  investments: InvestmentRecord[];
  loans: LoanRecord[];
  chatSessions: ChatSessionRecord[];
  chatMessages: ChatMessageRecord[];
  learningProgress: LearningProgressRecord[];
  knowledgeDocuments: KnowledgeDocumentRecord[];
  mcpActionLogs: McpActionLogRecord[];
}

const DATA_DIR =
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
    ? path.join("/tmp", ".wealthwise-data")
    : path.join(process.cwd(), ".wealthwise-data");
const DATA_FILE = path.join(DATA_DIR, "db.json");
let memoryStore: LocalStoreSchema | null = null;

function generateObjectId(): string {
  return crypto.randomBytes(12).toString("hex");
}

function emptyStore(): LocalStoreSchema {
  return {
    users: [],
    financialProfiles: [],
    transactions: [],
    goals: [],
    investments: [],
    loans: [],
    chatSessions: [],
    chatMessages: [],
    learningProgress: [],
    knowledgeDocuments: [],
    mcpActionLogs: [],
  };
}

function readLocalStore(): LocalStoreSchema {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return memoryStore ? { ...emptyStore(), ...memoryStore } : emptyStore();
    }
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreSchema>;
    memoryStore = {
      ...emptyStore(),
      ...parsed,
    };
    return memoryStore;
  } catch {
    return memoryStore ? { ...emptyStore(), ...memoryStore } : emptyStore();
  }
}

function writeLocalStore(data: LocalStoreSchema): void {
  memoryStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
    fs.renameSync(tmpFile, DATA_FILE);
  } catch {
    // Fallback to in-memory store if runtime filesystem is strictly read-only
  }
}

// Helper to normalize lean Mongoose docs into plain string-ID objects
function serializeDoc<T>(doc: unknown): T {
  if (!doc || typeof doc !== "object") return doc as T;
  const plain = JSON.parse(JSON.stringify(doc)) as Record<string, unknown>;
  if (plain._id) plain._id = String(plain._id);
  if (plain.userId) plain.userId = String(plain.userId);
  if (plain.sessionId) plain.sessionId = String(plain.sessionId);
  return plain as T;
}

export const db = {
  async getMode(): Promise<"mongodb" | "local-demo"> {
    const conn = await connectMongoDB();
    return conn ? "mongodb" : "local-demo";
  },

  // ======================== USERS ========================
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const mongo = await connectMongoDB();
    if (mongo) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? serializeDoc<UserRecord>(doc) : null;
    }
    const store = readLocalStore();
    return store.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    const mongo = await connectMongoDB();
    if (mongo) {
      try {
        const doc = await UserModel.findById(id).lean();
        return doc ? serializeDoc<UserRecord>(doc) : null;
      } catch {
        return null;
      }
    }
    const store = readLocalStore();
    return store.users.find((u) => u._id === id) || null;
  },

  async createUser(
    input: Omit<UserRecord, "_id" | "createdAt" | "updatedAt">
  ): Promise<UserRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const created = await UserModel.create({
        ...input,
        email: input.email.trim().toLowerCase(),
      });
      return serializeDoc<UserRecord>(created.toObject());
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const user: UserRecord = {
      ...input,
      email: input.email.trim().toLowerCase(),
      _id: generateObjectId(),
      createdAt: now,
      updatedAt: now,
    };
    store.users.push(user);
    writeLocalStore(store);
    return user;
  },

  async updateUser(
    id: string,
    updates: Partial<Omit<UserRecord, "_id" | "createdAt" | "updatedAt">>
  ): Promise<UserRecord | null> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const doc = await UserModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return doc ? serializeDoc<UserRecord>(doc) : null;
    }
    const store = readLocalStore();
    const idx = store.users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    const current = store.users[idx];
    const merged: UserRecord = {
      ...current,
      ...updates,
      preferences: updates.preferences
        ? {
            currencyFormat: updates.preferences.currencyFormat ?? current.preferences?.currencyFormat ?? "INR",
            aiContextEnabled: updates.preferences.aiContextEnabled ?? current.preferences?.aiContextEnabled ?? true,
            emailDigest: updates.preferences.emailDigest ?? current.preferences?.emailDigest ?? true,
            budgetAlerts: updates.preferences.budgetAlerts ?? current.preferences?.budgetAlerts ?? true,
          }
        : current.preferences,
      updatedAt: new Date().toISOString(),
    };
    store.users[idx] = merged;
    writeLocalStore(store);
    return merged;
  },

  // ======================== FINANCIAL PROFILE ========================
  async getFinancialProfile(userId: string): Promise<FinancialProfileRecord | null> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const doc = await FinancialProfileModel.findOne({ userId }).lean();
      return doc ? serializeDoc<FinancialProfileRecord>(doc) : null;
    }
    const store = readLocalStore();
    return store.financialProfiles.find((p) => p.userId === userId) || null;
  },

  async upsertFinancialProfile(
    userId: string,
    data: Partial<Omit<FinancialProfileRecord, "_id" | "userId" | "createdAt" | "updatedAt">>
  ): Promise<FinancialProfileRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const doc = await FinancialProfileModel.findOneAndUpdate(
        { userId },
        { $set: { ...data, userId } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).lean();
      return serializeDoc<FinancialProfileRecord>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const idx = store.financialProfiles.findIndex((p) => p.userId === userId);
    if (idx >= 0) {
      store.financialProfiles[idx] = {
        ...store.financialProfiles[idx],
        ...data,
        updatedAt: now,
      };
      writeLocalStore(store);
      return store.financialProfiles[idx];
    }
    const created: FinancialProfileRecord = {
      _id: generateObjectId(),
      userId,
      monthlyIncome: data.monthlyIncome ?? 0,
      fixedExpenses: data.fixedExpenses ?? 0,
      variableExpenses: data.variableExpenses ?? 0,
      existingEmis: data.existingEmis ?? 0,
      currentSavings: data.currentSavings ?? 0,
      existingInvestments: data.existingInvestments ?? 0,
      outstandingLoans: data.outstandingLoans ?? 0,
      emergencyFund: data.emergencyFund ?? 0,
      dependents: data.dependents ?? 0,
      monthlyInvestmentContribution: data.monthlyInvestmentContribution ?? 0,
      createdAt: now,
      updatedAt: now,
    };
    store.financialProfiles.push(created);
    writeLocalStore(store);
    return created;
  },

  // ======================== TRANSACTIONS ========================
  async listTransactions(userId: string): Promise<FinancialTransactionRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await FinancialTransactionModel.find({ userId }).sort({ date: -1, createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<FinancialTransactionRecord>(d));
    }
    const store = readLocalStore();
    return store.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  async createTransaction(
    userId: string,
    data: Omit<FinancialTransactionRecord, "_id" | "userId" | "createdAt" | "updatedAt">
  ): Promise<FinancialTransactionRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const created = await FinancialTransactionModel.create({
        ...data,
        userId,
        date: new Date(data.date),
      });
      return serializeDoc<FinancialTransactionRecord>(created.toObject());
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const record: FinancialTransactionRecord = {
      ...data,
      _id: generateObjectId(),
      userId,
      createdAt: now,
      updatedAt: now,
    };
    store.transactions.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateTransaction(
    userId: string,
    id: string,
    data: Partial<Omit<FinancialTransactionRecord, "_id" | "userId" | "createdAt" | "updatedAt">>
  ): Promise<FinancialTransactionRecord | null> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const payload = { ...data, ...(data.date ? { date: new Date(data.date) } : {}) };
      const doc = await FinancialTransactionModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: payload },
        { new: true }
      ).lean();
      return doc ? serializeDoc<FinancialTransactionRecord>(doc) : null;
    }
    const store = readLocalStore();
    const idx = store.transactions.findIndex((t) => t._id === id && t.userId === userId);
    if (idx === -1) return null;
    store.transactions[idx] = {
      ...store.transactions[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    return store.transactions[idx];
  },

  async deleteTransaction(userId: string, id: string): Promise<boolean> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const res = await FinancialTransactionModel.deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const prev = store.transactions.length;
    store.transactions = store.transactions.filter((t) => !(t._id === id && t.userId === userId));
    if (store.transactions.length === prev) return false;
    writeLocalStore(store);
    return true;
  },

  // ======================== GOALS ========================
  async listGoals(userId: string): Promise<GoalRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await GoalModel.find({ userId }).sort({ createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<GoalRecord>(d));
    }
    const store = readLocalStore();
    return store.goals
      .filter((g) => g.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createGoal(
    userId: string,
    data: Omit<GoalRecord, "_id" | "userId" | "createdAt" | "updatedAt">
  ): Promise<GoalRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const created = await GoalModel.create({
        ...data,
        userId,
        targetDate: new Date(data.targetDate),
      });
      return serializeDoc<GoalRecord>(created.toObject());
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const record: GoalRecord = {
      ...data,
      _id: generateObjectId(),
      userId,
      createdAt: now,
      updatedAt: now,
    };
    store.goals.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateGoal(
    userId: string,
    id: string,
    data: Partial<Omit<GoalRecord, "_id" | "userId" | "createdAt" | "updatedAt">>
  ): Promise<GoalRecord | null> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const payload = { ...data, ...(data.targetDate ? { targetDate: new Date(data.targetDate) } : {}) };
      const doc = await GoalModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: payload },
        { new: true }
      ).lean();
      return doc ? serializeDoc<GoalRecord>(doc) : null;
    }
    const store = readLocalStore();
    const idx = store.goals.findIndex((g) => g._id === id && g.userId === userId);
    if (idx === -1) return null;
    store.goals[idx] = {
      ...store.goals[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    return store.goals[idx];
  },

  async deleteGoal(userId: string, id: string): Promise<boolean> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const res = await GoalModel.deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const prev = store.goals.length;
    store.goals = store.goals.filter((g) => !(g._id === id && g.userId === userId));
    if (store.goals.length === prev) return false;
    writeLocalStore(store);
    return true;
  },

  // ======================== INVESTMENTS ========================
  async listInvestments(userId: string): Promise<InvestmentRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await InvestmentModel.find({ userId }).sort({ currentValue: -1 }).lean();
      return docs.map((d) => serializeDoc<InvestmentRecord>(d));
    }
    const store = readLocalStore();
    return store.investments
      .filter((i) => i.userId === userId)
      .sort((a, b) => b.currentValue - a.currentValue);
  },

  async createInvestment(
    userId: string,
    data: Omit<InvestmentRecord, "_id" | "userId" | "createdAt" | "updatedAt">
  ): Promise<InvestmentRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const created = await InvestmentModel.create({ ...data, userId });
      return serializeDoc<InvestmentRecord>(created.toObject());
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const record: InvestmentRecord = {
      ...data,
      _id: generateObjectId(),
      userId,
      createdAt: now,
      updatedAt: now,
    };
    store.investments.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateInvestment(
    userId: string,
    id: string,
    data: Partial<Omit<InvestmentRecord, "_id" | "userId" | "createdAt" | "updatedAt">>
  ): Promise<InvestmentRecord | null> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const doc = await InvestmentModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: data },
        { new: true }
      ).lean();
      return doc ? serializeDoc<InvestmentRecord>(doc) : null;
    }
    const store = readLocalStore();
    const idx = store.investments.findIndex((i) => i._id === id && i.userId === userId);
    if (idx === -1) return null;
    store.investments[idx] = {
      ...store.investments[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    return store.investments[idx];
  },

  async deleteInvestment(userId: string, id: string): Promise<boolean> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const res = await InvestmentModel.deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const prev = store.investments.length;
    store.investments = store.investments.filter((i) => !(i._id === id && i.userId === userId));
    if (store.investments.length === prev) return false;
    writeLocalStore(store);
    return true;
  },

  // ======================== LOANS ========================
  async listLoans(userId: string): Promise<LoanRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await LoanModel.find({ userId }).sort({ outstandingBalance: -1 }).lean();
      return docs.map((d) => serializeDoc<LoanRecord>(d));
    }
    const store = readLocalStore();
    return store.loans
      .filter((l) => l.userId === userId)
      .sort((a, b) => b.outstandingBalance - a.outstandingBalance);
  },

  async createLoan(
    userId: string,
    data: Omit<LoanRecord, "_id" | "userId" | "createdAt" | "updatedAt">
  ): Promise<LoanRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const created = await LoanModel.create({ ...data, userId });
      return serializeDoc<LoanRecord>(created.toObject());
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const record: LoanRecord = {
      ...data,
      _id: generateObjectId(),
      userId,
      createdAt: now,
      updatedAt: now,
    };
    store.loans.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateLoan(
    userId: string,
    id: string,
    data: Partial<Omit<LoanRecord, "_id" | "userId" | "createdAt" | "updatedAt">>
  ): Promise<LoanRecord | null> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const doc = await LoanModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: data },
        { new: true }
      ).lean();
      return doc ? serializeDoc<LoanRecord>(doc) : null;
    }
    const store = readLocalStore();
    const idx = store.loans.findIndex((l) => l._id === id && l.userId === userId);
    if (idx === -1) return null;
    store.loans[idx] = {
      ...store.loans[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    return store.loans[idx];
  },

  async deleteLoan(userId: string, id: string): Promise<boolean> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const res = await LoanModel.deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const prev = store.loans.length;
    store.loans = store.loans.filter((l) => !(l._id === id && l.userId === userId));
    if (store.loans.length === prev) return false;
    writeLocalStore(store);
    return true;
  },

  // ======================== CHAT SESSIONS & MESSAGES ========================
  async listChatSessions(userId: string): Promise<ChatSessionRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await ChatSessionModel.find({ userId }).sort({ updatedAt: -1 }).lean();
      return docs.map((d) => serializeDoc<ChatSessionRecord>(d));
    }
    const store = readLocalStore();
    return store.chatSessions
      .filter((s) => s.userId === userId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  },

  async createChatSession(userId: string, title: string): Promise<ChatSessionRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const created = await ChatSessionModel.create({ userId, title });
      return serializeDoc<ChatSessionRecord>(created.toObject());
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const session: ChatSessionRecord = {
      _id: generateObjectId(),
      userId,
      title,
      createdAt: now,
      updatedAt: now,
    };
    store.chatSessions.push(session);
    writeLocalStore(store);
    return session;
  },

  async touchChatSession(userId: string, sessionId: string, title?: string): Promise<void> {
    const mongo = await connectMongoDB();
    if (mongo) {
      await ChatSessionModel.updateOne(
        { _id: sessionId, userId },
        { $set: { ...(title ? { title } : {}), updatedAt: new Date() } }
      );
      return;
    }
    const store = readLocalStore();
    const idx = store.chatSessions.findIndex((s) => s._id === sessionId && s.userId === userId);
    if (idx >= 0) {
      store.chatSessions[idx].updatedAt = new Date().toISOString();
      if (title) store.chatSessions[idx].title = title;
      writeLocalStore(store);
    }
  },

  async deleteChatSession(userId: string, sessionId: string): Promise<boolean> {
    const mongo = await connectMongoDB();
    if (mongo) {
      await ChatMessageModel.deleteMany({ sessionId, userId });
      const res = await ChatSessionModel.deleteOne({ _id: sessionId, userId });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const prev = store.chatSessions.length;
    store.chatSessions = store.chatSessions.filter((s) => !(s._id === sessionId && s.userId === userId));
    store.chatMessages = store.chatMessages.filter((m) => !(m.sessionId === sessionId && m.userId === userId));
    if (store.chatSessions.length === prev) return false;
    writeLocalStore(store);
    return true;
  },

  async listChatMessages(userId: string, sessionId: string): Promise<ChatMessageRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await ChatMessageModel.find({ userId, sessionId }).sort({ createdAt: 1 }).lean();
      return docs.map((d) => serializeDoc<ChatMessageRecord>(d));
    }
    const store = readLocalStore();
    return store.chatMessages
      .filter((m) => m.userId === userId && m.sessionId === sessionId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async createChatMessage(
    data: Omit<ChatMessageRecord, "_id" | "createdAt">
  ): Promise<ChatMessageRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const created = await ChatMessageModel.create(data);
      return serializeDoc<ChatMessageRecord>(created.toObject());
    }
    const store = readLocalStore();
    const record: ChatMessageRecord = {
      ...data,
      _id: generateObjectId(),
      createdAt: new Date().toISOString(),
    };
    store.chatMessages.push(record);
    writeLocalStore(store);
    return record;
  },

  // ======================== LEARNING PROGRESS ========================
  async listLearningProgress(userId: string): Promise<LearningProgressRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await LearningProgressModel.find({ userId }).lean();
      return docs.map((d) => serializeDoc<LearningProgressRecord>(d));
    }
    const store = readLocalStore();
    return store.learningProgress.filter((p) => p.userId === userId);
  },

  async upsertLearningProgress(
    userId: string,
    lessonId: string,
    completed: boolean,
    quizScore?: number
  ): Promise<LearningProgressRecord> {
    const completedAt = completed ? new Date().toISOString() : undefined;
    const mongo = await connectMongoDB();
    if (mongo) {
      const doc = await LearningProgressModel.findOneAndUpdate(
        { userId, lessonId },
        {
          $set: {
            completed,
            ...(quizScore !== undefined ? { quizScore } : {}),
            ...(completed ? { completedAt: new Date() } : { completedAt: null }),
          },
        },
        { new: true, upsert: true }
      ).lean();
      return serializeDoc<LearningProgressRecord>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const idx = store.learningProgress.findIndex(
      (p) => p.userId === userId && p.lessonId === lessonId
    );
    if (idx >= 0) {
      store.learningProgress[idx] = {
        ...store.learningProgress[idx],
        completed,
        quizScore: quizScore ?? store.learningProgress[idx].quizScore,
        completedAt,
        updatedAt: now,
      };
      writeLocalStore(store);
      return store.learningProgress[idx];
    }
    const record: LearningProgressRecord = {
      _id: generateObjectId(),
      userId,
      lessonId,
      completed,
      quizScore,
      completedAt,
      createdAt: now,
      updatedAt: now,
    };
    store.learningProgress.push(record);
    writeLocalStore(store);
    return record;
  },

  // ======================== KNOWLEDGE DOCUMENTS (RAG) ========================
  async listKnowledgeDocuments(): Promise<KnowledgeDocumentRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await KnowledgeDocumentModel.find({}).lean();
      return docs.map((d) => serializeDoc<KnowledgeDocumentRecord>(d));
    }
    const store = readLocalStore();
    return store.knowledgeDocuments;
  },

  async upsertKnowledgeDocuments(
    docs: Array<Omit<KnowledgeDocumentRecord, "_id" | "createdAt" | "updatedAt">>
  ): Promise<void> {
    const mongo = await connectMongoDB();
    if (mongo) {
      for (const doc of docs) {
        await KnowledgeDocumentModel.updateOne(
          { docId: doc.docId },
          { $set: doc },
          { upsert: true }
        );
      }
      return;
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    for (const doc of docs) {
      const idx = store.knowledgeDocuments.findIndex((k) => k.docId === doc.docId);
      if (idx >= 0) {
        store.knowledgeDocuments[idx] = {
          ...store.knowledgeDocuments[idx],
          ...doc,
          updatedAt: now,
        };
      } else {
        store.knowledgeDocuments.push({
          ...doc,
          _id: generateObjectId(),
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    writeLocalStore(store);
  },

  // ======================== MCP ACTION AUDIT LOGS ========================
  async listMcpActionLogs(userId: string): Promise<McpActionLogRecord[]> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const docs = await McpActionLogModel.find({ userId }).sort({ createdAt: -1 }).limit(25).lean();
      return docs.map((d) => serializeDoc<McpActionLogRecord>(d));
    }
    const store = readLocalStore();
    return (store.mcpActionLogs || [])
      .filter((l) => l.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 25);
  },

  async createMcpActionLog(
    userId: string,
    data: Omit<McpActionLogRecord, "_id" | "userId" | "createdAt" | "updatedAt">
  ): Promise<McpActionLogRecord> {
    const mongo = await connectMongoDB();
    if (mongo) {
      const created = await McpActionLogModel.create({ ...data, userId });
      return serializeDoc<McpActionLogRecord>(created.toObject());
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const record: McpActionLogRecord = {
      ...data,
      _id: generateObjectId(),
      userId,
      createdAt: now,
      updatedAt: now,
    };
    if (!store.mcpActionLogs) store.mcpActionLogs = [];
    store.mcpActionLogs.push(record);
    writeLocalStore(store);
    return record;
  },

  // ======================== USER DATA RESET (FOR DEMO SEED) ========================
  async clearUserFinancialData(userId: string): Promise<void> {
    const mongo = await connectMongoDB();
    if (mongo) {
      await Promise.all([
        FinancialProfileModel.deleteMany({ userId }),
        FinancialTransactionModel.deleteMany({ userId }),
        GoalModel.deleteMany({ userId }),
        InvestmentModel.deleteMany({ userId }),
        LoanModel.deleteMany({ userId }),
        LearningProgressModel.deleteMany({ userId }),
      ]);
      return;
    }
    const store = readLocalStore();
    store.financialProfiles = store.financialProfiles.filter((x) => x.userId !== userId);
    store.transactions = store.transactions.filter((x) => x.userId !== userId);
    store.goals = store.goals.filter((x) => x.userId !== userId);
    store.investments = store.investments.filter((x) => x.userId !== userId);
    store.loans = store.loans.filter((x) => x.userId !== userId);
    store.learningProgress = store.learningProgress.filter((x) => x.userId !== userId);
    writeLocalStore(store);
  },
};
