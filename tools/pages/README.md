# v0.4 独立工具页面约定

每个二级工具都必须有自己的页面组件，不再走 `components/Runner.tsx` 的通用双栏壳。

## 文件与导出

- 文件路径：`tools/pages/<category>/<tool-id>.tsx`。
- 首行 `'use client';`。
- 默认导出：`export default function XxxPage({ locale }: PageProps) { ... }`。
- 组件 id 必须和 registry 里的 id 完全一致。
- 只能写自己负责的页面文件；不要改 `components/toolkit.tsx`、`app/workspace.css`、`tools/pages/manifest.ts`、`tools/index.tsx`、`package.json` 或别人的页面。

## 统一取数

```tsx
const tool = useTool('tool-id');
const c = wsCopy(locale);
if (!tool.spec) return <ToolLoading />;
```

- `useTool` 负责动态加载 spec、初始化输入/选项、自动执行（文本 160ms、文件/选项 220ms 防抖）、`result` / `busy` / `error`。
- 手动执行的工具传 `useTool('id', { auto: false })`，在 header 里用 `<ToolActions ... />` 提供 Apply。
- `tool.spec` 为 null 时直接返回 `<ToolLoading />`（必须在所有 hook 之后、return 之前判断）。
- `tool.text` / `tool.setText`：文本输入；`tool.files` / `tool.setFiles` / `tool.addFiles`：文件；`tool.opts` / `tool.setOpt`：选项。
- `tool.result` 是 `RunResult`：`text`、`html`、`images`、`files`、`note`、`tone`。
- `tool.run()`、`tool.clear()`、`tool.reset()`、`tool.copyResult()`、`tool.downloadResult()`。

## 必备部件

- `<ToolActions tool={tool} locale={locale} apply copy export />`：把 Apply / Copy / Export 投到工具 header。自动执行的转换工具通常 `apply={false}`；只出文件/图片的工具 `copy={false}`。
- `<ToolStatus tone={...}>...</ToolStatus>`：投到底部状态栏；`tone` 可为 `'ok' | 'error' | 'warn'`。
- `<FieldControl tool={tool} locale={locale} name="字段 key" />`：渲染一个本地化字段控件，支持 select / number / text / textarea / checkbox / color / range。字段标签来自 `specText`。
- `<FieldGrid>` 包字段，默认两列；`cols={3}` 三列。
- `<Center>`：T5 居中页面容器（`max-width: 896px`）；`wide` 时 1152px。
- `<Card title meta tools>`：带 40px 标题栏的卡片。
- `<ResultRow label value />`、`<ResultPre>`、`<CopyIconButton>`。
- `WsPanel`、`WsAside`、`WsSection`、`WsSwitch` 来自 `@/components/Workspace`；`DropZone` 来自 `@/components/DropZone`。
- 图标：`Icon name="..."`，可用名称见 `components/icons.tsx`（image / file-text / database / code / type / palette / briefcase / share / shield / folder / wrench / play / search / clock / star / house / sidebar / sun / moon / chevron / chevron-down / back / download / trash / copy / close / languages / check / menu / book / sparkles / link / upload / cloudoff / lock / zap / layers / plus / wand / external / imageup / arrow-right / arrow-up-right）。

## 六种版式

- **T1 统计型**：单编辑区 + 300px 统计栏（`WsAside` + `.wc-grid` / `.wc-stat`）。只有计数/统计工具用。
- **T2 双栏 + 操作栏**：`.ws-main > .ws-panes` 两个 `WsPanel`，右侧 `WsAside` 放分段/复选选项；用于带多个选项的清理/转换工具。
- **T3 单编辑器 + 选项栏**：单个大编辑器（代码类可用 `CodeEditor`，import 方式同 `tools/JsonFormatter.tsx`），右侧 `WsAside` 放设置。用于格式化、校验、diff、编辑器类。
- **T4 双栏即时转换**：`.ws-main > .t4-wrap > .t4-grid` 两个 `WsPanel`，卡片里用 `.t4-textarea`；无 aside，输入即出结果。用于编码/解码、大小写、Markdown、正则替换等简单转换。
- **T5 居中表单/结果**：`<Center>` + `<Card>`；表单字段用 `<FieldGrid>`，结果用 `<ResultRow>` / `<ResultPre>` / `.tk-result-tile`。用于计算器、生成器、查询表单、多字段工具。
- **T6 画布 + 设置栏**：`.ws-main` + `WsAside`；预览用 `.tk-frame-canvas` / `.tk-canvas`，设置栏放字段。用于二维码、条形码、颜色、背景、SVG、图片生成器。
- **文件型**：空态是居中的 `DropZone`（`.ws-drop-body ws-drop-body--hero`），选文件后显示预览/结果 + 设置 `WsAside`。参考 `tools/ImageCompress.tsx`、`tools/pages/images/image-resize.tsx`、`tools/PdfMerge.tsx`。

## 示例文件

- T4：`tools/pages/text/uppercase.tsx`
- T2：`tools/pages/text/sort-lines.tsx`
- T5：`tools/pages/utilities/age-calculator.tsx`
- 文件型：`tools/pages/images/image-resize.tsx`
- T3 简化：`tools/pages/data/json-validator.tsx`

## 文案与本地化

- 工具标题：`toolTitle(TOOL_MAP.get(id)!, locale)`；描述：`toolDesc`。
- 字段标签/选项：优先 `<FieldControl>`；手写 label 时用 `specText(locale, 'English spec label')`。
- 通用词（输入/结果/复制/导出/清空/选项/操作等）用 `wsCopy(locale)` 或 `specText(locale, ...)`。
- 确需新词时用 `uiText(locale, '中文', 'English')`（ja/ko/ru 会回退英文），并在汇报里列出新词，root 统一补翻译。
- 不要引入大段英文说明；工具页底部已有 SEO/使用说明。

## 行为要求

- 能用 spec 引擎就用 `useTool` + `tool.result`，不要复制引擎逻辑；但页面布局、控件顺序、结果呈现必须按工具特点写。
- 对 spec 明显缺失/占位的行为（如只返回说明文字、视频重编码、录制、摄像头、GIF 编码），页面应尽量补上真实浏览器逻辑（`MediaRecorder`、`getUserMedia`、`getDisplayMedia`、canvas、`URL.createObjectURL`），并在状态栏给出真实结果。
- 文件型工具：`URL.createObjectURL` 的预览 URL 必须在 `useEffect` cleanup 中 `revokeObjectURL`。
- 自动执行的工具不要重复放 Apply 按钮；手动执行的工具（`auto:false`）要提供 Apply。
- 每个页面只使用自己页面的状态；不要 import 其他页面组件。
- 不要新增 npm 依赖；需要新库时在汇报里说明，由 root 决定。
- 不要运行 `npm run build` / `npm install`（并行构建会互相干扰）；root 会统一构建与修复。

## 每个批次交付

- 为批次里每个 id 创建一个页面文件。
- 汇报：创建的文件数、每个页面的版式一句话、任何新增 UI 文案、任何无法完成/需要新依赖/引擎不支持的 id。
