"use client";

import { useRef, useState, type ReactNode } from "react";
import { Bold, Italic, List, ListOrdered, Link2 } from "lucide-react";

interface RichTextEditorProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  minHeight?: number;
  className?: string;
}

export function RichTextEditor({
  label,
  value,
  onChange,
  placeholder = "Write something...",
  error,
  minHeight = 150,
  className = "",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  const execCommand = (command: string, val?: string) => {
    document.execCommand(command, false, val);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-text-primary mb-1">{label}</label>}
      <div className={`border rounded-lg overflow-hidden ${error ? "border-danger" : "border-border-light focus-within:border-primary"}`}>
        {/* Toolbar */}
        <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-border-light bg-bg-light">
          <ToolbarButton onClick={() => execCommand("bold")} title="Bold">
            <Bold size={14} />
          </ToolbarButton>
          <ToolbarButton onClick={() => execCommand("italic")} title="Italic">
            <Italic size={14} />
          </ToolbarButton>
          <div className="w-px h-4 bg-border-light mx-1" />
          <ToolbarButton onClick={() => execCommand("insertUnorderedList")} title="Bullet List">
            <List size={14} />
          </ToolbarButton>
          <ToolbarButton onClick={() => execCommand("insertOrderedList")} title="Numbered List">
            <ListOrdered size={14} />
          </ToolbarButton>
          <div className="w-px h-4 bg-border-light mx-1" />
          <ToolbarButton
            onClick={() => {
              const url = prompt("Enter URL:");
              if (url) execCommand("createLink", url);
            }}
            title="Insert Link"
          >
            <Link2 size={14} />
          </ToolbarButton>
        </div>
        {/* Editor */}
        <div
          ref={editorRef}
          contentEditable
          className="px-3 py-2 text-sm outline-none bg-surface-light prose prose-sm max-w-none"
          style={{ minHeight }}
          onInput={() => {
            if (editorRef.current) onChange(editorRef.current.innerHTML);
          }}
          dangerouslySetInnerHTML={{ __html: value }}
          data-placeholder={placeholder}
        />
      </div>
      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </div>
  );
}

function ToolbarButton({ onClick, title, children }: { onClick: () => void; title: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="p-1.5 rounded hover:bg-surface-light text-text-secondary hover:text-text-primary transition-colors"
    >
      {children}
    </button>
  );
}
