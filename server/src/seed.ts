import mongoose from 'mongoose';
import User from './models/User';
import Vault from './models/Vault';
import { encrypt } from './utils/crypto';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/legacypulse';

const emails = [
  'alfreadmarypeace@gmail.com',
  'theolamavel@gmail.com',
  'adedicta@gmail.com',
  'rubyliving4@gmail.com',
  'marychiwder@gmail.com'
];

const getRandomEmail = () => emails[Math.floor(Math.random() * emails.length)];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Vault.deleteMany({});
    console.log('Cleared existing data');

    // Attempt to drop the troublesome index if it exists
    try {
        await User.collection.dropIndex('githubUsername_1');
        console.log('Dropped unique index on githubUsername');
    } catch (e) {
        // Index might not exist or already be dropped
    }

    const shuffledEmails = [...emails].sort(() => 0.5 - Math.random());

    const userTypes = [
      {
        status: 'active',
        lastSeen: new Date(),
        gracePeriodStartedAt: null,
        notificationEmail: shuffledEmails[0],
        githubUsername: "olamarvel"
      },
      {
        status: 'released',
        lastSeen: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000), // 45 days ago
        gracePeriodStartedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
        notificationEmail: shuffledEmails[1],
        githubUsername: "olamarvel"
      },
      {
        status: 'grace_period',
        lastSeen: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000), // 31 days ago
        gracePeriodStartedAt: new Date(),
        notificationEmail: shuffledEmails[2],
        githubUsername: "olamarvel"
      }
    ];

    for (const type of userTypes) {
      const user = new User({
        notificationEmail: type.notificationEmail,
        triggers: {
          manualPulseId: uuidv4(),
          githubUsername: type.githubUsername
        },
        settings: {
          inactivityThresholdDays: 30,
          gracePeriodDays: 15
        },
        status: type.status,
        lastSeen: type.lastSeen,
        gracePeriodStartedAt: type.gracePeriodStartedAt,
        integrations: {
          telegramChatId: '123456789'
        },
        encryptionSalt: 'seed-salt-' + Math.random().toString(36).substring(7)
      });

      await user.save();
      console.log(`Created ${type.status} user: ${user.notificationEmail}`);

      // Create 3 vault messages for each user
      for (let i = 1; i <= 3; i++) {
        const vaultKey = 'olatunde';
        const combinedKey = `${vaultKey}-${user.encryptionSalt}`;
        const content = `Secret message ${i} for ${user.status} user's heir. Content: ${Math.random().toString(36)}`;
        const encrypted = encrypt(content, combinedKey);

        const vault = new Vault({
          userId: user._id,
          recipientEmail: getRandomEmail(),
          encryptedContent: encrypted.content,
          iv: encrypted.iv,
          authTag: encrypted.authTag
        });

        await vault.save();
      }
      console.log(`Created 3 vault messages for ${user.notificationEmail}`);
    }

    console.log('Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
