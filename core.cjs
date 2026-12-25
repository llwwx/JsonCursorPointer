const parser = require("jsonc-parser");
function pointerAt(text, offset) {
  if (
    typeof text !== "string" ||
    text.length > 2000000 ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > text.length
  )
    throw Error("Invalid document or position");
  const errors = [];
  const root = parser.parseTree(text, errors, {
    allowTrailingComma: true,
    disallowComments: false,
  });
  if (!root || errors.length) throw Error("Fix JSON/JSONC syntax before copying a pointer");
  function check(n) {
    if (n.type === "object") {
      const keys = new Set();
      for (const p of n.children || []) {
        const k = p.children[0].value;
        if (keys.has(k)) throw Error("Duplicate JSON property: " + k);
        keys.add(k);
      }
    }
    for (const x of n.children || []) check(x);
  }
  check(root);
  const node = parser.findNodeAtOffset(root, offset, false);
  if (!node) throw Error("Place cursor on a JSON value or key");
  const prop =
    node.parent?.type === "property" && node.parent.children[0] === node
      ? node.parent.children[1]
      : node;
  const path = parser.getNodePath(prop);
  return path.map((k) => "/" + String(k).replaceAll("~", "~0").replaceAll("/", "~1")).join("");
}
module.exports = { pointerAt };
