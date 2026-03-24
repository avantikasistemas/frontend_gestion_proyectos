<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">

      <!-- Encabezado -->
      <header class="layout__header">
        <div class="layout__titles">
          <h2>{{ propuesta?.titulo || 'Cargando...' }}</h2>
          <p v-if="propuesta" class="layout__subtitle">
            INI-{{ propuesta.codigo }}
            <template v-if="propuesta.nombre_macroproceso_solicitante">
              · {{ propuesta.nombre_macroproceso_solicitante }}
            </template>
            <template v-if="proyecto"> · Proyecto #{{ proyecto.id }}</template>
          </p>
        </div>
        <button class="btn-back" @click="$router.push('/proyectos')">← Volver</button>
      </header>

      <div v-if="loading" class="estado-vacio">Cargando...</div>

      <template v-else-if="propuesta">

        <!-- Recuadro superior: información + mini dashboard -->
        <div class="top-row">

        <!-- Información de la iniciativa -->
        <div class="info-card">
          <div class="info-card__grid">
            <div class="info-campo">
              <span class="info-campo__etiqueta">Código</span>
              <span class="info-campo__valor">INI-{{ propuesta.codigo }}</span>
            </div>
            <div class="info-campo">
              <span class="info-campo__etiqueta">Creador</span>
              <span class="info-campo__valor">{{ propuesta.nombre_creador }}</span>
            </div>
            <div class="info-campo">
              <span class="info-campo__etiqueta">Macroproceso solicitante</span>
              <span class="info-campo__valor">{{ propuesta.nombre_macroproceso_solicitante || '—' }}</span>
            </div>
          </div>
          <div v-if="propuesta.resumen" class="info-card__resumen">
            <span class="info-campo__etiqueta">Descripción breve</span>
            <p class="info-card__resumen-texto">{{ propuesta.resumen }}</p>
          </div>
        </div>

        <!-- Mini dashboard de horas -->
        <div v-if="proyecto" class="horas-dashboard">
          <div class="horas-kpi horas-kpi--estimadas">
            <span class="horas-kpi__label">Horas estimadas</span>
            <span class="horas-kpi__valor">{{ totalHorasEstimadas.toFixed(1) }} h</span>
          </div>
          <div class="horas-kpi horas-kpi--innovacion">
            <span class="horas-kpi__label">% Innovación</span>
            <span class="horas-kpi__valor">{{ porcentajeInnovacion }}%</span>
            <span class="horas-kpi__sub">{{ completadasGlobal }}/{{ tareasGlobal.length }} tareas</span>
          </div>
          <div class="horas-kpi horas-kpi--reales">
            <span class="horas-kpi__label">Horas reales</span>
            <span class="horas-kpi__valor">{{ totalHorasReales.toFixed(1) }} h</span>
          </div>
          <div class="horas-kpi horas-kpi--sprint">
            <span class="horas-kpi__label">% Sprint</span>
            <span v-if="sprintSeleccionado !== null" class="horas-kpi__valor">{{ porcentajeSprint }}%</span>
            <span v-else class="horas-kpi__valor horas-kpi__valor--muted">&mdash;</span>
            <span v-if="sprintSeleccionado !== null" class="horas-kpi__sub">{{ completadasSprint }}/{{ tareas.length }} tareas</span>
            <span v-else class="horas-kpi__sub">Selecciona un sprint</span>
          </div>
        </div>

        </div><!-- /top-row -->

        <!-- Layout principal dividido -->
        <div v-if="proyecto" class="content-split">

          <!-- Columna izquierda: Criterios de aceptación -->
          <div class="split-panel split-panel--left">
            <div class="split-panel__title-row">
              <h3 class="split-panel__title">Criterios de aceptación</h3>
              <span v-if="guardandoCriterios" class="criterios-guardando">Guardando...</span>
            </div>

            <textarea
              v-model="criteriosTexto"
              class="criterio-textarea"
              placeholder="Escribe aquí los criterios de aceptación del proyecto..."
            />

            <button
              class="btn btn--primary"
              :disabled="guardandoCriterios"
              @click="guardarCriterios"
            >
              Guardar criterios
            </button>
          </div>

          <!-- Columna derecha: Tablero Kanban -->
          <div class="split-panel split-panel--right">
            <div class="split-panel__title-row kanban-header">
              <h3 class="split-panel__title">Tablero de tareas</h3>
              <div class="sprint-selector">
                <label class="sprint-selector__label">Sprint:</label>
                <select class="sprint-selector__select" v-model="sprintSeleccionado" @change="onCambiarSprint">
                  <option :value="null">Todos</option>
                  <option v-for="s in sprints" :key="s.id" :value="s.id">{{ s.nombre }}</option>
                </select>
              </div>
            </div>
            <div class="kanban">
              <div v-for="col in columnas" :key="col.id" class="kanban-col" :style="kanbanColStyle(col.id)">
                <div class="kanban-col__header">
                  <span class="kanban-col__name">{{ col.nombre }}</span>
                  <span class="kanban-col__badge">{{ tareasPorColumna(col.id).length }}</span>
                </div>

                <div
                  class="kanban-col__body"
                  :class="{ 'kanban-col__body--drag-over': dragOverCol === col.id }"
                  @dragover.prevent="onDragOver(col.id)"
                  @dragleave="onDragLeave"
                  @drop.prevent="onDrop(col.id)"
                >
                  <div
                    v-for="tarea in tareasPorColumna(col.id)"
                    :key="tarea.id"
                    class="kanban-card"
                    :class="{ 'kanban-card--dragging': draggingTarea?.id === tarea.id }"
                    draggable="true"
                    @dragstart="onDragStart(tarea)"
                    @dragend="onDragEnd"
                    @click="abrirEdicion(tarea)"
                  >
                    <p class="kanban-card__titulo">{{ tarea.titulo }}</p>
                    <p class="kanban-card__resp">{{ tarea.responsable }}</p>
                    <select
                      class="kanban-card__estado-select"
                      :value="tarea.id_kanban"
                      @click.stop
                      @change="moverTarea(tarea.id, parseInt($event.target.value))"
                    >
                      <option v-for="c in columnas" :key="c.id" :value="c.id">
                        {{ c.nombre }}
                      </option>
                    </select>
                  </div>
                </div>

                <button
                  v-if="columnas[0]?.id === col.id"
                  class="kanban-col__add kanban-col__add--green"
                  @click="abrirModal(col)"
                >
                  + Nueva tarea
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Si la iniciativa aún no tiene proyecto -->
        <div v-else class="no-proyecto">
          <p class="no-proyecto__texto">Esta iniciativa aún no tiene un proyecto asignado.</p>
          <button class="btn btn--primary" :disabled="creando" @click="crearProyecto">
            {{ creando ? 'Creando...' : 'Crear proyecto' }}
          </button>
        </div>

      </template>

      <div v-else class="estado-vacio">No se encontró la iniciativa.</div>

    </main>
  </div>

  <!-- Modal: nueva tarea -->
  <Teleport to="body">
    <div v-if="modalAbierto" class="modal-backdrop" @click.self="cerrarModal">
      <div class="modal">
        <div class="modal__header">
          <h3 class="modal__title">Nueva tarea</h3>
          <button class="modal__close" @click="cerrarModal">Cerrar</button>
        </div>
        <div class="modal__body">
          <div class="form-field">
            <label class="form-label">Título</label>
            <input
              v-model="nuevaTarea.titulo"
              class="form-input"
              placeholder="Ej: Diseñar formulario"
            />
          </div>
          <div class="form-field">
            <label class="form-label">Descripción</label>
            <textarea
              v-model="nuevaTarea.descripcion"
              class="form-input form-input--textarea"
              rows="3"
              placeholder="Descripción detallada de la tarea (opcional)"
            />
          </div>
          <div class="form-field">
            <label class="form-label">Responsable</label>
            <input
              v-model="nuevaTarea.responsable"
              class="form-input"
              placeholder="Nombre del responsable"
            />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label class="form-label">Horas estimadas</label>
              <input
                v-model="nuevaTarea.horas_estimadas"
                class="form-input"
                type="number"
                min="0"
                step="0.5"
                placeholder="0"
              />
            </div>
            <div class="form-field">
              <label class="form-label">Horas reales</label>
              <input
                v-model="nuevaTarea.horas_reales"
                class="form-input"
                type="number"
                min="0"
                step="0.5"
                placeholder="0"
              />
            </div>
          </div>
          <div v-if="sprints.length" class="form-field">
            <label class="form-label">Sprint <span class="form-label--required">*</span></label>
            <select v-model="nuevaTarea.id_sprint" class="form-input" :class="{ 'form-input--error': !nuevaTarea.id_sprint }">
              <option :value="null" disabled>Selecciona un sprint</option>
              <option v-for="s in sprints" :key="s.id" :value="s.id">{{ s.nombre }}</option>
            </select>
            <span v-if="!nuevaTarea.id_sprint" class="form-hint">El sprint es obligatorio</span>
          </div>
        </div>
        <button
          class="btn btn--primary btn--full"
          :disabled="!nuevaTarea.titulo.trim() || !nuevaTarea.responsable.trim() || !nuevaTarea.id_sprint || guardandoTarea"
          @click="agregarTarea"
        >
          {{ guardandoTarea ? 'Creando...' : 'Crear' }}
        </button>
      </div>
    </div>
  </Teleport>

  <!-- Modal: editar tarea -->
  <Teleport to="body">
    <div v-if="modalEditAbierto" class="modal-backdrop" @click.self="cerrarEdicion">
      <div class="modal">
        <div class="modal__header">
          <h3 class="modal__title">Editar tarea</h3>
          <button class="modal__close" @click="cerrarEdicion">X</button>
        </div>
        <div class="modal__body">
          <div class="form-field">
            <label class="form-label">Título</label>
            <input v-model="tareaEditando.titulo" class="form-input" placeholder="Título" />
          </div>
          <div class="form-field">
            <label class="form-label">Descripción</label>
            <textarea
              v-model="tareaEditando.descripcion"
              class="form-input form-input--textarea"
              rows="3"
              placeholder="Descripción detallada (opcional)"
            />
          </div>
          <div class="form-field">
            <label class="form-label">Responsable</label>
            <input v-model="tareaEditando.responsable" class="form-input" placeholder="Nombre del responsable" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label class="form-label">Horas estimadas</label>
              <input v-model="tareaEditando.horas_estimadas" class="form-input" type="number" min="0" step="0.5" placeholder="0" />
            </div>
            <div class="form-field">
              <label class="form-label">Horas reales</label>
              <input v-model="tareaEditando.horas_reales" class="form-input" type="number" min="0" step="0.5" placeholder="0" />
            </div>
          </div>
          <div class="form-field">
            <label class="form-label">Columna</label>
            <select v-model="tareaEditando.id_kanban" class="form-input">
              <option v-for="c in columnas" :key="c.id" :value="c.id">{{ c.nombre }}</option>
            </select>
          </div>
          <div v-if="sprints.length" class="form-field">
            <label class="form-label">Sprint <span class="form-label--required">*</span></label>
            <select v-model="tareaEditando.id_sprint" class="form-input" :class="{ 'form-input--error': !tareaEditando.id_sprint }">
              <option :value="null" disabled>Selecciona un sprint</option>
              <option v-for="s in sprints" :key="s.id" :value="s.id">{{ s.nombre }}</option>
            </select>
            <span v-if="!tareaEditando.id_sprint" class="form-hint">El sprint es obligatorio</span>
          </div>
          <p v-if="errorEdicion" class="form-error">{{ errorEdicion }}</p>
        </div>
        <button
          class="btn btn--primary btn--full"
          :disabled="!tareaEditando.titulo?.trim() || !tareaEditando.responsable?.trim() || !tareaEditando.id_sprint || guardandoEdicion"
          @click="guardarEdicion"
        >
          {{ guardandoEdicion ? 'Guardando...' : 'Guardar cambios' }}
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Sidebar from '../components/layout/Sidebar.vue'
import api from '../services/api'

const route = useRoute()
const router = useRouter()
const propuestaId = Number(route.params.id)

// ——— Columnas kanban (desde BD) ———
const columnas = ref([])

// ——— Sprints ———
const sprints = ref([])
const sprintSeleccionado = ref(null)

// ——— Tareas globales (sin filtro sprint, para % Innovación) ———
const tareasGlobal = ref([])

const loading = ref(true)
const propuesta = ref(null)
const proyecto = ref(null)
const tareas = ref([])
const criteriosTexto = ref('')
const guardandoCriterios = ref(false)
const creando = ref(false)

const modalAbierto = ref(false)
const columnaSeleccionada = ref(null)
const nuevaTarea = ref({ titulo: '', descripcion: '', responsable: '', horas_estimadas: '', horas_reales: '', id_sprint: null })
const guardandoTarea = ref(false)

const modalEditAbierto = ref(false)
const tareaEditando = ref(null)
const guardandoEdicion = ref(false)
const errorEdicion = ref('')

const draggingTarea = ref(null)
const dragOverCol = ref(null)

const formatFecha = (fecha) => {
  if (!fecha) return ''
  return new Date(fecha).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const tareasPorColumna = (columnaId) =>
  tareas.value.filter(t => t.id_kanban === columnaId)

const totalHorasEstimadas = computed(() =>
  tareas.value.reduce((sum, t) => sum + (t.horas_estimadas || 0), 0)
)

const totalHorasReales = computed(() =>
  tareas.value.reduce((sum, t) => sum + (t.horas_reales || 0), 0)
)

// ——— KPI porcentajes ———
const columnaFinal = computed(() =>
  columnas.value.length
    ? columnas.value.reduce((max, c) => c.orden > max.orden ? c : max, columnas.value[0])
    : null
)

const completadasGlobal = computed(() => {
  if (!columnaFinal.value) return 0
  return tareasGlobal.value.filter(t => t.id_kanban === columnaFinal.value.id).length
})

const porcentajeInnovacion = computed(() => {
  if (!tareasGlobal.value.length) return 0
  return Math.round((completadasGlobal.value / tareasGlobal.value.length) * 100)
})

const completadasSprint = computed(() => {
  if (!columnaFinal.value) return 0
  return tareas.value.filter(t => t.id_kanban === columnaFinal.value.id).length
})

const porcentajeSprint = computed(() => {
  if (!tareas.value.length) return 0
  return Math.round((completadasSprint.value / tareas.value.length) * 100)
})

const KANBAN_COLORS = {
  1: { background: '#fffdf0', borderColor: '#fde99a' },
  2: { background: '#eff6ff', borderColor: '#bfdbfe' },
  3: { background: '#fff5f5', borderColor: '#fecaca' },
  4: { background: '#f0fdf4', borderColor: '#bbf7d0' },
}

const kanbanColStyle = (id) => KANBAN_COLORS[id] || {}

// ——— Fetch ———

const fetchPropuesta = async () => {
  const res = await api.post('propuestas/detalle', { id: propuestaId })
  if (res.status === 200 && res.data.code === 200) {
    propuesta.value = res.data.data
  }
}

const fetchProyecto = async (idProyecto) => {
  const res = await api.post('proyectos/detalle', { id: idProyecto })
  if (res.status === 200 && res.data.code === 200) {
    proyecto.value = res.data.data
    criteriosTexto.value = res.data.data.criterios_aceptacion || ''
  }
}

const fetchTareas = async () => {
  if (!proyecto.value) return
  const body = { id_proyecto: proyecto.value.id }
  if (sprintSeleccionado.value !== null) body.id_sprint = sprintSeleccionado.value
  const res = await api.post('tareas/listar', body)
  if (res.status === 200 && res.data.code === 200) {
    tareas.value = res.data.data
  }
}

const fetchTareasGlobal = async () => {
  if (!proyecto.value) return
  const res = await api.post('tareas/listar', { id_proyecto: proyecto.value.id })
  if (res.status === 200 && res.data.code === 200) {
    tareasGlobal.value = res.data.data
  }
}

// Refresca vista kanban (filtrada) + contador global para KPIs
const refreshTareas = () => Promise.all([fetchTareas(), fetchTareasGlobal()])

const fetchSprints = async () => {
  const res = await api.post('sprints/listar', {})
  if (res.status === 200 && res.data.code === 200) {
    sprints.value = res.data.data
  }
}

const onCambiarSprint = async () => {
  // Solo recarga el kanban filtrado; el global no cambia
  await fetchTareas()
}

const fetchColumnas = async () => {
  const res = await api.post('tareas/kanbans', {})
  if (res.status === 200 && res.data.code === 200) {
    columnas.value = res.data.data
  }
}

// ——— Criterios de aceptación (guardado manual) ———

const guardarCriterios = async () => {
  if (!proyecto.value) return
  guardandoCriterios.value = true
  try {
    await api.post('proyectos/actualizar-criterios', {
      id_proyecto: proyecto.value.id,
      criterios_aceptacion: criteriosTexto.value
    })
  } finally {
    guardandoCriterios.value = false
  }
}

// ——— Acciones proyecto ———

const crearProyecto = async () => {
  creando.value = true
  try {
    const res = await api.post('proyectos/crear', { id_propuesta: propuestaId })
    if (res.status === 200 && res.data.code === 200) {
      await fetchPropuesta()
      if (propuesta.value?.id_proyecto) {
        await fetchProyecto(propuesta.value.id_proyecto)
        await refreshTareas()
      }
    }
  } catch (e) {
    console.error('Error al crear proyecto:', e)
  } finally {
    creando.value = false
  }
}

// ——— Acciones tareas ———

const abrirModal = (col) => {
  columnaSeleccionada.value = col
  nuevaTarea.value = { titulo: '', descripcion: '', responsable: '', horas_estimadas: '', horas_reales: '', id_sprint: sprintSeleccionado.value }
  modalAbierto.value = true
}

const cerrarModal = () => {
  modalAbierto.value = false
  columnaSeleccionada.value = null
}

const agregarTarea = async () => {
  if (!nuevaTarea.value.titulo.trim() || !nuevaTarea.value.responsable.trim() || !nuevaTarea.value.id_sprint) return
  guardandoTarea.value = true
  try {
    const res = await api.post('tareas/crear', {
      id_proyecto: proyecto.value.id,
      titulo: nuevaTarea.value.titulo.trim(),
      descripcion: nuevaTarea.value.descripcion.trim() || null,
      responsable: nuevaTarea.value.responsable.trim(),
      horas_estimadas: nuevaTarea.value.horas_estimadas !== '' ? Number(nuevaTarea.value.horas_estimadas) : null,
      horas_reales: nuevaTarea.value.horas_reales !== '' ? Number(nuevaTarea.value.horas_reales) : null,
      id_kanban: columnaSeleccionada.value.id,
      id_sprint: nuevaTarea.value.id_sprint || null
    })
    if (res.status === 200 && res.data.code === 200) {
      cerrarModal()
      await refreshTareas()
    }
  } catch (e) {
    console.error('Error al crear tarea:', e)
  } finally {
    guardandoTarea.value = false
  }
}

const moverTarea = async (tareaId, id_kanban) => {
  if (columnas.value.length) {
    const ultima = columnas.value.reduce((max, c) => c.orden > max.orden ? c : max, columnas.value[0])
    if (id_kanban === ultima.id) {
      // Validar horas reales
      const tarea = tareas.value.find(t => t.id === tareaId)
      const hr = tarea?.horas_reales
      if (hr === null || hr === undefined || hr === '' || hr === 0) {
        alert('Para completar esta tarea primero debes registrar las horas reales. Edita la tarea e ingresa ese dato.')
        await fetchTareas()
        return
      }
      const ok = confirm('¿Marcar esta tarea como completada? Este cambio no se puede revertir.')
      if (!ok) {
        await fetchTareas()
        return
      }
    }
  }
  try {
    await api.post('tareas/mover-columna', {
      id_tarea: tareaId,
      id_kanban
    })
    await refreshTareas()
  } catch (e) {
    console.error('Error al mover tarea:', e)
    await fetchTareas()
  }
}

// ——— Drag & drop ———

const onDragStart = (tarea) => {
  draggingTarea.value = tarea
}

const onDragEnd = () => {
  draggingTarea.value = null
  dragOverCol.value = null
}

const onDragOver = (colId) => {
  dragOverCol.value = colId
}

const onDragLeave = () => {
  dragOverCol.value = null
}

const onDrop = async (colId) => {
  dragOverCol.value = null
  if (!draggingTarea.value || draggingTarea.value.id_kanban === colId) {
    draggingTarea.value = null
    return
  }
  const tarea = draggingTarea.value
  draggingTarea.value = null
  await moverTarea(tarea.id, colId)
}

// ——— Editar tarea ———

const abrirEdicion = (tarea) => {
  tareaEditando.value = { ...tarea }
  modalEditAbierto.value = true
}

const cerrarEdicion = () => {
  modalEditAbierto.value = false
  tareaEditando.value = null
  errorEdicion.value = ''
}

const guardarEdicion = async () => {
  if (!tareaEditando.value?.titulo?.trim() || !tareaEditando.value?.responsable?.trim() || !tareaEditando.value?.id_sprint) return
  errorEdicion.value = ''

  // Validar horas reales si se mueve a la columna DONE
  if (columnas.value.length) {
    const ultima = columnas.value.reduce((max, c) => c.orden > max.orden ? c : max, columnas.value[0])
    const hr = tareaEditando.value.horas_reales
    if (tareaEditando.value.id_kanban === ultima.id && (hr === '' || hr === null || hr === undefined)) {
      errorEdicion.value = 'Debes ingresar las horas reales antes de marcar la tarea como completada.'
      return
    }
  }
  guardandoEdicion.value = true
  try {
    const t = tareaEditando.value
    const res = await api.post('tareas/actualizar', {
      id_tarea: t.id,
      titulo: t.titulo.trim(),
      descripcion: t.descripcion?.trim() || null,
      responsable: t.responsable.trim(),
      horas_estimadas: t.horas_estimadas !== '' && t.horas_estimadas !== null ? Number(t.horas_estimadas) : null,
      horas_reales: t.horas_reales !== '' && t.horas_reales !== null ? Number(t.horas_reales) : null,
      id_kanban: t.id_kanban,
      id_sprint: t.id_sprint || null
    })
    if (res.status === 200 && res.data.code === 200) {
      cerrarEdicion()
      await refreshTareas()
    }
  } catch (e) {
    console.error('Error al editar tarea:', e)
  } finally {
    guardandoEdicion.value = false
  }
}

// ——— Inicialización ———

onMounted(async () => {
  try {
    await Promise.all([fetchColumnas(), fetchSprints()])
    await fetchPropuesta()
    if (propuesta.value?.id_proyecto) {
      await fetchProyecto(propuesta.value.id_proyecto)
      await refreshTareas()
    }
  } finally {
    loading.value = false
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
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow: hidden;
}

/* ——— Header ——— */
.layout__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.layout__titles h2 {
  font-size: 20px;
  font-weight: 700;
  color: #2c425c;
  margin: 0 0 2px 0;
}

.layout__subtitle {
  font-size: 12px;
  color: #6b7280;
  margin: 0;
}

.btn-back {
  background: white;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  color: #374151;
  flex-shrink: 0;
  transition: background-color 0.15s ease;
}

.btn-back:hover {
  background-color: #f3f4f6;
}

/* ——— Top row (info + dashboard) ——— */
.top-row {
  display: flex;
  gap: 16px;
  align-items: stretch;
}

.top-row .info-card {
  flex: 1;
  min-width: 0;
  margin-bottom: 0;
}

/* ——— Mini dashboard de horas ——— */
.horas-dashboard {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 10px;
  min-width: 320px;
}

.horas-kpi {
  flex: 1;
  border-radius: 12px;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  border: 1px solid;
}

.horas-kpi--estimadas {
  background: #eff6ff;
  border-color: #bfdbfe;
}

.horas-kpi--reales {
  background: #f0fdf4;
  border-color: #bbf7d0;
}

.horas-kpi--innovacion {
  background: #faf5ff;
  border-color: #e9d5ff;
}

.horas-kpi--sprint {
  background: #fff7ed;
  border-color: #fed7aa;
}

.horas-kpi__label {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #6b7280;
}

.horas-kpi--estimadas .horas-kpi__valor {
  font-size: 22px;
  font-weight: 700;
  color: #2563eb;
  line-height: 1.1;
}

.horas-kpi--reales .horas-kpi__valor {
  font-size: 22px;
  font-weight: 700;
  color: #16a34a;
  line-height: 1.1;
}

.horas-kpi--innovacion .horas-kpi__valor {
  font-size: 22px;
  font-weight: 700;
  color: #7c3aed;
  line-height: 1.1;
}

.horas-kpi--sprint .horas-kpi__valor {
  font-size: 22px;
  font-weight: 700;
  color: #ea580c;
  line-height: 1.1;
}

.horas-kpi__valor--muted {
  color: #d1d5db !important;
  font-size: 20px !important;
}

.horas-kpi__sub {
  font-size: 10px;
  color: #9ca3af;
  margin-top: 1px;
}

/* ——— Info card ——— */
.info-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px 20px;
}

.info-card__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px 24px;
  margin-bottom: 12px;
}

.info-campo {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.info-campo__etiqueta {
  font-size: 10px;
  font-weight: 600;
  color: #9ca3af;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.info-campo__valor {
  font-size: 13px;
  color: #111827;
  font-weight: 500;
}

.info-campo__valor--tag {
  display: inline-block;
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #6ee7b7;
  border-radius: 999px;
  padding: 1px 10px;
  font-size: 11px;
  font-weight: 600;
  width: fit-content;
}

.info-campo__valor--muted {
  color: #9ca3af;
  font-weight: 400;
}

.info-card__resumen {
  border-top: 1px solid #f3f4f6;
  padding-top: 10px;
}

.info-card__resumen-texto {
  font-size: 13px;
  color: #374151;
  margin: 4px 0 0 0;
  line-height: 1.5;
}

/* ——— Split layout ——— */
.content-split {
  display: grid;
  grid-template-columns: 40% 60%;
  gap: 16px;
  flex: 1;
  min-height: 0;
}

.split-panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  min-height: 480px;
}

.split-panel__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.split-panel__title {
  font-size: 14px;
  font-weight: 700;
  color: #2c425c;
  margin: 0;
}

.criterios-guardando {
  font-size: 11px;
  color: #9ca3af;
  font-style: italic;
}

/* ——— Criterios panel (left) ——— */
.criterio-textarea {
  flex: 1;
  width: 100%;
  min-height: 200px;
  resize: none;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 13px;
  color: #374151;
  font-family: inherit;
  line-height: 1.6;
  box-sizing: border-box;
  transition: border-color 0.15s ease;
}

.criterio-textarea:focus {
  outline: none;
  border-color: #7ac789;
}

/* ——— Kanban panel (right) ——— */
.split-panel--right {
  padding: 16px 12px;
}

.kanban-header {
  margin-bottom: 12px;
}

/* ——— Sprint selector ——— */
.sprint-selector {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sprint-selector__label {
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
  white-space: nowrap;
}

.sprint-selector__select {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12px;
  color: #374151;
  background: #f9fafb;
  cursor: pointer;
  min-width: 110px;
  transition: border-color 0.15s ease;
}

.sprint-selector__select:focus {
  outline: none;
  border-color: #7ac789;
}

.kanban {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  height: 100%;
}

.kanban-col {
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: border-color 0.15s ease;
}

.kanban-col__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px 8px;
  border-bottom: 1px solid #e5e7eb;
}

.kanban-col__name {
  font-size: 12px;
  font-weight: 700;
  color: #374151;
}

.kanban-col__badge {
  background: #e5e7eb;
  color: #6b7280;
  border-radius: 999px;
  padding: 1px 8px;
  font-size: 11px;
  font-weight: 600;
}

.kanban-col__body {
  flex: 1;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
}

.kanban-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  cursor: grab;
  transition: box-shadow 0.15s ease, border-color 0.15s ease;
}

.kanban-card:hover {
  border-color: #7ac789;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.kanban-card:active {
  cursor: grabbing;
}

.kanban-card--dragging {
  opacity: 0.35;
  border: 1.5px dashed #7ac789;
}

.kanban-col__body--drag-over {
  background: #f0fdf4;
  outline: 2px dashed #7ac789;
  outline-offset: -4px;
  border-radius: 8px;
}

.kanban-card__titulo {
  font-size: 12px;
  font-weight: 600;
  color: #111827;
  margin: 0;
  line-height: 1.3;
}

.kanban-card__resp {
  font-size: 10px;
  color: #6b7280;
  margin: 0;
}

.kanban-card__estado-select {
  margin-top: 4px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 10px;
  color: #374151;
  padding: 2px 4px;
  background: #f9fafb;
  cursor: pointer;
  width: 100%;
}

.kanban-col__add {
  margin: 6px 8px 8px;
  border: 1.5px dashed #d1d5db;
  border-radius: 8px;
  background: transparent;
  color: #9ca3af;
  font-size: 12px;
  padding: 7px 0;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
  text-align: center;
}

.kanban-col__add:hover {
  border-color: #7ac789;
  color: #059669;
}

.kanban-col__add--green {
  background-color: #7ac789;
  border: none;
  color: #ffffff;
  font-weight: 600;
}

.kanban-col__add--green:hover {
  background-color: #5fb871;
  color: #ffffff;
  border: none;
}

/* ——— Sin proyecto ——— */
.no-proyecto {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 32px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.no-proyecto__texto {
  font-size: 14px;
  color: #6b7280;
  margin: 0;
}

/* ——— Estados vacíos ——— */
.estado-vacio {
  font-size: 14px;
  color: #6b7280;
  padding: 20px 0;
}

/* ——— Botones ——— */
.btn {
  border-radius: 8px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: opacity 0.15s ease;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn--primary {
  background-color: #7ac789;
  color: #ffffff;
}

.btn--primary:hover:not(:disabled) {
  background-color: #5fb871;
}

.btn--full {
  width: 100%;
}

/* ——— Modal ——— */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: #ffffff;
  border-radius: 14px;
  padding: 24px;
  width: 420px;
  max-width: 90vw;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.modal__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal__title {
  font-size: 16px;
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.modal__close {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 4px 12px;
  font-size: 12px;
  cursor: pointer;
  color: #374151;
}

.modal__close:hover {
  background: #f3f4f6;
}

.modal__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.form-input {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  color: #111827;
  font-family: inherit;
  transition: border-color 0.15s ease;
}

.form-input--textarea {
  resize: vertical;
  min-height: 72px;
}

.form-input:focus {
  outline: none;
  border-color: #7ac789;
}

.form-error {
  font-size: 12px;
  color: #b91c1c;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  padding: 8px 10px;
  margin-top: 4px;
}

.form-label--required {
  color: #dc2626;
  margin-left: 2px;
}

.form-input--error {
  border-color: #fca5a5 !important;
  background-color: #fff7f7;
}

.form-hint {
  font-size: 11px;
  color: #ef4444;
  margin-top: 3px;
}
</style>
