<template>
  <div v-if="proyecto" class="panel">
    <header class="panel__header">
      <div>
        <h2 class="panel__title">{{ proyecto.titulo }}</h2>
        <p class="panel__subtitle">
          Estado:
          <select
            v-model="estadoLocal"
            class="panel__select-estado"
            @change="onCambiarEstadoProyecto"
          >
            <option value="En planeación">En planeación</option>
            <option value="En ejecución">En ejecución</option>
            <option value="En cierre">En cierre</option>
          </select>
        </p>
      </div>
      <div class="panel__progress">
        <span>Progreso</span>
        <div class="progress-bar">
          <div
            class="progress-bar__fill"
            :style="{ width: proyecto.progreso + '%' }"
          />
        </div>
        <span class="progress-bar__label">{{ proyecto.progreso }}%</span>
      </div>
    </header>

    <section class="panel__content">
      <!-- Criterios de aceptación -->
      <div class="panel__column">
        <h3 class="section-title">Criterios de aceptación</h3>
        <ul class="criteria-list">
          <li
            v-for="crit in proyecto.criteriosAceptacion"
            :key="crit.id"
            class="criteria-item"
          >
            <label class="criteria-item__label">
              <input
                type="checkbox"
                :checked="crit.cumplido"
                @change="toggleCriterio(proyecto.id, crit.id)"
              />
              <span :class="{ 'criteria-item__text--done': crit.cumplido }">
                {{ crit.descripcion }}
              </span>
            </label>
          </li>
        </ul>

        <form class="criteria-form" @submit.prevent="addCriterio">
          <input
            v-model="nuevoCriterio"
            class="criteria-form__input"
            placeholder="Nuevo criterio de aceptación..."
          />
          <button class="btn btn--secondary" type="submit">
            Agregar
          </button>
        </form>
      </div>

      <!-- Tareas -->
      <div class="panel__column">
        <h3 class="section-title">Tareas del proyecto</h3>

        <div class="tasks">
          <div
            v-for="tarea in proyecto.tareas"
            :key="tarea.id"
            class="task-item"
          >
            <div class="task-item__main">
              <div class="task-item__title">
                {{ tarea.titulo }}
              </div>
              <div class="task-item__meta">
                <span>Responsable: {{ tarea.responsable }}</span>
              </div>
            </div>
            <select
              v-model="estadosTareasLocales[tarea.id]"
              class="task-item__select"
              @change="onCambiarEstadoTarea(proyecto.id, tarea.id)"
            >
              <option value="Pendiente">Pendiente</option>
              <option value="En progreso">En progreso</option>
              <option value="Hecha">Hecha</option>
            </select>
          </div>

          <p v-if="!proyecto.tareas.length" class="tasks__empty">
            Aún no hay tareas en este proyecto.
          </p>
        </div>

        <form class="task-form" @submit.prevent="addTarea">
          <div class="task-form__grid">
            <div class="task-form__field">
              <label>Título de la tarea</label>
              <input
                v-model="nuevaTarea.titulo"
                class="task-form__input"
                placeholder="Ej. Diseñar flujo de aprobación"
              />
            </div>
            <div class="task-form__field">
              <label>Responsable</label>
              <input
                v-model="nuevaTarea.responsable"
                class="task-form__input"
                placeholder="Ej. Coordinador TIC"
              />
            </div>
          </div>
          <div class="task-form__actions">
            <button class="btn btn--primary" type="submit">
              Agregar tarea
            </button>
          </div>
        </form>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useProyectosStore } from '../../stores/proyectos'

const props = defineProps({
  proyectoId: {
    type: Number,
    required: true
  }
})

const proyectosStore = useProyectosStore()

const proyecto = computed(() =>
  proyectosStore.getById(props.proyectoId)
)

const estadoLocal = ref('En planeación')
const estadosTareasLocales = reactive({})

const nuevoCriterio = ref('')
const nuevaTarea = reactive({
  titulo: '',
  responsable: ''
})

watch(
  proyecto,
  (nuevo) => {
    if (!nuevo) return
    estadoLocal.value = nuevo.estadoProyecto
    // Cargar estados locales de tareas
    Object.keys(estadosTareasLocales).forEach(k => delete estadosTareasLocales[k])
    nuevo.tareas.forEach(t => {
      estadosTareasLocales[t.id] = t.estado
    })
  },
  { immediate: true }
)

const onCambiarEstadoProyecto = async () => {
  if (!proyecto.value) return
  await proyectosStore.updateEstadoProyecto(
    proyecto.value.id,
    estadoLocal.value
  )
}

const toggleCriterio = async (proyectoId, criterioId) => {
  await proyectosStore.toggleCriterio(proyectoId, criterioId)
}

const addCriterio = async () => {
  if (!proyecto.value) return
  if (!nuevoCriterio.value.trim()) {
    alert('Escribe un criterio de aceptación.')
    return
  }
  await proyectosStore.addCriterio(proyecto.value.id, nuevoCriterio.value.trim())
  nuevoCriterio.value = ''
}

const onCambiarEstadoTarea = async (proyectoId, tareaId) => {
  const nuevoEstado = estadosTareasLocales[tareaId]
  await proyectosStore.updateTareaEstado(proyectoId, tareaId, nuevoEstado)
}

const addTarea = async () => {
  if (!proyecto.value) return
  if (!nuevaTarea.titulo.trim() || !nuevaTarea.responsable.trim()) {
    alert('Título y responsable de la tarea son obligatorios.')
    return
  }

  await proyectosStore.addTarea(proyecto.value.id, {
    titulo: nuevaTarea.titulo.trim(),
    responsable: nuevaTarea.responsable.trim()
  })

  nuevaTarea.titulo = ''
  nuevaTarea.responsable = ''
}
</script>

<style scoped>
.panel {
  background-color: #fcfcfc;
  border-radius: 14px;
  padding: 14px;
  border: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.panel__header {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.panel__title {
  font-size: 16px;
  font-weight: 700;
  color: #111827;
}

.panel__subtitle {
  font-size: 12px;
  color: #6b7280;
  margin-top: 4px;
}

.panel__select-estado {
  margin-left: 4px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  font-size: 11px;
  padding: 3px 8px;
  background-color: #ffffff;
}

.panel__progress {
  min-width: 170px;
  font-size: 11px;
  color: #4b5563;
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-end;
}

.progress-bar {
  width: 140px;
  height: 8px;
  border-radius: 999px;
  background-color: #e5e7eb;
  overflow: hidden;
}

.progress-bar__fill {
  height: 100%;
  background-color: #7ac789;
  transition: width 0.15s ease;
}

.progress-bar__label {
  font-size: 11px;
  color: #111827;
}

.panel__content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.panel__column {
  background-color: #ffffff;
  border-radius: 12px;
  padding: 10px;
  border: 1px solid #e5e7eb;
}

.section-title {
  font-size: 13px;
  font-weight: 600;
  color: #2c425c;
  margin-bottom: 6px;
}

.criteria-list {
  list-style: none;
  padding: 0;
  margin: 0 0 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.criteria-item__label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #374151;
}

.criteria-item__text--done {
  text-decoration: line-through;
  color: #9ca3af;
}

.criteria-form {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}

.criteria-form__input {
  flex: 1;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  padding: 5px 8px;
  font-size: 12px;
}

.tasks {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.task-item {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  background-color: #f9fafb;
}

.task-item__main {
  flex: 1;
}

.task-item__title {
  font-size: 12px;
  font-weight: 600;
  color: #111827;
}

.task-item__meta {
  font-size: 11px;
  color: #6b7280;
  margin-top: 2px;
}

.task-item__select {
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  font-size: 11px;
  padding: 3px 6px;
  background-color: #ffffff;
}

.tasks__empty {
  font-size: 12px;
  color: #9ca3af;
}

.task-form {
  margin-top: 8px;
  border-top: 1px dashed #e5e7eb;
  padding-top: 8px;
}

.task-form__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 6px;
}

.task-form__field {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.task-form__field label {
  font-size: 11px;
  color: #6b7280;
}

.task-form__input {
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  padding: 5px 8px;
  font-size: 12px;
}

.task-form__actions {
  margin-top: 6px;
  display: flex;
  justify-content: flex-end;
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
}

.btn--secondary {
  background-color: white;
  color: #2c425c;
  border: 1px solid #a7adb1;
}
</style>
