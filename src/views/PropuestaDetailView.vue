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
        <PropuestaDetailPanel 
          :propuesta="propuesta" 
          @propuesta-actualizada="handlePropuestaActualizada"
        />
      </section>

      <section v-else class="detalle detalle--empty">
        <p>No se encontró la propuesta.</p>
      </section>
    </main>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from '../components/layout/Sidebar.vue'
import PropuestaDetailPanel from '../components/propuestas/PropuestaDetailPanel.vue'
import api from '../services/api'

const route = useRoute()
const propuesta = ref(null)
const loading = ref(true)
const propuestaId = Number(route.params.id)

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
  max-width: 900px;
}

.detalle--empty {
  font-size: 14px;
  color: #4b5563;
}
</style>
