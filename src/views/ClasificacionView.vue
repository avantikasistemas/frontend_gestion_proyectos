<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">
      <header class="layout__header">
        <div class="layout__titles">
          <h2>Clasificación</h2>
          <p>
            Convierte iniciativas en proyectos con tareas y criterios de aceptación.
          </p>
        </div>
      </header>

      <section class="proyectos">
        <div class="proyectos__layout">
          <!-- COLUMNA IZQUIERDA: propuestas aprobadas + lista de proyectos -->
          <div class="proyectos__left">
            <!-- LISTADO CON FILTROS -->
            <div class="box">
              <h3 class="box__title">Iniciativas</h3>
              <p class="box__subtitle">Consulta y filtra todas las iniciativas registradas.</p>

              <div class="propuestas-filters">
                <div class="propuestas-chips">
                  <button
                    v-for="tipo in tiposFiltro"
                    :key="tipo.value"
                    class="filter-chip"
                    :class="{ 'filter-chip--active': filtroClasificacion === tipo.value }"
                    @click="setTipoFiltro(tipo.value)"
                  >
                    {{ tipo.label }}
                  </button>
                </div>
                <input
                  v-model="filtroTexto"
                  class="filter-search"
                  placeholder="Buscar por título o resumen..."
                />
              </div>

              <div class="propuestas-list">
                <div
                  v-for="p in propuestasList"
                  :key="p.id"
                  class="prop-card"
                  :class="{ 'prop-card--active': selectedPropuestaId === p.id }"
                  @click="selectPropuesta(p.id)"
                >
                  <div class="prop-card__header">
                    <span class="prop-card__code">INI-{{ p.codigo }}</span>
                    <span
                      v-if="p.id_tipo_clasificacion"
                      class="clasif-badge"
                      :class="clasifClass(p.id_tipo_clasificacion)"
                    >{{ clasifNombre(p.id_tipo_clasificacion) }}</span>
                  </div>
                  <div class="prop-card__title">{{ p.titulo }}</div>
                  <p class="prop-card__resumen">{{ p.resumen }}</p>
                  <div class="prop-card__footer">
                    <span>{{ p.nombre_creador }}</span>
                    <span>{{ formatearFecha(p.created_at) }}</span>
                  </div>
                </div>
                <p v-if="!propuestasList.length && !loadingPropuestasList" class="box__empty">
                  No hay propuestas con los filtros actuales.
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
                <span class="paginacion__info">Página {{ paginaActualList }} de {{ totalPaginasList }} ({{ totalPropuestasList }} total)</span>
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

          <!-- COLUMNA DERECHA: detalle de la propuesta seleccionada -->
          <div class="proyectos__right">
            <div class="right-detail-scroll">
              <div v-if="loadingPropuestaDetalle" class="empty-panel">
                <p>Cargando información...</p>
              </div>
              <div v-else-if="selectedPropuesta">
                <PropuestaDetailPanel
                  :propuesta="selectedPropuesta"
                />
              </div>
              <div v-else class="empty-panel">
                <p>Selecciona una iniciativa para ver su detalle.</p>
              </div>
            </div>

            <!-- Sección clasificar (fuera del scroll, en el espacio libre) -->
            <div v-if="selectedPropuesta && esDirector" class="right-classify">
              <h3 class="right-classify__title">Clasificar iniciativa</h3>
              <div class="right-classify__controls">
                <div class="right-classify__row">
                  <select
                    v-model="clasificacionSeleccionada"
                    class="classify-select"
                    :disabled="cambiandoEstado || yaClasificada"
                  >
                    <option value="">-- Clasificar --</option>
                    <option v-for="t in tiposClasificacion" :key="t.id" :value="t.id">
                      {{ t.nombre }}
                    </option>
                  </select>
                  <select
                    v-model="origenSeleccionado"
                    class="classify-select"
                    :disabled="cambiandoEstado || yaClasificada"
                  >
                    <option value="">-- Origen --</option>
                    <option v-for="o in origenes" :key="o.id" :value="o.id">
                      {{ o.nombre }}
                    </option>
                  </select>
                  <button
                    v-if="!yaClasificada"
                    class="btn btn--classify"
                    @click="clasificar()"
                    :disabled="cambiandoEstado || !clasificacionSeleccionada || !comentarioClasificacion.trim()"
                  >
                    {{ cambiandoEstado ? 'Guardando...' : 'Guardar' }}
                  </button>
                  <span v-else class="clasificada-badge">&#10003; Clasificada</span>
                </div>
                <textarea
                  v-model="comentarioClasificacion"
                  class="classify-textarea"
                  rows="2"
                  placeholder="Comentario (obligatorio)"
                  :disabled="cambiandoEstado || yaClasificada"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import Sidebar from '../components/layout/Sidebar.vue'
import PropuestaDetailPanel from '../components/propuestas/PropuestaDetailPanel.vue'
import api from '../services/api'


// Estado para propuestas aprobadas
const propuestasAprobadas = ref([])
const loadingPropuestas = ref(false)

// --- LISTADO GENERAL DE PROPUESTAS CON FILTROS ---
const propuestasList = ref([])
const loadingPropuestasList = ref(false)
const filtroClasificacion = ref('')
const filtroTexto = ref('')
const paginaActualList = ref(1)
const totalPaginasList = ref(1)
const totalPropuestasList = ref(0)
const LIMITE_POR_PAGINA = 12

const tiposFiltro = ref([{ value: '', label: 'Todos' }])

const origenes = ref([])
const origenSeleccionado = ref('')

const fetchOrigenes = async () => {
  try {
    const response = await api.post('origenes-iniciativa', {})
    if (response.status === 200 && response.data.code === 200) {
      origenes.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar orígenes:', error)
  }
}

const fetchTiposFiltro = async () => {
  try {
    const response = await api.post('tipos-clasificacion', {})
    if (response.status === 200 && response.data.code === 200) {
      const tipos = response.data.data.map(t => ({ value: t.id, label: t.nombre }))
      tiposFiltro.value = [{ value: '', label: 'Todos' }, ...tipos]
    }
  } catch (error) {
    console.error('Error al cargar tipos de clasificación:', error)
  }
}

const fetchPropuestasList = async () => {
  loadingPropuestasList.value = true
  try {
    const filtros = { pagina: paginaActualList.value, limite: LIMITE_POR_PAGINA }
    if (filtroClasificacion.value) filtros.id_tipo_clasificacion = filtroClasificacion.value
    if (filtroTexto.value) filtros.texto = filtroTexto.value
    const response = await api.post('propuestas/listar', filtros)
    if (response.status === 200 && response.data.code === 200) {
      const data = response.data.data
      propuestasList.value = data.propuestas
      totalPropuestasList.value = data.paginacion.total
      totalPaginasList.value = data.paginacion.total_paginas
      paginaActualList.value = data.paginacion.pagina
    }
  } catch (error) {
    console.error('Error al cargar propuestas:', error)
  } finally {
    loadingPropuestasList.value = false
  }
}

const setTipoFiltro = (tipo) => {
  filtroClasificacion.value = tipo
  paginaActualList.value = 1
  fetchPropuestasList()
}

const irAPaginaList = (pagina) => {
  if (pagina >= 1 && pagina <= totalPaginasList.value) {
    paginaActualList.value = pagina
    fetchPropuestasList()
  }
}

const paginaAnteriorList = () => irAPaginaList(paginaActualList.value - 1)
const paginaSiguienteList = () => irAPaginaList(paginaActualList.value + 1)

// Detalle de propuesta en panel derecho
const selectedPropuestaId = ref(null)
const selectedPropuesta = ref(null)
const loadingPropuestaDetalle = ref(false)

const selectPropuesta = async (id) => {
  selectedPropuestaId.value = id
  loadingPropuestaDetalle.value = true
  try {
    const response = await api.post('propuestas/detalle', { id })
    if (response.status === 200 && response.data.code === 200) {
      selectedPropuesta.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar detalle de propuesta:', error)
  } finally {
    loadingPropuestaDetalle.value = false
  }
}

const handlePropuestaActualizada = () => {
  if (selectedPropuestaId.value) {
    selectPropuesta(selectedPropuestaId.value)
  }
}

// --- CLASIFICACIÓN ---
const user = computed(() => {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : null
})

const esDirector = computed(() => {
  return user.value?.perfil?.codigo_perfil === 'DIRECTOR_INNOVACION'
})

// Reutiliza los tipos ya cargados para los chips de filtro
const tiposClasificacion = computed(() => {
  return tiposFiltro.value
    .filter(t => t.value !== '')
    .map(t => ({ id: t.value, nombre: t.label }))
})

const clasificacionSeleccionada = ref('')
const comentarioClasificacion = ref('')
const cambiandoEstado = ref(false)
const yaClasificada = computed(() => !!selectedPropuesta.value?.id_tipo_clasificacion)

watch(selectedPropuesta, (nueva) => {
  clasificacionSeleccionada.value = nueva?.id_tipo_clasificacion || ''
  comentarioClasificacion.value = nueva?.comentario_clasificacion || ''
  origenSeleccionado.value = nueva?.id_origen_iniciativa || ''
})

const clasificar = async () => {
  if (!selectedPropuesta.value) return

  const tipoSeleccionado = tiposClasificacion.value.find(t => t.id === clasificacionSeleccionada.value)
  const nombreTipo = tipoSeleccionado?.nombre ?? ''

  const confirmar = confirm(`¿Clasificar esta iniciativa como "${nombreTipo}"?`)
  if (!confirmar) return

  cambiandoEstado.value = true
  try {
    const payload = {
      id_propuesta: selectedPropuesta.value.id,
      id_tipo_clasificacion: clasificacionSeleccionada.value,
      comentario_clasificacion: comentarioClasificacion.value,
      id_origen_iniciativa: origenSeleccionado.value || null,
      email_usuario: user.value?.email || 'sistemas@avantika.com.co'
    }

    const response = await api.post('propuestas/clasificar', payload)

    if (response.status === 200 && response.data.code === 200) {
      alert(`Iniciativa clasificada como "${nombreTipo}" exitosamente`)
      handlePropuestaActualizada()
    } else {
      alert(response.data.message || 'Error al clasificar')
    }
  } catch (error) {
    console.error('Error al clasificar:', error)
    alert('Error al clasificar. Por favor, intenta nuevamente.')
  } finally {
    cambiandoEstado.value = false
  }
}
// --- FIN CLASIFICACIÓN ---

const CLASIF_MAP = {
  1: { nombre: 'Proy. Estratégico', clase: 'clasif-badge--1' },
  2: { nombre: 'Proy. Innovación',  clase: 'clasif-badge--2' },
  3: { nombre: 'Mejora Operativa',  clase: 'clasif-badge--3' },
  4: { nombre: 'Acción SIG',        clase: 'clasif-badge--4' },
  5: { nombre: 'Banco de ideas',    clase: 'clasif-badge--5' },
}

const clasifNombre = (id) => CLASIF_MAP[id]?.nombre ?? ''
const clasifClass  = (id) => CLASIF_MAP[id]?.clase  ?? ''

const statusClass = (estado) => {
  switch (estado) {
    case 'Borrador': return 'status-pill--draft'
    case 'Enviado': return 'status-pill--sent'
    case 'En revisión': return 'status-pill--review'
    case 'Aprobada': return 'status-pill--approved'
    case 'Rechazada': return 'status-pill--rejected'
    default: return ''
  }
}

let filtroTextoTimeout = null
watch(filtroTexto, () => {
  if (filtroTextoTimeout) clearTimeout(filtroTextoTimeout)
  filtroTextoTimeout = setTimeout(() => {
    paginaActualList.value = 1
    fetchPropuestasList()
  }, 500)
})
// --- FIN LISTADO GENERAL ---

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
//   fetchProyectos()
  fetchTiposFiltro()
  fetchOrigenes()
  fetchPropuestasList()
})

onUnmounted(() => {
  if (filtroTextoTimeout) clearTimeout(filtroTextoTimeout)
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
  height: 100vh;
  overflow: hidden;
}

.layout__main {
  flex: 1;
  padding: 16px 20px;
  overflow-y: auto;
  min-height: 0;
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
  align-items: start;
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
  position: sticky;
  top: 0;
  height: calc(100vh - 120px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  gap: 10px;
}

.right-detail-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.right-classify {
  flex-shrink: 0;
  background-color: #fcfcfc;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px 16px;
}

.right-classify__title {
  font-size: 13px;
  font-weight: 600;
  color: #2c425c;
  margin-bottom: 8px;
}

.right-classify__controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.right-classify__row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.classify-select {
  flex: 1;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  padding: 6px 8px;
  font-size: 12px;
  color: #374151;
  background-color: white;
  cursor: pointer;
}

.btn--classify {
  background-color: #7ac789;
  color: white;
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 12px;
  border: none;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}

.btn--classify:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.classify-textarea {
  width: 100%;
  box-sizing: border-box;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  padding: 6px 8px;
  font-size: 12px;
  resize: vertical;
  font-family: inherit;
}

.clasificada-badge {
  white-space: nowrap;
  font-size: 11px;
  font-weight: 600;
  color: #065f46;
  background-color: #d1fae5;
  border: 1px solid #6ee7b7;
  border-radius: 999px;
  padding: 3px 10px;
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

/* --- FILTROS Y LISTADO DE PROPUESTAS --- */
.propuestas-filters {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 8px;
}

.propuestas-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.filter-chip {
  border-radius: 999px;
  padding: 3px 9px;
  border: 1px solid #d1d5db;
  background-color: white;
  font-size: 11px;
  cursor: pointer;
  color: #4b5563;
}

.filter-chip--active {
  background-color: #7ac789;
  color: white;
  border-color: #7ac789;
}

.filter-search {
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  padding: 5px 10px;
  font-size: 12px;
  width: 100%;
  box-sizing: border-box;
}

.propuestas-list {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  max-height: 620px;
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
  width: 150px;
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

/* ——— Badge de clasificación ——— */
.clasif-badge {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  white-space: nowrap;
  border: 1px solid transparent;
}

.clasif-badge--1 { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; } /* azul   */
.clasif-badge--2 { background: #f0fdf4; color: #16a34a; border-color: #bbf7d0; } /* verde  */
.clasif-badge--3 { background: #fffbeb; color: #b45309; border-color: #fde68a; } /* amarillo */
.clasif-badge--4 { background: #fff7ed; color: #c2410c; border-color: #fed7aa; } /* naranja */
.clasif-badge--5 { background: #fef2f2; color: #b91c1c; border-color: #fecaca; } /* rojo   */

.status-pill {
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 999px;
  background-color: #e5e7eb;
  color: #374151;
}

.status-pill--draft  { background-color: #e5e7eb; }
.status-pill--sent   { background-color: #bfdbfe; color: #1d4ed8; }
.status-pill--review { background-color: #fef3c7; color: #92400e; }
.status-pill--approved { background-color: #bbf7d0; color: #15803d; }
.status-pill--rejected { background-color: #fecaca; color: #b91c1c; }

.paginacion {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
  padding: 8px;
  background-color: #f9fafb;
  border-radius: 8px;
}

.paginacion__btn {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background-color: white;
  font-size: 11px;
  cursor: pointer;
  color: #4b5563;
  transition: all 0.2s;
}

.paginacion__btn:hover:not(:disabled) {
  background-color: #7ac789;
  color: white;
  border-color: #7ac789;
}

.paginacion__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.paginacion__info {
  font-size: 11px;
  color: #6b7280;
}
</style>
