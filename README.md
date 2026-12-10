# AI Concept Explainer (Concept Proxy AI)

An interactive React and Vite web application for exploring complex topics with AI-generated academic deep dives, simple analogies, visual flowcharts, comparison tables, quizzes, audio overviews, illustrations, and downloadable PDF reports.

## Features

- **Multi-Provider AI Support**: Switch between Gemini (default), OpenAI, and Anthropic using your own API keys stored locally in the browser (`localStorage`).
- **Comprehensive Concept Breakdowns**: Generates deep interpretations, simple analogies, key takeaways, comparison tables, and reference queries.
- **Visual Flowcharts**: Renders interactive Mermaid.js (`graph TD`) concept maps with an expandable viewer.
- **File Analysis**: Attach files alongside your topic prompt for multimodal analysis.
- **Interactive Learning Modules**: On-demand generation of Quizzes, Debates, Timelines, Myth Busters, and Real-World Applications.
- **Audio & Image Generation**: Generate spoken audio overviews (Gemini TTS) and 3D-style educational illustrations (Imagen).
- **PDF Report Export**: Export structured, multi-page concept reports to PDF using `jspdf` and `html2canvas`.
- **History & Authentication**: Sign in with Firebase Authentication to save and revisit past concept explorations in Cloud Firestore.
- **Dark / Light Theme**: Animated theme toggle persisted in `localStorage`.

## Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS 3, Lucide React
- **Diagrams & Export**: Mermaid, jsPDF, html2canvas
- **Backend / Persistence**: Firebase Authentication & Cloud Firestore

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- npm

## Getting Started

1. **Clone the repository**

   ```bash
   git clone https://github.com/rahul-www/AI-Concept-Explainer.git
   cd AI-Concept-Explainer
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Run the development server**

   ```bash
   npm run dev
   ```

4. **Configure API Keys**

   Open the app in your browser (default `http://localhost:5173/`), click the **Settings** icon, and enter your Gemini, OpenAI, or Anthropic API key.

## Available Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint on `.js` and `.jsx` files
