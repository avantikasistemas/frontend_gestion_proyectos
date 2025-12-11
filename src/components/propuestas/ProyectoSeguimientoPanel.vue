<template>
  <div class="seguimiento">
    <!-- <div class="seguimiento__header">
      <h3 class="seguimiento__title">Seguimiento del Proyecto</h3>
      <div v-if="!loading && proyecto" class="seguimiento__progreso">
        <span class="seguimiento__progreso-label">Progreso</span>
        <div class="seguimiento__progreso-bar">
          <div 
            class="seguimiento__progreso-fill" 
            :style="{ width: `${proyecto.progreso}%` }"
          />
        </div>
        <span class="seguimiento__progreso-value">{{ proyecto.progreso }}%</span>
      </div>
    </div> -->

    <div v-if="loading" class="seguimiento__loading">
      Cargando información del proyecto...
    </div>

    <div v-else-if="proyecto" class="seguimiento__content">
      <!-- Estado del proyecto -->
      <!-- <div class="seguimiento__estado">
        <label class="seguimiento__label">Estado actual</label>
        <div class="seguimiento__estado-badge">
          {{ proyecto.nombre_estado }}
        </div>
      </div> -->

      <!-- Criterios de aceptación -->
      <!-- <div class="seguimiento__section">
        <h4 class="seguimiento__section-title">Criterios de aceptación</h4>
        <div v-if="criterios.length > 0" class="seguimiento__criterios">
          <div
            v-for="criterio in criterios"
            :key="criterio.id"
            class="seguimiento__criterio"
          >
            <div class="seguimiento__criterio-left">
              <input 
                type="checkbox" 
                :checked="criterio.completado" 
                disabled
                class="seguimiento__checkbox"
              />
              <span :class="['seguimiento__criterio-texto', { 'seguimiento__criterio-texto--completado': criterio.completado }]">
                {{ criterio.descripcion }}
              </span>
            </div>
            <span class="seguimiento__criterio-fecha">
              {{ formatearFecha(criterio.created_at) }}
            </span>
          </div>
        </div>
        <p v-else class="seguimiento__empty">
          No hay criterios definidos
        </p>
      </div> -->

      <!-- Tareas del proyecto -->
      <!-- <div class="seguimiento__section">
        <h4 class="seguimiento__section-title">Tareas del proyecto</h4>
        <div v-if="tareas.length > 0" class="seguimiento__tareas">
          <div
            v-for="tarea in tareas"
            :key="tarea.id"
            class="seguimiento__tarea"
          >
            <div class="seguimiento__tarea-header">
              <span class="seguimiento__tarea-titulo">{{ tarea.titulo }}</span>
              <span 
                :class="[
                  'seguimiento__tarea-estado',
                  `seguimiento__tarea-estado--${tarea.nombre_estado.toLowerCase().replace(' ', '-')}`
                ]"
              >
                {{ tarea.nombre_estado }}
              </span>
            </div>
            <span class="seguimiento__tarea-responsable">
              Responsable: {{ tarea.responsable }}
            </span>
            <div class="seguimiento__tarea-fechas">
              <span class="seguimiento__tarea-fecha">Fecha Creación: {{ formatearFecha(tarea.created_at) }}</span>
              <span v-if="tarea.fecha_vencimiento" class="seguimiento__tarea-fecha">Fecha Vencimiento: {{ formatearFecha(tarea.fecha_vencimiento) }}</span>
            </div>
          </div>
        </div>
        <p v-else class="seguimiento__empty">
          No hay tareas definidas
        </p>
      </div> -->
    </div>

    <div v-else class="seguimiento__error">
      No se pudo cargar la información del proyecto
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../../services/api'

const props = defineProps({
  idProyecto: {
    type: Number,
    required: true
  }
})

const loading = ref(true)
const proyecto = ref(null)
const criterios = ref([])
const tareas = ref([])

const fetchProyecto = async () => {
  try {
    const response = await api.post('proyectos/detalle', {
      id: props.idProyecto
    })
    if (response.status === 200 && response.data.code === 200) {
      proyecto.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar proyecto:', error)
  }
}

const fetchCriterios = async () => {
  try {
    const response = await api.post('criterios/listar', {
      id_proyecto: props.idProyecto
    })
    if (response.status === 200 && response.data.code === 200) {
      criterios.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar criterios:', error)
  }
}

const fetchTareas = async () => {
  try {
    const response = await api.post('tareas/listar', {
      id_proyecto: props.idProyecto
    })
    if (response.status === 200 && response.data.code === 200) {
      tareas.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar tareas:', error)
  }
}

// Función para formatear fechas en formato corto DD/MM/YYYY
const formatearFecha = (fecha) => {
  if (!fecha) return ''
  const date = new Date(fecha)
  const dia = date.getDate().toString().padStart(2, '0')
  const mes = (date.getMonth() + 1).toString().padStart(2, '0')
  const anio = date.getFullYear()
  return `${dia}/${mes}/${anio}`
}

onMounted(async () => {
  loading.value = true
  await Promise.all([
    fetchProyecto(),
    fetchCriterios(),
    fetchTareas()
  ])
  loading.value = false
})
</script>

<style scoped>
.seguimiento {
  background-color: #ffffff;
  border-radius: 12px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  position: sticky;
  top: 20px;
  max-height: calc(100vh - 40px);
  overflow-y: auto;
}

.seguimiento__header {
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}

.seguimiento__title {
  font-size: 16px;
  font-weight: 700;
  color: #2c425c;
  margin-bottom: 12px;
}

.seguimiento__progreso {
  display: flex;
  align-items: center;
  gap: 8px;
}

.seguimiento__progreso-label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
  min-width: 60px;
}

.seguimiento__progreso-bar {
  flex: 1;
  height: 8px;
  background-color: #e5e7eb;
  border-radius: 999px;
  overflow: hidden;
}

.seguimiento__progreso-fill {
  height: 100%;
  background-color: #7ac789;
  border-radius: 999px;
  transition: width 0.3s ease;
}

.seguimiento__progreso-value {
  font-size: 14px;
  font-weight: 600;
  color: #2c425c;
  min-width: 45px;
  text-align: right;
}

.seguimiento__loading,
.seguimiento__error {
  padding: 20px;
  text-align: center;
  font-size: 13px;
  color: #6b7280;
}

.seguimiento__content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.seguimiento__estado {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.seguimiento__label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
}

.seguimiento__estado-badge {
  display: inline-flex;
  padding: 6px 12px;
  background-color: #dbeafe;
  border: 1px solid #3b82f6;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #1e40af;
  width: fit-content;
}

.seguimiento__section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.seguimiento__section-title {
  font-size: 13px;
  font-weight: 600;
  color: #2c425c;
  margin-bottom: 4px;
}

.seguimiento__criterios {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.seguimiento__criterio {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 8px;
  padding: 8px;
  background-color: #f9fafb;
  border-radius: 6px;
}

.seguimiento__criterio-left {
  display: flex;
  align-items: start;
  gap: 8px;
  flex: 1;
}

.seguimiento__checkbox {
  margin-top: 2px;
  cursor: not-allowed;
}

.seguimiento__criterio-texto {
  font-size: 12px;
  color: #4b5563;
  line-height: 1.4;
}

.seguimiento__criterio-texto--completado {
  text-decoration: line-through;
  color: #9ca3af;
}

.seguimiento__criterio-fecha {
  font-size: 11px;
  color: #6b7280;
  white-space: nowrap;
  margin-top: 2px;
}

.seguimiento__tareas {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.seguimiento__tarea {
  padding: 10px;
  background-color: #f9fafb;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.seguimiento__tarea-header {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 8px;
}

.seguimiento__tarea-titulo {
  font-size: 12px;
  font-weight: 600;
  color: #2c425c;
  flex: 1;
}

.seguimiento__tarea-estado {
  font-size: 10px;
  padding: 3px 8px;
  border-radius: 999px;
  font-weight: 600;
  white-space: nowrap;
}

.seguimiento__tarea-estado--pendiente {
  background-color: #fef3c7;
  color: #92400e;
}

.seguimiento__tarea-estado--en-progreso {
  background-color: #dbeafe;
  color: #1e40af;
}

.seguimiento__tarea-estado--hecha {
  background-color: #d1fae5;
  color: #065f46;
}

.seguimiento__tarea-responsable {
  font-size: 11px;
  color: #6b7280;
}

.seguimiento__tarea-fechas {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.seguimiento__tarea-fecha {
  font-size: 11px;
  color: #6b7280;
}

.seguimiento__empty {
  font-size: 12px;
  color: #9ca3af;
  font-style: italic;
  padding: 12px;
  text-align: center;
  background-color: #f9fafb;
  border-radius: 6px;
}
</style>
