<div align="center">

<img src="assets/banner.svg" width="100%" alt="JsonCursorPointer · From a cursor to an exact path.">

**English** · [简体中文](README.zh-CN.md) · [Download ZIP](https://github.com/llwwx/JsonCursorPointer/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/JsonCursorPointer/actions/workflows/ci.yml) · [Issues](https://github.com/llwwx/JsonCursorPointer/issues)

**Copy JSON Pointers straight from VS Code. Resolve keys, values and multiple cursors in JSON or JSONC with RFC 6901 escaping.**

</div>

**One-minute demo** · Copy several configuration paths from a JSONC document in one command. From a checkout with Node.js 22 or 24, run

```sh
npm ci
node -p "JSON.stringify(require('./core.cjs').pointersAt(require('node:fs').readFileSync('examples/input.json','utf8'), [14,0,2]))"
```

The [example](examples/input.json) gives `["/a~1b/0/~0k","","/a~1b"]`. An invalid cursor or a duplicate property stops the whole copy. The document stays local.

<div align="center">

[Why it helps](#why-it-helps) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Input and output](#input-and-output) · [Limits](#limits) · [Development](#development) · [License](#license)

</div>

**Review before copying** · After installation, run **JSON Cursor Pointer: Preview Pointers**. The three cursors below point to `23`, the root and the key `a/b`, in that order.

<img src="assets/demo.png" width="100%" alt="VS Code shows a list of escaped pointers with cursor positions and a warning on the root entry.">

| In the picker | Clipboard |
| --- | --- |
| Select Cursor 1 and press Enter | Plain text `/a~1b/0/~0k` |
| Choose **Copy all 3 pointers** | JSON array `["/a~1b/0/~0k","","/a~1b"]` |
| Choose the root | Empty text, clearing the previous contents |
| Press Esc or switch editors | No write |

Filter by path, line or column. Quotes in the preview distinguish empty paths. A single copy omits the outer quotes. If you edit the document while the preview is open, run the command again.

## Why it helps

Copying an object path by hand becomes error-prone when a document mixes arrays, comments and unusual property names.

- A slash inside a key looks like a path separator.
- A tilde can be mistaken for the start of an escape.
- Duplicate names can make a copied path ambiguous.

<img src="assets/concept.svg" alt="The key ~k and its value 23 resolve to the same pointer." width="960">

## Quick start

1. Install Node.js 22 or 24, extract the repository and run the commands below. They build a VSIX for VS Code 1.85 or newer.
2. In VS Code, run **Extensions: Install from VSIX…** and select `jsoncursorpointer-0.1.0.vsix`.
3. Open [examples/input.json](examples/input.json) and put the cursor on `23`. Run **JSON Cursor Pointer: Copy Pointer** from the Command Palette or editor context menu.
4. Paste the result into a scratch file. You should see `/a~1b/0/~0k`.

```sh
npm ci
npm test
npx --yes @vscode/vsce@4.1.1 package --readme-path VSIX.md
```

<img src="assets/demo.svg" alt="Copy a JSON Pointer from a key or value. · Pointer at offset 14" width="960">

## How it works

The extension calls `document.offsetAt(selection.active)`, parses the document with `jsonc-parser` and walks from the cursor node to the root. A property key uses the path of its value. Array indexes start at zero. Each path segment escapes `~` first and `/` second.

The [core function](core.cjs) can run without the VS Code extension host. Save this example at the repository root after `npm ci`.

```js
const { pointerAt } = require('./core.cjs');
const assert = require('node:assert/strict');
const text = '{"a/b":[{"~k":23}]}';
assert.equal(pointerAt(text, text.indexOf('23')), '/a~1b/0/~0k');
assert.equal(pointerAt(text, 0), '');
```

### Copy several paths

Add cursors on the fields you need and run **JSON Cursor Pointer: Copy Pointer** once. One selection still copies plain text. Multiple selections copy a JSON array in editor selection order, including repeated paths. Empty root pointers and line breaks in names remain unambiguous. Every path uses the active end of its selection.

`pointersAt(text, offsets)` parses one snapshot and accepts 1–10,000 offsets. The command validates all of them before it writes to the clipboard. Its multi-cursor notification reports only the count.

## Input and output

| Input | Behavior |
| --- | --- |
| `text` | JSON or JSONC, up to 2,000,000 UTF-16 code units. Comments and trailing commas are allowed. |
| `offset` | Integer UTF-16 offset from 0 through `text.length`. A cursor outside the root node, including at the end of a complete file, produces an error. |
| `pointerAt(text, offset)` | Returns a string. The root returns `""` and a property with an empty name adds `/`. |
| `jsoncursorpointer.copy` | Copies one pointer, or a JSON array for multiple cursors, in a single write. |
| `jsoncursorpointer.preview` | Review paths in a native VS Code picker, then copy one or all. |

Invalid syntax and duplicate names anywhere in an object stop the copy. A cursor on punctuation may refer to a containing node. Prefer a key or a value for an exact selection.

## Limits

The command processes the active JSON or JSONC editor locally. Running it on the root can clear the clipboard. Copied paths may include sensitive key names. `jsoncursorpointer-local` is a local publisher placeholder. The instructions build a VSIX from source and assume no Marketplace listing.

## Development

<img src="assets/badges.svg" alt="VS Code · jsonc-parser · 0BSD">

[CI](.github/workflows/ci.yml) runs the commands in Quick start. Linux, Windows and macOS test on Node.js 22 and 24. The Ubuntu job on Node.js 24 packages the VSIX. [VSIX.md](VSIX.md) is the bilingual text shown in the extension details panel. The GitHub guides use self-hosted SVGs.

The [tests](tests/core.test.cjs) exercise the actual parser and a simulated editor and clipboard, including failure notifications. They do not start a live VS Code extension host.

## License

Original code uses [0BSD](LICENSE). The bundled `jsonc-parser` 3.3.1 dependency uses MIT.
