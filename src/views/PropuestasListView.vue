<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">
      <header class="layout__header">
        <div class="layout__titles">
          <h2>Propuestas</h2>
          <p>
            Registra iniciativas de mejora y consulta su estado de revisión.
          </p>
        </div>

        <div class="layout__perfil">
          <span class="layout__perfil-label">Usuario: {{ user?.nombre }}</span>
          <span class="chip chip--active">
            {{ nombrePerfil }}
          </span>
        </div>
      </header>

      <section class="propuestas">
        <div class="propuestas__layout">
          <!-- COLUMNA IZQUIERDA: filtros + lista -->
          <div class="propuestas__left">
            <div class="propuestas__filters">
              <div class="propuestas__chips">
                <button
                  v-for="estado in estadosFiltro"
                  :key="estado.value"
                  class="filter-chip"
                  :class="{
                    'filter-chip--active': filtroEstado === estado.value
                  }"
                  @click="setEstadoFiltro(estado.value)"
                >
                  {{ estado.label }}
                </button>
              </div>

              <input
                v-model="filtroTexto"
                class="input"
                placeholder="Buscar por título o resumen..."
              />
            </div>

            <div class="propuestas__list">
              <div
                v-for="p in propuestas"
                :key="p.id"
                class="card"
                @click="openDetalle(p.id)"
              >
                <div class="card__header">
                  <div class="card__code">PRO-{{ p.codigo }}</div>
                  <span class="status-pill" :class="statusClass(p.nombre_estado)">
                    {{ p.nombre_estado }}
                  </span>
                </div>
                <div class="card__title">
                  {{ p.titulo }}
                </div>
                <p class="card__resumen">
                  {{ p.resumen }}
                </p>
                <div class="card__footer">
                  <span class="card__creado">
                    {{ p.nombre_creador }}
                  </span>
                  <span class="card__fecha">
                    {{ formatearFecha(p.created_at) }}
                  </span>
                </div>
              </div>

              <p
                v-if="!propuestas.length && !loadingPropuestas"
                class="propuestas__empty"
              >
                No hay propuestas con los filtros actuales.
              </p>
            </div>

            <!-- Paginación -->
            <div v-if="totalPaginas > 1" class="paginacion">
              <button 
                class="paginacion__btn" 
                :disabled="paginaActual === 1"
                @click="paginaAnterior"
              >
                ‹ Anterior
              </button>
              
              <div class="paginacion__info">
                Página {{ paginaActual }} de {{ totalPaginas }} ({{ totalPropuestas }} total)
              </div>
              
              <button 
                class="paginacion__btn" 
                :disabled="paginaActual === totalPaginas"
                @click="paginaSiguiente"
              >
                Siguiente ›
              </button>
            </div>
          </div>

          <!-- COLUMNA DERECHA: panel de nueva propuesta -->
          <div class="propuestas__right">
            <div class="panel">
              <div class="panel__header">
                <h3>Nueva Iniciativa de Innovación</h3>
                <p>
                  Crea una idea rápida. Luego el Director de Innovación la
                  revisará y cambiará el estado.
                </p>
              </div>

              <PropuestaForm />

              <div class="panel__tips">
                <h4>Tips para una buena propuesta</h4>
                <ul>
                  <li>Describe claramente el problema que quieres resolver.</li>
                  <li>Estima la cantidad de personas a las que impacta.</li>
                  <li>Marca los macroprocesos que se verán impactados.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, watch, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import Sidebar from '../components/layout/Sidebar.vue'
import PropuestaForm from '../components/propuestas/PropuestaForm.vue'
import api from '../services/api'

const router = useRouter()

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

// Cargar estados desde el endpoint
const estadosFiltro = ref([{ value: '', label: 'Todos' }])
const loadingEstados = ref(false)

const fetchEstados = async () => {
  loadingEstados.value = true
  try {
    const response = await api.post('estados-propuestas', {})

    if (response.status === 200 && response.data.code === 200) {
      // Agregar opción "Todos" al inicio
      const estados = response.data.data.map(estado => ({
        value: estado.id,
        label: estado.nombre
      }))
      estadosFiltro.value = [{ value: '', label: 'Todos' }, ...estados]
    }
  } catch (error) {
    console.error('Error al cargar estados:', error)
  } finally {
    loadingEstados.value = false
  }
}

// Cargar propuestas desde el backend
const propuestas = ref([])
const loadingPropuestas = ref(false)
const filtroEstado = ref('')
const filtroTexto = ref('')

// Paginación
const paginaActual = ref(1)
const totalPaginas = ref(1)
const totalPropuestas = ref(0)
const LIMITE_POR_PAGINA = 12

const fetchPropuestas = async () => {
  loadingPropuestas.value = true
  try {
    const filtros = {
      pagina: paginaActual.value,
      limite: LIMITE_POR_PAGINA
    }
    
    if (filtroEstado.value) {
      filtros.id_estado = filtroEstado.value
    }
    
    if (filtroTexto.value) {
      filtros.texto = filtroTexto.value
    }
    
    const response = await api.post('propuestas/listar', filtros)

    if (response.status === 200 && response.data.code === 200) {
      const data = response.data.data
      propuestas.value = data.propuestas
      totalPropuestas.value = data.paginacion.total
      totalPaginas.value = data.paginacion.total_paginas
      paginaActual.value = data.paginacion.pagina
    }
  } catch (error) {
    console.error('Error al cargar propuestas:', error)
  } finally {
    loadingPropuestas.value = false
  }
}

// Computed para filtrar propuestas localmente por texto si es necesario
const propuestasFiltradas = computed(() => {
  return propuestas.value
})

const setEstadoFiltro = (estado) => {
  filtroEstado.value = estado
  paginaActual.value = 1 // Resetear a página 1 al cambiar filtro
  fetchPropuestas()
}

// Métodos de paginación
const irAPagina = (pagina) => {
  if (pagina >= 1 && pagina <= totalPaginas.value) {
    paginaActual.value = pagina
    fetchPropuestas()
  }
}

const paginaAnterior = () => {
  if (paginaActual.value > 1) {
    irAPagina(paginaActual.value - 1)
  }
}

const paginaSiguiente = () => {
  if (paginaActual.value < totalPaginas.value) {
    irAPagina(paginaActual.value + 1)
  }
}

// Watch para recargar cuando cambia el filtro de texto (con debounce)
let timeoutId = null
watch(filtroTexto, () => {
  if (timeoutId) clearTimeout(timeoutId)
  timeoutId = setTimeout(() => {
    paginaActual.value = 1 // Resetear a página 1 al cambiar texto
    fetchPropuestas()
  }, 500)
})

const openDetalle = (id) => {
  router.push({ name: 'propuesta-detalle', params: { id } })
}

const formatearFecha = (fecha) => {
  if (!fecha) return ''
  const date = new Date(fecha)
  const dia = date.getDate().toString().padStart(2, '0')
  const mes = (date.getMonth() + 1).toString().padStart(2, '0')
  const anio = date.getFullYear()
  return `${dia}/${mes}/${anio}`
}

const statusClass = (estado) => {
  switch (estado) {
    case 'Borrador':
      return 'status-pill--draft'
    case 'Enviado':
      return 'status-pill--sent'
    case 'En revisión':
      return 'status-pill--review'
    case 'Aprobada':
      return 'status-pill--approved'
    case 'Rechazada':
      return 'status-pill--rejected'
    default:
      return ''
  }
}

// Escuchar evento de propuesta creada
const handlePropuestaCreada = () => {
  fetchPropuestas()
}

onMounted(() => {
  fetchEstados()
  fetchPropuestas()
  window.addEventListener('propuesta-creada', handlePropuestaCreada)
})

onUnmounted(() => {
  window.removeEventListener('propuesta-creada', handlePropuestaCreada)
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
  font-size: 20px;
  font-weight: 700;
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

.propuestas__layout {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1.1fr);
  gap: 18px;
}

.propuestas__left {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.propuestas__filters {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.propuestas__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-chip {
  border-radius: 999px;
  padding: 4px 10px;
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

.input {
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  padding: 6px 10px;
  font-size: 13px;
}

.propuestas__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 10px;
}

.card {
  background-color: #fcfcfc;
  border-radius: 14px;
  padding: 10px 12px;
  border: 1px solid #e5e7eb;
  cursor: pointer;
  transition: box-shadow 0.15s ease, transform 0.1s ease;
  display: flex;
  flex-direction: column;
  min-height: 160px;
}

.card:hover {
  box-shadow: 0 9px 20px rgba(15, 23, 42, 0.12);
  transform: translateY(-1px);
}

.card__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.card__code {
  font-size: 11px;
  font-weight: 600;
  color: #6b7280;
}

.card__title {
  font-size: 13px;
  font-weight: 600;
  color: #111827;
  margin-bottom: 4px;
}

.card__resumen {
  font-size: 12px;
  color: #4b5563;
  margin-bottom: 6px;
}

.card__footer {
  font-size: 11px;
  color: #6b7280;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px solid #f3f4f6;
}

.card__fecha {
  font-size: 10px;
  color: #9ca3af;
}

.status-pill {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 999px;
  background-color: #e5e7eb;
  color: #374151;
}

.status-pill--draft {
  background-color: #e5e7eb;
}

.status-pill--sent {
  background-color: #bfdbfe;
  color: #1d4ed8;
}

.status-pill--review {
  background-color: #fef3c7;
  color: #92400e;
}

.status-pill--approved {
  background-color: #bbf7d0;
  color: #15803d;
}

.status-pill--rejected {
  background-color: #fecaca;
  color: #b91c1c;
}

.propuestas__empty {
  font-size: 13px;
  color: #6b7280;
}

.paginacion {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
  padding: 12px;
  background-color: #f9fafb;
  border-radius: 8px;
}

.paginacion__btn {
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background-color: white;
  font-size: 12px;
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
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
}

.propuestas__right {
  position: relative;
}

.panel {
  position: sticky;
  top: 10px;
  background-color: #fcfcfc;
  border-radius: 16px;
  padding: 14px 14px 16px;
  border: 1px solid #e5e7eb;
}

.panel__header h3 {
  font-size: 15px;
  font-weight: 700;
  color: #2c425c;
}

.panel__header p {
  font-size: 12px;
  color: #6b7280;
  margin-top: 2px;
  margin-bottom: 10px;
}

.panel__tips {
  margin-top: 12px;
  border-top: 1px dashed #e5e7eb;
  padding-top: 8px;
}

.panel__tips h4 {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 4px;
  color: #2c425c;
}

.panel__tips ul {
  padding-left: 16px;
  font-size: 11px;
  color: #6b7280;
}
</style>
