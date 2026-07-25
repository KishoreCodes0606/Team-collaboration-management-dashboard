# ⚡ TN AI OS — Autonomous SEO Intelligence Platform

<p align="center">
  <img src="https://img.shields.io/badge/Platform-TN_AI_OS-06B6D4?style=for-the-badge&logo=cpu&logoColor=white" alt="TN AI OS">
  <img src="https://img.shields.io/badge/Architecture-Multi--Agent_AI-7C3AED?style=for-the-badge&logo=openai&logoColor=white" alt="Multi-Agent AI">
  <img src="https://img.shields.io/badge/Frontend-React.js_%2B_Tailwind_Dark-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/Backend-Flask_REST_API-000000?style=for-the-badge&logo=flask&logoColor=white" alt="Flask">
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Automation-n8n_Engine-FF6D5A?style=for-the-badge&logo=n8n&logoColor=white" alt="n8n">
</p>

<p align="center">
  <b>TN AI OS</b> is a dark-themed, autonomous SEO Intelligence platform. Powered by <b>6 Multi-Agent AI modules</b>, it automates site audits, keyword clustering, content generation, backlink discovery, rank tracking, and competitor gap analysis inside a unified dashboard.
</p>

---

## 💡 Overview

Traditional SEO tools are manual, expensive, and siloed. **TN AI OS** consolidates search engine optimization into an autonomous multi-agent operating system built with **React**, **Flask**, **PostgreSQL**, and **n8n**.

---

## 🤖 AI Modules & Core Capabilities

| Module Screen | AI Agent Role | Key Functionality |
| :--- | :--- | :--- |
| **📊 Intelligence Overview** | Central Orchestrator | Real-time health score (84%), AI recommendations, and activity stream. |
| **🕵️ Website Audit** | Technical DOM Agent | Playwright & BS4 crawl, Core Web Vitals (LCP/FID/CLS), issue tracker. |
| **🔑 Keyword Research** | Intent & Cluster Agent | High-intent discovery, commercial/informational filters, AI clusters. |
| **⚡ On-Page SEO** | Optimization Agent (`SEO_WRITER_04`) | Live DOM checklist, 1-click AI content rewrites for Titles/Meta. |
| **✍️ Content/Blog AI** | Linguistics Generator | Tone-controlled blog writer (Authority/Tech), live SEO score (94). |
| **🔗 Backlink Finder** | Prospecting Agent | DA range filter (40-100), relevance matching, outreach tracking. |
| **📈 Rank Tracking** | SERP Volatility Agent | 30-day ranking trends chart, position logs, rank drop warning alerts. |
| **🥊 Competitor Analysis**| Gap Intelligence Agent | Domain benchmarks, keyword overlap Venn diagram, vulnerability score. |
| **📄 SEO Reports** | Reporting Engine | Scheduled PDF/CSV export engine for weekly & monthly client updates. |
| **⚙️ Settings Hub** | Resource & API Manager | Multi-project manager, GSC/GA4 integrations, AI token credit gauges. |

---

## 🧠 Multi-Agent Architecture

```mermaid
flowchart LR
    UI[React + Tailwind UI] <-->|REST API| API[Flask API Gateway]
    API <--> AGENTS[6 Autonomous AI Agents]
    AGENTS <--> CRAWL[Playwright & BS4 Scraper]
    AGENTS <--> AI[OpenAI GPT-4 Engine]
    AGENTS <--> GAPI[Google Console / GA4 / PageSpeed]
    AGENTS <--> DB[(PostgreSQL Database)]
    DB <--> N8N[n8n Workflow Engine]
```

---

## 🛠️ Tech Stack

- **Frontend:** React.js, Tailwind CSS (Dark Mode Design System)
- **Backend:** Flask REST API, SQLAlchemy ORM (Python 3.10+)
- **Database:** PostgreSQL (Normalized 9-table relational schema)
- **AI & Crawling:** OpenAI GPT-4 API, Playwright (Headless DOM), BeautifulSoup4
- **Automation:** n8n Workflow Engine (Cron jobs & email alert notifications)
- **Integrations:** Google Search Console, Analytics 4, and PageSpeed Insights APIs

---

## 📁 Repository Layout

```
TN SEO/
├── backend/            # Flask API, SQLAlchemy models & 6 AI Agent modules
├── frontend/           # React.js Dark Mode dashboard UI & components
├── n8n_workflows/      # Exported JSON workflow definitions for n8n
├── docs/               # R&D documentation & PDF UI design mockups
└── README.md           # Project documentation
```

---

## ⚡ Quick Start

### 1. Backend (Flask)
```bash
cd backend && python -m venv venv
# Windows: venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt && playwright install && python run.py
```

### 2. Frontend (React)
```bash
cd ../frontend && npm install && npm start
```

### 3. Automation (n8n)
```bash
n8n start
```

---

## 🔒 Security & Compliance

- **Authentication:** Stateful/Stateless JWT with `bcrypt` password hashing.
- **SQL Defense:** 100% parametrized queries via SQLAlchemy ORM.
- **API Guarding:** Rate-limiting middleware and environment variable secret protection.

---

## 📜 License

Distributed under the **MIT License**.
