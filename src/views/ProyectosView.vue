<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">
      <header class="layout__header">
        <div class="layout__titles">
          <h2>Proyectos de Innovación</h2>
          <p>
            Convierte propuestas aprobadas en proyectos con tareas y criterios de aceptación.
          </p>
        </div>
      </header>

      <section class="proyectos">
        <div class="proyectos__layout">
          <!-- COLUMNA COMPLETA: iniciativas clasificadas como Proyecto Estratégico -->
          <div class="proyectos__left">
            <div class="box">
              <h3 class="box__title">Iniciativas</h3>
              <p class="box__subtitle">Iniciativas clasificadas como Proyecto de Innovación.</p>

              <input
                v-model="filtroTexto"
                class="filter-search"
                placeholder="Buscar por nombre..."
              />

              <div class="propuestas-list">
                <div
                  v-for="p in propuestasList"
                  :key="p.id"
                  class="prop-card"
                  :class="{ 'prop-card--active': selectedPropuestaId === p.id }"
                  @click="selectPropuestaCard(p.id)"
                >
                  <div class="prop-card__header">
                    <span class="prop-card__code">INI-{{ p.codigo }}</span>
                  </div>
                  <div class="prop-card__title">{{ p.titulo }}</div>
                  <p class="prop-card__resumen">{{ p.resumen }}</p>
                  <div class="prop-card__footer">
                    <span>{{ p.nombre_creador }}</span>
                    <span>{{ formatearFecha(p.created_at) }}</span>
                  </div>
                </div>
                <p v-if="!propuestasList.length && !loadingPropuestasList" class="box__empty">
                  No hay iniciativas con los filtros actuales.
                </p>
              </div>

              <div v-if="totalPaginasList > 1" class="paginacion">
                <button
                  class="paginacion__btn"
                  :disabled="paginaActualList === 1"
                  @click="paginaAnteriorList"
                >
                  ‹ Anterior
                </button>
                <span class="paginacion__info">Página {{ paginaActualList }} de {{ totalPaginasList }}</span>
                <button
                  class="paginacion__btn"
                  :disabled="paginaActualList === totalPaginasList"
                  @click="paginaSiguienteList"
                >
                  Siguiente ›
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import Sidebar from '../components/layout/Sidebar.vue'
import api from '../services/api'

const router = useRouter()

// --- LISTADO DE INICIATIVAS (id_tipo_clasificacion = 2) ---
const propuestasList = ref([])
const loadingPropuestasList = ref(false)
const filtroTexto = ref('')
const paginaActualList = ref(1)
const totalPaginasList = ref(1)
const LIMITE_POR_PAGINA = 12
const selectedPropuestaId = ref(null)

const fetchPropuestasList = async () => {
  loadingPropuestasList.value = true
  try {
    const filtros = {
      pagina: paginaActualList.value,
      limite: LIMITE_POR_PAGINA,
      id_tipo_clasificacion: 2
    }
    if (filtroTexto.value) filtros.texto = filtroTexto.value
    const response = await api.post('propuestas/listar', filtros)
    if (response.status === 200 && response.data.code === 200) {
      const data = response.data.data
      propuestasList.value = data.propuestas
      totalPaginasList.value = data.paginacion.total_paginas
      paginaActualList.value = data.paginacion.pagina
    }
  } catch (error) {
    console.error('Error al cargar iniciativas:', error)
  } finally {
    loadingPropuestasList.value = false
  }
}

const irAPaginaList = (pagina) => {
  if (pagina >= 1 && pagina <= totalPaginasList.value) {
    paginaActualList.value = pagina
    fetchPropuestasList()
  }
}
const paginaAnteriorList = () => irAPaginaList(paginaActualList.value - 1)
const paginaSiguienteList = () => irAPaginaList(paginaActualList.value + 1)

const selectPropuestaCard = (id) => {
  router.push(`/proyectos/${id}`)
}

let filtroTextoTimeout = null
watch(filtroTexto, () => {
  if (filtroTextoTimeout) clearTimeout(filtroTextoTimeout)
  filtroTextoTimeout = setTimeout(() => {
    paginaActualList.value = 1
    fetchPropuestasList()
  }, 400)
})
// --- FIN LISTADO ---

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
const nuevaTarea = ref({ titulo: '', responsable: '' })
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
      responsable: nuevaTarea.value.responsable
    })
    
    if (response.status === 200 && response.data.code === 200) {
      nuevaTarea.value = { titulo: '', responsable: '' }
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
  fetchPropuestasList()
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
  display: block;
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

.filter-search {
  width: 100%;
  box-sizing: border-box;
  padding: 6px 10px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 12px;
  color: #374151;
  margin-bottom: 10px;
  margin-top: 4px;
  outline: none;
}

.filter-search:focus {
  border-color: #7ac789;
}

.propuestas-list {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  max-height: calc(100vh - 280px);
  overflow-y: auto;
  padding-right: 2px;
}

.prop-card {
  background-color: #ffffff;
  border-radius: 10px;
  padding: 8px 10px;
  border: 1px solid #e5e7eb;
  cursor: pointer;
  transition: box-shadow 0.15s ease, border-color 0.15s ease;
  display: flex;
  flex-direction: column;
  height: 150px;
  overflow: hidden;
}

.prop-card:hover {
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
}

.prop-card--active {
  border-color: #7ac789;
  box-shadow: 0 4px 14px rgba(122, 199, 137, 0.3);
}

.prop-card__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 3px;
}

.prop-card__code {
  font-size: 10px;
  font-weight: 600;
  color: #6b7280;
}

.prop-card__title {
  font-size: 12px;
  font-weight: 600;
  color: #111827;
  margin-bottom: 2px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.prop-card__resumen {
  font-size: 11px;
  color: #4b5563;
  margin: 0 0 4px 0;
  flex: 1;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.prop-card__footer {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #9ca3af;
  padding-top: 4px;
  border-top: 1px solid #f3f4f6;
  margin-top: auto;
  flex-shrink: 0;
}

.paginacion {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
}

.paginacion__btn {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 11px;
  cursor: pointer;
  color: #374151;
}

.paginacion__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.paginacion__info {
  font-size: 11px;
  color: #6b7280;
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
