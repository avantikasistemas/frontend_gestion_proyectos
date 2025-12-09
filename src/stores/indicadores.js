import { defineStore } from 'pinia'
import api from '../services/api'

export const useIndicadoresStore = defineStore('indicadores', {
    state: () => ({
        datos: null,
        loading: false,
        error: null
    }),
    actions: {
        async fetchMensuales(anio, mes) {
            this.loading = true
            this.error = null
            try {
                const res = await api.get('/indicadores/mensuales', {
                    params: { anio, mes }
                })
                this.datos = res.data
            } catch (e) {
                this.error =
                    e.response?.data?.detail || 'Error cargando indicadores mensuales'
            } finally {
                this.loading = false
            }
        }
    }
})
