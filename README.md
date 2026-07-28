# WhatsApp Lite AI

A **production-oriented SaaS-style** real-time chat app made by **Somashankar**. 

Features a WhatsApp-inspired UI, JWT auth, Real-time messaging, Cloudinary uploads, and AI features (RAG search, smart replies, summarization) when configured with OpenAI.

## 🚀 Quick Start (Local Dev)

We've configured an **in-memory database** for development, so you don't even need a local MongoDB instance to test it out!

1. **Start the Backend**
   ```bash
   cd server
   npm install
   npm run dev
   ```
   *Runs on `http://localhost:4000`*

2. **Start the Frontend**
   ```bash
   cd client
   npm install
   npm run dev
   ```
   *Runs on `http://localhost:5173`*

## ✨ Key Features
- **Real-Time Chat:** Socket.io for instant messaging, typing indicators, and read receipts.
- **Authentication:** Secure JWT auth, password hashing, and a complete forgot/reset password flow.
- **AI Integrations:** Contextual smart replies, thread summarization, and RAG-style chat searching.
- **Modern UI:** Responsive layout, dark/light themes, sleek animations, and lazy-loaded emoji pickers.

## 🛠 Tech Stack
- **Frontend:** React 18, Vite 6, TypeScript, Tailwind CSS, Zustand, React Router 7.
- **Backend:** Node.js 20+, Express, Mongoose (MongoDB), Socket.io, bcrypt.
- **Integrations:** OpenAI (gpt-4o-mini) and Cloudinary.

## 📦 Deployment

1. **Backend (Render / Heroku):** Set up a real `MONGODB_URI`, `JWT_SECRET`, and your `CLIENT_ORIGIN`. Build and start the service.
2. **Frontend (Vercel):** Set `VITE_API_URL` to your live backend URL. Build the SPA and deploy.
