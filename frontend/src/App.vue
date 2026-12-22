<template>
  <div class="app-shell" :class="{ 'has-tab-bar': !isWorkspaceRoute }">
    <!-- The workspaces bring their own header, so the editor gets the height. -->
    <AppNavbar v-if="!isWorkspaceRoute" />
    <main :class="isWorkspaceRoute ? 'workspace-container' : 'page-container'">
      <RouterView />
    </main>
    <footer v-if="!isWorkspaceRoute" class="app-footer">
      <a
        href="https://svictor.vercel.app"
        target="_blank"
        rel="noopener noreferrer"
      >
        LeetPrep-SQL by Shane Victor
      </a>
      <span>Local progress. No account required.</span>
    </footer>
    <SpeedInsights />
  </div>
</template>

<script setup>
import { SpeedInsights } from "@vercel/speed-insights/vue";
import { computed } from "vue";
import { useRoute } from "vue-router";

import AppNavbar from "./components/layout/AppNavbar.vue";

const route = useRoute();
const workspaceRoutes = ["roadmap-lesson", "roadmap-boss"];

const isWorkspaceRoute = computed(() => workspaceRoutes.includes(route.name));
</script>
