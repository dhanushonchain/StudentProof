"use client";

import { Check, Copy } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./SdkCodeBlock.module.css";

type CodeLanguage = "typescript" | "python" | "shell" | "response";

const KEYWORDS = new Set([
  "async", "await", "as", "boolean", "catch", "const", "else", "export", "false",
  "from", "function", "if", "import", "let", "new", "null", "return", "string",
  "throw", "true", "typeof", "undefined", "var", "void", "with", "curl", "raise",
  "def", "in", "not", "and", "or", "None", "True", "False", "Promise",
]);

// Small, dependency-free highlighter for the examples on this page. React
// escapes every text token; syntax color never changes the copied source.
const TOKEN = /\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:_\d+)*\b|\b[A-Za-z_$][\w$]*\b/g;

function highlightLine(line: string, language: CodeLanguage) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of line.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > cursor) parts.push(line.slice(cursor, index));
    const value = match[0];
    const next = line.slice(index + value.length).trimStart();
    let className = "";
    if (value.startsWith("//") || (value.startsWith("#") && language !== "response")) className = styles.comment;
    else if (/^["'`]/.test(value)) className = styles.string;
    else if (/^\d/.test(value)) className = language === "response" && value === "200" ? styles.success : styles.number;
    else if (value === "true" || value === "false" || value === "True" || value === "False") className = styles.boolean;
    else if (KEYWORDS.has(value)) className = styles.keyword;
    else if (next.startsWith("(")) className = styles.functionName;
    parts.push(className ? <span className={className} key={index}>{value}</span> : value);
    cursor = index + value.length;
  }
  if (cursor < line.length) parts.push(line.slice(cursor));
  return parts;
}

export default function SdkCodeBlock({ children, language = "typescript" }: { children: string; language?: CodeLanguage }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const resetTimer = useRef<number | null>(null);
  const lines = children.split("\n");

  useEffect(() => () => {
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
  }, []);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(children);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopyState("idle"), 2000);
  }

  return (
    <div className={styles.block}>
      <button type="button" className={styles.copyButton} onClick={() => void copyCode()} aria-label="Copy code sample">
        {copyState === "copied" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        {copyState === "copied" ? "Copied" : copyState === "error" ? "Try again" : "Copy"}
      </button>
      <pre className={styles.code}><code>{lines.map((line, index) => (
        <Fragment key={index}>{highlightLine(line, language)}{index < lines.length - 1 ? "\n" : null}</Fragment>
      ))}</code></pre>
    </div>
  );
}
