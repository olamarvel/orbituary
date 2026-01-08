# OBITUARY

Obituary is a privacy-focused, self-hosted **"Dead Man's Switch."** Unlike traditional services, it relies on passive monitoring of your digital life (starting with GitHub activity) rather than requiring manual daily check-ins.

If you go silent for a defined period, the system triggers a **"Grace Period"** protocol. If you fail to respond to the safety checks, your encrypted **"Vault"** messages are automatically decrypted and released to your designated contacts.

---

## 🚀 Features

*   **Passive Monitoring:** Automatically checks GitHub activity (commits, PRs, issues) to verify proof-of-life.
*   **Zero-Knowledge Encryption:** Messages are encrypted with AES-256-GCM. The decryption keys are derived dynamically and never stored plainly in the database.
*   **Multi-Stage Fail-Safe:**
    *   **Monitor:** Checks activity daily.
    *   **Warning:** Sends "Are you alive?" prompts via Email & Telegram.
    *   **Release:** Decrypts and dispatches messages only after the grace period expires.
*   **Self-Hosted:** You own the data. No third-party reliance.

---

## 🛠️ Tech Stack

*   **Frontend:** React (Vite) + Tailwind CSS + TypeScript
*   **Backend:** Node.js (Express) + TypeScript
*   **Database:** MongoDB (Mongoose)
*   **Orchestration:** n8n (Workflow Automation)
*   **Infrastructure:** Docker Compose

---

## 📋 Prerequisites

*   Docker & Docker Compose
*   A GitHub account (for activity tracking)
*   An SMTP Server (e.g., SendGrid, Mailgun, or Gmail) for sending emails.
*   *(Optional)* A Telegram Bot Token for mobile alerts.

---

## ⚙️ Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/olamarvel/orbituary.git
cd orbituary
```

### 2. Environment Configuration
Create a `.env` file in the root directory. You can use the `env.example` as a template.

```env
# --- Backend Settings ---
PORT=5000
MONGODB_URI=mongodb://mongo:27017/legacypulse
# Key used for internal server-side encryption tasks (not for the vault messages)
SERVER_SECRET=change_this_to_a_long_random_string

# --- n8n Settings ---
# The public URL where your dashboard is hosted (for "I'm Alive" links)
API_URL=http://localhost:5000
# Webhook Authentication (Optional security for n8n to call backend)
N8N_WEBHOOK_SECRET=your_secret_webhook_key

# --- Workflow & Deployment Variables ---
# The base URL for the application (used in deployment scripts)
APP_URL=https://api.yourdomain.com
# Secure key required for vault operations in the workflow
VAULT_KEY=your_secure_vault_key_here
```

### 3. Run with Docker
Spin up the entire stack (App, DB, n8n).
```bash
docker-compose up -d
```

*   **Frontend:** http://localhost:3000
*   **Backend API:** http://localhost:5000
*   **n8n Dashboard:** http://localhost:5678

---

## 🧠 Configuring n8n (The Logic Engine)

The "Brain" of Legacy Pulse runs on n8n. You need to import the logic workflow.

1.  **Access n8n:** Go to http://localhost:5678.
2.  **Import Workflow:**
    *   Click **Workflows** > **Add Workflow**.
    *   Select **Import from File** and upload the `legacy_pulse_workflow_v2.json` found in the `n8n/` folder of this repo.
3.  **Setup Credentials:**
    *   You must configure the following credentials inside n8n:
        *   **MongoDB:** Connect to the mongo container (Host: `mongo`, Port: `27017`, DB: `legacypulse`).
        *   **SMTP:** Enter your email provider details (Host, Port, User, Pass).
        *   **Telegram API:** Enter your Bot Token.
    *   *Note:* In case you have no access to the premium n8n features, you can also manually set your vault key and URL directly in the workflow. You can find this in the "Config Variables" block and also in the manual URL field.
4.  **Activate:** Toggle the workflow switch to **Active**.

---

## 🛡️ Usage Guide

### 1. Setting Up Your Pulse
*   Navigate to the Dashboard (http://localhost:3000).
*   **GitHub Username:** Enter the username you want to monitor.
*   **Threshold:** Set the days of inactivity allowed (e.g., 30 days).
*   **Manual Pulse:** You can also use the displayed curl command to ping the system manually from your own scripts.

### 2. Creating Your Vault
*   Go to the "Vault" tab.
*   Add a recipient (Email/Name).
*   Write your message.
*   **Lock it:** The system will ask for a "Vault Key". This key is used to encrypt the message. **Do not lose this key.**

### 3. The "Fail-Safe" Flow
*   **Daily:** n8n checks your GitHub. If you pushed code, your `lastSeen` timer resets.
*   **Warning Phase:** If you cross the threshold, n8n sends you an email/Telegram message daily for 15 days.
*   **Release:** If you don't click the "I'm Alive" link by day 15, the backend decrypts the vault and emails your contacts.

---

## 🐛 Troubleshooting & Kinks

*   **n8n MongoDB Connection:** If n8n cannot find the users collection, ensure you have created at least one user via the Dashboard first. Mongoose creates collections lazily.
*   **Email Deliverability:** If emails are going to spam, ensure your SMTP provider is verified (SPF/DKIM).
*   **False Positives:** The system relies on public GitHub activity. If you work in private repos, ensure you enable "Show private contributions on profile" in your GitHub settings, or use the "Manual Pulse" webhook.

---
## Footnote: 
```Technoblade was a 23-year-old YouTuber who passed away from stage 4 sarcoma cancer in 2022. His father announced his death by reading a final message Technoblade had left in a video titled "so long nerds," written just eight hours before he passed. At the time, he was a beloved Minecraft creator with over 11 million subscribers. While his father's reading of the message brought immense comfort to his community and loved ones, not everyone is privileged to have a platform that massive to ensure their final words are heard—which is why I built Obituary. My thoughts and prayers remain with his family, and may his soul rest in peace. He, alongside others, was a major inspiration for the creation of this project. ```
 
---

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

---

## 📄 License

[MIT](LICENSE)
