<template>
  <div class="workspace" :data-view="view">
    <TabBar
      v-model="phoneView"
      class="view-tabs"
      :tabs="viewTabs"
      id-prefix="view"
      label="Workspace view"
    />

    <section id="view-panel-material" class="material" :aria-label="`${materialLabel} material`">
      <TabBar
        v-model="materialTab"
        :tabs="materialTabs"
        id-prefix="material"
        label="Reference"
      />
      <div class="material-body">
        <div
          v-show="materialTab === 'main'"
          id="material-panel-main"
          class="material-panel"
          role="tabpanel"
          aria-labelledby="material-tab-main"
        >
          <slot name="material" />
        </div>
        <div
          v-show="materialTab === 'data'"
          id="material-panel-data"
          class="material-panel"
          role="tabpanel"
          aria-labelledby="material-tab-data"
        >
          <TableReference :schema="schema" :seed-data="seedData" />
        </div>
        <div
          v-show="materialTab === 'hints'"
          id="material-panel-hints"
          class="material-panel"
          role="tabpanel"
          aria-labelledby="material-tab-hints"
        >
          <HintPanel :hints="hints" />
        </div>
      </div>
    </section>

    <div class="practice-column">
      <section id="view-panel-code" class="practice" aria-label="Practice">
        <header class="task">
          <h2 :class="{ 'is-long': prompt.length > 120 }">{{ prompt }}</h2>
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
        </header>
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
            @click="showHints"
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
            {{ isSubmitting ? "Submitting..." : "Submit" }}
          </button>
        </div>
      </div>

      <section id="view-panel-results" class="results" aria-label="Results">
        <TabBar
          v-model="resultTab"
          :tabs="resultTabs"
          id-prefix="result"
          label="Results"
        />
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
    default: "Practice task",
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
// Phones show one of material, code and results; wider screens show them all.
const view = ref("material");
const materialTab = ref("main");
const resultTab = ref("yours");

const viewTabs = computed(() => [
  { id: "lesson", label: props.materialLabel, controls: "view-panel-material" },
  { id: "data", label: "Data", controls: "view-panel-material" },
  { id: "code", label: "Code" },
  { id: "results", label: "Result" },
]);
// On phones the data has its own view, though it lives in the material panel.
const phoneView = computed({
  get() {
    if (view.value !== "material") {
      return view.value;
    }

    return materialTab.value === "data" ? "data" : "lesson";
  },
  set(id) {
    if (id === "lesson" || id === "data") {
      view.value = "material";
      materialTab.value = id === "data" ? "data" : "main";
      return;
    }

    view.value = id;
  },
});
const materialTabs = computed(() => [
  { id: "main", label: props.materialLabel },
  { id: "data", label: "Data" },
  { id: "hints", label: "Hints" },
]);
const resultTabs = computed(() => [
  { id: "yours", label: "Your result" },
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

function submit() {
  showResults();
  emit("submit");
}

function reset() {
  resultTab.value = "yours";
  emit("reset");
}

function showHints() {
  view.value = "material";
  materialTab.value = "hints";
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
  grid-template-columns: minmax(320px, 440px) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
}

.view-tabs,
.keywords,
.hint-button {
  display: none;
}

.material,
.results {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.material {
  overflow: hidden;
  border-right: 1px solid var(--color-border);
}

.material > .tab-bar {
  padding: var(--space-2) 32px 0;
}

.material-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 28px 32px 40px;
}

.material-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
}

.practice-column {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
}

.practice {
  flex: none;
  min-width: 0;
}

.task {
  padding: 28px 40px 20px;
}

.task h2 {
  margin: 0;
  font-size: var(--font-lg);
  font-weight: 400;
  line-height: 1.4;
}

/* Boss prompts run to a paragraph, which is too much to read at headline size. */
.task h2.is-long {
  font-size: var(--font-md);
  line-height: 1.6;
}

.task-details {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-2);
  margin-top: var(--space-2);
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

.practice-actions {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  padding: var(--space-3) 40px;
}

.editor-help {
  position: relative;
}

.editor-help summary {
  display: grid;
  place-items: center;
  width: var(--target-size);
  height: var(--target-size);
  margin-left: -16px;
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
  left: -16px;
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
  flex: 1 0 auto;
  min-height: 220px;
}

.results > .tab-bar {
  padding: var(--space-2) 40px 0;
}

.result-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--space-4);
  padding: var(--space-4) 40px 32px;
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

  .material > .tab-bar {
    display: none;
  }

  .material {
    border-right: 0;
  }

  .material-body,
  .practice-column {
    overflow: visible;
  }

  .material-body,
  .task,
  .result-panel {
    padding-right: 20px;
    padding-left: 20px;
  }

  .results > .tab-bar {
    padding-right: 20px;
    padding-left: 20px;
  }

  .workspace:not([data-view="material"]) .material,
  .workspace:not([data-view="code"]) .practice,
  .workspace:not([data-view="results"]) .results {
    display: none;
  }

  .keywords {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    background: var(--color-code-bg);
    padding: var(--space-2) var(--space-3);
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
    border-bottom: 0;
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
</style>
