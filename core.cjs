"use strict";
const parser = require("jsonc-parser");

function parseUnique(text) {
  const errors = [];
  const root = parser.parseTree(text, errors, {
    allowTrailingComma: true,
    disallowComments: false,
  });
  if (!root || errors.length) throw Error("Fix JSON/JSONC syntax before copying a pointer");
  // Check the entire document once, including branches outside all selections.
  const todo = [root];
  while (todo.length) {
    const node = todo.pop();
    const keys = node.type === "object" ? new Set() : null;
    for (const child of node.children || []) {
      if (keys) {
        const key = child.children[0].value;
        if (keys.has(key)) throw Error("Duplicate JSON property: " + key);
        keys.add(key);
      }
      todo.push(child);
    }
  }
  return root;
}

function pointerFor(root, offset) {
  const node = parser.findNodeAtOffset(root, offset, false);
  if (!node) throw Error("Place cursor on a JSON value or key");
  const value =
    node.parent?.type === "property" && node.parent.children[0] === node
      ? node.parent.children[1]
      : node;
  return parser
    .getNodePath(value)
    .map((k) => "/" + String(k).replaceAll("~", "~0").replaceAll("/", "~1"))
    .join("");
}

function pointersAt(text, offsets) {
  if (
    typeof text !== "string" ||
    text.length > 2000000 ||
    !Array.isArray(offsets) ||
    !offsets.length ||
    offsets.length > 10000
  )
    throw Error("Invalid document or positions");
  for (const offset of offsets) {
    if (!Number.isInteger(offset) || offset < 0 || offset > text.length)
      throw Error("Invalid document or position");
  }
  const root = parseUnique(text);
  const cache = new Map();
  // Preserve cursor order and repeated locations. No partial array escapes on error.
  return offsets.map((offset) => {
    if (!cache.has(offset)) cache.set(offset, pointerFor(root, offset));
    return cache.get(offset);
  });
}
function pointerAt(text, offset) {
  return pointersAt(text, [offset])[0];
}
module.exports = { pointerAt, pointersAt };
