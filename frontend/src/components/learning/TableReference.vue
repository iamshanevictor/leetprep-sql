<template>
  <p v-if="!tables.length" class="muted">Schema details are not available.</p>
  <section v-for="table in tables" :key="table.name" class="table-reference">
    <h2>{{ table.name }}</h2>
    <p>{{ table.signature }}</p>
    <ResultTable
      :columns="table.columns"
      :rows="table.rows"
      empty-message="Sample rows are not available."
    />
  </section>
</template>

<script setup>
import { computed } from "vue";

import ResultTable from "./ResultTable.vue";

const props = defineProps({
  schema: {
    type: Array,
    default: () => [],
  },
  seedData: {
    type: Object,
    default: () => ({}),
  },
  maxRows: {
    type: Number,
    default: 6,
  },
});

const tables = computed(() =>
  props.schema.map((table) => {
    const name = table.table_name || table.name;
    const columns = Object.entries(table.columns || {});
    const rows = (props.seedData[name] || []).slice(0, props.maxRows);

    return {
      name,
      signature: columns.map(([column, type]) => `${column} ${type}`).join(", "),
      // Without rows there is nothing to head, so the table shows its message.
      columns: rows.length ? columns.map(([column]) => column) : [],
      rows,
    };
  }),
);
</script>

<style scoped>
.table-reference {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
}

h2,
p {
  margin: 0;
}

h2 {
  font-family: var(--font-mono);
  font-size: var(--font-base);
  font-weight: 500;
}

.table-reference > p {
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--font-xs);
}
</style>
