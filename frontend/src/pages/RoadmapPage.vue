<template>
  <section class="page roadmap-page">
    <LoadingState v-if="isLoading" message="Loading roadmap..." />
    <ErrorState v-else-if="errorMessage" title="Could not load roadmap" :message="errorMessage" />
    <EmptyState
      v-else-if="!modules.length"
      title="Roadmap modules have not been added yet."
      message="Add module metadata in the backend roadmap JSON to start building the path."
    />
    <template v-else>
      <header class="page-header">
        <h1 class="page-title">{{ modules.length }} patterns, in order</h1>
        <p class="page-subtitle">
          Each builds on the ones before it. Open any of them.
        </p>
      </header>

      <div>
        <table>
          <thead>
            <tr>
              <th scope="col" class="col-number">#</th>
              <th scope="col">module</th>
              <th scope="col" class="col-pattern">pattern</th>
              <th scope="col" class="col-marks">exercises</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in rows"
              :key="row.module.id"
              :class="{ 'is-recommended': row.module.id === recommendedModuleId }"
            >
              <td class="col-number">{{ String(row.module.order).padStart(2, "0") }}</td>
              <th scope="row">
                <RouterLink
                  :to="`/roadmap/${row.module.id}`"
                  @mouseenter="prefetchModule(row.module.id)"
                  @focus="prefetchModule(row.module.id)"
                >
                  {{ row.module.title }}
                </RouterLink>
                <span v-if="row.module.id === recommendedModuleId" class="suggested">
                  Suggested next
                </span>
              </th>
              <td class="col-pattern">
                {{ (row.module.concepts || []).slice(0, 4).join(", ") }}
              </td>
              <td class="col-marks">
                <ProgressMarks
                  :marks="row.marks"
                  :current="row.module.id === recommendedModuleId"
                  role="img"
                  :aria-label="`${row.solved} of ${row.marks.length} solved`"
                />
              </td>
            </tr>
          </tbody>
        </table>
        <p class="table-caption">
          {{ modules.length }} rows, {{ exerciseTotal }} exercises. Saved in this browser,
          no account required.
        </p>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";

import { fetchRoadmap, prefetchModule } from "../api/roadmap";
import EmptyState from "../components/ui/EmptyState.vue";
import ErrorState from "../components/ui/ErrorState.vue";
import LoadingState from "../components/ui/LoadingState.vue";
import ProgressMarks from "../components/ui/ProgressMarks.vue";
import {
  getRecommendedModule,
  loadProgress,
  subscribeProgress,
} from "../services/progressStorage";
import { countSolved, moduleMarks } from "../utils/progressMarks";

const roadmap = ref(null);
const isLoading = ref(true);
const errorMessage = ref("");
const progress = ref(loadProgress());
let unsubscribeProgress = null;

const modules = computed(() => roadmap.value?.modules || []);
const recommendedModuleId = computed(
  () => getRecommendedModule(modules.value, progress.value)?.id,
);

const rows = computed(() =>
  modules.value.map((module) => {
    const marks = moduleMarks(module, progress.value);

    return { module, marks, solved: countSolved(marks) };
  }),
);
const exerciseTotal = computed(() =>
  rows.value.reduce((total, row) => total + row.marks.length, 0),
);

onMounted(async () => {
  unsubscribeProgress = subscribeProgress((nextProgress) => {
    progress.value = nextProgress;
  });

  try {
    roadmap.value = await fetchRoadmap();
    modules.value.forEach((module) => prefetchModule(module.id));
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    isLoading.value = false;
  }
});

onUnmounted(() => {
  unsubscribeProgress?.();
});
</script>

<style scoped>
table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

th {
  text-align: left;
  font-weight: 400;
}

thead th {
  border-bottom: 1px solid var(--color-text);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--font-sm);
  padding: 0 16px 10px 0;
}

tbody th,
tbody td {
  border-bottom: 1px solid var(--color-border);
  padding: 10px 16px 10px 0;
  vertical-align: middle;
}

th:last-child,
td:last-child {
  padding-right: 0;
}

.col-number {
  width: 56px;
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--font-sm);
}

tbody th a {
  display: flex;
  align-items: center;
  min-height: var(--target-size);
}

tbody th a:hover {
  color: var(--color-primary);
}

.is-recommended .col-number,
.is-recommended th a,
.suggested {
  color: var(--color-primary);
}

.suggested {
  display: block;
  font-size: var(--font-sm);
}

td.col-pattern {
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--font-sm);
}

.col-marks {
  width: 110px;
}

.table-caption {
  margin: var(--space-4) 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

@media (max-width: 680px) {
  .col-pattern {
    display: none;
  }

  .col-number {
    width: 36px;
  }

  .col-marks {
    --mark-width: 10px;
    width: 76px;
  }
}
</style>
