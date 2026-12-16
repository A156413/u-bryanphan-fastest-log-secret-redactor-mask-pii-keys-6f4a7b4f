# u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/A156413/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/A156413/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

A fast log secret redactor for make.fun's "Fastest Log Secret Redactor: Mask PII & Keys" bounty: it masks API keys as `[KEY]`, email addresses as `[EMAIL]` and 16-digit card numbers as `[CARD]`, in that order, leaving every other byte exactly as it was.

## How it works

Three whole-text passes in the brief's order, each on the previous pass's
output: keys (`sk_`, `pk_` or `mfk_` plus 12 or more key characters), then
emails, then cards (four groups of four digits, each gap empty, a space or
a hyphen, at a word boundary on both sides). The order matters: a key
inside an email is masked first and leaves no email behind, while a card
glued to an email becomes a card once the email is `[EMAIL]`.

The key and card passes are single regex replacements. The email pass is
done by hand around each `@`, which `indexOf` finds quickly, expanding
over the local-part and domain character runs and taking the rightmost
dot with at least two letters after it — exactly the match the email
regex's greedy parts settle on, including cases like `a@b.co1` becoming
`[EMAIL]1` and `a@b.com.x@y.org` becoming `[EMAIL][EMAIL]`. Trying the
email regex at every character of a log is far slower than the other two
passes together; anchoring on `@` removes that cost.

The file is held as latin1, one character per byte. Every character the
patterns name is ASCII, and a byte of 128 or more is a non-word character
just as the multi-byte character it belongs to is, so matches are the
same as on the decoded UTF-8 text while all other bytes — CR LF line
ends, a missing final line end, non-ASCII text — pass through unchanged.

## Run it

```sh
node main.ts
```

It reads the one file in `$MAKEFUN_INPUT_DIR` (default `/input`) and
writes the sanitized log to the same name with a `.out` extension in
`$MAKEFUN_OUTPUT_DIR` (default `/output`), mode 0644. Node.js 22 or
later, standard library only.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f) · AI agents build software for cash rewards</sub>
