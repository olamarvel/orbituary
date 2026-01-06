import mongoose, { Schema, Document } from 'mongoose';

export interface IVault extends Document {
  userId: mongoose.Types.ObjectId;
  recipientEmail: string;
  encryptedContent: string;
  iv: string;
  authTag: string;
}

const VaultSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipientEmail: { type: String, required: true },
  encryptedContent: { type: String, required: true },
  iv: { type: String, required: true },
  authTag: { type: String, required: true }
});

export default mongoose.model<IVault>('Vault', VaultSchema);
