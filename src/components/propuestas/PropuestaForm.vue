<template>
  <form class="form" @submit.prevent="onSubmit">
    <div class="form__grid">
      <div class="form__field">
        <label>Título</label>
        <input v-model="form.titulo" class="form__input" style="width: 579px;" />
      </div>
    </div>

    <div class="form__field">
      <label>Resumen</label>
      <textarea v-model="form.resumen" class="form__textarea" rows="3" />
    </div>

    <div class="form__field">
      <label>Macroprocesos impactados</label>
      <div class="form__chips">
        <!-- Checkbox "Todos" -->
        <label class="chip chip--all">
          <input
            type="checkbox"
            :checked="todosSeleccionados"
            @change="toggleTodos"
          />
          <span>TODOS</span>
        </label>
        
        <!-- Checkboxes individuales -->
        <label
          v-for="mp in macroprocesos"
          :key="mp.id"
          class="chip"
        >
          <input
            type="checkbox"
            :value="mp.id"
            v-model="form.macroprocesos"
          />
          <span>{{ mp.nombre }}</span>
        </label>
      </div>
    </div>

    <!-- Cuestionario de preguntas -->
    <div v-if="preguntas.length > 0" class="form__section">
      <h4 class="form__section-title">Cuestionario complementario</h4>
      <div
        v-for="pregunta in preguntas"
        :key="pregunta.id"
        class="form__field"
      >
        <label>
          {{ pregunta.pregunta }}
          <span v-if="pregunta.descripcion" class="form__hint">
            {{ pregunta.descripcion }}
          </span>
        </label>

        <!-- Pregunta 1: Input numérico (horas) -->
        <input
          v-if="pregunta.orden === 1"
          v-model.number="form.respuestas[pregunta.id]"
          type="number"
          min="0"
          step="0.5"
          class="form__input"
          placeholder="Ejemplo: 5 o 2.5 horas"
        />

        <!-- Pregunta 2: Dos inputs (personas y áreas) -->
        <div v-else-if="pregunta.orden === 2" class="form__grid-inline">
          <div class="form__field-inline">
            <label class="form__label-small">Cantidad de personas que impacta</label>
            <input
              v-model.number="form.respuestasExtras.pregunta2Personas"
              type="number"
              min="0"
              class="form__input"
              placeholder="Ej: 15"
            />
          </div>
          <div class="form__field-inline">
            <label class="form__label-small">Macroprocesos</label>
            <input
              :value="cantidadMacroprocesos"
              type="number"
              min="0"
              class="form__input"
              placeholder="Ej: 3"
              readonly
            />
          </div>
        </div>

        <!-- Pregunta 4: Input fecha -->
        <input
          v-else-if="pregunta.orden === 4"
          v-model="form.respuestas[pregunta.id]"
          type="date"
          class="form__input"
        />

        <!-- Preguntas 3 y 5: Textarea normal -->
        <textarea
          v-else
          v-model="form.respuestas[pregunta.id]"
          class="form__textarea"
          rows="2"
          :placeholder="`Respuesta a: ${pregunta.pregunta}`"
        />
      </div>
    </div>

    <div class="form__actions">
      <button
        type="button"
        class="btn btn--secondary"
        @click="onSubmitBorrador"
      >
        Guardar borrador
      </button>
      <button
        type="submit"
        class="btn btn--primary"
      >
        Enviar a revisión
      </button>
    </div>
  </form>
</template>

<script setup>
import { reactive, ref, onMounted, computed } from 'vue'
import api from '../../services/api'

// Cargar macroprocesos desde el endpoint
const macroprocesos = ref([])
const loadingMacroprocesos = ref(false)

// Cargar preguntas del cuestionario
const preguntas = ref([])
const loadingPreguntas = ref(false)

const fetchMacroprocesos = async () => {
  loadingMacroprocesos.value = true
  try {
    const response = await api.post('macroprocesos', {})

    if (response.status === 200 && response.data.code === 200) {
      macroprocesos.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar macroprocesos:', error)
  } finally {
    loadingMacroprocesos.value = false
  }
}

const fetchPreguntas = async () => {
  loadingPreguntas.value = true
  try {
    const response = await api.post('preguntas-propuestas', {})

    if (response.status === 200 && response.data.code === 200) {
      preguntas.value = response.data.data
    }
  } catch (error) {
    console.error('Error al cargar preguntas:', error)
  } finally {
    loadingPreguntas.value = false
  }
}

// Cargar datos al montar el componente
onMounted(() => {
  fetchMacroprocesos()
  fetchPreguntas()
})

const form = reactive({
  titulo: '',
  resumen: '',
  impacto: '',
  macroprocesos: [],
  respuestas: {},  // Objeto con id_pregunta: respuesta
  respuestasExtras: {
    pregunta2Personas: null,
    pregunta2Areas: null
  }
})

// Computed: verificar si todos los macroprocesos están seleccionados
const todosSeleccionados = computed(() => {
  return macroprocesos.value.length > 0 && 
         form.macroprocesos.length === macroprocesos.value.length
})

// Computed: cantidad de macroprocesos seleccionados
const cantidadMacroprocesos = computed(() => {
  return form.macroprocesos.length
})

// Función: seleccionar/deseleccionar todos
const toggleTodos = () => {
  if (todosSeleccionados.value) {
    // Si todos están seleccionados, deseleccionar todos
    form.macroprocesos = []
  } else {
    // Si no todos están seleccionados, seleccionar todos
    form.macroprocesos = macroprocesos.value.map(mp => mp.id)
  }
}

const reset = () => {
  form.titulo = ''
  form.resumen = ''
  form.macroprocesos = []
  form.respuestas = {}
  form.respuestasExtras = {
    pregunta2Personas: null,
    pregunta2Areas: null
  }
}

const create = async (accion) => {
  if (!form.titulo) {
    alert('El título es obligatorio.')
    return
  }
  if (!form.macroprocesos.length) {
    alert('Selecciona al menos un macroproceso.')
    return
  }

  try {
    // Obtener usuario del localStorage
    const userStr = localStorage.getItem('user')
    const user = userStr ? JSON.parse(userStr) : null
    
    if (!user) {
      alert('No se pudo identificar el usuario. Por favor, inicia sesión nuevamente.')
      return
    }

    // Buscar el ID de la pregunta 2 (orden === 2)
    const pregunta2 = preguntas.value.find(p => p.orden === 2)
    
    // Si hay valores en pregunta 2, combinarlos
    if (pregunta2 && (form.respuestasExtras.pregunta2Personas || cantidadMacroprocesos.value > 0)) {
      const personas = form.respuestasExtras.pregunta2Personas || 0
      const macroprocesos_count = cantidadMacroprocesos.value
      form.respuestas[pregunta2.id] = `${personas} personas en ${macroprocesos_count} macroprocesos`
    }
    
    // Formatear respuestas: convertir objeto {id_pregunta: respuesta} a array [{id_pregunta, respuesta}]
    const respuestasArray = Object.keys(form.respuestas).map(id_pregunta => ({
      id_pregunta: parseInt(id_pregunta),
      respuesta: form.respuestas[id_pregunta]?.toString() || ''
    })).filter(r => r.respuesta && r.respuesta.trim())  // Solo enviar respuestas con contenido
    
    const payload = {
      titulo: form.titulo,
      resumen: form.resumen,
      macroprocesos: form.macroprocesos,
      accion: accion, // 'borrador' | 'enviar'
      id_usuario: user.id,
      nombre_usuario: user.nombre,
      respuestas: respuestasArray
    }

    const response = await api.post('propuestas/crear', payload)

    if (response.status === 200 && response.data.code === 200) {
      reset()
      alert(
        accion === 'enviar'
          ? 'Propuesta enviada a revisión exitosamente.'
          : 'Propuesta guardada como borrador exitosamente.'
      )
      // Emitir evento para que la lista se actualice
      window.dispatchEvent(new CustomEvent('propuesta-creada'))
    } else {
      alert(response.data.message || 'Error al guardar la propuesta')
    }
  } catch (error) {
    console.error('Error al crear propuesta:', error)
    alert('Error al guardar la propuesta. Por favor, intenta nuevamente.')
  }
}

const onSubmit = () => create('enviar')
const onSubmitBorrador = () => create('borrador')
</script>

<style scoped>
.form {
  background-color: #ffffff;
  border-radius: 12px;
  padding: 12px;
  border: 1px solid #e5e7eb;
}

.form__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 0.8fr);
  gap: 8px;
}

.form__field {
  margin-bottom: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form__field label {
  font-size: 12px;
  color: #4b5563;
  font-weight: 500;
}

.form__section {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px dashed #e5e7eb;
}

.form__section-title {
  font-size: 14px;
  font-weight: 600;
  color: #2c425c;
  margin-bottom: 12px;
}

.form__hint {
  display: block;
  font-size: 11px;
  color: #9ca3af;
  font-weight: 400;
  margin-top: 2px;
  font-style: italic;
}

.form__grid-inline {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form__field-inline {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form__label-small {
  font-size: 11px;
  color: #6b7280;
  font-weight: 500;
}

.form__input,
.form__textarea {
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  padding: 6px 8px;
  font-size: 13px;
}

.form__textarea {
  resize: vertical;
}

.form__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  border-radius: 999px;
  border: 1px solid #a7adb1;
  background-color: #f9fafb;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.chip--all {
  background-color: #e0f2fe;
  border-color: #0284c7;
  font-weight: 600;
}

.chip--all:hover {
  background-color: #bae6fd;
}

.form__actions {
  margin-top: 10px;
  display: flex;
  gap: 8px;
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
