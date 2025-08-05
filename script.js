import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { OllamaEmbeddings } from "@langchain/ollama";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MemoryVectorStore } from "langchain/vectorstores/memory";

const loader = new PDFLoader("nke-10k-2023.pdf");

const docs = await loader.load();

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

const allSplits = await textSplitter.splitDocuments(docs);

const embeddings = new OllamaEmbeddings({
  model: "mxbai-embed-large", // Default value
  baseUrl: "http://127.0.0.1:11434", // Default value
});

const vectorStore = new MemoryVectorStore(embeddings);
await vectorStore.addDocuments(allSplits.slice(0, 50));

const results1 = await vectorStore.similaritySearch(
  "When was Nike incorporated?"
);

console.log("RESULT>>", results1[0]);
