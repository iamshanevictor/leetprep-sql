<template>
  <span class="badge">{{ difficulty || "Not set" }}</span>
</template>

<script setup>
defineProps({
  difficulty: {
    type: String,
    default: "",
  },
});
</script>
