<template>
  <div class="workspace" :data-view="view">
    <TabBar
      v-model="view"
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
          <div>
            <h2>{{ taskLabel }}</h2>
            <p>{{ prompt }}</p>
            <div v-if="requiredColumns.length" class="required-columns">
              <span id="required-columns-label">Columns to return, in order</span>
              <ol aria-labelledby="required-columns-label">
                <li v-for="column in requiredColumns" :key="column">
                  <code>{{ column }}</code>
                </li>
              </ol>
            </div>
          </div>
          <span v-if="orderMatters !== null" class="badge">
            {{ orderMatters ? "Row order matters" : "Any row order" }}
          </span>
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
        <span class="editor-note">
          DuckDB. Only SELECT and WITH queries are allowed. Tab accepts a suggestion.
        </span>
        <div class="buttons">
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
            {{ isRunning ? "Running..." : "Run query" }}
            <kbd aria-hidden="true">{{ isMac ? "⌘ Enter" : "Ctrl Enter" }}</kbd>
          </button>
          <button
            class="button button-primary submit-button"
            type="button"
            :disabled="busy"
            @click="submit"
          >
            {{ isSubmitting ? "Submitting..." : "Submit answer" }}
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
          </FeedbackPanel>
          <ResultTable v-if="userResult" :result="userResult" />
          <div v-else-if="!hasFeedback" class="no-results">
            <strong>No results yet</strong>
            <span>Run your query to see its output here.</span>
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
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";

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
});

const emit = defineEmits(["update:query", "run", "submit", "reset"]);

const keywords = ["SELECT", "FROM", "WHERE", "JOIN", "GROUP BY"];
const isMac = /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgent || "");
const editor = ref(null);
// Phones show one of these at a time; wider screens show them all.
const view = ref("material");
const materialTab = ref("main");
const resultTab = ref("yours");

const viewTabs = computed(() => [
  { id: "material", label: props.materialLabel },
  { id: "code", label: "Code" },
  { id: "results", label: "Results" },
]);
const materialTabs = computed(() => [
  { id: "main", label: props.materialLabel },
  { id: "data", label: "Schema & data" },
  { id: "hints", label: "Hints" },
]);
const resultTabs = [
  { id: "yours", label: "Your result" },
  { id: "expected", label: "Expected output" },
];

// Grading compares column names and their order, so the task states both.
const requiredColumns = computed(() => props.sampleResult?.columns || []);
const busy = computed(() => props.isRunning || props.isSubmitting);
const hasFeedback = computed(
  () => props.feedback.status !== "neutral" || Boolean(props.feedback.message),
);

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

function showResults() {
  view.value = "results";
  resultTab.value = "yours";
}
</script>

<style scoped>
.workspace {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(320px, 36%) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: var(--space-3);
  min-height: 0;
  padding: var(--space-3);
}

.view-tabs,
.keywords {
  display: none;
}

.material,
.practice,
.results,
.practice-actions {
  min-width: 0;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
}

.material,
.results {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--radius-md);
}

.material-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px;
}

.material-panel {
  display: grid;
  gap: var(--space-4);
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
  overflow: hidden;
  border-bottom: 0;
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}

.task {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  border-bottom: 1px solid var(--color-border);
  padding: 14px var(--space-4);
}

.task h2 {
  margin: 0;
  color: var(--color-primary);
  font-size: var(--font-xs);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.task p {
  margin: 2px 0 0;
  font-size: 15px;
}

.required-columns {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

.required-columns ol {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.required-columns code {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  color: var(--color-text);
  padding: 2px 6px;
}

.task .badge {
  flex: none;
}

.practice-actions {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
  padding: 10px var(--space-4);
}

.editor-note {
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-left: auto;
}

kbd {
  color: var(--color-text-muted);
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
}

.results {
  flex: 1 0 auto;
  min-height: 220px;
  margin-top: var(--space-3);
}

.result-panel {
  display: grid;
  align-content: start;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-4);
}

.no-results {
  display: grid;
  justify-items: center;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-sm);
  color: var(--color-text-muted);
  padding: 32px var(--space-4);
  text-align: center;
}

.no-results strong {
  color: var(--color-text);
}

@media (max-width: 900px) {
  .workspace {
    display: flex;
    flex-direction: column;
    gap: 0;
    /* Keeps the fixed action bar from covering the end of the page. */
    padding: 0 0 80px;
  }

  .view-tabs {
    display: flex;
    background: var(--color-surface);
  }

  .view-tabs :deep(button) {
    flex: 1;
  }

  .material,
  .practice,
  .results {
    margin: var(--space-3) var(--space-3) 0;
  }

  .material-body,
  .practice-column {
    overflow: visible;
  }

  .practice {
    border-bottom: 1px solid var(--color-border);
    border-radius: var(--radius-md);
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
    border-top: 1px solid var(--color-border);
    padding: var(--space-2);
  }

  .keywords button {
    min-height: var(--target-size);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    color: var(--color-text);
    font-family: var(--font-mono);
    padding: 0 var(--space-3);
  }

  .practice-actions {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    border-width: 1px 0 0;
    border-radius: 0;
    padding: var(--space-3) var(--space-4)
      calc(var(--space-3) + env(safe-area-inset-bottom));
  }

  .editor-note,
  kbd {
    display: none;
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
    flex: 2;
  }
}
</style>
