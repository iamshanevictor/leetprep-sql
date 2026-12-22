<template>
  <header class="app-navbar">
    <div class="navbar-inner">
      <RouterLink class="brand" to="/" aria-label="LeetPrep-SQL dashboard">
        <img src="/favicon.png" alt="" />
        <span>LeetPrep-SQL</span>
      </RouterLink>

      <nav class="nav-links" aria-label="Primary navigation">
        <RouterLink to="/">Dashboard</RouterLink>
        <RouterLink to="/roadmap">Roadmap</RouterLink>
        <RouterLink to="/problems">Problems</RouterLink>
      </nav>

      <div class="navbar-end">
        <span v-if="streak" class="streak">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 3c1 4 6 5 6 10a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 0-6 2-8.5Z" />
          </svg>
          {{ streak }} day streak
        </span>
        <ThemeToggle />
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";

import ThemeToggle from "./ThemeToggle.vue";
import {
  getProgressSummary,
  loadProgress,
  subscribeProgress,
} from "../../services/progressStorage";

const progress = ref(loadProgress());
const streak = computed(() => getProgressSummary([], progress.value).currentStreak);
let unsubscribeProgress = null;

onMounted(() => {
  unsubscribeProgress = subscribeProgress((nextProgress) => {
    progress.value = nextProgress;
  });
});

onUnmounted(() => {
  unsubscribeProgress?.();
});
</script>

<style scoped>
.app-navbar {
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
}

.navbar-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 24px;
  width: min(var(--page-width), calc(100% - 48px));
  margin: 0 auto;
  padding: var(--space-2) 0;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: var(--target-size);
  color: var(--color-text);
  font-size: var(--font-md);
  font-weight: 800;
  white-space: nowrap;
}

.brand img {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.nav-links {
  display: flex;
  gap: var(--space-1);
}

.nav-links a {
  display: flex;
  align-items: center;
  min-height: 40px;
  border-radius: var(--radius-sm);
  color: var(--color-text-muted);
  font-weight: 600;
  padding: 0 14px;
}

.nav-links a.router-link-active {
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-weight: 700;
}

.navbar-end {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-left: auto;
}

.streak {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  font-size: var(--font-sm);
  font-weight: 600;
  padding: 6px 12px;
}

.streak svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: var(--color-warning);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

@media (max-width: 680px) {
  .navbar-inner {
    gap: var(--space-2);
    width: calc(100% - 32px);
  }

  /* Phones get the navigation as a bottom tab bar, within thumb reach. */
  .nav-links {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 30;
    gap: 0;
    border-top: 1px solid var(--color-border);
    background: var(--color-surface);
    padding-bottom: env(safe-area-inset-bottom);
  }

  .nav-links a {
    flex: 1;
    justify-content: center;
    min-height: 56px;
    border-top: 3px solid transparent;
    border-radius: 0;
  }

  .nav-links a.router-link-active {
    border-top-color: var(--color-primary);
    background: transparent;
  }
}
</style>
