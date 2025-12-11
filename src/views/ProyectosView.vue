<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">
      <header class="layout__header">
        <div class="layout__titles">
          <h2>Proyectos</h2>
          <p>
            Convierte propuestas aprobadas en proyectos con tareas y criterios de aceptación.
          </p>
        </div>
      </header>

      <section class="proyectos">
        <div class="proyectos__layout">
          <!-- COLUMNA IZQUIERDA: propuestas aprobadas + lista de proyectos -->
          <div class="proyectos__left">
            <div class="box">
              <h3 class="box__title">Propuestas aprobadas sin proyecto</h3>
              <p class="box__subtitle">
                Crea un proyecto a partir de una propuesta aprobada.
              </p>

              <div class="list">
                <div
                  v-for="p in propuestasAprobadasSinProyecto"
                  :key="p.id"
                  class="list-item"
                >
                  <div class="list-item__body">
                    <div class="list-item__title">
                      PRO-{{ p.codigo }} · {{ p.titulo }}
                    </div>
                    <div class="list-item__text">
                      {{ p.resumen }}
                    </div>
                    <div v-if="p.fecha_aprobacion" class="list-item__fecha">
                      Aprobada: {{ formatearFecha(p.fecha_aprobacion) }}
                    </div>
                  </div>
                  <button
                    class="btn btn--small btn--primary"
                    :disabled="creatingProyecto"
                    @click="crearProyectoDesdePropuesta(p.id)"
                  >
                    {{ creatingProyecto ? 'Creando...' : 'Crear proyecto' }}
                  </button>
                </div>

                <p
                  v-if="!propuestasAprobadasSinProyecto.length && !loadingPropuestas"
                  class="box__empty"
                >
                  No hay propuestas aprobadas pendientes de proyecto.
                </p>
              </div>
            </div>

            <div class="box box--secondary">
              <h3 class="box__title">Proyectos</h3>
              <p class="box__subtitle">
                Selecciona un proyecto para ver sus tareas y criterios.
              </p>

              <div class="list">
                <div
                  v-for="proy in proyectos"
                  :key="proy.id"
                  class="list-item list-item--clickable"
                  :class="{
                    'list-item--active': selectedProyectoId === proy.id
                  }"
                  @click="selectProyecto(proy.id)"
                >
                  <div class="list-item__body">
                    <div class="list-item__title">
                      {{ proy.titulo }}
                    </div>
                    <div class="list-item__meta">
                      <span>{{ proy.nombre_estado || 'Sin estado' }}</span>
                      <span>Progreso: {{ proy.progreso || 0 }}%</span>
                    </div>
                    <div class="list-item__meta">
                      <span>Fecha creación proyecto: {{ formatearFecha(proy.fecha_creacion) }}</span>
                    </div>
                  </div>
                </div>

                <p v-if="!proyectos.length && !loadingProyectos" class="box__empty">
                  Aún no hay proyectos creados.
                </p>
              </div>
            </div>
          </div>

          <!-- COLUMNA DERECHA: detalle del proyecto -->
          <div class="proyectos__right">
            <div v-if="selectedProyecto" class="detail-panel">
              <!-- Header con título y progreso -->
              <header class="detail-panel__header">
                <div class="detail-panel__header-left">
                  <h2 class="detail-panel__title">{{ selectedProyecto.titulo }}</h2>
                  <div class="detail-panel__estado">
                    <label>Estado:</label>
                    <select v-model="estadoProyectoSeleccionado" class="detail-panel__select">
                      <option 
                        v-for="estado in estadosProyectos" 
                        :key="estado.id" 
                        :value="estado.id"
                      >
                        {{ estado.nombre }}
                      </option>
                    </select>
                  </div>
                </div>
                <div class="detail-panel__header-right">
                  <div class="progress-card">
                    <span class="progress-card__label">Progreso</span>
                    <span class="progress-card__value">{{ selectedProyecto.progreso || 0 }}%</span>
                    <div class="progress-bar-large">
                      <div 
                        class="progress-bar-large__fill" 
                        :style="{ width: (selectedProyecto.progreso || 0) + '%' }"
                      ></div>
                    </div>
                  </div>
                </div>
              </header>

              <!-- Cards separadas para Criterios y Tareas -->
              <div class="detail-panel__cards">
                <!-- Card: Criterios de aceptación -->
                <div class="card">
                  <h3 class="card__title">Criterios de aceptación</h3>
                  <div class="card__content">
                    <ul class="criteria-list">
                      <li 
                        v-for="criterio in criterios" 
                        :key="criterio.id"
                        class="criteria-item"
                        :class="{ 'criteria-item--completed': criterio.completado }"
                      >
                        <label class="criteria-checkbox">
                          <input 
                            type="checkbox" 
                            :checked="criterio.completado"
                            @change="toggleCriterio(criterio.id)"
                          />
                          <span class="criteria-text">{{ criterio.descripcion }}</span>
                          <span class="criteria-fecha">{{ formatearFecha(criterio.created_at) }}</span>
                        </label>
                      </li>
                      <li v-if="!criterios.length && !loadingCriterios" class="empty-message">
                        No hay criterios agregados
                      </li>
                    </ul>
                    <div class="input-group">
                      <input 
                        v-model="nuevoCriterio"
                        type="text" 
                        placeholder="Nuevo criterio de aceptación..."
                        class="input-text"
                        @keyup.enter="agregarCriterio"
                      />
                      <button 
                        class="btn btn--outline btn--small"
                        @click="agregarCriterio"
                        :disabled="!nuevoCriterio.trim()"
                      >
                        Agregar
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Card: Tareas del proyecto -->
                <div class="card">
                  <h3 class="card__title">Tareas del proyecto</h3>
                  <div class="card__content">
                    <div v-if="tareas.length > 0" class="tasks-list">
                      <div 
                        v-for="tarea in tareas" 
                        :key="tarea.id"
                        class="task-item"
                      >
                        <div class="task-item__content">
                          <div class="task-item__title">{{ tarea.titulo }}</div>
                          <div class="task-item__responsible">Responsable: {{ tarea.responsable }}</div>
                          <div class="task-item__responsible">Fecha Creación: {{ formatearFecha(tarea.created_at) }}</div>
                          <div v-if="tarea.fecha_vencimiento" class="task-item__responsible">Fecha Vencimiento: {{ formatearFecha(tarea.fecha_vencimiento) }}</div>
                        </div>
                        <select 
                          :value="tarea.id_estado_tarea"
                          @change="cambiarEstadoTarea(tarea.id, $event.target.value, $event)"
                          class="task-item__select"
                          :disabled="tarea.id_estado_tarea === 3"
                        >
                          <option 
                            v-for="estado in estadosTareas" 
                            :key="estado.id" 
                            :value="estado.id"
                          >
                            {{ estado.nombre }}
                          </option>
                        </select>
                      </div>
                    </div>
                    <p v-else-if="!loadingTareas" class="empty-message">
                      Aún no hay tareas en este proyecto.
                    </p>
                    
                    <div class="task-form">
                      <div class="task-form__row">
                        <div class="task-form__field">
                          <label>Título de la tarea</label>
                          <input 
                            v-model="nuevaTarea.titulo"
                            type="text" 
                            placeholder="Ej. Diseñar flujo de aprobación"
                            class="input-text"
                          />
                        </div>
                        <div class="task-form__field">
                          <label>Responsable</label>
                          <input 
                            v-model="nuevaTarea.responsable"
                            type="text" 
                            placeholder="Ej. Coordinador TIC"
                            class="input-text"
                          />
                        </div>
                        <div class="task-form__field">
                          <label>Fecha vencimiento</label>
                          <input 
                            v-model="nuevaTarea.fecha_vencimiento"
                            type="date" 
                            class="input-text"
                          />
                        </div>
                      </div>
                      <button 
                        class="btn btn--primary btn--small"
                        @click="agregarTarea"
                        :disabled="!nuevaTarea.titulo.trim() || !nuevaTarea.responsable.trim()"
                      >
                        Agregar tarea
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="empty-panel">
              <p>Selecciona un proyecto o crea uno nuevo desde una propuesta aprobada.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import Sidebar from '../components/layout/Sidebar.vue'
import api from '../services/api'

// Estado para propuestas aprobadas
const propuestasAprobadas = ref([])
const loadingPropuestas = ref(false)

// Estado para proyectos
const proyectos = ref([])
const selectedProyectoId = ref(null)
const loadingProyectos = ref(false)
const creatingProyecto = ref(false)
const estadoProyectoSeleccionado = ref('')

// Estados de proyectos desde la BD
const estadosProyectos = ref([])
const loadingEstados = ref(false)

// Estados de tareas desde la BD
const estadosTareas = ref([])

// Criterios de aceptación
const criterios = ref([])
const nuevoCriterio = ref('')
const loadingCriterios = ref(false)

// Tareas del proyecto
const tareas = ref([])
const nuevaTarea = ref({ titulo: '', responsable: '', fecha_vencimiento: '' })
const loadingTareas = ref(false)

// Computed para propuestas aprobadas sin proyecto
const propuestasAprobadasSinProyecto = computed(() => {
  // Ya vienen filtradas desde el backend
  return propuestasAprobadas.value
})

// Computed para el proyecto seleccionado
const selectedProyecto = computed(() =>
  proyectos.value.find(p => p.id === selectedProyectoId.value)
)

// Función para formatear fechas
const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleDateString('es-ES', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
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

// Función para cargar estados de proyectos desde la API
const fetchEstadosProyectos = async () => {
  loadingEstados.value = true
  try {
    const response = await api.post('estados-proyectos', {})
    
    if (response.status === 200 && response.data.code === 200) {
      estadosProyectos.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar estados de proyectos:', error)
  } finally {
    loadingEstados.value = false
  }
}

// Función para cargar estados de tareas desde la API
const fetchEstadosTareas = async () => {
  try {
    const response = await api.post('estados-tareas', {})
    
    if (response.status === 200 && response.data.code === 200) {
      estadosTareas.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar estados de tareas:', error)
  }
}

// Función para actualizar estado del proyecto
const actualizarEstadoProyecto = async () => {
  if (!selectedProyectoId.value || !estadoProyectoSeleccionado.value) return
  
  try {
    const response = await api.post('proyectos/actualizar-estado', {
      id_proyecto: selectedProyectoId.value,
      id_estado_proyecto: estadoProyectoSeleccionado.value
    })
    
    if (response.status === 200 && response.data.code === 200) {
      // Actualizar la lista de proyectos
      await fetchProyectos()
    }
  } catch (error) {
    console.error('Error al actualizar estado del proyecto:', error)
    alert('Error al actualizar el estado del proyecto')
  }
}

// Función para cargar criterios de un proyecto
const fetchCriterios = async (proyectoId) => {
  loadingCriterios.value = true
  try {
    const response = await api.post('criterios/listar', {
      id_proyecto: proyectoId
    })
    
    if (response.status === 200 && response.data.code === 200) {
      criterios.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar criterios:', error)
  } finally {
    loadingCriterios.value = false
  }
}

// Función para agregar un criterio
const agregarCriterio = async () => {
  if (!nuevoCriterio.value.trim() || !selectedProyectoId.value) return
  
  try {
    const response = await api.post('criterios/crear', {
      id_proyecto: selectedProyectoId.value,
      descripcion: nuevoCriterio.value
    })
    
    if (response.status === 200 && response.data.code === 200) {
      nuevoCriterio.value = ''
      await fetchCriterios(selectedProyectoId.value)
    }
  } catch (error) {
    console.error('Error al crear criterio:', error)
    alert('Error al crear el criterio')
  }
}

// Función para marcar/desmarcar criterio
const toggleCriterio = async (criterioId) => {
  try {
    const response = await api.post('criterios/toggle', {
      id_criterio: criterioId
    })
    
    if (response.status === 200 && response.data.code === 200) {
      await fetchCriterios(selectedProyectoId.value)
    }
  } catch (error) {
    console.error('Error al actualizar criterio:', error)
  }
}

// Función para cargar tareas de un proyecto
const fetchTareas = async (proyectoId) => {
  loadingTareas.value = true
  try {
    const response = await api.post('tareas/listar', {
      id_proyecto: proyectoId
    })
    
    if (response.status === 200 && response.data.code === 200) {
      tareas.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar tareas:', error)
  } finally {
    loadingTareas.value = false
  }
}

// Función para agregar una tarea
const agregarTarea = async () => {
  if (!nuevaTarea.value.titulo.trim() || !nuevaTarea.value.responsable.trim() || !selectedProyectoId.value) return
  
  try {
    const response = await api.post('tareas/crear', {
      id_proyecto: selectedProyectoId.value,
      titulo: nuevaTarea.value.titulo,
      responsable: nuevaTarea.value.responsable,
      fecha_vencimiento: nuevaTarea.value.fecha_vencimiento || null
    })
    
    if (response.status === 200 && response.data.code === 200) {
      nuevaTarea.value = { titulo: '', responsable: '', fecha_vencimiento: '' }
      // Primero recargamos proyectos para obtener progreso actualizado
      await fetchProyectos()
      // Luego recargamos las tareas
      await fetchTareas(selectedProyectoId.value)
    }
  } catch (error) {
    console.error('Error al crear tarea:', error)
    alert('Error al crear la tarea')
  }
}

// Función para cambiar estado de una tarea
const cambiarEstadoTarea = async (tareaId, nuevoEstadoId, event) => {
  const ID_ESTADO_HECHA = 3
  
  // Si se selecciona "Hecha", mostrar confirmación
  if (parseInt(nuevoEstadoId) === ID_ESTADO_HECHA) {
    const confirmar = confirm(
      '¿Está seguro de marcar esta tarea como "Hecha"?\n\n' +
      'Una vez marcada como completada, no podrá cambiar su estado.'
    )
    
    if (!confirmar) {
      // Si cancela, revertir el select al valor anterior
      if (event && event.target) {
        const tarea = tareas.value.find(t => t.id === tareaId)
        if (tarea) {
          event.target.value = tarea.id_estado_tarea
        }
      }
      return
    }
  }
  
  try {
    const response = await api.post('tareas/actualizar-estado', {
      id_tarea: tareaId,
      id_estado_tarea: parseInt(nuevoEstadoId)
    })
    
    if (response.status === 200 && response.data.code === 200) {
      
      // Obtener el progreso actualizado de la respuesta
      const progresoActualizado = response.data.data.progreso_proyecto
      
      // Actualizar directamente el progreso del proyecto en la lista
      const proyectoIndex = proyectos.value.findIndex(p => p.id === selectedProyectoId.value)
      if (proyectoIndex !== -1) {
        proyectos.value[proyectoIndex].progreso = progresoActualizado
      }
      
      // Recargar las tareas para ver el estado actualizado
      await fetchTareas(selectedProyectoId.value)
    }
  } catch (error) {
    console.error('Error al actualizar estado de tarea:', error)
  }
}

// Función para cargar propuestas aprobadas desde la API
const fetchPropuestasAprobadas = async () => {
  loadingPropuestas.value = true
  try {
    // Usar el nuevo endpoint que trae solo propuestas aprobadas SIN proyecto
    const response = await api.post('proyectos/propuestas-sin-proyecto', {})
    
    if (response.status === 200 && response.data.code === 200) {
      propuestasAprobadas.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar propuestas aprobadas:', error)
  } finally {
    loadingPropuestas.value = false
  }
}

// Función para cargar proyectos desde la API
const fetchProyectos = async () => {
  loadingProyectos.value = true
  try {
    const response = await api.post('proyectos/listar', {})
    
    if (response.status === 200 && response.data.code === 200) {
      proyectos.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar proyectos:', error)
  } finally {
    loadingProyectos.value = false
  }
}

// Función para seleccionar un proyecto
const selectProyecto = async (proyectoId) => {
  selectedProyectoId.value = proyectoId
  const proyecto = proyectos.value.find(p => p.id === proyectoId)
  estadoProyectoSeleccionado.value = proyecto?.id_estado_proyecto || ''
  
  // Cargar criterios y tareas del proyecto seleccionado
  await Promise.all([
    fetchCriterios(proyectoId),
    fetchTareas(proyectoId)
  ])
}

// Función para crear proyecto desde una propuesta
const crearProyectoDesdePropuesta = async (propuestaId) => {
  if (creatingProyecto.value) return // Evitar múltiples clics
  
  creatingProyecto.value = true
  try {
    const response = await api.post('proyectos/crear', {
      id_propuesta: propuestaId
    })
    
    if (response.status === 200 && response.data.code === 200) {
      
      // Recargar la lista de propuestas y proyectos
      await Promise.all([
        fetchPropuestasAprobadas(),
        fetchProyectos()
      ])
      
      // Seleccionar el nuevo proyecto
      if (response.data.data && response.data.data.id) {
        selectProyecto(response.data.data.id)
      }
    }
  } catch (error) {
    console.error('Error al crear proyecto:', error)
    alert('Error al crear el proyecto. Por favor intente nuevamente.')
  } finally {
    creatingProyecto.value = false
  }
}

onMounted(() => {
  fetchEstadosProyectos()
  fetchEstadosTareas()
  fetchPropuestasAprobadas()
  fetchProyectos()
})

// Watch para actualizar el estado del proyecto automáticamente
watch(estadoProyectoSeleccionado, (nuevoEstado, estadoAnterior) => {
  // Solo actualizar si hay un proyecto seleccionado y el estado realmente cambió
  if (selectedProyectoId.value && nuevoEstado && nuevoEstado !== estadoAnterior) {
    actualizarEstadoProyecto()
  }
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
  margin-bottom: 18px;
}

.layout__titles h2 {
  font-size: 20px;
  font-weight: 700;
  color: #2c425c;
}

.layout__titles p {
  font-size: 13px;
  color: #6b7280;
}

.proyectos__layout {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1.7fr);
  gap: 18px;
}

.proyectos__left {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.box {
  background-color: #fcfcfc;
  border-radius: 14px;
  padding: 12px;
  border: 1px solid #e5e7eb;
}

.box--secondary {
  background-color: #f9fafb;
}

.box__title {
  font-size: 14px;
  font-weight: 600;
  color: #2c425c;
}

.box__subtitle {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 8px;
}

.box__empty {
  font-size: 12px;
  color: #9ca3af;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.list-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  background-color: #ffffff;
}

.list-item--clickable {
  cursor: pointer;
  transition: background-color 0.12s ease, box-shadow 0.12s ease;
}

.list-item--clickable:hover {
  background-color: #f3f4f6;
  box-shadow: 0 6px 12px rgba(15, 23, 42, 0.08);
}

.list-item--active {
  border-color: #7ac789;
  box-shadow: 0 6px 15px rgba(34, 197, 94, 0.15);
}

.list-item__body {
  flex: 1;
}

.list-item__title {
  font-size: 13px;
  font-weight: 600;
  color: #111827;
}

.list-item__text {
  font-size: 12px;
  color: #4b5563;
}

.list-item__meta {
  font-size: 11px;
  color: #6b7280;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.list-item__fecha {
  font-size: 11px;
  color: #059669;
  font-weight: 500;
  margin-top: 2px;
}

.btn {
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
  border: none;
}

.btn--primary {
  background-color: #7ac789;
  color: white;
  height: 30px;
}

.btn--small {
  padding: 4px 10px;
  font-size: 11px;
}

.proyectos__right {
  min-height: 320px;
}

.detail-panel {
  background-color: #ffffff;
  border-radius: 14px;
  padding: 20px;
  border: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-panel__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
}

.detail-panel__header-left {
  flex: 1;
}

.detail-panel__header-right {
  flex-shrink: 0;
}

.detail-panel__title {
  font-size: 18px;
  font-weight: 700;
  color: #111827;
  margin: 0 0 12px 0;
}

.detail-panel__estado {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-panel__estado label {
  font-size: 13px;
  font-weight: 500;
  color: #6b7280;
}

.detail-panel__select {
  padding: 6px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 13px;
  color: #111827;
  background-color: #ffffff;
  cursor: pointer;
}

.progress-card {
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 12px 16px;
  min-width: 200px;
  text-align: center;
}

.progress-card__label {
  font-size: 12px;
  color: #6b7280;
  display: block;
  margin-bottom: 4px;
}

.progress-card__value {
  font-size: 24px;
  font-weight: 700;
  color: #111827;
  display: block;
  margin-bottom: 8px;
}

.progress-bar-large {
  width: 100%;
  height: 8px;
  background-color: #e5e7eb;
  border-radius: 999px;
  overflow: hidden;
}

.progress-bar-large__fill {
  height: 100%;
  background-color: #7ac789;
  transition: width 0.3s ease;
}

.detail-panel__cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.card {
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 16px;
}

.card__title {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  margin: 0 0 12px 0;
}

.card__content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.criteria-list {
  list-style: none;
  padding: 0;
  margin: 0;
  min-height: 60px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.criteria-item {
  padding: 8px;
  border-radius: 6px;
  transition: background-color 0.2s ease;
}

.criteria-item:hover {
  background-color: #f3f4f6;
}

.criteria-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.criteria-checkbox input[type="checkbox"] {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.criteria-text {
  font-size: 13px;
  color: #374151;
  flex: 1;
  transition: all 0.2s ease;
}

.criteria-fecha {
  font-size: 13px;
  color: #374151;
  flex: 1;
  align-self: flex-start;
  text-align: right;
  /* transition: all 0.2s ease; */
}

.criteria-item--completed .criteria-text {
  text-decoration: line-through;
  color: #9ca3af;
}

.tasks-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 12px;
}

.task-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px;
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.task-item__content {
  flex: 1;
}

.task-item__title {
  font-size: 13px;
  font-weight: 600;
  color: #111827;
  margin-bottom: 4px;
}

.task-item__responsible {
  font-size: 12px;
  color: #6b7280;
}

.task-item__select {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 12px;
  color: #374151;
  background-color: #ffffff;
  cursor: pointer;
  min-width: 120px;
}

.input-group {
  display: flex;
  gap: 8px;
}

.input-text {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 13px;
}

.empty-message {
  font-size: 12px;
  color: #9ca3af;
  font-style: italic;
  margin: 0;
}

.task-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-form__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.task-form__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.task-form__field label {
  font-size: 12px;
  font-weight: 500;
  color: #6b7280;
}

.btn--secondary {
  background-color: #e5e7eb;
  color: #374151;
}

.btn--secondary:hover {
  background-color: #d1d5db;
}

.btn--outline {
  background-color: transparent;
  color: #374151;
  border: 1px solid #d1d5db;
}

.btn--outline:hover {
  background-color: #f3f4f6;
}

.empty-panel {
  border-radius: 14px;
  border: 1px dashed #cbd5e1;
  padding: 40px 16px;
  font-size: 13px;
  color: #6b7280;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  min-height: 300px;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
