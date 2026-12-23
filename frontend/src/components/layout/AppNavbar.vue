<template>
  <header>
    <div class="navbar-inner">
      <RouterLink class="brand" to="/" aria-label="LeetPrep-SQL dashboard">
        <LogoMark />
        <span>LeetPrep-SQL</span>
      </RouterLink>

      <nav class="nav-links" aria-label="Primary navigation">
        <RouterLink to="/">Practice</RouterLink>
        <RouterLink to="/roadmap">Roadmap</RouterLink>
      </nav>

      <div class="navbar-end">
        <span v-if="streak" class="streak">{{ streak }} day streak</span>
        <ThemeToggle />
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";

import LogoMark from "./LogoMark.vue";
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
.navbar-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 40px;
  width: min(var(--page-width), calc(100% - 48px));
  margin: 0 auto;
  padding: var(--space-4) 0 0;
}

.brand,
.nav-links a {
  display: inline-flex;
  align-items: center;
  min-height: var(--target-size);
}

.brand {
  gap: 10px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.nav-links {
  display: flex;
  gap: 32px;
}

.nav-links a {
  color: var(--color-text-muted);
}

.nav-links a:hover {
  color: var(--color-primary);
}

.nav-links a.router-link-active {
  color: var(--color-text);
  font-weight: 500;
}

.navbar-end {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-left: auto;
}

.streak {
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

@media (max-width: 680px) {
  .navbar-inner {
    gap: 0 24px;
    width: calc(100% - 32px);
    padding-top: var(--space-2);
  }

  .nav-links {
    gap: 24px;
  }

  /* The links take their own row, so the header never crowds. */
  .nav-links {
    order: 3;
    width: 100%;
  }
}
</style>
