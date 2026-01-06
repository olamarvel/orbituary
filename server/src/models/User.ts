import mongoose, { Schema, Document } from 'mongoose';

// 1. Define the TypeScript Interface
export interface IUser extends Document {
  // --- NOTIFICATION TARGET ---
  // Where to send the "Are you still alive?" warnings
  notificationEmail: string;

  // --- PASSIVE TRIGGERS ---
  triggers: {
    githubUsername?: string;
    rssFeedUrl?: string;
    // The unique string for the manual curl command: /api/pulse/abc-123
    manualPulseId: string; 
  };

  // --- TIME SETTINGS ---
  settings: {
    inactivityThresholdDays: number; // e.g., 30
    gracePeriodDays: number;         // e.g., 15
  };

  // --- STATE MACHINE ---
  status: 'active' | 'grace_period' | 'released';
  lastSeen: Date;
  gracePeriodStartedAt?: Date;

  // --- INTEGRATIONS ---
  integrations: {
    telegramChatId?: string;
    // The webhook n8n hits if you don't respond
    killSwitchWebhook?: string; 
  };

  // --- ENCRYPTION ---
  // Salt is still needed to derive keys for the Vault, even without login
  encryptionSalt: string; 
  
  createdAt: Date;
  updatedAt: Date;
}

// 2. Define the Mongoose Schema
const UserSchema: Schema = new Schema({
  notificationEmail: { type: String, required: true,unique : true },

  triggers: {
    githubUsername: { type: String, default: null },
    rssFeedUrl: { type: String, default: null },
    manualPulseId: { type: String, unique: true, required: true }
  },

  settings: {
    inactivityThresholdDays: { type: Number, default: 30 },
    gracePeriodDays: { type: Number, default: 15 }
  },

  status: {
    type: String,
    enum: ['active', 'grace_period', 'released'],
    default: 'active'
  },
  
  lastSeen: { type: Date, default: Date.now },
  gracePeriodStartedAt: { type: Date, default: null },

  integrations: {
    telegramChatId: { type: String, default: null,required: true },
    killSwitchWebhook: { type: String, default: null }
  },

  encryptionSalt: { type: String, required: true }
}, {
  timestamps: true
});

// 3. Export the Model
export default mongoose.model<IUser>('User', UserSchema);
