// src/stores/proyectos.js
import { defineStore } from 'pinia'
import { usePropuestasStore } from './propuestas'

let nextProyectoId = 3
let nextCriterioId = 100
let nextTareaId = 200

export const useProyectosStore = defineStore('proyectos', {
    state: () => ({
        items: [],
        loading: false,
        error: null,
        selectedProyectoId: null
    }),
    getters: {
        selectedProyecto(state) {
            return state.items.find(p => p.id === state.selectedProyectoId) || null
        }
    },
    actions: {
        initDemoData() {
            if (this.items.length) return

            this.items = [
                {
                    id: 1,
                    propuestaOrigenId: 1008,
                    titulo: 'Mejoras en tiempos de respuesta del servicio técnico',
                    estadoProyecto: 'En ejecución', // 'En planeación' | 'En ejecución' | 'En cierre'
                    progreso: 60,
                    criteriosAceptacion: [
                        {
                            id: nextCriterioId++,
                            descripcion: 'Tiempo promedio de respuesta < 4 horas',
                            cumplido: false
                        },
                        {
                            id: nextCriterioId++,
                            descripcion: 'Satisfacción de cliente >= 90%',
                            cumplido: false
                        }
                    ],
                    tareas: [
                        {
                            id: nextTareaId++,
                            titulo: 'Definir nuevo flujo de tickets',
                            responsable: 'Coordinador Servicio Técnico',
                            estado: 'Hecha' // 'Pendiente' | 'En progreso' | 'Hecha'
                        },
                        {
                            id: nextTareaId++,
                            titulo: 'Configurar métricas en herramienta de soporte',
                            responsable: 'Equipo TIC',
                            estado: 'En progreso'
                        },
                        {
                            id: nextTareaId++,
                            titulo: 'Capacitación al equipo técnico',
                            responsable: 'Capital Humano',
                            estado: 'Pendiente'
                        }
                    ]
                },
                {
                    id: 2,
                    propuestaOrigenId: 1010,
                    titulo: 'Automatización integral de procesos TIC',
                    estadoProyecto: 'En ejecución',
                    progreso: 40,
                    criteriosAceptacion: [
                        {
                            id: nextCriterioId++,
                            descripcion: 'Reducción de 30% en tiempo de atención TIC',
                            cumplido: false
                        }
                    ],
                    tareas: [
                        {
                            id: nextTareaId++,
                            titulo: 'Documentar procesos actuales',
                            responsable: 'Equipo TIC',
                            estado: 'Hecha'
                        },
                        {
                            id: nextTareaId++,
                            titulo: 'Diseñar flujos automatizados',
                            responsable: 'Coordinador TIC',
                            estado: 'En progreso'
                        }
                    ]
                }
            ]

            // Aseguramos que haya uno seleccionado por defecto
            if (!this.selectedProyectoId && this.items.length) {
                this.selectedProyectoId = this.items[0].id
            }
        },

        async fetchProyectos() {
            this.loading = true
            this.error = null
            try {
                this.initDemoData()
                await new Promise(resolve => setTimeout(resolve, 150))
            } catch (e) {
                this.error = 'Error cargando proyectos (demo)'
            } finally {
                this.loading = false
            }
        },

        selectProyecto(id) {
            this.selectedProyectoId = id
        },

        recalculateProgress(proyecto) {
            if (!proyecto.tareas || !proyecto.tareas.length) {
                proyecto.progreso = 0
                return
            }
            const total = proyecto.tareas.length
            const hechas = proyecto.tareas.filter(t => t.estado === 'Hecha').length
            proyecto.progreso = Math.round((hechas / total) * 100)
        },

        async addCriterio(proyectoId, descripcion) {
            const idx = this.items.findIndex(p => p.id === proyectoId)
            if (idx === -1) return null

            const criterio = {
                id: nextCriterioId++,
                descripcion,
                cumplido: false
            }

            this.items[idx].criteriosAceptacion.push(criterio)
            return criterio
        },

        async toggleCriterio(proyectoId, criterioId) {
            const proyecto = this.items.find(p => p.id === proyectoId)
            if (!proyecto) return null
            const crit = proyecto.criteriosAceptacion.find(c => c.id === criterioId)
            if (!crit) return null
            crit.cumplido = !crit.cumplido
            return crit
        },

        async addTarea(proyectoId, data) {
            const proyecto = this.items.find(p => p.id === proyectoId)
            if (!proyecto) return null

            const tarea = {
                id: nextTareaId++,
                titulo: data.titulo,
                responsable: data.responsable,
                estado: 'Pendiente'
            }

            proyecto.tareas.push(tarea)
            this.recalculateProgress(proyecto)
            return tarea
        },

        async updateTareaEstado(proyectoId, tareaId, nuevoEstado) {
            const proyecto = this.items.find(p => p.id === proyectoId)
            if (!proyecto) return null
            const tarea = proyecto.tareas.find(t => t.id === tareaId)
            if (!tarea) return null

            tarea.estado = nuevoEstado
            this.recalculateProgress(proyecto)
            return tarea
        },

        async updateEstadoProyecto(proyectoId, nuevoEstado) {
            const proyecto = this.items.find(p => p.id === proyectoId)
            if (!proyecto) return null
            proyecto.estadoProyecto = nuevoEstado
            return proyecto
        },

        // Crear proyecto desde una propuesta aprobada
        async createFromPropuesta(propuestaId) {
            const propuestasStore = usePropuestasStore()
            const propuesta = propuestasStore.getById(propuestaId)
            if (!propuesta) return null

            const nuevo = {
                id: nextProyectoId++,
                propuestaOrigenId: propuesta.id,
                titulo: propuesta.titulo,
                estadoProyecto: 'En planeación',
                progreso: 0,
                criteriosAceptacion: [],
                tareas: []
            }

            this.items.unshift(nuevo)

            // Marcamos la propuesta como que ya tiene proyecto
            await propuestasStore.updatePropuesta(propuesta.id, {
                proyectoId: nuevo.id
            })

            this.selectedProyectoId = nuevo.id
            return nuevo
        },

        getById(id) {
            return this.items.find(p => p.id === Number(id)) || null
        }
    }
})
