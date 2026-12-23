<template>
  <!-- Two lessons and a boss challenge: the same marks that show progress. -->
  <svg class="logo-mark" viewBox="0 0 22 20" aria-hidden="true">
    <rect x="0" y="0" width="6" height="20" rx="1" />
    <rect x="8" y="0" width="6" height="20" rx="1" />
    <rect class="boss" x="16" y="0" width="6" height="20" rx="3" />
  </svg>
</template>

<style scoped>
.logo-mark {
  flex: none;
  width: 20px;
  height: 18px;
  fill: var(--color-text);
}

.boss {
  fill: var(--color-primary);
}
</style>
