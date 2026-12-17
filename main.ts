// Fastest Log Secret Redactor — make.fun entry.
// Reads the single test log from /input/<id>.in and writes the sanitized log
// to /output/<id>.out, byte for byte except for the three replacements below,
// applied in this exact order: API keys, then emails, then card numbers.
// When /input holds no .in file (the listing's sample check), it filters
// stdin to stdout instead. Plain JavaScript in a .ts file: Node 22 runs it
// as-is. Standard library only, no network.
//
// Speed notes: the three patterns are the brief's own regular expressions,
// which V8's regex engine runs faster than any hand-written byte scanner
// measured for this bounty. Two cheap substring gates skip a regex pass
// entirely when its trigger characters cannot occur in the text (a key
// match must contain sk_, pk_ or mfk_; an email match must contain '@').
// Every other byte is left untouched: no line splitting, no trimming, no
// added or dropped line endings, and the input is decoded as UTF-8 once.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const KEY_RE = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const CARD_RE = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

function redact(text) {
  if (text.includes('sk_') || text.includes('pk_') || text.includes('mfk_')) {
    text = text.replace(KEY_RE, '[KEY]');
  }
  if (text.includes('@')) text = text.replace(EMAIL_RE, '[EMAIL]');
  return text.replace(CARD_RE, '[CARD]');
}

let inputFile = null;
try {
  for (const name of readdirSync('/input')) {
    if (name.endsWith('.in')) {
      inputFile = name;
      break;
    }
  }
} catch {
  // No /input directory (sample-check mode): fall through to stdin.
}

if (inputFile !== null) {
  const id = inputFile.slice(0, -3);
  const text = readFileSync(`/input/${inputFile}`, 'utf8');
  mkdirSync('/output', { recursive: true });
  writeFileSync(`/output/${id}.out`, redact(text), 'utf8');
} else {
  process.stdout.write(redact(readFileSync(0, 'utf8')));
}
