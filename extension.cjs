const { pointerAt } = require("./core.cjs");
function register(vscode, context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("jsoncursorpointer.copy", async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || !["json", "jsonc"].includes(editor.document.languageId)) {
        vscode.window.showErrorMessage("Open a JSON or JSONC editor first.");
        return;
      }
      try {
        const ptr = pointerAt(
          editor.document.getText(),
          editor.document.offsetAt(editor.selection.active),
        );
        await vscode.env.clipboard.writeText(ptr);
        vscode.window.showInformationMessage(
          ptr === "" ? "Copied empty root pointer" : "Copied " + ptr,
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
