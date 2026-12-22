<template>
  <button
    class="theme-toggle"
    type="button"
    :aria-label="`Switch to ${nextTheme} mode`"
    :title="`Switch to ${nextTheme} mode`"
    @click="toggleTheme"
  >
    <svg v-if="theme === 'dark'" aria-hidden="true" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
    <svg v-else aria-hidden="true" viewBox="0 0 24 24">
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 7 7 0 1 0 20.5 14.5Z" />
    </svg>
  </button>
</template>

<script setup>
import { computed, ref } from "vue";

import { getStoredTheme, saveTheme } from "../../services/themeStorage";

const theme = ref(getStoredTheme());
const nextTheme = computed(() => (theme.value === "dark" ? "light" : "dark"));

function toggleTheme() {
  theme.value = nextTheme.value;
  saveTheme(theme.value);
}
</script>

<style scoped>
.theme-toggle {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: var(--target-size);
  height: var(--target-size);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  cursor: pointer;
  padding: 0;
}

.theme-toggle:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}
</style>
