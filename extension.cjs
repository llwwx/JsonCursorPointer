"use strict";
const { pointersAt } = require("./core.cjs");
function register(vscode, context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("jsoncursorpointer.copy", async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || !["json", "jsonc"].includes(editor.document.languageId)) {
        vscode.window.showErrorMessage("Open a JSON or JSONC editor first.");
        return;
      }
      try {
        const selections = editor.selections?.length ? editor.selections : [editor.selection];
        const paths = pointersAt(
          editor.document.getText(),
          selections.map(({ active }) => editor.document.offsetAt(active)),
        );
        // A JSON array preserves root pointers and embedded line breaks unambiguously.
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
    }),
  );
}
function activate(context) {
  register(require("vscode"), context);
}
module.exports = { activate, register };
