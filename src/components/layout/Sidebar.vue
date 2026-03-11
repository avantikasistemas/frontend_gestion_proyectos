<template>
  <aside
    :class="['sidebar', isCollapsed ? 'sidebar--collapsed' : '']"
  >
    <div class="sidebar__header">
      <span v-if="!isCollapsed" class="sidebar__title">
        Avántika Proyectos
      </span>
      <button class="sidebar__collapse" @click="toggle">
        {{ isCollapsed ? '›' : '‹' }}
      </button>
    </div>

    <nav class="sidebar__nav">
      <RouterLink
        v-for="item in menu"
        :key="item.to"
        :to="item.to"
        class="sidebar__link"
      >
        <span class="sidebar__icon">{{ item.icon }}</span>
        <span v-if="!isCollapsed" class="sidebar__label">{{ item.label }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar__footer">
      <button class="sidebar__btn" @click="onToggleTheme">
        🌞 / 🌙
      </button>
      <button class="sidebar__btn" @click="handleLogout" title="Cerrar sesión">
        🚪
      </button>
    </div>
  </aside>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const isCollapsed = ref(false)
const toggleDarkMode = inject('toggleDarkMode', () => {})

// Obtener usuario del localStorage
const user = computed(() => {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : null
})

const esDirector = computed(() => {
  return user.value?.perfil?.codigo_perfil === 'DIRECTOR_INNOVACION'
})

const menu = computed(() => {
  const baseMenu = [
    { to: '/', label: 'Inicio', icon: '🏠' },
    { to: '/propuestas', label: 'Iniciativas', icon: '📄' }
  ]
  
  // Solo mostrar Proyectos si es Director de Innovación
  if (esDirector.value) {
    baseMenu.push(
      { to: '/clasificacion', label: 'Clasificación', icon: '📊' },
      { to: '/proyectos', label: 'Proyectos de Innovación', icon: '🚀' },
    )
  }
  
  return baseMenu
})

const toggle = () => {
  isCollapsed.value = !isCollapsed.value
}

const onToggleTheme = () => {
  toggleDarkMode()
}

const handleLogout = () => {
  // Limpiar localStorage y redirigir
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push({ name: 'login' })
}
</script>

<style scoped>
.sidebar {
  height: 100vh;
  width: 220px;
  background-color: #fcfcfc;
  border-right: 1px solid #a7adb1;
  display: flex;
  flex-direction: column;
}

.sidebar--collapsed {
  width: 60px;
}

.sidebar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
}

.sidebar__title {
  font-weight: 700;
  font-size: 14px;
  color: #2c425c;
}

.sidebar__collapse {
  border: none;
  background: none;
  cursor: pointer;
  font-size: 14px;
  color: #2c425c;
}

.sidebar__nav {
  flex: 1;
  padding: 8px 4px;
}

.sidebar__link {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  margin-bottom: 4px;
  border-radius: 8px;
  font-size: 14px;
  text-decoration: none;
  color: #2c425c;
}

.sidebar__link.router-link-active {
  background-color: #7ac78933;
}

.sidebar__icon {
  width: 20px;
  text-align: center;
}

.sidebar__footer {
  padding: 8px 10px;
  display: flex;
  justify-content: center;
}

.sidebar__btn {
  border-radius: 6px;
  border: 1px solid #a7adb1;
  background-color: #fcfcfc;
  cursor: pointer;
  font-size: 12px;
  padding: 4px 6px;
}
</style>
