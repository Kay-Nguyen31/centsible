import mongoose, { Schema, Document } from "mongoose";

export interface IRefreshToken extends Document {
  userId: mongoose.Types.ObjectId;
  tokenId: string; // JWT jti
  tokenHash: string; // sha256(refreshToken)
  expiresAt: Date;
  revokedAt?: Date | null;
  createdAt: Date;
}

const RefreshTokenSchema = new Schema<IRefreshToken>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenId: { type: String, required: true, unique: true, index: true },
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: true },
  revokedAt: { type: Date, default: null },
}, { timestamps: true });

RefreshTokenSchema.index({ userId: 1, tokenId: 1 }, { unique: true });

export const RefreshToken = mongoose.models.RefreshToken
  || mongoose.model<IRefreshToken>("RefreshToken", RefreshTokenSchema);

