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

test("cursor order, root paths, repeated keys and embedded newlines round-trip", () => {
  const { pointersAt } = require("../core.cjs");
  const text = '{"x\\ny":3, "a/b":[true], "":0,}';
  const offsets = [
    text.indexOf("true"),
    0,
    text.indexOf("3"),
    text.indexOf("a/b"),
    text.indexOf("true"),
    text.indexOf("0"),
  ];
  const expected = ["/a~1b/0", "", "/x\ny", "/a~1b", "/a~1b/0", "/"];
  assert.deepEqual(pointersAt(text, offsets), expected);
  assert.deepEqual(JSON.parse(JSON.stringify(pointersAt(text, offsets))), expected);
  assert.deepEqual(
    offsets.map((n) => pointerAt(text, n)),
    expected,
  );
});
test("invalid offsets or ambiguous properties reject the entire request", () => {
  const { pointersAt } = require("../core.cjs");
  const text = '{"a":1}';
  for (const offsets of [
    null,
    [],
    [0, text.length],
    [-1, 0],
    [0, null],
    Array(2),
    Array(10001).fill(0),
  ]) {
    assert.throws(() => pointersAt(text, offsets));
  }
  assert.equal(pointersAt(text, Array(10000).fill(0)).length, 10000);
  assert.throws(() => pointersAt('{"a":1,"x":{"y":2,"y":3}}', [0, 1]), /Duplicate/);
});
test("one parse snapshot and one clipboard write for a complete selection set", async () => {
  let callback,
    reads = 0;
  const writes = [],
    errors = [],
    info = [];
  const text = '{"a/b":[{"~k":23}]}';
  const editor = {
    document: {
      languageId: "jsonc",
      getText() {
        reads++;
        return text;
      },
      offsetAt: (o) => o,
    },
    selections: [{ active: 14 }, { active: 0 }, { active: 2 }],
  };
  const vscode = {
    commands: {
      registerCommand(id, cb) {
        callback = cb;
        return { dispose() {} };
      },
    },
    window: {
      activeTextEditor: editor,
      showInformationMessage: (s) => info.push(s),
      showErrorMessage: (s) => errors.push(s),
    },
    env: { clipboard: { writeText: async (s) => writes.push(s) } },
  };
  register(vscode, { subscriptions: [] });
  await callback();
  assert.equal(reads, 1);
  assert.deepEqual(writes, ['["/a~1b/0/~0k","","/a~1b"]']);
  assert.equal(info.length, 1);
  editor.selections.push({ active: text.length });
  await callback();
  assert.equal(errors.length, 1);
  assert.equal(info.length, 1);
  assert.equal(writes.length, 1);
});

function previewFixture(text, offsets, pick) {
  const { registerPreview } = require("../extension.cjs");
  let callback, items;
  const writes = [],
    info = [],
    errors = [];
  const editor = {
    document: {
      version: 2,
      languageId: "jsonc",
      getText: () => text,
      offsetAt: (p) => p.character,
    },
    selections: offsets.map((character) => ({ active: { line: 0, character } })),
  };
  const host = {
    window: {
      activeTextEditor: editor,
      showQuickPick: async (list, opts) => {
        items = list;
        assert.ok(opts.matchOnDescription);
        return pick?.(list, editor, host);
      },
      showInformationMessage: (x) => info.push(x),
      showErrorMessage: (x) => errors.push(x),
    },
    env: { clipboard: { writeText: async (v) => writes.push(v) } },
    commands: {
      registerCommand: (id, handler) => {
        assert.equal(id, "jsoncursorpointer.preview");
        callback = handler;
        return { dispose() {} };
      },
    },
  };
  registerPreview(host, { subscriptions: [] });
  return { run: callback, writes, errors, info, list: () => items };
}
test("preview chooses one path or copies the ordered array in one write", async () => {
  const sample = '{"a/b":[{"~k":23}]}';
  for (const [i, value] of [
    [0, '["/a~1b/0/~0k","","/a~1b"]'],
    [1, "/a~1b/0/~0k"],
    [2, ""],
    [3, "/a~1b"],
  ]) {
    const x = previewFixture(sample, [14, 0, 2], (items) => items[i]);
    await x.run();
    assert.match(x.list()[1].description, /Ln 1.*Col 15/);
    assert.match(x.list()[2].detail, /root/);
    assert.deepEqual(x.errors, []);
    assert.deepEqual(x.writes, [value]);
    assert.equal(x.info.length, 1);
  }
});
test("preview escapes line breaks, icon syntax and direction controls only for display", async () => {
  const key = "a\n$(lock)\u202e";
  const text = JSON.stringify({ [key]: true });
  const x = previewFixture(text, [text.indexOf("true")], (items) => items[0]);
  await x.run();
  assert.equal(x.list().length, 1);
  assert.ok(!x.list()[0].label.includes("\n"));
  assert.ok(x.list()[0].label.includes("\\$(lock)\\u202e"));
  assert.deepEqual(x.writes, ["/" + key]);
});
test("dismissed, invalid and stale previews never touch the clipboard", async () => {
  const choices = [
    undefined,
    (items, e) => {
      e.document.version++;
      return items[0];
    },
    (items, e, host) => {
      host.window.activeTextEditor = null;
      return items[0];
    },
  ];
  for (const pick of choices) {
    const x = previewFixture('{"a":3}', [2], pick);
    await x.run();
    assert.deepEqual(x.writes, []);
    assert.equal(x.info.length, 0);
    assert.equal(x.errors.length, pick ? 1 : 0);
  }
  const invalid = previewFixture('{"a":3,"a":4}', [2], (items) => items[0]);
  await invalid.run();
  assert.equal(invalid.list(), undefined);
  assert.deepEqual(invalid.writes, []);
  assert.match(invalid.errors[0], /Duplicate/);
});
test("both commands are discoverable in JSON and JSONC editors", () => {
  const manifest = require("../package.json");
  for (const command of ["jsoncursorpointer.copy", "jsoncursorpointer.preview"]) {
    assert.ok(manifest.activationEvents.includes("onCommand:" + command));
    assert.ok(manifest.contributes.commands.some((x) => x.command === command));
    assert.equal(
      manifest.contributes.menus["editor/context"].find((x) => x.command === command).when,
      "editorLangId == json || editorLangId == jsonc",
    );
  }
});
