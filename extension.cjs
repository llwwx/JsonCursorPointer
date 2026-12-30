"use strict";

const { pointersAt } = require("./core.cjs");

function snapshot(editor) {
  if (!editor || !["json", "jsonc"].includes(editor.document.languageId)) {
    throw Error("Open a JSON or JSONC editor first.");
  }
  const doc = editor.document;
  const selections = editor.selections?.length ? editor.selections : [editor.selection];
  const positions = selections.map(({ active }) => active);
  const paths = pointersAt(
    doc.getText(),
    positions.map((pos) => doc.offsetAt(pos)),
  );
  return { doc, version: doc.version, positions, paths };
}

// Show one line per location, including empty paths and control characters.
// Escape VS Code icon syntax in document text only. The copied string stays exact.
function display(path) {
  return JSON.stringify(path)
    .replace(/\$\(/g, "\\$(")
    .replace(
      /[\u2028\u2029\u202a-\u202e\u2066-\u2069]/g,
      (ch) => "\\u" + ch.charCodeAt(0).toString(16),
    );
}
async function choose(vscode, editor, state) {
  const { doc, version, positions, paths } = state;
  const items = paths.map((path, index) => {
    const pos = positions[index];
    return {
      label: "$(symbol-key)  " + display(path),
      description: "Ln " + (pos.line + 1) + "  ·  Col " + (pos.character + 1),
      detail:
        path === ""
          ? "Document root · copying clears the clipboard"
          : "Cursor " + (index + 1) + "  ·  Copy this pointer as plain text",
      index,
    };
  });
  if (paths.length > 1)
    items.unshift({
      label: "$(copy)  Copy all " + paths.length + " pointers",
      description: "JSON array",
      detail: "Preserves the selection order, duplicates and empty root pointers.",
      index: -1,
    });
  const pick = await vscode.window.showQuickPick(items, {
    title: "JSON Pointer  /  Preview",
    placeHolder: "Filter by path or position. Enter copies the selection. Esc cancels.",
    matchOnDescription: true,
    matchOnDetail: true,
  });
  if (!pick) return;
  if (doc.isClosed || doc.version !== version || vscode.window.activeTextEditor !== editor)
    throw Error("The editor or document changed. Preview the pointers again.");
  return pick.index === -1 ? paths : [paths[pick.index]];
}

async function copy(vscode, preview) {
  try {
    const editor = vscode.window.activeTextEditor;
    const state = snapshot(editor);
    const paths = preview ? await choose(vscode, editor, state) : state.paths;
    if (!paths) return;
    const many = paths.length > 1;
    await vscode.env.clipboard.writeText(many ? JSON.stringify(paths) : paths[0]);
    vscode.window.showInformationMessage(
      many
        ? "Copied " + paths.length + " JSON pointers"
        : paths[0] === ""
          ? "Copied empty root pointer"
          : "Copied " + paths[0],
    );
  } catch (e) {
    vscode.window.showErrorMessage(e.message);
  }
}
function register(vscode, context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("jsoncursorpointer.copy", () => copy(vscode, false)),
  );
}
function registerPreview(vscode, context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("jsoncursorpointer.preview", () => copy(vscode, true)),
  );
}
function activate(context) {
  const vscode = require("vscode");
  register(vscode, context);
  registerPreview(vscode, context);
}
module.exports = { activate, register, registerPreview };
