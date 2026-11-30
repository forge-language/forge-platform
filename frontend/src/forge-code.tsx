import type {ReactNode} from 'react';

const keywords = new Set(['fn', 'native', 'process', 'coroutine', 'spawn', 'yield', 'return', 'let', 'mut', 'const', 'if', 'else', 'while', 'for', 'in', 'match', 'break', 'continue', 'struct', 'enum', 'import', 'pub', 'own', 'move', 'extern', 'true', 'false']);
const types = new Set(['int', 'i64', 'float', 'string', 'bool', 'void']);
const pattern = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|(\b\d[\d_]*(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;

/** Lightweight Forge syntax colouring for static examples; unknown text is rendered unchanged. */
export function ForgeCode({source}: {source: string}) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(source.slice(last, index));
    const [text, comment, string, number, word] = match;
    const kind = comment ? 'comment' : string ? 'string' : number ? 'number' : word && keywords.has(word) ? 'keyword' : word && types.has(word) ? 'type' : null;
    parts.push(kind ? <span key={index} className={`tok-${kind}`}>{text}</span> : text);
    last = index + text.length;
  }
  if (last < source.length) parts.push(source.slice(last));
  return <code>{parts}</code>;
}
