# Muhammad Moiz — Interactive & 3D Developer Portfolio

This portfolio is built with **React, TypeScript, Tailwind CSS, Vite, and Express** (for the **Ask AI** Gemini chatbot).  
Because browsers cannot run raw `.tsx` source files directly over `file://`, opening `index.html` by double-clicking it will not launch the app. Run it through the local dev server instead.

## Run Locally

1. **Install Node.js** (v18 or newer; v22 recommended): https://nodejs.org
2. **Open a terminal inside this project folder** and install dependencies:
   ```bash
   npm install
   ```
3. **(Optional) Enable the Ask AI chatbot:**  
   Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   GEMINI_API_KEY=your_api_key_here
   ```
4. **Start the app:**
   ```bash
   npm run dev
   ```
5. **Open in your browser:**  
   http://localhost:3000

## Build for Production

```bash
npm run build
npm start
```

The production server serves the built site and the `/api/chat` endpoint on http://localhost:3000.

## Deploy to GitHub Pages

This project includes `.github/workflows/deploy.yml`, which automatically builds and deploys the site to GitHub Pages whenever you push to `main`.

1. Create a **public** repository on GitHub named **`muhammadmoizsaleh762-star.github.io`** (do not initialize it with a README).
2. In your project folder, run:
   ```bash
   git init
   git add .
   git commit -m "Initial portfolio deploy"
   git branch -M main
   git remote add origin https://github.com/muhammadmoizsaleh762-star/muhammadmoizsaleh762-star.github.io.git
   git push -u origin main
   ```
3. On GitHub, open your repo **Settings → Pages**, and under **Build and deployment → Source**, choose **GitHub Actions**.
4. Open the **Actions** tab, wait ~1–2 minutes for the green checkmark, and visit:  
   **https://muhammadmoizsaleh762-star.github.io/**
5. Submit the Contact form once from your live site and click **Activate Form** in the confirmation email sent to `muhammadmoiz.saleh762@gmail.com`.

> **Note:** GitHub Pages hosts static files only, so the portfolio, interactive demos, and Contact form work fully, while the **Ask AI** chatbot requires a Node server (e.g., Render or Railway with `GEMINI_API_KEY`).

