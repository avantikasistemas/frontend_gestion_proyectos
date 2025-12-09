<template>
  <div :class="['app-root', darkMode ? 'app-root--dark' : '']">
    <router-view />
  </div>
</template>

<script setup>
import { ref, provide } from 'vue'

const darkMode = ref(false)

// Permitimos que Sidebar y otras vistas cambien el modo
const toggleDarkMode = () => {
  darkMode.value = !darkMode.value
}

provide('toggleDarkMode', toggleDarkMode)
provide('darkMode', darkMode)
</script>

<style>
.app-root {
  min-height: 100vh;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI',
    sans-serif;
  background-color: #f4f6f8;
  color: #2c425c;
}

.app-root--dark {
  background-color: #111827;
  color: #f9fafb;
}
</style>
