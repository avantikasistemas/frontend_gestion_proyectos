// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'

import DashboardView from '../views/DashboardView.vue'
import PropuestasListView from '../views/PropuestasListView.vue'
import PropuestaDetailView from '../views/PropuestaDetailView.vue'
import ProyectosView from '../views/ProyectosView.vue'
import ProyectoDetalleView from '../views/ProyectoDetalleView.vue'
import LoginView from '../views/LoginView.vue'
import ClasificacionView from '../views/ClasificacionView.vue'

const routes = [
    {
        path: '/login',
        name: 'login',
        component: LoginView,
        meta: { guest: true }
    },
    {
        path: '/',
        name: 'home',
        component: DashboardView,
        meta: { requiresAuth: true }
    },
    {
        path: '/propuestas',
        name: 'propuestas',
        component: PropuestasListView,
        meta: { requiresAuth: true }
    },
    {
        path: '/propuestas/:id',
        name: 'propuesta-detalle',
        component: PropuestaDetailView,
        meta: { requiresAuth: true }
    },
    {
        path: '/proyectos',
        name: 'proyectos',
        component: ProyectosView,
        meta: { 
            requiresAuth: true,
            requiresRole: 'DIRECTOR_INNOVACION'
        }
    },
    {
        path: '/proyectos/:id',
        name: 'proyecto-detalle',
        component: ProyectoDetalleView,
        meta: { 
            requiresAuth: true,
            requiresRole: 'DIRECTOR_INNOVACION'
        }
    },
    {
        path: '/clasificacion',
        name: 'clasificacion',
        component: ClasificacionView,
        meta: { 
            requiresAuth: true,
            requiresRole: 'DIRECTOR_INNOVACION' // Solo directores pueden acceder
        }
    },
    {
        path: '/:pathMatch(.*)*',
        redirect: '/'
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

router.beforeEach((to, from, next) => {
    // Verificar autenticación directamente desde localStorage
    const token = localStorage.getItem('token')
    const isAuthenticated = !!token
    
    // Obtener información del usuario
    const userStr = localStorage.getItem('user')
    const user = userStr ? JSON.parse(userStr) : null
    const userRole = user?.perfil?.codigo_perfil
    
    if (to.meta.requiresAuth && !isAuthenticated) {
        next({ name: 'login' })
    } else if (to.meta.guest && isAuthenticated) {
        next({ name: 'home' })
    } else if (to.meta.requiresRole && userRole !== to.meta.requiresRole) {
        // Si la ruta requiere un rol específico y el usuario no lo tiene, redirigir
        next({ name: 'home' })
    } else {
        next()
    }
})

export default router
