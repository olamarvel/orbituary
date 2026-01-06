import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import User from './models/User';
import Vault from './models/Vault';
import { encrypt, decrypt } from './utils/crypto';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/legacypulse')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.post('/api/pulse/update', async (req, res) => {
  try {
    const {
      notificationEmail,
      triggers,
      settings,
      integrations,
      encryptionSalt,
    } = req.body;

    // Ensure manualPulseId is always set, generate if not provided or empty
    const manualPulseId = triggers.manualPulseId || uuidv4();
 
    const updatedUser = await User.findOneAndUpdate(
      { "notificationEmail": notificationEmail }, // Find by manualPulseId
      {
        notificationEmail,
        triggers: {
          githubUsername: triggers.githubUsername,
          rssFeedUrl: triggers.rssFeedUrl,
          manualPulseId: manualPulseId,
        },
        settings: {
          inactivityThresholdDays: settings.inactivityThresholdDays,
          gracePeriodDays: settings.gracePeriodDays,
        },
        integrations: {
          telegramChatId: integrations.telegramChatId,
          killSwitchWebhook: integrations.killSwitchWebhook,
        },
        encryptionSalt,
        lastSeen: new Date(), // Update lastSeen on pulse update
        status: 'active', // Reset status to active
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json(updatedUser);
  } catch (error) {
    console.error('Failed to update pulse', error);
    res.status(500).json({ error: 'Failed to update pulse' });
  }
});

app.post('/api/vault/create', async (req, res) => {
  try {
    const { userId, recipientEmail, content, vaultKey } = req.body;
    
    // Retrieve user to get the encryptionSalt
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Use a combination of vaultKey and user's encryptionSalt for stronger key derivation
    const combinedKey = `${vaultKey}-${user.encryptionSalt}`;

    const encrypted = encrypt(content, combinedKey);
    
    const vault = new Vault({
      userId,
      recipientEmail,
      encryptedContent: encrypted.content,
      iv: encrypted.iv,
      authTag: encrypted.authTag
    });
    
    await vault.save();
    res.json({ success: true, vaultId: vault._id });
  } catch (error) {
    console.error('Failed to create vault', error);
    res.status(500).json({ error: 'Failed to create vault' });
  }
});

app.post('/api/vault/decrypt', async (req, res) => {
  try {
    const { vaultId, vaultKey } = req.body;

    const vault = await Vault.findById(vaultId);
    if (!vault) {
      return res.status(404).json({ error: 'Vault not found' });
    }

    const user = await User.findById(vault.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const combinedKey = `${vaultKey}-${user.encryptionSalt}`;

    const decryptedContent = decrypt(
      {
        iv: vault.iv,
        content: vault.encryptedContent,
        authTag: vault.authTag,
      },
      combinedKey
    );

    res.json({ success: true, decryptedContent });
  } catch (error) {
    console.error('Failed to decrypt vault', error);
    res.status(500).json({ error: 'Failed to decrypt vault' });
  }
});

app.get('/api/status/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const now = new Date();
    const diff = now.getTime() - user.lastSeen.getTime();
    // Use inactivityThresholdDays from user.settings
    const daysSinceLastSeen = diff / (1000 * 60 * 60 * 24);
    const daysUntilEscalation = Math.max(0, user.settings.inactivityThresholdDays - daysSinceLastSeen);
    
    res.json({
      status: user.status,
      lastSeen: user.lastSeen,
      daysUntilEscalation: daysUntilEscalation.toFixed(2),
      manualPulseId: user.triggers.manualPulseId,
      notificationEmail: user.notificationEmail,
    });
  } catch (error) {
    console.error('Failed to get status', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
