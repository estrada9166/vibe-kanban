"use client";

import { CopyButton } from "./copy-button";

interface CodeBlockProps {
  code: string;
  title?: string;
}

export function CodeBlock({ code, title }: CodeBlockProps) {
  return (
    <div className="relative rounded-lg border border-border bg-muted/50">
      {title ? (
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <span className="text-xs font-medium text-muted-foreground">{title}</span>
          <CopyButton text={code} label="Copy" size="sm" variant="ghost" />
        </div>
      ) : (
        <div className="absolute right-2 top-2 z-10">
          <CopyButton text={code} label="Copy" size="sm" variant="ghost" />
        </div>
      )}
      <pre className="overflow-x-auto p-4 pr-20 text-xs leading-relaxed text-muted-foreground">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}
