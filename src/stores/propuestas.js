// src/stores/propuestas.js
import { defineStore } from 'pinia'
import { usePerfilStore } from './perfil'

let nextPropuestaId = 1011

export const usePropuestasStore = defineStore('propuestas', {
    state: () => ({
        items: [],
        loading: false,
        error: null,
        filters: {
            estado: '',
            texto: ''
        },
        macroprocesos: [
            { id: 1, nombre: 'DIRECCIONAMIENTO ESTRATÉGICO', abreviatura: 'DIR' },
            { id: 2, nombre: 'MERCADEO', abreviatura: 'MER' },
            { id: 3, nombre: 'VENTAS', abreviatura: 'VEN' },
            {
                id: 4,
                nombre: 'GESTIÓN DE COTIZACIONES',
                abreviatura: 'GEC'
            },
            { id: 5, nombre: 'ABASTECIMIENTO', abreviatura: 'ABA' },
            {
                id: 6,
                nombre: 'PRESTACIÓN DEL SERVICIO TÉCNICO',
                abreviatura: 'PST'
            },
            { id: 7, nombre: 'LOGÍSTICA', abreviatura: 'LOG' },
            {
                id: 8,
                nombre: 'GESTIÓN FINANCIERA',
                abreviatura: 'GEF'
            },
            { id: 9, nombre: 'CAPITAL HUMANO', abreviatura: 'CAH' },
            { id: 10, nombre: 'TIC', abreviatura: 'TIC' },
            { id: 11, nombre: 'INFRAESTRUCTURA', abreviatura: 'INF' },
            { id: 12, nombre: 'SIG', abreviatura: 'SIG' },
            {
                id: 13,
                nombre: 'SERVICIO AL CLIENTE',
                abreviatura: 'SAC'
            }
        ]
    }),
    getters: {
        filtradas: state => {
            let result = [...state.items]

            if (state.filters.estado) {
                result = result.filter(p => p.estado === state.filters.estado)
            }

            if (state.filters.texto) {
                const t = state.filters.texto.toLowerCase()
                result = result.filter(
                    p =>
                        p.titulo.toLowerCase().includes(t) ||
                        p.resumen.toLowerCase().includes(t)
                )
            }

            return result
        }
    },
    actions: {
        initDemoData() {
            if (this.items.length) return

            this.items = [
                {
                    id: 1003,
                    codigo: 'VEN-001',
                    titulo: 'Incremento de ventas regional Caribe',
                    resumen: 'Campaña de ventas enfocada en clientes clave del Caribe.',
                    estado: 'Borrador',
                    impacto: 70,
                    fechaCreacion: '2025-10-20T12:00:00Z',
                    fechaActualizacion: '2025-10-20T12:00:00Z',
                    creadoPor: 'Colaborador Avantika',
                    asignadoA: 'Director de Innovación',
                    proyectoId: null,
                    macroprocesos: [3], // VENTAS
                    motivoRechazo: null
                },
                {
                    id: 1004,
                    codigo: 'GEF-001',
                    titulo: 'Automatización de reportes financieros',
                    resumen: 'Reducir tiempos de cierre contable con automatización.',
                    estado: 'Enviado',
                    impacto: 85,
                    fechaCreacion: '2025-10-20T09:00:00Z',
                    fechaActualizacion: '2025-10-20T09:00:00Z',
                    creadoPor: 'Colaborador Avantika',
                    asignadoA: 'Director de Innovación',
                    proyectoId: null,
                    macroprocesos: [8], // GESTIÓN FINANCIERA
                    motivoRechazo: null
                },
                {
                    id: 1009,
                    codigo: 'LOG-001',
                    titulo: 'Optimización de rutas de logística',
                    resumen: 'Optimizar rutas de entrega y tiempos de despacho.',
                    estado: 'En revisión',
                    impacto: 90,
                    fechaCreacion: '2025-10-19T18:23:00Z',
                    fechaActualizacion: '2025-10-19T18:23:00Z',
                    creadoPor: 'Colaborador Avantika',
                    asignadoA: 'Director de Innovación',
                    proyectoId: null,
                    macroprocesos: [7], // LOGÍSTICA
                    motivoRechazo: null
                },
                {
                    id: 1008,
                    codigo: 'PST-001',
                    titulo: 'Mejoras en tiempos de respuesta del servicio técnico',
                    resumen:
                        'Implementar herramientas y procesos para reducir tiempos de atención.',
                    estado: 'Aprobada',
                    impacto: 75,
                    fechaCreacion: '2025-10-18T09:20:00Z',
                    fechaActualizacion: '2025-10-21T10:00:00Z',
                    creadoPor: 'Colaborador Avantika',
                    asignadoA: 'Director de Innovación',
                    proyectoId: 1,
                    macroprocesos: [6], // PRESTACIÓN DEL SERVICIO TÉCNICO
                    motivoRechazo: null
                },
                {
                    id: 1007,
                    codigo: 'SIG-001',
                    titulo: 'Proyecto de certificación SIG adicional',
                    resumen: 'Certificación adicional de procesos del Sistema Integrado.',
                    estado: 'Rechazada',
                    impacto: 60,
                    fechaCreacion: '2025-10-17T10:55:00Z',
                    fechaActualizacion: '2025-10-19T11:30:00Z',
                    creadoPor: 'Colaborador Avantika',
                    asignadoA: 'Director de Innovación',
                    proyectoId: null,
                    macroprocesos: [12], // SIG
                    motivoRechazo: 'Prioridad baja frente a otros proyectos.'
                },
                {
                    id: 1010,
                    codigo: 'TIC-001',
                    titulo: 'Automatización integral de procesos TIC',
                    resumen: 'Automatizar procesos de soporte, monitoreo y reportería.',
                    estado: 'Aprobada',
                    impacto: 95,
                    fechaCreacion: '2025-10-10T08:00:00Z',
                    fechaActualizacion: '2025-10-22T09:15:00Z',
                    creadoPor: 'Colaborador Avantika',
                    asignadoA: 'Director de Innovación',
                    proyectoId: 2,
                    macroprocesos: [10], // TIC
                    motivoRechazo: null
                }
            ]
        },

        async fetchPropuestas() {
            this.loading = true
            this.error = null
            try {
                this.initDemoData()
                await new Promise(resolve => setTimeout(resolve, 200))
            } catch (e) {
                this.error = 'Error cargando propuestas (demo)'
            } finally {
                this.loading = false
            }
        },

        async fetchMacroprocesos() {
            // Ya están en memoria, solo simulamos delay
            await new Promise(resolve => setTimeout(resolve, 50))
        },

        // Genera código tipo VEN-001, TIC-002, etc. según primer macroproceso
        generarCodigo(macroprocesosIds) {
            if (!macroprocesosIds || !macroprocesosIds.length) {
                return 'GEN-' + String(this.items.length + 1).padStart(3, '0')
            }

            const principalId = macroprocesosIds[0]
            const mp = this.macroprocesos.find(m => m.id === principalId)
            const abbr = mp ? mp.abreviatura : 'GEN'

            const existentesDeEseMacro = this.items.filter(
                p => p.codigo && p.codigo.startsWith(abbr + '-')
            )
            const siguienteNumero = existentesDeEseMacro.length + 1
            const numeroFormateado = String(siguienteNumero).padStart(3, '0')

            return `${abbr}-${numeroFormateado}`
        },

        async createPropuesta(payload) {
            const perfilStore = usePerfilStore()
            const ahora = new Date().toISOString()

            const codigoGenerado = this.generarCodigo(payload.macroprocesos)

            const nueva = {
                id: nextPropuestaId++,
                codigo: codigoGenerado,
                titulo: payload.titulo,
                resumen: payload.resumen,
                impacto: payload.impacto,
                estado: payload.accion === 'enviar' ? 'Enviado' : 'Borrador',
                fechaCreacion: ahora,
                fechaActualizacion: ahora,
                creadoPor: perfilStore.etiqueta,
                asignadoA: 'Director de Innovación',
                proyectoId: null,
                macroprocesos: payload.macroprocesos,
                motivoRechazo: null
            }

            this.items.unshift(nueva)
            return nueva
        },

        async updatePropuesta(id, data) {
            const idx = this.items.findIndex(p => p.id === id)
            if (idx === -1) return null
            const now = new Date().toISOString()
            this.items[idx] = {
                ...this.items[idx],
                ...data,
                fechaActualizacion: now
            }
            return this.items[idx]
        },

        async cambiarEstado(id, nuevoEstado, observaciones) {
            const idx = this.items.findIndex(p => p.id === id)
            if (idx === -1) return null

            const now = new Date().toISOString()
            const propuesta = this.items[idx]

            const updated = {
                ...propuesta,
                estado: nuevoEstado,
                fechaActualizacion: now
            }

            if (nuevoEstado === 'Rechazada') {
                updated.motivoRechazo = observaciones || ''
            }

            this.items[idx] = updated
            return updated
        },

        getById(id) {
            return this.items.find(p => p.id === Number(id)) || null
        }
    }
})
