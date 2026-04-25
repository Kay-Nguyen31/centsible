import mongoose, { Schema, Document } from "mongoose";

export interface ICategory extends Document {
  name: string;
  icon: string;
  color: string;
  type: "fixed" | "variable" | "income";
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>({
  name: { type: String, required: true },
  icon: { type: String, required: true },
  color: { type: String, required: true },
  type: { type: String, enum: ["fixed", "variable", "income"], required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

export const Category = mongoose.models.Category || mongoose.model<ICategory>("Category", CategorySchema);
