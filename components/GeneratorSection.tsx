import React, { useMemo, useState } from "react";
import Section from "@/components/Section";

type GenerationResponse = {
  agentsMd: string;
};

export default function GeneratorSection() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const canSubmit = useMemo(() => prompt.trim().length >= 8, [prompt]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult("");

    try {
      const response = await fetch("/api/generate-agents-md", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });

      const data = (await response.json()) as GenerationResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to generate AGENTS.md");
      }

      setResult(data.agentsMd.trim());
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) {
      return;
    }

    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy generated AGENTS.md:", err);
    }
  };

  return (
    <Section
      id="generator"
      title="Generate an AGENTS.md draft"
      className="py-14 bg-white dark:bg-gray-950"
      maxWidthClass="max-w-5xl"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-4">
          <p className="text-gray-700 dark:text-gray-300">
            Describe your project in a few sentences and get a starter AGENTS.md
            you can tweak. The generator uses the OpenAI Responses API on the
            server, so your API key never reaches the browser.
          </p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="block text-sm font-semibold text-gray-900 dark:text-white">
              Project prompt
            </label>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Stack, repo size, build/test commands, conventions, gotchas."
              className="w-full min-h-[140px] rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 p-4 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-gray-100/10"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={!canSubmit || isLoading}
                className="inline-flex items-center justify-center rounded-full bg-black px-5 py-2 text-sm font-medium text-white hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? "Generating..." : "Generate draft"}
              </button>
              {result ? (
                <button
                  type="button"
                  onClick={() => setResult("")}
                  className="inline-flex items-center justify-center rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-900"
                >
                  Clear output
                </button>
              ) : null}
            </div>
          </form>
          {error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          ) : null}
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Tip: mention your language, package manager, test runner, lint
            rules, and deployment steps for a sharper draft.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Generated AGENTS.md
            </span>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!result}
              className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="mt-3 max-h-[420px] min-h-[260px] overflow-auto rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-black p-4 text-xs leading-6 text-gray-800 dark:text-gray-100 whitespace-pre-wrap">
            {result || "Your AGENTS.md draft will appear here."}
          </pre>
        </div>
      </div>
    </Section>
  );
}
