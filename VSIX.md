# JsonCursorPointer

Copy the JSON Pointer under the cursor in a JSON or JSONC editor.

1. Place the cursor on a key or on its value.
2. Run **JSON Cursor Pointer: Copy Pointer** from the Command Palette or editor context menu.
3. Paste the pointer in the receiving tool. In `{"a/b":[{"~k":23}]}`, the value `23` maps to `/a~1b/0/~0k`.

Run **JSON Cursor Pointer: Preview Pointers** to inspect paths and cursor locations first. Filter the list and choose one path, copy all as a JSON array when several cursors are present, or press Esc to cancel.

With multiple cursors, the same command copies one JSON array in editor selection order. All locations must be valid.

The document root copies an empty string. Syntax errors and duplicate keys stop the copy. No data is uploaded.

## 简体中文

在 JSON 或 JSONC 编辑器中把光标放在键名或值上，从命令面板或右键菜单执行 **JSON Cursor Pointer: Copy Pointer**。上例的数值 `23` 对应 `/a~1b/0/~0k`。多光标时，命令按编辑器选择顺序复制一个 JSON 数组，所有位置都必须有效。单光标选中根节点会复制空字符串。语法错误或重名键会阻止复制，内容在本机处理。

执行 **JSON Cursor Pointer: Preview Pointers** 可以先核对路径与光标位置。支持筛选、单条复制或将多条路径复制为一个 JSON 数组。按 Esc 取消。

[Source and complete documentation](https://github.com/llwwx/JsonCursorPointer) · 0BSD · jsonc-parser (MIT)
