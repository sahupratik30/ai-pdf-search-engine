# 🔍 AI PDF Search Engine (Client-Side with LangChain.js)

A modern, **client-side** PDF search engine that runs entirely in your browser using **LangChain.js + Ollama embeddings** for AI-powered semantic search. No backend server required!

## ✨ Features

- **📤 Drag & Drop Upload**: Easy PDF file upload with drag-and-drop support
- **🤖 LangChain.js Integration**: Powered by LangChain.js running directly in the browser
- **🧠 Ollama Embeddings**: Local AI embeddings using `mxbai-embed-large` model
- **📱 Responsive Design**: Modern UI that works on desktop and mobile
- **⚡ Client-Side Processing**: Everything runs in your browser - no server needed
- **🎯 Semantic Search**: Vector-based similarity search for relevant content
- **📊 Source Citations**: Shows relevant passages with similarity scores
- **💫 Beautiful Animations**: Smooth transitions and loading indicators
- **🔒 Privacy First**: All processing happens locally - your PDFs never leave your device

## 🚀 Quick Start

### Prerequisites
1. **Ollama** installed and running locally
2. **mxbai-embed-large** model downloaded in Ollama
3. A modern web browser with ES6 module support

### Setup Ollama
```bash
# Install Ollama (if not already installed)
# Visit: https://ollama.ai/download

# Pull the embedding model
ollama pull mxbai-embed-large

# Start Ollama server (runs on http://127.0.0.1:11434)
ollama serve
```

### Run the Application

#### Option 1: Simple File Opening
```bash
# Just open index.html in your browser
# Note: Some browsers may block ES modules from file:// URLs
```

#### Option 2: Local Web Server (Recommended)
```bash
# Using Python (most common)
python -m http.server 8000

# Using Node.js serve
npx serve .

# Using PHP
php -S localhost:8000

# Or if you have the project dependencies
npm run serve
```

Then open `http://localhost:8000` in your browser.

## 📖 How to Use

1. **Start Ollama**: 
   - Ensure Ollama is running: `ollama serve`
   - Verify the model is available: `ollama list`

2. **Open the Application**: 
   - Start a local web server and open `http://localhost:8000`
   - You'll see a connection check for Ollama on page load

3. **Upload PDF**: 
   - Drag and drop a PDF or click "Choose PDF File"
   - Watch the progress as LangChain.js processes the document
   - See real-time updates for text extraction, chunking, and embedding creation

4. **Ask Questions**:
   - Type your question in the text area
   - Get AI-powered answers with source citations
   - All processing happens in your browser!

## 🛠️ Technology Stack

### Client-Side Only
- **LangChain.js**: Document processing and text splitting (via ESM CDN)
- **PDF.js**: PDF text extraction in the browser
- **Ollama API**: Direct HTTP calls for embeddings
- **Vanilla JavaScript**: ES6 modules for modern browser compatibility
- **Modern CSS**: Glassmorphism design with animations

## 🔧 Technical Architecture

### Document Processing Pipeline (All Client-Side)
1. **PDF Upload**: File read using browser File API
2. **Text Extraction**: PDF.js extracts text from all pages
3. **Text Chunking**: LangChain's RecursiveCharacterTextSplitter (1000 chars, 200 overlap)
4. **Embedding Generation**: Direct Ollama API calls for each chunk
5. **Vector Storage**: Simple in-memory JavaScript arrays
6. **Similarity Search**: Cosine similarity calculation in browser

### Browser-Based Vector Search
```javascript
// Direct Ollama API call
const response = await fetch('http://127.0.0.1:11434/api/embeddings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        model: 'mxbai-embed-large',
        prompt: text
    })
});

// Cosine similarity calculation
function cosineSimilarity(vecA, vecB) {
    // Implemented in pure JavaScript
}
```

## 🎨 UI Features

- **Real-time Progress**: Live updates during PDF processing
- **Connection Status**: Automatic Ollama connection checking
- **Error Handling**: Beautiful error notifications with helpful messages
- **Responsive Layout**: Works on all screen sizes
- **Interactive Elements**: Clickable example questions
- **Source Attribution**: Shows similarity scores and chunk information

## 🔄 Architecture Comparison

| Component | Original CLI | Client-Side Web |
|-----------|-------------|-----------------|
| **PDF Processing** | LangChain PDFLoader | PDF.js + LangChain TextSplitter |
| **Text Splitting** | RecursiveCharacterTextSplitter | ✅ Same (via ESM CDN) |
| **Embeddings** | Ollama mxbai-embed-large | ✅ Same (direct API calls) |
| **Vector Store** | MemoryVectorStore | Custom JavaScript arrays |
| **Similarity Search** | LangChain built-in | Custom cosine similarity |
| **Interface** | Command line | Modern web UI |
| **Deployment** | Local Node.js script | Any web server |
| **Privacy** | Local processing | ✅ Same (all client-side) |

## 🚧 Available Commands

```bash
# Run original CLI version
npm run cli

# Serve the web app (Python)
npm run serve

# Serve with Node.js
npm run serve-node

# Serve with PHP
npm run serve-php
```

## 📝 Example Questions

Try these types of questions with your PDFs:
- "What is the main topic of this document?"
- "When was this company incorporated?"
- "What are the key financial figures mentioned?"
- "Can you summarize the executive summary?"
- "What risks are mentioned in the document?"
- "How many employees does the company have?"

## 🔧 Configuration

### Ollama Settings
You can modify settings in `app.js`:
```javascript
const OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
const EMBEDDING_MODEL = 'mxbai-embed-large'; // or try: 'nomic-embed-text'
```

### Text Processing Parameters
```javascript
const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,    // Adjust chunk size
    chunkOverlap: 200,  // Adjust overlap
});
```

## 🚨 Troubleshooting

### Common Issues

1. **"Ollama server not available"**
   - Install Ollama: https://ollama.ai/download
   - Run: `ollama serve`
   - Pull model: `ollama pull mxbai-embed-large`

2. **"Failed to import modules"**
   - Use a web server (don't open file:// directly)
   - Modern browser required (Chrome 61+, Firefox 60+, Safari 11+)

3. **CORS errors**
   - Ollama runs on localhost, so CORS shouldn't be an issue
   - If problems persist, check browser console for details

4. **Slow processing**
   - Large PDFs will take time for embedding generation
   - Consider reducing chunk size for faster processing
   - Ollama performance depends on your hardware

### Browser Compatibility
- ✅ Chrome 61+ (ES6 modules support)
- ✅ Firefox 60+ 
- ✅ Safari 11+
- ✅ Edge 16+

## ⚡ Performance Tips

- **Smaller PDFs**: Start with documents under 50 pages
- **Local Ollama**: Keep Ollama running locally for best performance
- **Modern Browser**: Use latest browser versions for best ES6 support
- **Hardware**: Better CPU = faster embedding generation

## 🌟 Advantages of Client-Side Architecture

- **🔒 Privacy**: Your documents never leave your device
- **⚡ No Server Setup**: Just serve static files
- **💰 Cost Effective**: No server hosting costs
- **🌐 Offline Capable**: Works without internet (after loading)
- **🔧 Simple Deployment**: Deploy anywhere that serves static files

## 🚧 Future Enhancements

- [ ] Support for multiple PDF uploads
- [ ] Persistent browser storage for processed documents
- [ ] Web Workers for background processing
- [ ] Progressive Web App (PWA) capabilities
- [ ] Support for other document formats
- [ ] Advanced similarity search algorithms
- [ ] Export search results functionality

## 🤝 Contributing

Feel free to fork this project and submit pull requests for improvements!

## 📄 License

MIT License - feel free to use this code for your own projects.

---

**Built with ❤️ using LangChain.js + Ollama + PDF.js (100% Client-Side)** 