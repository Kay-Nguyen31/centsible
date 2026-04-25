import mongoose, { Schema, Document } from "mongoose";

export interface IBudget extends Document {
  categoryId: mongoose.Types.ObjectId;
  amount: number;
  month: string;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const BudgetSchema = new Schema<IBudget>({
  categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true },
  amount: { type: Number, required: true },
  month: { type: String, required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

BudgetSchema.index({ userId: 1, month: 1, categoryId: 1 }, { unique: true });

export const Budget = mongoose.models.Budget || mongoose.model<IBudget>("Budget", BudgetSchema);
