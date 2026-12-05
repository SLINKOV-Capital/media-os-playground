import { MermaidDiagram } from "@/components/MermaidDiagram";
import { isValidElement, type ReactNode } from "react";
import Markdown from "react-markdown";
import type { Components } from "react-markdown";
import { remarkRussianTypography } from "@/lib/remarkRussianTypography";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import { remarkNumberedListDirectives } from "@/lib/remarkNumberedListDirectives";
import { remarkTermDirectives } from "@/lib/remarkTermDirectives";
import { normalizeScreenplayDialogue, remarkPreserveLineBreaks } from "@/lib/remarkPreserveLineBreaks";

type MarkdownContentProps = {
  content: string;
  className?: string;
  components?: Components;
  typographyLocale?: "ru";
  preserveEditorialFormatting?: boolean;
};

const baseRemarkPlugins = [
  remarkGfm,
  remarkDirective,
  remarkNumberedListDirectives,
  remarkTermDirectives,
];
const russianRemarkPlugins = [
  remarkGfm,
  remarkDirective,
  remarkNumberedListDirectives,
  remarkTermDirectives,
  remarkRussianTypography,
];
const editorialRemarkPlugins = [...baseRemarkPlugins, remarkPreserveLineBreaks];
const russianEditorialRemarkPlugins = [
  ...baseRemarkPlugins,
  remarkPreserveLineBreaks,
  remarkRussianTypography,
];

const baseComponents: Components = {
  code: ({ className, children, ...props }) => {
    const language = /language-([^\s]+)/.exec(className ?? "")?.[1];
    const source = String(children).replace(/\n$/, "");

    if (language === "mermaid") {
      return <MermaidDiagram chart={source} />;
    }

    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  },
  pre: ({ children }) => {
    if (
      isValidElement(children) &&
      children.type === MermaidDiagram
    ) {
      return children;
    }

    return <pre>{children}</pre>;
  },
  table: ({ children }) => (
    <div
      className="markdown-table-scroll"
      role="region"
      aria-label="Таблица"
      tabIndex={0}
    >
      <table>{children as ReactNode}</table>
    </div>
  ),
};

export function MarkdownContent({
  content,
  className,
  components,
  typographyLocale,
  preserveEditorialFormatting = false,
}: MarkdownContentProps) {
  if (!content.trim()) {
    return null;
  }

  const remarkPlugins = preserveEditorialFormatting
    ? typographyLocale === "ru"
      ? russianEditorialRemarkPlugins
      : editorialRemarkPlugins
    : typographyLocale === "ru"
      ? russianRemarkPlugins
      : baseRemarkPlugins;

  return (
    <div className={className ?? "markdown-content"}>
      <Markdown
        remarkPlugins={remarkPlugins}
        components={{ ...baseComponents, ...components }}
      >
        {preserveEditorialFormatting ? normalizeScreenplayDialogue(content) : content}
      </Markdown>
    </div>
  );
}
