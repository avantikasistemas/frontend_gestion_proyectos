// src/stores/perfil.js
import { defineStore } from 'pinia'
import { useAuthStore } from './auth'

export const usePerfilStore = defineStore('perfil', {
    state: () => ({
        // Mantenemos un estado local si es necesario, pero preferimos leer del authStore
    }),
    getters: {
        // Mapeamos las propiedades del authStore para mantener compatibilidad
        perfil: () => {
            const auth = useAuthStore()
            if (auth.esDirector) return 'director'
            return 'colaborador'
        },
        esColaborador: () => {
            const auth = useAuthStore()
            // Si no hay usuario, asumimos colaborador por defecto o manejamos error
            return auth.esColaborador || !auth.esDirector
        },
        esDirector: () => {
            const auth = useAuthStore()
            return auth.esDirector
        },
        etiqueta: () => {
            const auth = useAuthStore()
            return auth.nombrePerfil
        }
    },
    actions: {
        setPerfil(perfil) {
            console.warn('setPerfil está obsoleto. El perfil se determina por el usuario autenticado.')
        }
    }
})
