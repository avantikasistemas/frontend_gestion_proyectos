// src/services/api.js
import axios from 'axios'
import router from '../router'

// Crear instancia de Axios con configuración base
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL
})

// Interceptor de request: agregar token a todas las peticiones
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token')
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        return config
    },
    (error) => {
        return Promise.reject(error)
    }
)

// Interceptor de response: manejar errores de autenticación
api.interceptors.response.use(
    (response) => {
        return response
    },
    (error) => {

        // Si el error es 401 o 403 (no autorizado), el token expiró o es inválido
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            console.log('🔒 Sesión expirada, redirigiendo al login...')
            
            // Limpiar localStorage
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            
            // Redirigir al login solo si no estamos ya en login
            if (router.currentRoute.value.name !== 'login') {
                router.push({ name: 'login' })
            }
        }
        
        return Promise.reject(error)
    }
)

export default api
