// Fastest Log Secret Redactor: mask API keys, emails and card numbers.
// Three whole-text passes in the brief's order: keys, then emails on the
// result, then cards on that result. Every other byte is left as it was.
//
// The text is held as latin1, so each byte is one character. Every
// character the patterns name is ASCII, and a byte of 128 or more is a
// non-word character just as the multi-byte character it belongs to is,
// so the matches are the same as on the decoded UTF-8 text, while the
// bytes outside a match go back out exactly as they came in.
import { chmodSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Character classes of the email pattern, as lookup tables.
const LOCAL = new Uint8Array(128); // [A-Za-z0-9._%+-]
const DOMAIN = new Uint8Array(128); // [A-Za-z0-9.-]
const LETTER = new Uint8Array(128); // [A-Za-z]
for (let c = 48; c < 58; c++) LOCAL[c] = DOMAIN[c] = 1;
for (let c = 65; c < 91; c++) LOCAL[c] = DOMAIN[c] = LETTER[c] = 1;
for (let c = 97; c < 123; c++) LOCAL[c] = DOMAIN[c] = LETTER[c] = 1;
LOCAL[37] = LOCAL[43] = LOCAL[45] = LOCAL[46] = LOCAL[95] = 1; // % + - . _
DOMAIN[45] = DOMAIN[46] = 1; // - .

// The email pass, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
// done by hand around each '@' instead of by the regex engine: trying
// that pattern at every character of a log is by far the slowest of the
// three passes, while '@' itself is rare and indexOf finds it fast.
//
// It gives the regex's matches. A match's local part is the whole run
// of local characters before its '@', cut only where the previous
// match ended (a shorter local part would use the same '@' and the
// same domain, so it matches exactly when the whole run does, and the
// regex takes the leftmost start). Its domain is the run of domain
// characters after the '@': the greedy [A-Za-z0-9.-]+ gives characters
// back until a dot with at least two letters after it can end the
// match, which is the rightmost such dot with at least one domain
// character before it, and the match then runs over every letter after
// that dot. After a match the search resumes where it ended, so in
// a@b.com.x@y.org the second match is .x@y.org, as with the regex.
function emailPass(s) {
  let at = s.indexOf('@');
  if (at < 0) return s;
  const parts = [];
  let last = 0; // s[last..] is not yet copied to parts
  let resume = 0; // where the previous match ended
  while (at >= 0) {
    let l = at;
    while (l > resume) {
      const c = s.charCodeAt(l - 1);
      if (c < 128 && LOCAL[c]) l--;
      else break;
    }
    if (l < at) {
      let r = at + 1;
      while (r < s.length) {
        const c = s.charCodeAt(r);
        if (c < 128 && DOMAIN[c]) r++;
        else break;
      }
      let end = -1;
      for (let d = r - 1; d > at + 1; d--) {
        if (s.charCodeAt(d) === 46) { // '.'
          const c1 = s.charCodeAt(d + 1);
          const c2 = s.charCodeAt(d + 2);
          if (c1 < 128 && LETTER[c1] && c2 < 128 && LETTER[c2]) {
            end = d + 3;
            while (end < r) {
              const c = s.charCodeAt(end);
              if (c < 128 && LETTER[c]) end++;
              else break;
            }
            break;
          }
        }
      }
      if (end > 0) {
        parts.push(s.slice(last, l), '[EMAIL]');
        last = end;
        resume = end;
        at = s.indexOf('@', end);
        continue;
      }
    }
    at = s.indexOf('@', at + 1);
  }
  if (parts.length === 0) return s;
  parts.push(s.slice(last));
  return parts.join('');
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const text = readFileSync(inDir + '/' + name, 'latin1');

const keyed = text.replace(/(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]');
const mailed = emailPass(keyed);
const out = mailed.replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, '[CARD]');

const outPath = outDir + '/' + name.replace(/\.in$/, '.out');
writeFileSync(outPath, out, { encoding: 'latin1', mode: 0o644 });
chmodSync(outPath, 0o644);
