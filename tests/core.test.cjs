const test = require("node:test");
const assert = require("node:assert/strict");
const { pointerAt } = require("../core.cjs");
const { register } = require("../extension.cjs");
test("nested array and escaped names", () => {
  const s = '{"a/b":[{"~k":23}]}';
  assert.equal(pointerAt(s, s.indexOf("23")), "/a~1b/0/~0k");
  assert.equal(pointerAt(s, s.indexOf("~k")), "/a~1b/0/~0k");
});
test("JSONC comments and trailing commas", () => {
  const s = '{/*note*/"a":4,}';
  assert.equal(pointerAt(s, s.indexOf("4")), "/a");
  assert.throws(() => pointerAt('{"a":}', 4));
  assert.throws(() => pointerAt('{"a":1,"a":2}', 5));
});
test("command registration and clipboard adapter", async () => {
  let cb, clip, info;
  const text = '{"name":"x"}';
  const v = {
    commands: {
      registerCommand: (id, f) => {
        assert.equal(id, "jsoncursorpointer.copy");
        cb = f;
        return { dispose() {} };
      },
    },
    window: {
      activeTextEditor: {
        document: { languageId: "json", getText: () => text, offsetAt: () => text.indexOf("x") },
        selection: { active: {} },
      },
      showInformationMessage: (x) => (info = x),
      showErrorMessage: (x) => {
        throw Error(x);
      },
    },
    env: {
      clipboard: {
        writeText: async (x) => {
          clip = x;
        },
      },
    },
  };
  const ctx = { subscriptions: [] };
  register(v, ctx);
  await cb();
  assert.equal(clip, "/name");
  assert.match(info, /Copied/);
  assert.equal(ctx.subscriptions.length, 1);
});

test("command and docs use the real fixture for keys, values, containers and root", () => {
  const text = require("node:fs").readFileSync(
    require("node:path").join(__dirname, "../examples/input.json"),
    "utf8",
  );
  assert.equal(pointerAt(text, 0), "");
  assert.equal(pointerAt(text, 2), "/a~1b");
  assert.equal(pointerAt(text, 7), "/a~1b");
  assert.equal(pointerAt(text, 8), "/a~1b/0");
  assert.equal(pointerAt(text, 14), "/a~1b/0/~0k");
  assert.equal(pointerAt(text, 10), pointerAt(text, 14));
  assert.throws(() => pointerAt(text, text.length), /cursor/);
  assert.equal(pointerAt("false", 1), "");
});
test("empty names, Unicode offsets and escaped duplicate keys", () => {
  const text = '{"🌿":{"":{"~1/":false}}}';
  assert.equal(pointerAt(text, text.indexOf("false")), "/🌿//~01~1");
  const dup = '{"selected":1,"other":{"a":0,"\\u0061":1}}';
  assert.throws(() => pointerAt(dup, 2), /Duplicate JSON property/);
  assert.throws(() => pointerAt("   ", 1), /syntax/);
  assert.throws(() => pointerAt("{}\n{}", 1), /syntax/);
});
test("size and offset boundaries", () => {
  const doc = "[]";
  for (const pos of [-1, 3, NaN, Infinity, 0.1, true, "1"])
    assert.throws(() => pointerAt(doc, pos), /position/);
  assert.throws(() => pointerAt(null, 0));
  const atLimit = doc + " ".repeat(1999998);
  assert.equal(pointerAt(atLimit, 1), "");
  assert.throws(() => pointerAt(atLimit + " ", 1), /Invalid document/);
});
test("editor and clipboard errors leave no false success notification", async () => {
  const writes = [],
    errors = [],
    info = [];
  let callback;
  const vscode = {
    commands: {
      registerCommand(id, f) {
        callback = f;
        return { dispose() {} };
      },
    },
    window: {
      showErrorMessage: (s) => errors.push(s),
      showInformationMessage: (s) => info.push(s),
    },
    env: {
      clipboard: {
        writeText: async (s) => {
          writes.push(s);
        },
      },
    },
  };
  register(vscode, { subscriptions: [] });
  await callback();
  const document = { languageId: "javascript", getText: () => "{}", offsetAt: () => 0 };
  vscode.window.activeTextEditor = { document, selection: { active: {} } };
  await callback();
  document.languageId = "jsonc";
  document.getText = () => '{"k":}';
  await callback();
  assert.equal(errors.length, 3);
  assert.deepEqual(writes, []);
  document.getText = () => '{"k":true,}';
  await callback();
  assert.deepEqual(writes, [""]);
  assert.deepEqual(info, ["Copied empty root pointer"]);
  vscode.env.clipboard.writeText = async () => {
    throw Error("Clipboard unavailable");
  };
  await callback();
  assert.equal(errors.at(-1), "Clipboard unavailable");
  assert.equal(info.length, 1);
});
