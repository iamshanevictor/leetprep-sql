<template>
  <!-- Every screen fits the window and brings its own header. -->
  <main class="workspace-container">
    <RouterView />
  </main>
  <SpeedInsights />
</template>

<script setup>
import { SpeedInsights } from "@vercel/speed-insights/vue";
</script>
