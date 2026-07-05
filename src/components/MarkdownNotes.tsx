/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Eye, Edit2, Bold, Italic, List, Link, Code, HelpCircle } from "lucide-react";

interface MarkdownNotesProps {
  value: string;
  onChange: (val: string) => void;
}

export default function MarkdownNotes({ value, onChange }: MarkdownNotesProps) {
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");

  const insertMarkdown = (syntax: string) => {
    let textToInsert = "";
    if (syntax === "bold") textToInsert = "**text**";
    if (syntax === "italic") textToInsert = "*text*";
    if (syntax === "list") textToInsert = "\n- item";
    if (syntax === "link") textToInsert = "[Title](https://url)";
    if (syntax === "code") textToInsert = "\n```\ncode\n```\n";

    onChange(value + textToInsert);
  };

  // Safe and zero-dependency inline HTML renderer for simple Markdown formatting
  const renderMarkdown = (mdText: string) => {
    if (!mdText) return "<p class='text-gray-400 italic text-xs'>No additional notes provided. Click edit to write down important task details.</p>";

    // Escape basic html
    let html = mdText
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Code blocks
    html = html.replace(/```([\s\S]*?)```/gm, "<pre class='bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200 p-2.5 rounded-lg text-xs font-mono my-2 overflow-x-auto'>$1</pre>");

    // Inline Code
    html = html.replace(/`([^`]+)`/g, "<code class='bg-gray-50 dark:bg-gray-800 text-red-500 font-mono px-1 rounded text-xs'>$1</code>");

    // Headers (H1 - H3)
    html = html.replace(/^### (.*$)/gim, "<h4 class='text-sm font-semibold text-gray-800 dark:text-gray-200 mt-3 mb-1'>$1</h4>");
    html = html.replace(/^## (.*$)/gim, "<h3 class='text-base font-bold text-gray-900 dark:text-white mt-4 mb-2'>$1</h3>");
    html = html.replace(/^# (.*$)/gim, "<h2 class='text-lg font-bold text-gray-900 dark:text-white mt-5 mb-3 border-b pb-1'>$1</h2>");

    // Bold & Italic
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");

    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "<a href='$2' target='_blank' rel='noreferrer' class='text-blue-500 hover:underline'>$1</a>");

    // Lists
    html = html.replace(/^\s*-\s+(.*$)/gim, "<li class='list-disc list-inside ml-2 text-xs text-gray-600 dark:text-gray-300'>$1</li>");
    html = html.replace(/^\s*\*\s+(.*$)/gim, "<li class='list-disc list-inside ml-2 text-xs text-gray-600 dark:text-gray-300'>$1</li>");

    // Line breaks to paragraphs
    const paragraphs = html.split("\n\n");
    return paragraphs
      .map((p) => {
        if (p.trim().startsWith("<li") || p.trim().startsWith("<pre") || p.trim().startsWith("<h")) {
          return p;
        }
        return `<p class='text-xs leading-relaxed text-gray-600 dark:text-gray-300 mb-1.5'>${p.replace(/\n/g, "<br/>")}</p>`;
      })
      .join("");
  };

  return (
    <div id="markdown-notes-component" className="border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden">
      {/* Editor Headers / Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
        <div className="flex gap-1.5">
          <button
            type="button"
            id="notes-tab-edit"
            onClick={() => setActiveTab("edit")}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition ${
              activeTab === "edit"
                ? "bg-white dark:bg-gray-800 text-gray-800 dark:text-white shadow-xs"
                : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-300"
            }`}
          >
            <Edit2 size={12} />
            <span>Write</span>
          </button>
          <button
            type="button"
            id="notes-tab-preview"
            onClick={() => setActiveTab("preview")}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition ${
              activeTab === "preview"
                ? "bg-white dark:bg-gray-800 text-gray-800 dark:text-white shadow-xs"
                : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-300"
            }`}
          >
            <Eye size={12} />
            <span>Preview</span>
          </button>
        </div>

        {activeTab === "edit" && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => insertMarkdown("bold")}
              className="p-1 rounded-md text-gray-500 hover:bg-white dark:hover:bg-gray-800 hover:text-gray-700 dark:hover:text-white transition"
              title="Bold"
            >
              <Bold size={12} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown("italic")}
              className="p-1 rounded-md text-gray-500 hover:bg-white dark:hover:bg-gray-800 hover:text-gray-700 dark:hover:text-white transition"
              title="Italic"
            >
              <Italic size={12} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown("list")}
              className="p-1 rounded-md text-gray-500 hover:bg-white dark:hover:bg-gray-800 hover:text-gray-700 dark:hover:text-white transition"
              title="List"
            >
              <List size={12} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown("link")}
              className="p-1 rounded-md text-gray-500 hover:bg-white dark:hover:bg-gray-800 hover:text-gray-700 dark:hover:text-white transition"
              title="Insert Link"
            >
              <Link size={12} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown("code")}
              className="p-1 rounded-md text-gray-500 hover:bg-white dark:hover:bg-gray-800 hover:text-gray-700 dark:hover:text-white transition"
              title="Code Block"
            >
              <Code size={12} />
            </button>
          </div>
        )}
      </div>

      {/* Editor Body */}
      <div className="p-3 bg-white dark:bg-gray-950">
        {activeTab === "edit" ? (
          <textarea
            id="notes-editor-textarea"
            rows={5}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Write down details using simple markdown syntax (e.g. **bold**, *italics*, # Headers, or - bullet points)..."
            className="w-full text-xs bg-transparent border-none text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-0 resize-y font-mono"
          />
        ) : (
          <div
            id="notes-preview-html"
            className="prose dark:prose-invert max-w-none text-xs min-h-[100px] overflow-y-auto"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(value) }}
          />
        )}
      </div>
    </div>
  );
}
