<template>
  <div class="kpi-card">
    <div class="kpi-card__label">{{ label }}</div>
    <div class="kpi-card__value">{{ value }}</div>
    <div v-if="subtitle" class="kpi-card__subtitle">{{ subtitle }}</div>
  </div>
</template>

<script setup>
const props = defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  subtitle: { type: String, default: '' }
})
</script>

<style scoped>
.kpi-card {
  background-color: #fcfcfc;
  border-radius: 12px;
  padding: 12px 14px;
  border: 1px solid #a7adb1;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}

.kpi-card__label {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 4px;
}

.kpi-card__value {
  font-size: 22px;
  font-weight: 700;
  color: #2c425c;
}

.kpi-card__subtitle {
  font-size: 11px;
  color: #6b7280;
  margin-top: 4px;
}
</style>
