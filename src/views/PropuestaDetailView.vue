<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">
      <header class="layout__header">
        <h2>Detalle de Propuesta</h2>
      </header>

      <section v-if="loading" class="detalle">
        <p>Cargando...</p>
      </section>

      <section v-else-if="propuesta" class="detalle">
        <div class="detalle__grid">
          <PropuestaDetailPanel 
            :propuesta="propuesta" 
            @propuesta-actualizada="handlePropuestaActualizada"
          />
          
          <!-- Panel de seguimiento del proyecto (solo si tiene proyecto y es colaborador) -->
          <ProyectoSeguimientoPanel 
            v-if="propuesta.id_proyecto && esColaborador"
            :id-proyecto="propuesta.id_proyecto"
          />
        </div>
      </section>

      <section v-else class="detalle detalle--empty">
        <p>No se encontró la propuesta.</p>
      </section>
    </main>
  </div>
</template>

<script setup>
import { onMounted, ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from '../components/layout/Sidebar.vue'
import PropuestaDetailPanel from '../components/propuestas/PropuestaDetailPanel.vue'
import ProyectoSeguimientoPanel from '../components/propuestas/ProyectoSeguimientoPanel.vue'
import api from '../services/api'

const route = useRoute()
const propuesta = ref(null)
const loading = ref(true)
const propuestaId = Number(route.params.id)

// Obtener usuario del localStorage
const user = computed(() => {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : null
})

const esColaborador = computed(() => {
  return user.value?.perfil?.codigo_perfil === 'COLABORADOR'
})

const fetchPropuestaDetalle = async () => {
  loading.value = true
  try {
    const response = await api.post('propuestas/detalle', {
      id: propuestaId
    })

    if (response.status === 200 && response.data.code === 200) {
      propuesta.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar propuesta:', error)
  } finally {
    loading.value = false
  }
}

const handlePropuestaActualizada = () => {
  // Recargar la propuesta reactivamente
  fetchPropuestaDetalle()
}

onMounted(() => {
  fetchPropuestaDetalle()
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
  margin-bottom: 14px;
}

.layout__header h2 {
  font-size: 20px;
  font-weight: 700;
  color: #2c425c;
}

.detalle {
  width: 100%;
}

.detalle__grid {
  display: grid;
  grid-template-columns: 1fr 700px;
  gap: 20px;
  align-items: start;
}

.detalle--empty {
  font-size: 14px;
  color: #4b5563;
}
</style>
