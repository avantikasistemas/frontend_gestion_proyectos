import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
    state: () => ({
        token: localStorage.getItem('token') || null,
        user: JSON.parse(localStorage.getItem('user')) || null,
        loading: false,
        error: null
    }),
    getters: {
        isAuthenticated: (state) => !!state.token,
        currentUser: (state) => state.user,
        // Helpers de perfil
        esDirector: (state) => state.user?.perfil?.codigo_perfil === 'DIRECTOR_INNOVACION',
        esColaborador: (state) => state.user?.perfil?.codigo_perfil === 'COLABORADOR',
        nombrePerfil: (state) => state.user?.perfil?.nombre_perfil || 'Sin Perfil'
    },
    actions: {
        setAuth(data) {
            this.token = data.token
            this.user = {
                id: data.id,
                email: data.email,
                nombre: data.nombre,
                perfil: data.perfil,
                is_admin: data.is_admin
            }
            localStorage.setItem('token', this.token)
            localStorage.setItem('user', JSON.stringify(this.user))
        },
        logout() {
            this.token = null
            this.user = null
            localStorage.removeItem('token')
            localStorage.removeItem('user')
        }
    }
})
