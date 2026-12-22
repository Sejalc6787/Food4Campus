import type { ReactNode } from "react";

type LegalDocumentProps = {
  title: string;
  updatedAt: string;
  content: string;
};

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    const urlMatch = part.match(/^(.*?)(https?:\/\/[^\s]+)(.*)$/);
    if (urlMatch) {
      return [
        urlMatch[1],
        <a key={`${index}-link`} href={urlMatch[2]} className="text-primary hover:underline">
          {urlMatch[2]}
        </a>,
        urlMatch[3],
      ];
    }

    const emailMatch = part.match(/^(.*?)([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})(.*)$/i);
    if (emailMatch) {
      return [
        emailMatch[1],
        <a key={`${index}-email`} href={`mailto:${emailMatch[2]}`} className="text-primary hover:underline">
          {emailMatch[2]}
        </a>,
        emailMatch[3],
      ];
    }

    return part;
  });
}

function renderLine(line: string, index: number) {
  const trimmed = line.trim();

  if (!trimmed) {
    return <div key={index} className="h-3" />;
  }

  if (trimmed === "---") {
    return <hr key={index} className="my-6 border-border-light" />;
  }

  if (trimmed.startsWith("## ")) {
    return (
      <h2 key={index} className="mt-8 text-2xl font-bold text-text-primary">
        {renderInline(trimmed.replace(/^##\s+/, ""))}
      </h2>
    );
  }

  if (trimmed.startsWith("# ")) {
    return (
      <h2 key={index} className="mt-8 text-2xl font-bold text-text-primary">
        {renderInline(trimmed.replace(/^#\s+/, ""))}
      </h2>
    );
  }

  if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
    return (
      <li key={index} className="ml-6 list-disc text-base leading-7 text-text-secondary">
        {renderInline(trimmed.replace(/^[-*]\s+/, ""))}
      </li>
    );
  }

  return (
    <p key={index} className="text-base leading-7 text-text-secondary">
      {renderInline(trimmed)}
    </p>
  );
}

export function LegalDocument({ title, updatedAt, content }: LegalDocumentProps) {
  const lines = content.trim().split(/\r?\n/);

  return (
    <main className="min-h-screen bg-surface-light px-4 py-10 text-text-primary sm:px-6 lg:px-8">
      <article className="mx-auto max-w-4xl rounded-2xl border border-border-light bg-white p-6 shadow-sm sm:p-10">
        <header className="mb-8 border-b border-border-light pb-6">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">Food4Campus</p>
          <h1 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">{title}</h1>
          <p className="mt-3 text-sm text-text-secondary">Last updated: {updatedAt}</p>
          <p className="mt-5 border-l-4 border-primary bg-primary/10 px-4 py-3 text-base text-text-primary">
            <strong>Launchly Software Pvt Ltd</strong>
          </p>
        </header>

        <div className="space-y-1">{lines.map(renderLine)}</div>
      </article>
    </main>
  );
}
