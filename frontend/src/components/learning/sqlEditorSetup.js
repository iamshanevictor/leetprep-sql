import {
  acceptCompletion,
  autocompletion,
  closeCompletion,
  moveCompletionSelection,
  startCompletion,
} from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { PostgreSQL, sql } from "@codemirror/lang-sql";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState, Prec } from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  placeholder as placeholderText,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";

const readOnly = new Compartment();

export const readOnlyExtensions = {
  reconfigure: (disabled) => readOnly.reconfigure(readOnlyState(disabled)),
};

// Colours are CSS variables, so the editor follows the app theme without a reload.
const theme = EditorView.theme({
  "&": {
    height: "100%",
    color: "var(--color-code-text)",
    backgroundColor: "var(--color-code-bg)",
    fontSize: "14px",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: '"Cascadia Code", "Fira Code", Consolas, monospace',
    lineHeight: "1.7",
  },
  ".cm-content": { padding: "10px 0", caretColor: "var(--color-code-text)" },
  ".cm-line": { padding: "0 12px" },
  ".cm-gutters": {
    backgroundColor: "var(--color-surface-muted)",
    color: "var(--color-text-muted)",
    borderRight: "1px solid var(--color-border)",
  },
  ".cm-lineNumbers .cm-gutterElement": { minWidth: "34px", padding: "0 8px 0 6px" },
  ".cm-cursor": { borderLeftColor: "var(--color-code-text)" },
  ".cm-placeholder": { color: "var(--color-code-placeholder)" },
  ".cm-tooltip": {
    border: "1px solid var(--color-code-border)",
    backgroundColor: "var(--color-code-bg)",
    color: "var(--color-code-text)",
  },
  ".cm-tooltip-autocomplete ul li[aria-selected]": {
    backgroundColor: "var(--color-primary-soft)",
    color: "var(--color-primary)",
  },
});

const highlighting = HighlightStyle.define([
  {
    tag: [tags.keyword, tags.typeName, tags.standard(tags.name)],
    color: "var(--color-code-keyword)",
    fontWeight: "600",
  },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--color-code-number)" },
  { tag: tags.string, color: "var(--color-code-string)" },
  { tag: tags.comment, color: "var(--color-code-comment)", fontStyle: "italic" },
]);

// Enter must always start a new line, so suggestions are accepted with Tab only.
const completionKeys = Prec.highest(
  keymap.of([
    { key: "Tab", run: acceptCompletion },
    { key: "Escape", run: closeCompletion },
    { key: "ArrowDown", run: moveCompletionSelection(true) },
    { key: "ArrowUp", run: moveCompletionSelection(false) },
    { key: "PageDown", run: moveCompletionSelection(true, "page") },
    { key: "PageUp", run: moveCompletionSelection(false, "page") },
    { key: "Ctrl-Space", run: startCompletion },
  ]),
);

export function createSqlEditor({
  parent,
  doc,
  placeholder,
  schema,
  disabled,
  onChange,
  onRun,
}) {
  const runKey = Prec.highest(
    keymap.of([
      {
        key: "Mod-Enter",
        run: () => {
          onRun();
          return true;
        },
      },
    ]),
  );

  const state = EditorState.create({
    doc,
    extensions: [
      runKey,
      completionKeys,
      lineNumbers(),
      history(),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      sql({
        dialect: PostgreSQL,
        schema: tableColumns(schema),
        upperCaseKeywords: true,
      }),
      autocompletion({ defaultKeymap: false, icons: false }),
      syntaxHighlighting(highlighting),
      theme,
      EditorView.lineWrapping,
      placeholderText(placeholder),
      EditorView.contentAttributes.of({ "aria-label": "SQL query editor" }),
      readOnly.of(readOnlyState(disabled)),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          onChange(update.state.doc.toString());
        }
      }),
    ],
  });

  return new EditorView({ state, parent });
}

// Read-only rather than non-editable, so the editor keeps focus while a query runs.
function readOnlyState(disabled) {
  return [
    EditorState.readOnly.of(disabled),
    EditorView.contentAttributes.of({ "aria-readonly": String(disabled) }),
  ];
}

function tableColumns(schema) {
  return Object.fromEntries(
    schema.map((table) => [table.table_name, Object.keys(table.columns || {})]),
  );
}
