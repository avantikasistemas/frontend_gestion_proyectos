<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">
      <header class="layout__header">
        <h2>Indicadores</h2>
      </header>

      <section class="indicadores">
        <div class="indicadores__filters">
          <label class="label">
            Año
            <input
              v-model.number="anio"
              type="number"
              class="input"
            />
          </label>
          <label class="label">
            Mes
            <input
              v-model.number="mes"
              type="number"
              min="1"
              max="12"
              class="input"
            />
          </label>
          <button class="btn btn--primary" @click="reload">
            Consultar
          </button>
        </div>

        <div v-if="store.datos" class="indicadores__grid">
          <KpiCard
            label="Porcentaje de aprobación"
            :value="store.datos.porcentajeAprobacion.toFixed(1) + ' %'"
          />
          <KpiCard
            label="Tiempo medio de ciclo"
            :value="store.datos.tiempoMedioCicloDias.toFixed(1) + ' días'"
          />

          <div class="indicadores__macro">
            <h3>Conteo por Macroproceso</h3>
            <ul>
              <li v-for="(valor, nombre) in store.datos.conteoPorMacroproceso" :key="nombre">
                {{ nombre }}: {{ valor }}
              </li>
            </ul>
          </div>
        </div>

        <p v-if="store.error" class="indicadores__error">
          {{ store.error }}
        </p>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Sidebar from '../components/layout/Sidebar.vue'
import KpiCard from '../components/common/KpiCard.vue'
import { useIndicadoresStore } from '../stores/indicadores'

const store = useIndicadoresStore()
const now = new Date()
const anio = ref(now.getFullYear())
const mes = ref(now.getMonth() + 1)

const reload = () => {
  store.fetchMensuales(anio.value, mes.value)
}
</script>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
}

.layout__main {
  flex: 1;
  padding: 16px 20px;
}

.layout__header {
  margin-bottom: 14px;
}

.layout__header h2 {
  font-size: 20px;
  font-weight: 700;
  color: #2c425c;
}

.indicadores {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.indicadores__filters {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.label {
  font-size: 12px;
  color: #4b5563;
  display: flex;
  align-items: center;
  gap: 4px;
}

.input {
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  padding: 4px 6px;
  font-size: 13px;
  width: 80px;
}

.btn {
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 13px;
  cursor: pointer;
  border: none;
}

.btn--primary {
  background-color: #7ac789;
  color: white;
}

.indicadores__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

.indicadores__macro {
  grid-column: 1 / -1;
  background-color: #fcfcfc;
  border-radius: 12px;
  padding: 12px;
  border: 1px solid #a7adb1;
  font-size: 13px;
}

.indicadores__macro h3 {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 4px;
}

.indicadores__macro ul {
  padding-left: 16px;
}

.indicadores__error {
  font-size: 12px;
  color: #b91c1c;
}
</style>
