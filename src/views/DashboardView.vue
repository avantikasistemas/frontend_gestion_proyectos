<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">
      <header class="layout__header">
        <div class="layout__titles">
          <h2>Avántika Proyectos</h2>
          <p>Un PMO ligero para toda la compañía</p>
        </div>

        <div class="layout__perfil">
          <span class="layout__perfil-label">Bienvenido, {{ user?.nombre }}</span>
          <span class="chip chip--active">
            {{ nombrePerfil }}
          </span>
        </div>
      </header>

      <section class="dashboard">
        <div class="dashboard__hero">
          <div class="dashboard__hero-text">
            <h3>
              {{ esColaborador
                ? 'Propón mejoras para tu macroproceso'
                : 'Revisa y prioriza las iniciativas de toda la compañía' }}
            </h3>
            <p>
              Centraliza ideas, haz seguimiento al estado y comparte el impacto
              esperado de cada iniciativa.
            </p>
            <RouterLink to="/propuestas" class="btn btn--primary">
              Ir a Iniciativas
            </RouterLink>
          </div>
          <div class="dashboard__hero-panel">
            <KpiCard
              label="Iniciativas totales"
              :value="totalPropuestas"
            />
            <div class="dashboard__clasif" v-if="porClasificacion.length">
              <div
                v-for="c in porClasificacion"
                :key="c.id"
                class="clasif-kpi"
                :style="clasifStyle(c.id)"
              >
                <span class="clasif-kpi__value">{{ c.cantidad }}</span>
                <span class="clasif-kpi__label">{{ c.nombre }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="dashboard__secondary">
          <div class="dashboard__card">
            <h4>Flujo básico</h4>
            <ol>
              <li>Colaborador registra una nueva propuesta.</li>
              <li>Se asigna al Director de Innovación.</li>
              <li>El Director revisa, comenta y cambia el estado.</li>
              <li>Si se aprueba, se convierte en proyecto.</li>
            </ol>
          </div>
          <div class="dashboard__card">
            <h4>Buenas prácticas</h4>
            <ul>
              <li>Describe bien el número de personas que impacta.</li>
              <li>Marca el/los macroprocesos afectados.</li>
              <li>Evita duplicar iniciativas similares.</li>
              <li>Actualiza el resumen si la idea evoluciona.</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import Sidebar from '../components/layout/Sidebar.vue'
import KpiCard from '../components/common/KpiCard.vue'
import api from '../services/api'

// Estadísticas de propuestas
const estadisticas = ref({ total: 0, por_clasificacion: [] })
const loadingEstadisticas = ref(false)

// Leer usuario directamente de localStorage
const user = computed(() => {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : null
})

const esDirector = computed(() => {
  return user.value?.perfil?.codigo_perfil === 'DIRECTOR_INNOVACION'
})

const esColaborador = computed(() => {
  return user.value?.perfil?.codigo_perfil === 'COLABORADOR'
})

const nombrePerfil = computed(() => {
  return user.value?.perfil?.nombre_perfil || 'Sin Perfil'
})

// Total e iniciativas por clasificación
const totalPropuestas = computed(() => estadisticas.value.total)
const porClasificacion = computed(() => estadisticas.value.por_clasificacion || [])

const CLASIF_COLORS = {
  1: { bg: '#eff6ff', text: '#2563eb', border: '#bfdbfe' },
  2: { bg: '#f0fdf4', text: '#16a34a', border: '#bbf7d0' },
  3: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  4: { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa' },
  5: { bg: '#fef2f2', text: '#b91c1c', border: '#fecaca' },
}

const clasifStyle = (id) => {
  const c = CLASIF_COLORS[id] || { bg: '#f9fafb', text: '#374151', border: '#e5e7eb' }
  return { backgroundColor: c.bg, color: c.text, borderColor: c.border }
}

const fetchEstadisticas = async () => {
  loadingEstadisticas.value = true
  try {
    // El token se envía automáticamente gracias al interceptor
    const response = await api.post('propuestas/estadisticas', {})

    if (response.status === 200 && response.data.code === 200) {
      estadisticas.value = response.data.data
    } else {
      estadisticas.value = { total: 0 }
    }
  } catch (error) {
    console.error('Error al cargar estadísticas:', error)
  } finally {
    loadingEstadisticas.value = false
  }
}

onMounted(() => {
  fetchEstadisticas()
})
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
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.layout__titles h2 {
  font-size: 22px;
  font-weight: 800;
  color: #2c425c;
}

.layout__titles p {
  font-size: 13px;
  color: #6b7280;
}

.layout__perfil {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background-color: #f3f4f6;
  padding: 6px 8px;
  border-radius: 999px;
}

.layout__perfil-label {
  font-size: 11px;
  color: #6b7280;
}

.chip {
  border-radius: 999px;
  padding: 4px 10px;
  border: none;
  font-size: 11px;
  cursor: pointer;
  background-color: transparent;
  color: #4b5563;
}

.chip--active {
  background-color: #7ac789;
  color: #ffffff;
}

.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dashboard__hero {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1.3fr);
  gap: 16px;
  align-items: stretch;
}

.dashboard__hero-text {
  background: linear-gradient(135deg, #7ac78933, #ffffff);
  border-radius: 16px;
  padding: 18px 20px;
  border: 1px solid #e5e7eb;
}

.dashboard__hero-text h3 {
  font-size: 18px;
  font-weight: 700;
  color: #2c425c;
  margin-bottom: 6px;
}

.dashboard__hero-text p {
  font-size: 13px;
  color: #4b5563;
  margin-bottom: 10px;
}

.dashboard__hero-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dashboard__secondary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.dashboard__card {
  background-color: #fcfcfc;
  border-radius: 14px;
  padding: 14px;
  border: 1px solid #e5e7eb;
  font-size: 13px;
  color: #4b5563;
}

.dashboard__card h4 {
  font-size: 14px;
  font-weight: 600;
  color: #2c425c;
  margin-bottom: 6px;
}

.dashboard__card ol,
.dashboard__card ul {
  padding-left: 18px;
}

.btn {
  border-radius: 999px;
  padding: 7px 14px;
  font-size: 13px;
  cursor: pointer;
  border: none;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn--primary {
  background-color: #7ac789;
  color: white;
}

.dashboard__clasif {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}

.clasif-kpi {
  border-radius: 14px;
  padding: 14px 16px;
  border: 1px solid;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.clasif-kpi__value {
  font-size: 28px;
  font-weight: 800;
  line-height: 1;
}

.clasif-kpi__label {
  font-size: 11px;
  font-weight: 500;
  opacity: 0.85;
  line-height: 1.3;
}
</style>
