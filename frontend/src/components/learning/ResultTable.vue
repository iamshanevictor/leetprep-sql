<template>
  <div class="table-scroll result-table">
    <table v-if="normalizedColumns.length">
      <thead>
        <tr>
          <th v-for="column in normalizedColumns" :key="column">{{ column }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, rowIndex) in normalizedRows" :key="rowIndex">
          <td v-for="(column, columnIndex) in normalizedColumns" :key="column">
            {{ readCell(row, column, columnIndex) }}
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="empty-result">{{ emptyMessage }}</p>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  result: {
    type: Object,
    default: null,
  },
  columns: {
    type: Array,
    default: () => [],
  },
  rows: {
    type: Array,
    default: () => [],
  },
  emptyMessage: {
    type: String,
    default: "No rows yet.",
  },
});

const normalizedColumns = computed(() => props.result?.columns || props.columns);
const normalizedRows = computed(() => props.result?.rows || props.rows);

function readCell(row, column, columnIndex) {
  if (Array.isArray(row)) {
    return row[columnIndex] ?? "";
  }

  return row?.[column] ?? "";
}
</script>

<style scoped>
.result-table {
  max-height: 320px;
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-family: var(--font-mono);
  font-size: var(--font-sm);
}

th,
td {
  border-bottom: 1px solid var(--color-border);
  padding: 4px 16px 4px 0;
  text-align: left;
  white-space: nowrap;
}

th {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom-color: var(--color-text);
  background: var(--table-head-bg, var(--color-bg));
  color: var(--color-text-muted);
  font-weight: 500;
}

@media (max-width: 680px) {
  table {
    font-size: var(--font-xs);
  }

  th,
  td {
    padding-right: 10px;
  }
}

.empty-result {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}
</style>
