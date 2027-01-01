// tools/archdiag/js-scan.mjs — what each character of a build script is: code, comment, or string.
//
// Why: rev-ab and m1 read build scripts to find route() calls, page names and archdiag imports. A regular
// expression that drops `/* … */` does not know strings: the glob in 'ops/**' opened a "comment" that closed at
// the next glob, and everything between, the only route() call included, was gone (review of outside review, 2026-12-24:
// claude-home-audit-f1 and deck-medium-flow-v1 left the comparison without a word).
//
// A lexer, not a parser. A `/` starts a regular expression when what stands before it cannot end a value; after
// `)` and `}` it is read as a division, which is wrong for `if (x) /re/.test(y)` and right for the rest.

export const CODE = 0, COMMENT = 1, STRING = 2, OPEN = 3;   // OPEN = the first quote of a string or template

const VALUE_END = /[\w$)\]}'"`]/;
const KEYWORD_BEFORE = /(?:^|[^\w$.])(?:return|typeof|case|in|of|delete|void|throw|new|else|do|await|yield)$/;

/** One kind per character of `src`. `${…}` inside a template is code again. */
export function scan(src) {
  const kind = new Uint8Array(src.length);
  const braces = [];            // one entry per open template hole: depth of `{` inside it
  let i = 0, last = -1;         // last = index of the last code character that is not a space
  const fill = (to, k) => { while (i < to && i < src.length) kind[i++] = k; };
  const template = () => {      // i stands after the opening backtick, or after the `}` that closes a hole
    while (i < src.length) {
      if (src[i] === '\\') { fill(i + 2, STRING); continue; }
      if (src[i] === '`') { fill(i + 1, STRING); last = i - 1; return; }
      if (src[i] === '$' && src[i + 1] === '{') { fill(i + 2, STRING); braces.push(0); last = -1; return; }
      kind[i++] = STRING;
    }
  };
  while (i < src.length) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { const e = src.indexOf('\n', i); fill(e < 0 ? src.length : e, COMMENT); continue; }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); fill(e < 0 ? src.length : e + 2, COMMENT); continue; }
    if (c === '#' && d === '!' && i === 0) { const e = src.indexOf('\n'); fill(e < 0 ? src.length : e, COMMENT); continue; }
    if (c === '"' || c === "'") {
      kind[i++] = OPEN;
      while (i < src.length && src[i] !== c && src[i] !== '\n') fill(i + (src[i] === '\\' ? 2 : 1), STRING);
      if (src[i] === c) kind[i++] = STRING;
      last = i - 1;
      continue;
    }
    if (c === '`') { kind[i++] = OPEN; template(); continue; }
    if (c === '/') {
      const before = last < 0 ? '' : src.slice(Math.max(0, last - 11), last + 1);
      if (last < 0 || !VALUE_END.test(src[last]) || KEYWORD_BEFORE.test(before)) {
        let j = i + 1, set = false;
        for (; j < src.length && src[j] !== '\n'; j++) {
          if (src[j] === '\\') { j++; continue; }
          if (src[j] === '[') set = true; else if (src[j] === ']') set = false;
          else if (src[j] === '/' && !set) break;
        }
        if (src[j] === '/') { for (j++; /[a-z]/.test(src[j] || '');) j++; fill(j, STRING); last = i - 1; continue; }
      }
    }
    if (braces.length && c === '{') braces[braces.length - 1]++;
    if (braces.length && c === '}') {
      if (!braces[braces.length - 1]) { braces.pop(); kind[i++] = STRING; template(); continue; }
      braces[braces.length - 1]--;
    }
    if (!/\s/.test(c)) last = i;
    kind[i++] = CODE;
  }
  return kind;
}

/** `src` with every character of the named kinds turned into a space (line breaks stay): same length, same offsets. */
export function blank(src, kinds, kind = scan(src)) {
  let out = '';
  for (let i = 0; i < src.length; i++) out += kinds.includes(kind[i]) && src[i] !== '\n' ? ' ' : src[i];
  return out;
}
export const withoutComments = (src) => blank(src, [COMMENT]);
export const codeOnly = (src) => blank(src, [COMMENT, STRING, OPEN]);
