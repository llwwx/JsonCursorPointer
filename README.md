# JsonCursorPointer

Copy a standards-style JSON Pointer directly from the cursor. Supports JSONC comments, nested arrays, and escaped property names. Rejects invalid syntax and duplicate names.

The repository includes an actual local verification receipt in `assets/demo.png`.


## Use

Open a JSON/JSONC file in VS Code, place the cursor on a key or value, and run **JSON Cursor Pointer: Copy Pointer** from the Command Palette or editor context menu. Clipboard changes only on explicit command. Nothing is transmitted. The document root has the empty pointer.

Install the packaged VSIX via **Extensions: Install from VSIX**. To build: `npm ci`, `npm test`, `npx @vscode/vsce package`. The publisher ID is a local packaging placeholder, not a registered Marketplace identity.

Verification: actual jsonc-parser, Node tests with a mocked VS Code command/clipboard adapter, official VSIX packaging; no live VS Code extension-host test. 0BSD for original code; jsonc-parser is MIT (included in dependency).
