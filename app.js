// Global variables
let vectorStore = null;
let currentFileName = "";
let isProcessing = false;

// Ollama configuration
const OLLAMA_BASE_URL = "http://127.0.0.1:11434";
const EMBEDDING_MODEL = "mxbai-embed-large";

// DOM elements
const elements = {
  uploadSection: document.getElementById("uploadSection"),
  searchSection: document.getElementById("searchSection"),
  resultsSection: document.getElementById("resultsSection"),
  uploadArea: document.getElementById("uploadArea"),
  uploadBtn: document.getElementById("uploadBtn"),
  pdfFile: document.getElementById("pdfFile"),
  uploadProgress: document.getElementById("uploadProgress"),
  progressFill: document.getElementById("progressFill"),
  progressText: document.getElementById("progressText"),
  pdfName: document.getElementById("pdfName"),
  pdfStats: document.getElementById("pdfStats"),
  changePdfBtn: document.getElementById("changePdfBtn"),
  questionInput: document.getElementById("questionInput"),
  searchBtn: document.getElementById("searchBtn"),
  loadingSpinner: document.getElementById("loadingSpinner"),
  answerContent: document.getElementById("answerContent"),
  sourcesSection: document.getElementById("sourcesSection"),
  sourcesList: document.getElementById("sourcesList"),
};

// PDF.js worker setup
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

// Event listeners
document.addEventListener("DOMContentLoaded", initializeApp);

function initializeApp() {
  // Check Ollama connection
  checkOllamaConnection();

  // Upload button click
  elements.uploadBtn.addEventListener("click", () => elements.pdfFile.click());
  elements.pdfFile.addEventListener("change", handleFileSelect);

  // Drag and drop
  elements.uploadArea.addEventListener("dragover", handleDragOver);
  elements.uploadArea.addEventListener("dragleave", handleDragLeave);
  elements.uploadArea.addEventListener("drop", handleDrop);

  // Search functionality
  elements.searchBtn.addEventListener("click", handleSearch);
  elements.questionInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSearch();
    }
  });

  // Change PDF button
  elements.changePdfBtn.addEventListener("click", resetToUpload);

  // Example questions
  document.querySelectorAll(".example-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const question = e.target.getAttribute("data-question");
      elements.questionInput.value = question;
      handleSearch();
    });
  });
}

// Ollama connection check
async function checkOllamaConnection() {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    if (response.ok) {
      console.log("✅ Ollama connection successful");
    }
  } catch (error) {
    showError(
      "⚠️ Ollama server not available. Please ensure Ollama is running on http://127.0.0.1:11434 and you have the mxbai-embed-large model installed."
    );
    console.error("Ollama connection failed:", error);
  }
}

// File handling functions
function handleDragOver(e) {
  e.preventDefault();
  elements.uploadArea.classList.add("dragover");
}

function handleDragLeave(e) {
  e.preventDefault();
  elements.uploadArea.classList.remove("dragover");
}

function handleDrop(e) {
  e.preventDefault();
  elements.uploadArea.classList.remove("dragover");

  const files = e.dataTransfer.files;
  if (files.length > 0 && files[0].type === "application/pdf") {
    processPDFFile(files[0]);
  } else {
    showError("Please upload a valid PDF file.");
  }
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file && file.type === "application/pdf") {
    processPDFFile(file);
  } else {
    showError("Please select a valid PDF file.");
  }
}

// Custom text splitter (LangChain-compatible implementation)
class RecursiveCharacterTextSplitter {
  constructor(options = {}) {
    this.chunkSize = options.chunkSize || 1000;
    this.chunkOverlap = options.chunkOverlap || 200;
  }

  async splitText(text) {
    const chunks = [];
    let currentChunk = "";
    const words = text.split(/\s+/);

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const testChunk = currentChunk + (currentChunk ? " " : "") + word;

      if (testChunk.length > this.chunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());

        // Start new chunk with overlap
        const overlapWords = currentChunk
          .split(/\s+/)
          .slice(-Math.floor(this.chunkOverlap / 10));
        currentChunk = overlapWords.join(" ") + " " + word;
      } else {
        currentChunk = testChunk;
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }
}

// PDF processing with custom text splitter and PDF.js
async function processPDFFile(file) {
  if (isProcessing) return;

  isProcessing = true;
  currentFileName = file.name;
  showProgress(0, "Reading PDF file...");

  try {
    // Read PDF file
    const arrayBuffer = await file.arrayBuffer();
    showProgress(10, "Loading PDF with PDF.js...");

    // Load PDF with PDF.js
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    showProgress(20, "Extracting text from PDF...");

    // Extract text from all pages
    let fullText = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => item.str).join(" ");
      fullText += `Page ${i}:\n${pageText}\n\n`;

      showProgress(
        20 + (i / pdf.numPages) * 30,
        `Extracting text from page ${i}/${pdf.numPages}...`
      );
    }

    showProgress(50, "Splitting text into chunks...");

    // Use custom text splitter (LangChain-compatible)
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    // Split the text into chunks
    const chunks = await textSplitter.splitText(fullText);

    // Create document objects with metadata
    const documentChunks = chunks.map((chunk, index) => ({
      pageContent: chunk,
      metadata: {
        chunkIndex: index,
        source: currentFileName,
      },
    }));

    // Initialize vectorStore
    vectorStore = new MemoryVectorStore();

    showProgress(
      60,
      `Created ${documentChunks.length} chunks. Creating embeddings with Ollama...`
    );

    await vectorStore.addDocuments(documentChunks);

    showProgress(100, "Processing complete!");

    // Show search interface
    setTimeout(() => showSearchInterface(), 500);
  } catch (error) {
    console.error("Error processing PDF:", error);
    showError("Failed to process PDF: " + error.message);
  } finally {
    isProcessing = false;
  }
}

// Create embedding using Ollama API
async function createEmbedding(text) {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        prompt: text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();
    return data.embedding;
  } catch (error) {
    console.error("Error creating embedding:", error);
    throw new Error(
      "Failed to create embedding. Please check Ollama connection."
    );
  }
}

// Calculate cosine similarity between two vectors
function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Custom MemoryVectorStore implementation for browser compatibility
class MemoryVectorStore {
  constructor() {
    this.documents = [];
    this.embeddings = [];
  }

  async addDocuments(docs) {
    for (let i = 0; i < docs.length; i++) {
      const doc = docs[i];
      const embedding = await createEmbedding(doc.pageContent);
      this.documents.push(doc);
      this.embeddings.push(embedding);

      // Update progress during embedding creation
      const progress = 60 + (i / docs.length) * 35;
      showProgress(progress, `Creating embeddings: ${i + 1}/${docs.length}`);
    }
  }

  async similaritySearchWithVectorScore(query, topK = 5) {
    if (this.documents.length === 0 || this.embeddings.length === 0) {
      throw new Error("No documents loaded");
    }

    // Create embedding for the query
    const queryEmbedding = await createEmbedding(query);

    // Calculate similarities with scores
    const similarities = this.embeddings.map((embedding, index) => {
      const score = cosineSimilarity(queryEmbedding, embedding);
      return [this.documents[index], score];
    });

    // Sort by similarity score (highest first) and return top K
    return similarities.sort((a, b) => b[1] - a[1]).slice(0, topK);
  }
}

// UI functions
function showProgress(percentage, text) {
  elements.uploadProgress.style.display = "block";
  elements.progressFill.style.width = percentage + "%";
  elements.progressText.textContent = text;
}

function showSearchInterface() {
  elements.uploadSection.style.display = "none";
  elements.searchSection.style.display = "block";

  elements.pdfName.textContent = currentFileName;
  elements.pdfStats.textContent = `${vectorStore.documents.length} chunks processed • Embeddings by Ollama`;

  elements.questionInput.focus();
}

function resetToUpload() {
  elements.searchSection.style.display = "none";
  elements.resultsSection.style.display = "none";
  elements.uploadSection.style.display = "block";
  elements.uploadProgress.style.display = "none";

  // Reset data
  vectorStore = null;
  currentFileName = "";
  elements.pdfFile.value = "";
  elements.questionInput.value = "";
}

function showError(message) {
  const errorDiv = document.createElement("div");
  errorDiv.className = "error-message";
  errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #fee;
        border: 1px solid #f66;
        color: #c33;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        max-width: 400px;
        font-size: 14px;
    `;
  errorDiv.textContent = message;

  document.body.appendChild(errorDiv);

  setTimeout(() => {
    errorDiv.remove();
  }, 7000);

  elements.uploadProgress.style.display = "none";
}

// Search function
async function handleSearch() {
  const question = elements.questionInput.value.trim();
  if (!question) {
    elements.questionInput.focus();
    return;
  }

  if (!vectorStore) {
    showError("Please upload a PDF first.");
    return;
  }

  // Show loading state
  elements.loadingSpinner.style.display = "block";
  elements.resultsSection.style.display = "block";
  elements.answerContent.innerHTML = "";
  elements.sourcesSection.style.display = "none";

  try {
    // Perform similarity search with vector scores
    const searchResults = await vectorStore.similaritySearchWithVectorScore(
      question,
      5
    );

    // Generate answer
    const answer = generateAnswer(question, searchResults);

    // Display results
    displayResults(answer, searchResults);
  } catch (error) {
    console.error("Search error:", error);
    showError("An error occurred while searching: " + error.message);
  } finally {
    elements.loadingSpinner.style.display = "none";
  }
}

// Answer generation
function generateAnswer(question, searchResults) {
  if (searchResults.length === 0) {
    return "I couldn't find relevant information in the document to answer your question. Please try rephrasing your question or asking about different topics.";
  }

  const [bestDocument] = searchResults[0];
  const context = searchResults
    .slice(0, 3)
    .map(([document]) => document.pageContent)
    .join("\n\n");

  const questionLower = question.toLowerCase();

  // Date-related questions
  if (questionLower.includes("when") || questionLower.includes("date")) {
    const dates = extractDates(context);
    if (dates.length > 0) {
      return `Based on the document, here are the relevant dates I found: ${dates.join(
        ", "
      )}.

Context: ${bestDocument.pageContent.substring(0, 400)}...`;
    }
  }

  // What/explain questions
  if (
    questionLower.includes("what") ||
    questionLower.includes("define") ||
    questionLower.includes("explain")
  ) {
    return `Based on the document: ${bestDocument.pageContent.substring(
      0,
      600
    )}...`;
  }

  // Counting questions
  if (questionLower.includes("how many") || questionLower.includes("count")) {
    const numbers = extractNumbers(context);
    if (numbers.length > 0) {
      return `I found these relevant numbers in the document: ${numbers.join(
        ", "
      )}.

Context: ${bestDocument.pageContent.substring(0, 400)}...`;
    }
  }

  // Default response
  return `Based on the most relevant section of the document: ${bestDocument.pageContent.substring(
    0,
    700
  )}...`;
}

// Utility functions
function extractDates(text) {
  const dateRegex =
    /\b(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2}|\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}|\b\d{1,2}\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})/gi;
  return text.match(dateRegex) || [];
}

function extractNumbers(text) {
  const numberRegex = /\b\d+(?:,\d{3})*(?:\.\d+)?\b/g;
  const numbers = text.match(numberRegex) || [];
  return numbers.slice(0, 10);
}

// Display results
function displayResults(answer, sources) {
  // Display answer
  elements.answerContent.innerHTML = `
        <div class="answer-text">${answer}</div>
        <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #e2e8f0; font-size: 0.9rem; color: #64748b;">
            <i class="fas fa-robot" style="margin-right: 8px;"></i>
            Powered by Ollama embeddings (Client-Side)
        </div>
    `;

  // Display source passages
  if (sources && sources.length > 0) {
    elements.sourcesSection.style.display = "block";
    elements.sourcesList.innerHTML = sources
      .map(
        ([document, score], index) => `
            <div class="source-item">
                <div class="source-content">"${document.pageContent.substring(
                  0,
                  400
                )}${document.pageContent.length > 400 ? "..." : ""}"</div>
                <div class="source-meta">
                    Chunk ${index + 1} • Similarity: ${(score * 100).toFixed(
          1
        )}% • Source: ${document.metadata.source}
                </div>
            </div>
        `
      )
      .join("");
  }

  // Scroll to results
  elements.resultsSection.scrollIntoView({ behavior: "smooth" });
}
