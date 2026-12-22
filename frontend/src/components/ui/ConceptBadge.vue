<template>
  <span class="badge">{{ concept }}</span>
</template>

<script setup>
defineProps({
  concept: {
    type: String,
    required: true,
  },
});
</script>
