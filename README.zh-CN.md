<div align="center">

<img src="assets/banner.zh-CN.svg" alt="JsonCursorPointer · 从键名或值的位置复制 JSON Pointer。" width="730">

**从键名或值的位置复制 JSON Pointer。**

<img src="assets/badges.zh-CN.svg" alt="VS Code · jsonc-parser · 0BSD">

[English](README.md) · **简体中文** · [下载 ZIP](https://github.com/llwwx/JsonCursorPointer/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/JsonCursorPointer/actions/workflows/ci.yml) · [反馈问题](https://github.com/llwwx/JsonCursorPointer/issues)

[使用场景](#使用场景) · [快速开始](#快速开始) · [工作原理](#工作原理) · [输入与输出](#输入与输出) · [适用边界](#适用边界) · [开发验证](#开发验证) · [许可](#许可)

</div>

**1 分钟上手** · 在 JSONC 配置里一次复制多处路径。使用 Node.js 22 或 24，在仓库根目录运行

```sh
npm ci
node -p "JSON.stringify(require('./core.cjs').pointersAt(require('node:fs').readFileSync('examples/input.json','utf8'), [14,0,2]))"
```

[示例](examples/input.json) 的结果为 `["/a~1b/0/~0k","","/a~1b"]`。任一光标位置无效或存在重复属性时整次复制中止，文档只在本地处理。

## 使用场景

数组、注释与特殊键名混在一起时，手抄路径容易出错。

- 键名内的斜杠容易被当成路径分隔符。
- 波浪号可能被误认为转义的起点。
- 重名属性会使复制出的路径存在歧义。

<img src="assets/concept.zh-CN.svg" alt="键名 ~k 与其值 23 对应同一个指针。" width="960">

## 快速开始

1. 安装 Node.js 22 或 24，解压仓库后运行下方命令，生成适用于 VS Code 1.85 及以上版本的 VSIX。
2. 在 VS Code 中执行 **Extensions: Install from VSIX…**，选择 `jsoncursorpointer-0.1.0.vsix`。
3. 打开 [examples/input.json](examples/input.json)，把光标放到 `23` 上。从命令面板或右键菜单执行 **JSON Cursor Pointer: Copy Pointer**。
4. 把结果粘贴到临时文档，预期得到 `/a~1b/0/~0k`。

```sh
npm ci
npm test
npx --yes @vscode/vsce@4.1.1 package --readme-path VSIX.md
```

<img src="assets/demo.zh-CN.svg" alt="从键名或值的位置复制 JSON Pointer。 · 偏移量 14 处的路径" width="960">

## 工作原理

扩展用 `document.offsetAt(selection.active)` 获取偏移量，通过 `jsonc-parser` 解析整份文档，再从光标所在节点回溯至根。键名与对应值共用一条路径，数组索引从零开始。每个路径段依次转义 `~` 和 `/`。

[核心函数](core.cjs) 可脱离 VS Code 扩展宿主单独运行。完成 `npm ci` 后，把下方代码保存到仓库根目录运行。

```js
const { pointerAt } = require('./core.cjs');
const assert = require('node:assert/strict');
const text = '{"a/b":[{"~k":23}]}';
assert.equal(pointerAt(text, text.indexOf('23')), '/a~1b/0/~0k');
assert.equal(pointerAt(text, 0), '');
```

### 一次复制多条路径

在目标字段上放置多个光标，执行一次 **JSON Cursor Pointer: Copy Pointer**。单光标仍复制纯文本。多光标按编辑器给出的选择顺序复制 JSON 数组，保留重复路径、空根指针和键名中的换行。每个选区使用活动端位置。

`pointersAt(text, offsets)` 只解析一次文档快照，接受 1 到 10,000 个偏移量。命令先验证全部位置，再写入剪贴板，多光标通知只显示条数。

## 输入与输出

| 输入 | 行为 |
| --- | --- |
| `text` | JSON 或 JSONC，最多 2,000,000 个 UTF-16 码元。支持注释和尾随逗号。 |
| `offset` | 0 至 `text.length` 的 UTF-16 整数偏移量。光标超出根节点时会报错，包括完整文件结尾之后。 |
| `pointerAt(text, offset)` | 返回字符串。根节点对应 `""`，空键名增加一个 `/`。 |
| `jsoncursorpointer.copy` | 单光标复制一个指针，多光标一次写入 JSON 数组。 |

语法错误或任意对象内存在重复键时都会中止复制。光标停在标点上可能对应外层容器，建议定位到具体键名或值。

## 适用边界

命令在本机处理当前 JSON 或 JSONC 编辑器。对根节点执行复制可能清空剪贴板，路径也可能含敏感键名。`jsoncursorpointer-local` 是本地打包用的发布者占位标识。这里从源码生成 VSIX，无需通过扩展市场安装。

## 开发验证

[CI](.github/workflows/ci.yml) 运行快速开始中的命令。Linux、Windows、macOS 均测试 Node.js 22 与 24，Ubuntu 的 Node.js 24 任务负责打包 VSIX。扩展详情页使用 [VSIX.md](VSIX.md) 里的双语文字说明，GitHub 文档使用仓库自带的 SVG。

[测试](tests/core.test.cjs) 调用真实解析器，模拟编辑器、剪贴板和错误通知，未启动真实的 VS Code 扩展宿主。

## 许可

原创代码采用 [0BSD](LICENSE)，随包提供的 `jsonc-parser` 3.3.1 采用 MIT 许可。
