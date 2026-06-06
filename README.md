# AI Conversation Exporter

Universal export layer for AI conversations — export ChatGPT and Gemini chats to **PDF**, **DOCX**, **Markdown**, **HTML**, **LaTeX**, and **JSON** with pixel-perfect fidelity. All processing runs **locally** in your browser.

**Author:** Ruthvik Raju · **Version:** 1.0 MVP

## Project structure

```
docs-ai/
├── extension/     # Chrome MV3 extension (React popup, content scripts)
├── website/       # Marketing + install guide (React, Tailwind v4)
└── package.json   # npm workspaces
```

## Quick start

### 1. Install dependencies

```bash
npm install
```

### 2. Build the extension

```bash
npm run build:ext
```

Load **`extension/dist`** in Chrome/Edge/Brave:

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select `extension/dist`

### 3. Run the website

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) for the landing page and [http://localhost:5173/install](http://localhost:5173/install) for setup instructions.

## Using the extension

1. Open [ChatGPT](https://chatgpt.com) or [Gemini](https://gemini.google.com)
2. Open a conversation
3. Click the purple **Export** button (bottom-right)
4. Choose a format: PDF, DOCX, Markdown, HTML, LaTeX, or JSON

The extension will:

- Scroll the full chat to load lazy content and images
- Parse messages, code blocks, tables, citations, and images
- Generate your document locally and trigger a download

## MVP scope (PRD)

| Feature | Status |
|--------|--------|
| ChatGPT | ✅ |
| Gemini | ✅ |
| PDF / DOCX | ✅ |
| Markdown / HTML / LaTeX / JSON | ✅ |
| Code blocks & tables | ✅ |
| Images & citations | ✅ |
| Dark mode themes | ✅ |
| Full conversation scroll loader | ✅ |
| Claude / Perplexity | Roadmap v2 |
| AI report modes | Roadmap v2 |

## Tech stack

- **Extension:** Manifest V3, TypeScript, Vite, @crxjs/vite-plugin, Zustand, docx, html2canvas, jsPDF
- **Website:** React 19, TypeScript, Tailwind CSS v4, Vite

## Security

- No chat data stored on servers
- Processing occurs in the content script context on your machine
- See [Privacy](http://localhost:5173/privacy) on the website

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start website dev server |
| `npm run dev:ext` | Watch-build extension |
| `npm run build` | Build extension + website |
| `npm run build:ext` | Build extension only |
| `npm run build:web` | Build website only |

## License

Private / All rights reserved — adjust as needed for your distribution.
