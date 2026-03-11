<template>
  <div class="layout">
    <Sidebar />
    <main class="layout__main">
      <header class="layout__header">
        <div class="layout__titles">
          <h2>Iniciativas</h2>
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
        <div class="panel">
          <div class="panel__header">
            <h3>Nueva Iniciativa</h3>
            <p>
              Crea una idea rápida. Luego el Director de Innovación la
              revisará y cambiará el estado.
            </p>
          </div>

          <PropuestaForm />

        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Sidebar from '../components/layout/Sidebar.vue'
import PropuestaForm from '../components/propuestas/PropuestaForm.vue'

const user = computed(() => {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : null
})

const nombrePerfil = computed(() => {
  return user.value?.perfil?.nombre_perfil || 'Sin Perfil'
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

.panel {
  background-color: #fcfcfc;
  border-radius: 16px;
  padding: 14px 14px 16px;
  border: 1px solid #e5e7eb;
  width: 100%;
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
