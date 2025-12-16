"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import axios from "axios";
import { 
  Layout, 
  Save, 
  Wand2, 
  FileText, 
  Code, 
  ArrowRightCircle 
} from "lucide-react";
import "@uiw/react-md-editor/markdown-editor.css";

// Dynamic import for the Markdown Editor
const MDEditor = dynamic(
  () => import("@uiw/react-md-editor").then((mod) => mod.default),
  { ssr: false }
);

export default function DataCollectionPage() {
  // --- STATE ---
  const [branch, setBranch] = useState("BR01");
  const [taskType, setTaskType] = useState("QA");
  const [question, setQuestion] = useState("");
  const [answerMarkdown, setAnswerMarkdown] = useState<string | undefined>("");
  const [plainTextBuffer, setPlainTextBuffer] = useState("");
  const [editorMode, setEditorMode] = useState<"markdown" | "converter">("markdown");
  const [isLoading, setIsLoading] = useState(false);

  // --- LOGIC: Text to Markdown Converter ---
  const handleSmartConvert = () => {
    if (!plainTextBuffer.trim()) return;

    // Simple Heuristic to convert plain text to Markdown
    const lines = plainTextBuffer.split("\n");
    const convertedLines = lines.map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";

      // 1. Detect Lists (numbered or dashed)
      if (/^\d+\./.test(trimmed)) return trimmed; // Already looks like a list
      if (trimmed.startsWith("- ")) return trimmed;

      // 2. Detect "Headers" (Short lines that are fully uppercase or end in colon)
      if ((trimmed === trimmed.toUpperCase() && trimmed.length > 3 && trimmed.length < 50) || trimmed.endsWith(":")) {
        return `## ${trimmed}`;
      }

      // 3. Default Paragraph
      return trimmed;
    });

    const finalMarkdown = convertedLines.join("\n\n"); // Add spacing for markdown paragraphs
    setAnswerMarkdown(finalMarkdown);
    setEditorMode("markdown"); // Switch back to editor view
    setPlainTextBuffer(""); // Clear buffer
  };


  // --- LOGIC: Enhanced Smart Text to Markdown ---
  // const handleSmartConvert = () => {
  //   if (!plainTextBuffer.trim()) return;

  //   const lines = plainTextBuffer.split("\n");
  //   const convertedLines = lines.map((line) => {
  //     const trimmed = line.trim();
  //     if (!trimmed) return ""; // Skip empty lines, join() will handle spacing

  //     // 1. Detect Headers
  //     // Logic: Fully uppercase line OR short line ending in a colon (and not a key-value pair)
  //     const isUpperCaseHeader = trimmed === trimmed.toUpperCase() && trimmed.length > 3 && /[A-Z]/.test(trimmed);
  //     const isColonHeader = trimmed.endsWith(":") && trimmed.length < 50 && !trimmed.includes("http");
      
  //     if (isUpperCaseHeader || isColonHeader) {
  //       // If it was already a header format (##), leave it, otherwise add ##
  //       return trimmed.startsWith("#") ? trimmed : `## ${trimmed}`;
  //     }

  //     // 2. Detect and Normalize Lists
  //     // Catches: "1.", "•", "*", "+" at the start
  //     if (/^(\d+\.|[•\*\+\-])\s/.test(trimmed)) {
  //       // If it starts with a special bullet (•, *, +), force it to standard dash "-"
  //       if (/^[•\*\+]\s/.test(trimmed)) {
  //         return trimmed.replace(/^[•\*\+]\s/, "- ");
  //       }
  //       return trimmed; // Return numbered lists as-is
  //     }

  //     // 3. Detect "Key: Value" pairs (Very common in business data)
  //     // Example: "Constraint: Must be under 50mb" -> "- **Constraint:** Must be under 50mb"
  //     // We look for a phrase followed by a colon at the start, ensuring the key isn't too long.
  //     const keyValMatch = trimmed.match(/^([A-Za-z0-9 _\-\/]+):\s+(.+)/);
  //     if (keyValMatch) {
  //       const key = keyValMatch[1];
  //       const val = keyValMatch[2];
  //       // Only treat as Key-Value if key is short (e.g., < 30 chars) to avoid false positives on sentences
  //       if (key.length < 40) {
  //         return `- **${key}:** ${val}`;
  //       }
  //     }

  //     // 4. Detect CLI Commands / Code
  //     // If line starts with $, >, npm, pip, or git, wrap in code block
  //     if (/^(\$ |> |npm |pip |git |docker )/.test(trimmed)) {
  //       return "```bash\n" + trimmed + "\n```";
  //     }

  //     // 5. Default: Treat as a paragraph
  //     return trimmed;
  //   });

  //   // Join with double newlines to ensure Markdown renders separate paragraphs
  //   const finalMarkdown = convertedLines.filter(l => l).join("\n\n");
    
  //   setAnswerMarkdown(finalMarkdown);
  //   setEditorMode("markdown"); // Switch to preview
  //   setPlainTextBuffer("");    // Clear buffer
  // };

  // --- LOGIC: Submit to Backend ---
  const handleSubmit = async () => {
    if(!question || !answerMarkdown) {
      alert("Please fill in both the Question and the Answer.");
      return;
    }

    setIsLoading(true);
    const payload = {
      branch: branch,
      task_type: taskType,
      user_question: question,
      assistant_markdown_answer: answerMarkdown || "",
    };

    try {
      const res = await axios.post("http://localhost:8000/collect", payload);
      alert(`Saved Successfully!\nID: ${res.data.id}`);
      
      // Reset Content Fields only (keep Branch/Task setup)
      setQuestion("");
      setAnswerMarkdown("");
    } catch (error) {
      console.error(error);
      alert("Error saving. Is the Python backend running?");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-gray-100 overflow-hidden font-sans">
      
      {/* --- LEFT SIDEBAR (Settings & Actions) --- */}
      <aside className="w-72 bg-white border-r border-gray-200 flex flex-col shadow-sm z-10">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-2 text-blue-700 font-bold text-xl">
            <Layout className="w-6 h-6" />
            <span>IFT Collector</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Internal Dataset Tool</p>
        </div>

        {/* Form Controls */}
        <div className="flex-1 p-6 space-y-8 overflow-y-auto">
          
          {/* Branch Code */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
              Branch Code
            </label>
            <div className="relative">
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg appearance-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-700"
              >
                <option value="BR01">BR01 (Headquarters)</option>
                <option value="BR02">BR02 (New York)</option>
                <option value="BR03">BR03 (London)</option>
                <option value="BR04">BR04 (Remote)</option>
              </select>
            </div>
          </div>

          {/* Task Type */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
              Task Category
            </label>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value)}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-700"
            >
              <option value="QA">Q & A</option>
              <option value="Summarization">Summarization</option>
              <option value="Code Generation">Code Generation</option>
              <option value="Creative">Creative Writing</option>
            </select>
          </div>

          {/* Guidelines / Help */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-100 text-sm text-blue-800">
            <strong>Tip:</strong> Ensure the Markdown answer uses clear headers and bullet points. This helps the LLM learn structure.
          </div>
        </div>

        {/* Footer / Submit Action */}
        <div className="p-6 border-t border-gray-100 bg-gray-50">
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-white shadow-md transition-all ${
              isLoading 
                ? "bg-gray-400 cursor-wait" 
                : "bg-blue-600 hover:bg-blue-700 hover:shadow-lg active:transform active:scale-95"
            }`}
          >
            <Save className="w-5 h-5" />
            {isLoading ? "Saving..." : "Save Entry"}
          </button>
        </div>
      </aside>


      {/* --- MAIN CONTENT AREA --- */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-5xl mx-auto space-y-6">

            {/* SECTION 1: USER QUESTION */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <label className="block text-gray-800 font-bold text-lg mb-3">
                1. User Input / Question
              </label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Paste the user email, query, or prompt here..."
                className="w-full h-32 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-y text-gray-800 placeholder-gray-400"
              />
            </div>

            {/* SECTION 2: ASSISTANT ANSWER */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col min-h-[500px]">
              
              {/* Header / Tabs */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
                <label className="text-gray-800 font-bold text-lg">
                  2. Ideal Assistant Response
                </label>
                
                {/* Mode Toggle */}
                <div className="flex bg-gray-200 p-1 rounded-lg">
                  <button
                    onClick={() => setEditorMode("markdown")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                      editorMode === "markdown" ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Code className="w-4 h-4" /> Markdown Editor
                  </button>
                  <button
                    onClick={() => setEditorMode("converter")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                      editorMode === "converter" ? "bg-white text-purple-700 shadow-sm" : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <FileText className="w-4 h-4" /> Text Converter
                  </button>
                </div>
              </div>

              {/* Editor Content Area */}
              <div className="flex-1 p-0 bg-white">
                
                {/* MODE A: Markdown Editor */}
                {editorMode === "markdown" && (
                  <div data-color-mode="light" className="h-full">
                    <MDEditor
                      value={answerMarkdown}
                      onChange={setAnswerMarkdown}
                      height="100%"
                      visibleDragbar={false}
                      className="!border-none"
                    />
                  </div>
                )}

                {/* MODE B: Text Converter */}
                {editorMode === "converter" && (
                  <div className="p-6 h-full flex flex-col">
                    <div className="mb-4 bg-purple-50 text-purple-800 p-4 rounded-lg text-sm flex items-start gap-3">
                      <Wand2 className="w-5 h-5 mt-0.5 flex-shrink-0" />
                      <div>
                        <strong>Smart Converter:</strong> Paste raw text below (e.g., from Word or Email). 
                        We will automatically format headers and lists, then move it to the Markdown Editor for you.
                      </div>
                    </div>
                    
                    <textarea
                      value={plainTextBuffer}
                      onChange={(e) => setPlainTextBuffer(e.target.value)}
                      placeholder="Paste raw answer text here..."
                      className="flex-1 w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none resize-none font-mono text-sm"
                    />
                    
                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={handleSmartConvert}
                        className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-semibold shadow-md transition-all"
                      >
                        Convert & Edit <ArrowRightCircle className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}