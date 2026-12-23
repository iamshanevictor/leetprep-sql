<template>
  <div class="workspace" :data-view="view">
    <TabBar
      v-model="phoneView"
      class="view-tabs"
      :tabs="viewTabs"
      id-prefix="view"
      label="Workspace view"
    />

    <section
      id="view-panel-material"
      class="material"
      :class="{ 'task-first': taskFirst }"
      :aria-label="`${materialLabel} material`"
    >
      <div class="reading">
        <slot name="material" :run-example="runExample" :busy="busy" />
      </div>

      <div class="task">
        <h2>{{ taskLabel }}</h2>
        <p class="prompt">{{ prompt }}</p>
        <div class="task-details">
          <template v-if="requiredColumns.length">
            <span id="required-columns-label" class="visually-hidden">
              Columns to return, in order
            </span>
            <span aria-hidden="true">Return, in order</span>
            <ol aria-labelledby="required-columns-label">
              <li v-for="column in requiredColumns" :key="column">
                <code>{{ column }}</code>
              </li>
            </ol>
          </template>
          <span v-if="orderMatters !== null">
            {{ orderMatters ? "Row order matters." : "Rows in any order." }}
          </span>
        </div>
        <HintPanel ref="hintPanel" :hints="hints" />
      </div>
    </section>

    <div class="practice-column">
      <section id="view-panel-code" class="practice" aria-label="Practice">
        <SqlEditor
          ref="editor"
          :model-value="query"
          :schema="schema"
          :disabled="busy"
          :placeholder="placeholder"
          @update:model-value="$emit('update:query', $event)"
          @run="run"
        />
        <div class="keywords" aria-label="Insert a keyword" role="group">
          <button
            v-for="keyword in keywords"
            :key="keyword"
            type="button"
            :disabled="busy"
            @click="editor.insert(`${keyword} `)"
          >
            {{ keyword }}
          </button>
        </div>
      </section>

      <div class="practice-actions">
        <details class="editor-help" @keydown.esc="$event.currentTarget.open = false">
          <summary aria-label="Editor help" title="Editor help">?</summary>
          <p>
            DuckDB. Only SELECT and WITH queries are allowed.
            {{ isMac ? "⌘ Enter" : "Ctrl Enter" }} runs the query. Tab accepts a
            suggestion.
          </p>
        </details>
        <div class="buttons">
          <button
            v-if="hints.length"
            class="button button-quiet hint-button"
            type="button"
            @click="showHint"
          >
            Hint
          </button>
          <button
            class="button button-quiet"
            type="button"
            :disabled="busy || (!query && !userResult)"
            title="Clears the editor. Ctrl+Z brings the query back."
            @click="reset"
          >
            Reset
          </button>
          <button
            class="button run-button"
            type="button"
            :disabled="busy"
            :aria-keyshortcuts="isMac ? 'Meta+Enter' : 'Control+Enter'"
            @click="run"
          >
            {{ isRunning ? "Running..." : "Run" }}
          </button>
          <button
            class="button button-primary submit-button"
            type="button"
            :disabled="busy"
            @click="submit"
          >
            {{ isSubmitting ? "Checking..." : "Check answer" }}
          </button>
        </div>
      </div>

      <section id="view-panel-results" class="results" aria-label="Tables and results">
        <TabBar
          v-model="resultTab"
          :tabs="resultTabs"
          id-prefix="result"
          label="Tables and results"
        />
        <div
          v-show="resultTab === 'table'"
          id="result-panel-table"
          class="result-panel"
          role="tabpanel"
          aria-labelledby="result-tab-table"
        >
          <TableReference :schema="schema" :seed-data="seedData" />
        </div>
        <div
          v-show="resultTab === 'yours'"
          id="result-panel-yours"
          class="result-panel"
          role="tabpanel"
          aria-labelledby="result-tab-yours"
        >
          <FeedbackPanel
            v-if="hasFeedback"
            :feedback="feedback"
            :success-label="successLabel"
          >
            <slot v-if="feedback.status === 'success'" name="success-action" />
            <button
              v-else-if="solutionAvailable && feedback.status === 'incorrect'"
              class="button"
              type="button"
              @click="resultTab = 'solution'"
            >
              Show solution
            </button>
          </FeedbackPanel>
          <ResultTable v-if="userResult" :result="userResult" />
          <div v-else-if="!hasFeedback" class="no-results">
            No results yet. Run your query to see its output here.
          </div>
        </div>
        <div
          v-show="resultTab === 'expected'"
          id="result-panel-expected"
          class="result-panel"
          role="tabpanel"
          aria-labelledby="result-tab-expected"
        >
          <ResultTable
            :result="expectedResult || sampleResult"
            empty-message="Expected output is not available."
          />
        </div>
        <div
          v-if="solutionAvailable"
          v-show="resultTab === 'solution'"
          id="result-panel-solution"
          class="result-panel"
          role="tabpanel"
          aria-labelledby="result-tab-solution"
        >
          <template v-if="solution">
            <pre class="code-block"><code>{{ formatSqlForDisplay(solution.query) }}</code></pre>
            <p v-if="solution.explanation" class="solution-note">{{ solution.explanation }}</p>
          </template>
          <template v-else-if="solutionError">
            <p class="solution-note">{{ solutionError }}</p>
            <button class="button retry" type="button" @click="$emit('show-solution')">
              Try again
            </button>
          </template>
          <p v-else class="solution-note">Loading solution...</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";

import { formatSqlForDisplay } from "../../utils/sqlFormatter";
import TabBar from "../ui/TabBar.vue";
import FeedbackPanel from "./FeedbackPanel.vue";
import HintPanel from "./HintPanel.vue";
import ResultTable from "./ResultTable.vue";
import SqlEditor from "./SqlEditor.vue";
import TableReference from "./TableReference.vue";

const props = defineProps({
  materialLabel: {
    type: String,
    required: true,
  },
  taskLabel: {
    type: String,
    default: "Your turn",
  },
  // A challenge is read task first; a lesson is read before its task.
  taskFirst: {
    type: Boolean,
    default: false,
  },
  successLabel: {
    type: String,
    default: "Lesson complete",
  },
  prompt: {
    type: String,
    required: true,
  },
  orderMatters: {
    type: Boolean,
    default: null,
  },
  schema: {
    type: Array,
    default: () => [],
  },
  seedData: {
    type: Object,
    default: () => ({}),
  },
  hints: {
    type: Array,
    default: () => [],
  },
  // The expected output shipped with the content, shown before any submit.
  sampleResult: {
    type: Object,
    default: null,
  },
  query: {
    type: String,
    default: "",
  },
  placeholder: {
    type: String,
    default: undefined,
  },
  userResult: {
    type: Object,
    default: null,
  },
  expectedResult: {
    type: Object,
    default: null,
  },
  feedback: {
    type: Object,
    required: true,
  },
  isRunning: {
    type: Boolean,
    default: false,
  },
  isSubmitting: {
    type: Boolean,
    default: false,
  },
  solutionAvailable: {
    type: Boolean,
    default: false,
  },
  solution: {
    type: Object,
    default: null,
  },
  solutionError: {
    type: String,
    default: "",
  },
});

const emit = defineEmits([
  "update:query",
  "run",
  "submit",
  "reset",
  "show-solution",
]);

const keywords = ["SELECT", "FROM", "WHERE", "JOIN", "GROUP BY"];
const isMac = /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgent || "");
const editor = ref(null);
const hintPanel = ref(null);
// Phones show one of material, data, code and results; wider screens show them all.
const view = ref("material");
const resultTab = ref("table");

const viewTabs = computed(() => [
  { id: "material", label: props.materialLabel, controls: "view-panel-material" },
  { id: "data", label: "Data", controls: "view-panel-results" },
  { id: "code", label: "Code" },
  { id: "results", label: "Result" },
]);
// On phones the tables have their own view, though they share a panel with results.
const phoneView = computed({
  get: () => view.value,
  set(id) {
    if (id === "data") {
      resultTab.value = "table";
    } else if (id === "results" && resultTab.value === "table") {
      resultTab.value = "yours";
    }

    view.value = id;
  },
});
const resultTabs = computed(() => [
  { id: "table", label: props.schema.length > 1 ? "Tables" : "Table" },
  { id: "yours", label: "Result" },
  { id: "expected", label: "Expected" },
  ...(props.solutionAvailable ? [{ id: "solution", label: "Solution" }] : []),
]);

// Grading compares column names and their order, so the task states both.
const requiredColumns = computed(() => props.sampleResult?.columns || []);
const busy = computed(() => props.isRunning || props.isSubmitting);
const hasFeedback = computed(
  () => props.feedback.status !== "neutral" || Boolean(props.feedback.message),
);

watch(resultTab, (tab) => {
  if (tab === "solution") {
    emit("show-solution");
  }
});

function run() {
  showResults();
  emit("run");
}

// Replaces the draft, which Ctrl+Z brings back.
function runExample(query) {
  emit("update:query", query);
  run();
}

function submit() {
  showResults();
  emit("submit");
}

function reset() {
  resultTab.value = "yours";
  emit("reset");
}

// The task and its hints sit above the editor in the phone's code view.
function showHint() {
  if (view.value !== "material") {
    view.value = "code";
  }

  hintPanel.value.revealNext();
}

function showResults() {
  view.value = "results";
  resultTab.value = "yours";
}
</script>

<style scoped>
.workspace {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(340px, 4fr) minmax(440px, 5fr);
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
  line-height: 1.5;
}

.view-tabs,
.keywords,
.hint-button {
  display: none;
}

.material {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-right: 1px solid var(--color-border);
}

/* The explanation scrolls; the task under it stays in sight. */
.reading {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: var(--space-3);
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-4) 20px;
}

.task {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  gap: var(--space-1);
  max-height: 55%;
  overflow-y: auto;
  border-top: 1px solid var(--color-border);
  padding: var(--space-3) 20px var(--space-4);
}

.task-first .task {
  order: -1;
  border-top: 0;
  border-bottom: 1px solid var(--color-border);
}

.task h2 {
  margin: 0;
  font-size: var(--font-base);
  font-weight: 600;
}

.prompt {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--font-reading);
}

.task-details {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

.task-details ol {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
  padding: 0;
  list-style: none;
}

.task-details li:not(:last-child)::after {
  content: ",\00a0";
}

.task-details code {
  color: var(--color-text);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.practice-column {
  --table-head-bg: var(--color-surface-muted);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  background: var(--color-surface-muted);
  padding: var(--space-3) var(--space-4) 0;
}

.practice {
  flex: none;
  min-width: 0;
}

.practice-actions {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.editor-help {
  position: relative;
}

.editor-help summary {
  display: grid;
  place-items: center;
  width: var(--control-size);
  height: var(--control-size);
  color: var(--color-text-muted);
  cursor: pointer;
  list-style: none;
}

.editor-help summary::-webkit-details-marker {
  display: none;
}

.editor-help p {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 5;
  width: max-content;
  max-width: 320px;
  margin: 0;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-size: var(--font-sm);
  padding: var(--space-3) var(--space-4);
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-left: auto;
}

.results {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  min-height: 140px;
}

.results > .tab-bar {
  border-bottom: 1px solid var(--color-border);
}

.results > .tab-bar :deep(button) {
  min-height: var(--control-size);
  font-size: var(--font-sm);
}

.result-panel {
  display: grid;
  flex: 1 1 0;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--space-3);
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-3) 0 var(--space-4);
}

.result-panel :deep(.result-table) {
  max-height: none;
}

/* The pane already has the code background, so the solution sits on white. */
.result-panel .code-block {
  background: var(--color-bg);
}

.no-results,
.solution-note {
  color: var(--color-text-muted);
}

.solution-note {
  max-width: 640px;
  margin: 0;
}

.retry {
  width: fit-content;
}

@media (max-width: 900px) {
  .workspace {
    display: flex;
    flex-direction: column;
    /* Keeps the fixed action bar from covering the end of the page. */
    padding-bottom: 80px;
  }

  .view-tabs {
    display: flex;
    gap: 0;
    border-bottom: 1px solid var(--color-border);
    padding: 0 var(--space-4);
  }

  .view-tabs :deep(button) {
    flex: 1;
  }

  .material {
    border-right: 0;
  }

  .reading,
  .task,
  .practice-column,
  .result-panel {
    flex: none;
    max-height: none;
    overflow: visible;
  }

  .practice-column {
    padding-top: 0;
  }

  .workspace[data-view="data"] .material,
  .workspace[data-view="results"] .material,
  .workspace[data-view="code"] .reading,
  .workspace:not([data-view="code"]) .practice,
  .workspace[data-view="material"] .practice-column .results,
  .workspace[data-view="code"] .results,
  .workspace[data-view="data"] .results > .tab-bar,
  .workspace[data-view="results"] .results :deep(#result-tab-table) {
    display: none;
  }

  .keywords {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-top: var(--space-2);
  }

  .keywords button {
    flex: 1 0 auto;
    min-height: var(--target-size);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-bg);
    color: var(--color-text);
    font-family: var(--font-mono);
    font-size: var(--font-xs);
    padding: 0 var(--space-2);
  }

  .practice-actions {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    border-top: 1px solid var(--color-border);
    background: var(--color-bg);
    padding: var(--space-3) var(--space-4)
      calc(var(--space-3) + env(safe-area-inset-bottom));
  }

  .editor-help {
    display: none;
  }

  .hint-button {
    display: inline-flex;
    margin-right: auto;
  }

  .buttons {
    flex: 1;
    flex-wrap: nowrap;
  }

  .buttons .button {
    min-height: var(--target-size);
    padding: 0 var(--space-3);
    white-space: nowrap;
  }

  .run-button {
    flex: 1;
  }

  .submit-button {
    flex: 1.5;
  }
}

/* Four buttons only fit the narrowest phones with less padding. */
@media (max-width: 370px) {
  .practice-actions {
    padding-right: var(--space-2);
    padding-left: var(--space-2);
  }

  .buttons {
    gap: var(--space-1);
  }

  .buttons .button {
    padding: 0 var(--space-2);
  }
}
</style>
