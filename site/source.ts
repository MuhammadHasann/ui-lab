import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { codeToHtml } from "shiki";
import { pad } from "./format";
import type { ItemMeta } from "@/lib/registry";

export type SourceFile = { path: string; html: string };

const languages: Record<string, string> = {
  ".tsx": "tsx",
  ".ts": "typescript",
  ".css": "css",
  ".json": "json",
  ".md": "markdown",
  ".svg": "xml",
};

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? listFiles(full) : [full];
    }),
  );
  return nested.flat();
}

export async function readSource(meta: ItemMeta): Promise<SourceFile[]> {
  const root = path.join(
    process.cwd(),
    "lab",
    meta.category,
    `${pad(meta.number)}-${meta.slug}`,
  );

  let files: string[];
  try {
    files = await listFiles(root);
  } catch {
    return [];
  }

  const main = `${meta.slug}.tsx`;
  files.sort((a, b) => {
    const rank = (file: string) => (path.basename(file) === main ? 0 : 1);
    return rank(a) - rank(b) || a.localeCompare(b);
  });

  return Promise.all(
    files.map(async (file) => {
      const code = await readFile(file, "utf8");
      const lang = languages[path.extname(file)] ?? "text";
      const html = await codeToHtml(code, { lang, theme: "github-light" });
      return { path: path.relative(root, file), html };
    }),
  );
}
