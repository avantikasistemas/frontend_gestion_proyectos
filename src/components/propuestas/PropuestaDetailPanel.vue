<template>
  <div v-if="propuesta" class="panel">
    <div class="panel__header">
      <div>
        <h2 class="panel__title">
          {{ propuesta.titulo }}
        </h2>
        <p class="panel__subtitle">
          Código: <strong>PRO-{{ propuesta.codigo }}</strong> ·
          Estado: <span class="tag">{{ propuesta.nombre_estado }}</span>
        </p>
      </div>
      <div class="panel__meta">
        <span v-if="propuesta.impacto">Impacto: {{ propuesta.impacto }} personas</span>
        <span>Creado por: {{ propuesta.nombre_creador }}</span>
      </div>
    </div>

    <p class="panel__resumen">
      {{ propuesta.resumen || 'Sin descripción' }}
    </p>

    <div class="panel__macro">
      <span class="panel__macro-label">Macroprocesos:</span>
      <span
        v-for="mp in propuesta.macroprocesos"
        :key="mp.id"
        class="tag tag--outline"
      >
        {{ mp.nombre }}
      </span>
      <span v-if="!propuesta.macroprocesos || propuesta.macroprocesos.length === 0" class="panel__macro-label">
        No especificados
      </span>
    </div>

    <!-- Respuestas del cuestionario -->
    <div v-if="propuesta.respuestas && propuesta.respuestas.length > 0" class="panel__section">
      <h3 class="panel__section-title">Cuestionario complementario</h3>
      <div
        v-for="respuesta in propuesta.respuestas"
        :key="respuesta.id_pregunta"
        class="panel__respuesta"
      >
        <div class="panel__pregunta">
          <strong>{{ respuesta.pregunta }}</strong>
          <span v-if="respuesta.descripcion" class="panel__pregunta-desc">
            {{ respuesta.descripcion }}
          </span>
        </div>
        <div class="panel__respuesta-texto">
          {{ respuesta.respuesta }}
        </div>
      </div>
    </div>

    <div
      v-if="esDirector && !estaRechazada && !estaAprobada"
      class="panel__acciones"
    >
      <h3 class="panel__section-title">Revisión (solo Director de Innovación)</h3>

      <div class="panel__estado-grid">
        <button
          class="btn btn--ghost"
          @click="cambiar('En revisión')"
          :disabled="cambiandoEstado"
        >
          {{ cambiandoEstado ? 'Procesando...' : 'Marcar "En revisión"' }}
        </button>
        <button
          class="btn btn--success"
          @click="cambiar('Aprobada')"
          :disabled="cambiandoEstado"
        >
          {{ cambiandoEstado ? 'Procesando...' : 'Aprobar' }}
        </button>
        <div class="panel__rechazo">
          <textarea
            v-model="observacionesRechazo"
            class="panel__textarea"
            rows="2"
            placeholder="Motivo de rechazo (obligatorio)..."
            :disabled="cambiandoEstado"
          />
          <button
            class="btn btn--danger"
            @click="cambiar('Rechazada')"
            :disabled="cambiandoEstado"
          >
            {{ cambiandoEstado ? 'Procesando...' : 'Rechazar' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="estaRechazada" class="panel__mensaje-bloqueado">
      <strong>⚠️ Propuesta rechazada</strong>
      <p>Esta propuesta está en estado rechazado y no puede cambiar de estado.</p>
    </div>

    <div v-if="estaAprobada" class="panel__mensaje-bloqueado panel__mensaje-bloqueado--success">
      <strong>✓ Propuesta aprobada</strong>
      <p>Esta propuesta está aprobada.</p>
    </div>

    <div v-if="propuesta.motivo_rechazo" class="panel__rechazo-info">
      <strong>Motivo de rechazo:</strong> {{ propuesta.motivo_rechazo }}
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import api from '../../services/api'

const props = defineProps({
  propuesta: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['propuesta-actualizada'])

// Leer usuario del localStorage
const user = computed(() => {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : null
})

const esDirector = computed(() => {
  return user.value?.perfil?.codigo_perfil === 'DIRECTOR_INNOVACION'
})

// Verificar si la propuesta está rechazada
const estaRechazada = computed(() => {
  return props.propuesta?.codigo_estado === 'RECHAZADA' || 
         props.propuesta?.nombre_estado === 'Rechazada'
})

// Verificar si la propuesta está aprobada
const estaAprobada = computed(() => {
  return props.propuesta?.codigo_estado === 'APROBADA' || 
         props.propuesta?.nombre_estado === 'Aprobada'
})

const observacionesRechazo = ref('')
const cambiandoEstado = ref(false)

// Mapa de nombres a códigos de estado
const estadoCodigos = {
  'En revisión': 'EN_REVISION',
  'Aprobada': 'APROBADA',
  'Rechazada': 'RECHAZADA'
}

const cambiar = async (nuevoEstado) => {
  if (!props.propuesta) return

  // Validar motivo de rechazo
  if (nuevoEstado === 'Rechazada') {
    if (!observacionesRechazo.value.trim()) {
      alert('Debes especificar el motivo de rechazo.')
      return
    }
  }

  // Confirmación
  const confirmar = confirm(`¿Estás seguro de cambiar el estado a "${nuevoEstado}"?`)
  if (!confirmar) return

  cambiandoEstado.value = true
  
  try {
    const codigoEstado = estadoCodigos[nuevoEstado]
    
    const payload = {
      id_propuesta: props.propuesta.id,
      codigo_estado: codigoEstado,
      motivo_rechazo: nuevoEstado === 'Rechazada' ? observacionesRechazo.value : null
    }

    const response = await api.post('propuestas/cambiar-estado', payload)

    if (response.status === 200 && response.data.code === 200) {
      alert(`Estado cambiado a "${nuevoEstado}" exitosamente`)
      observacionesRechazo.value = ''
      
      // Emitir evento para recargar la propuesta reactivamente
      emit('propuesta-actualizada')
    } else {
      alert(response.data.message || 'Error al cambiar el estado')
    }
  } catch (error) {
    console.error('Error al cambiar estado:', error)
    alert('Error al cambiar el estado. Por favor, intenta nuevamente.')
  } finally {
    cambiandoEstado.value = false
  }
}
</script>

<style scoped>
.panel {
  background-color: #fcfcfc;
  border-radius: 12px;
  padding: 16px;
  border: 1px solid #a7adb1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.panel__header {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.panel__title {
  font-size: 16px;
  font-weight: 700;
  color: #2c425c;
}

.panel__subtitle {
  font-size: 12px;
  color: #6b7280;
  margin-top: 2px;
}

.panel__meta {
  font-size: 12px;
  color: #6b7280;
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: right;
}

.panel__resumen {
  font-size: 13px;
  color: #374151;
}

.panel__macro {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.panel__macro-label {
  font-size: 12px;
  color: #4b5563;
}

.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-size: 11px;
  border-radius: 999px;
  background-color: #7ac78933;
  color: #2c425c;
}

.tag--outline {
  background-color: #fcfcfc;
  border: 1px solid #a7adb1;
}

.panel__section {
  border-top: 1px solid #e5e7eb;
  padding-top: 12px;
  margin-top: 12px;
}

.panel__section-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #2c425c;
}

.panel__respuesta {
  margin-bottom: 12px;
  padding: 10px;
  background-color: #f9fafb;
  border-radius: 8px;
  border-left: 3px solid #7ac789;
}

.panel__pregunta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 6px;
}

.panel__pregunta strong {
  font-size: 12px;
  color: #2c425c;
}

.panel__pregunta-desc {
  font-size: 11px;
  color: #6b7280;
  font-style: italic;
}

.panel__respuesta-texto {
  font-size: 12px;
  color: #374151;
  line-height: 1.5;
  white-space: pre-wrap;
}

.panel__acciones {
  border-top: 1px solid #e5e7eb;
  padding-top: 10px;
}

.panel__section-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}

.panel__estado-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.panel__rechazo {
  grid-column: 1 / -1;
  display: flex;
  gap: 6px;
  align-items: flex-start;
}

.panel__textarea {
  flex: 1;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  padding: 6px 8px;
  font-size: 12px;
}

.panel__rechazo-info {
  font-size: 12px;
  color: #b91c1c;
  background-color: #fee2e2;
  border-radius: 8px;
  padding: 6px 8px;
}

.panel__mensaje-bloqueado {
  font-size: 12px;
  color: #d97706;
  background-color: #fef3c7;
  border-radius: 8px;
  padding: 10px 12px;
  border-left: 3px solid #f59e0b;
  margin-top: 12px;
}

.panel__mensaje-bloqueado strong {
  display: block;
  margin-bottom: 4px;
  font-size: 13px;
}

.panel__mensaje-bloqueado p {
  margin: 0;
}

.panel__mensaje-bloqueado--success {
  color: #065f46;
  background-color: #d1fae5;
  border-left-color: #10b981;
}

.btn {
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  cursor: pointer;
  border: none;
}

.btn--ghost {
  background-color: white;
  border: 1px solid #a7adb1;
  color: #2c425c;
}

.btn--success {
  background-color: #7ac789;
  color: white;
}

.btn--danger {
  background-color: #e11d48;
  color: white;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>



<!-- WITH clientes_base AS (SELECT nit_real, nit, nombres AS nombre_cliente, id_zona, zona, id_sector, sector, id_subsector1 AS id_subsector, subsector1 AS subsector, id_tipo_empresa, tipo_empresa, vendedor, 
                                                                  nombre_vendedor, fecha_creacion, total_cotizaciones, valor_total_cotizaciones, fecha_ultima_cotizacion, total_pedidos, valor_total_pedidos, fecha_ultimo_pedido, hitrate_porcentaje
                                                FROM     dbo.v_proyecta_terceros_segmentacion AS s), cmp_mes AS
    (SELECT mes, nit_cliente, nombre_cliente, CAST(CASE WHEN c.promedio_mensual_2021_a_2024 IS NULL OR
                       c.promedio_mensual_2021_a_2024 = '' THEN '0' ELSE REPLACE(REPLACE(c.promedio_mensual_2021_a_2024, '.', ''), ',', '.') END AS FLOAT) AS promedio_mensual_2021_a_2024, CAST(CASE WHEN c.valor_total_pedidos_2025 IS NULL OR
                       c.valor_total_pedidos_2025 = '' THEN '0' ELSE REPLACE(REPLACE(c.valor_total_pedidos_2025, '.', ''), ',', '.') END AS FLOAT) AS valor_total_pedidos_2025
     FROM      dbo.v_proyecta_comparativo_ano_actual_vs_promedio_mes_4y AS c), pedidos_proj_2025 AS
    (SELECT mes, nit_cliente, nombre_cliente, CAST(CASE WHEN p.valor_proj_promedio IS NULL OR
                       p.valor_proj_promedio = '' THEN '0' ELSE REPLACE(REPLACE(p.valor_proj_promedio, '.', ''), ',', '.') END AS FLOAT) AS valor_proj_promedio, CAST(CASE WHEN p.valor_proj_ultimo_anio IS NULL OR
                       p.valor_proj_ultimo_anio = '' THEN '0' ELSE REPLACE(REPLACE(p.valor_proj_ultimo_anio, '.', ''), ',', '.') END AS FLOAT) AS valor_proj_ultimo_anio, CAST(CASE WHEN p.valor_base_mayor IS NULL OR
                       p.valor_base_mayor = '' THEN '0' ELSE REPLACE(REPLACE(p.valor_base_mayor, '.', ''), ',', '.') END AS FLOAT) AS valor_base_mayor, origen_base_mayor, CAST(CASE WHEN p.valor_sf_proyectado IS NULL OR
                       p.valor_sf_proyectado = '' THEN '0' ELSE REPLACE(REPLACE(p.valor_sf_proyectado, '.', ''), ',', '.') END AS FLOAT) AS valor_sf_proyectado_2026, CAST(CASE WHEN p.valor_total_proyectado IS NULL OR
                       p.valor_total_proyectado = '' THEN '0' ELSE REPLACE(REPLACE(p.valor_total_proyectado, '.', ''), ',', '.') END AS FLOAT) AS valor_total_proyectado_2026
     FROM      dbo.v_proyecta_pedidos_mensual_proyectado AS p), cot_base_historica AS
    (SELECT YEAR(dp.fecha) AS anio, MONTH(dp.fecha) AS mes, t.nit AS nit_cliente, SUM(dp.valor_total) AS total_mes_anio
     FROM      dbo.documentos_ped AS dp INNER JOIN
                       dbo.terceros AS t ON dp.nit = t.nit LEFT OUTER JOIN
                       dbo.terceros_2 AS l ON l.concepto_2 = t.concepto_2
     WHERE   (dp.sw = 2) AND (dp.fecha >= '20210101') AND (dp.fecha <= '20241231') AND (t.concepto_1 IN (2, 3)) AND (l.activo = 'S') AND (t.bloqueo = 0) AND (t.concepto_12 IN ('10', '20', '30', '40')) AND (t.concepto_16 IN ('1', '2', '3', '4', '5', '6')) AND 
                       (l.descripcion LIKE '%LINEA 2%')
     GROUP BY YEAR(dp.fecha), MONTH(dp.fecha), t.nit), cot_promedio_por_mes_cliente AS
    (SELECT mes, nit_cliente, ROUND(SUM(total_mes_anio) * 1.0 / COUNT(DISTINCT anio), 2) AS promedio_cot_mensual
     FROM      cot_base_historica
     GROUP BY mes, nit_cliente), cotizaciones_2025 AS
    (SELECT MONTH(dp.fecha) AS mes, t.nit AS nit_cliente, SUM(dp.valor_total) AS valor_total_cot_2025
     FROM      dbo.documentos_ped AS dp INNER JOIN
                       dbo.terceros AS t ON dp.nit = t.nit LEFT OUTER JOIN
                       dbo.terceros_2 AS l ON l.concepto_2 = t.concepto_2
     WHERE   (dp.sw = 2) AND (dp.fecha >= '20250101') AND (dp.fecha <= '20251231') AND (t.concepto_1 IN (2, 3)) AND (l.activo = 'S') AND (t.bloqueo = 0) AND (t.concepto_12 IN ('10', '20', '30', '40')) AND (t.concepto_16 IN ('1', '2', '3', '4', '5', '6')) AND 
                       (l.descripcion LIKE '%LINEA 2%')
     GROUP BY MONTH(dp.fecha), t.nit), cot_mes AS
    (SELECT cpm.mes, cpm.nit_cliente, cpm.promedio_cot_mensual, ISNULL(c25.valor_total_cot_2025, 0) AS valor_total_cot_2025
     FROM      cot_promedio_por_mes_cliente AS cpm LEFT OUTER JOIN
                       cotizaciones_2025 AS c25 ON c25.mes = cpm.mes AND c25.nit_cliente = cpm.nit_cliente), hit_rate_cli_zona AS
    (SELECT ano, nit, nombre_cliente, id_zona, id_sector, sector, hit_rate_cliente, hit_rate_zona, hit_rate_sector, hitrate_mayor, origen_hitrate_mayor
     FROM      dbo.v_proyecta_hit_rate_comparativo_cliente_zona AS h
     WHERE   (ano = 2025)), sf_2026 AS
    (SELECT nit, MONTH(fecha_cierre) AS mes, SUM(valor_proyectado) AS valor_sf_2026
     FROM      dbo.v_proyecta_oportunidades_abiertas_sf_proyectadas AS o
     WHERE   (fecha_cierre >= '20260101') AND (fecha_cierre < '20270101')
     GROUP BY nit, MONTH(fecha_cierre)), macro AS
    (SELECT ano_proyeccion, ROUND(ipc_proyectado, 2) AS ipc_proyectado, ROUND(pib_proyectado, 2) AS pib_proyectado, ROUND(devaluacion_proyectada, 2) AS devaluacion_proyectada, ROUND(aumento_salario_minimo, 2) 
                       AS aumento_salario_minimo, ROUND(crecimiento_avantika, 2) AS crecimiento_avantika
     FROM      dbo.proyecta_variables_macroeconomicas
     WHERE   (ano_proyeccion = 2026)), crecimiento_sector AS
    (SELECT anio, sector, ROUND(sector_porcentaje, 2) AS sector_porcentaje, ROUND(hitrate, 2) AS hitrate_sector
     FROM      dbo.proyecta_sectores_porcentajes
     WHERE   (anio = 2026)), crecimiento_subsector AS
    (SELECT anio, sector, subsector, ROUND(sector_porcentaje, 2) AS sector_porcentaje, ROUND(subsector_porcentaje, 2) AS subsector_porcentaje
     FROM      dbo.proyecta_subsectores_porcentajes
     WHERE   (anio = 2026)), crecimiento_cliente AS
    (SELECT nit, ROUND(porcentaje_sector, 2) AS porcentaje_sector_cliente, ROUND(porcentaje_subsector, 2) AS porcentaje_subsector_cliente, ROUND(porcentaje_cliente, 2) AS porcentaje_cliente
     FROM      dbo.proyecta_terceros_crecimiento
     WHERE   (anio = 2026)), crecimiento_final AS
    (SELECT cb.nit, m.ipc_proyectado, m.pib_proyectado, m.devaluacion_proyectada, m.aumento_salario_minimo, m.crecimiento_avantika, cs.sector_porcentaje AS crecimiento_sector, css.subsector_porcentaje AS crecimiento_subsector, 
                       cc.porcentaje_cliente AS crecimiento_cliente, CASE WHEN cc.porcentaje_cliente IS NOT NULL THEN cc.porcentaje_cliente WHEN css.subsector_porcentaje IS NOT NULL 
                       THEN css.subsector_porcentaje WHEN cs.sector_porcentaje IS NOT NULL THEN cs.sector_porcentaje ELSE m.crecimiento_avantika END AS crecimiento_aplicado
     FROM      clientes_base AS cb CROSS JOIN
                       macro AS m LEFT OUTER JOIN
                       crecimiento_sector AS cs ON CAST(cs.sector AS VARCHAR(10)) = cb.id_sector LEFT OUTER JOIN
                       crecimiento_subsector AS css ON CAST(css.subsector AS VARCHAR(10)) = cb.id_subsector LEFT OUTER JOIN
                       crecimiento_cliente AS cc ON cc.nit = cb.nit), meses AS
    (SELECT 1 AS mes
     UNION ALL
     SELECT 2 AS Expr1
     UNION ALL
     SELECT 3 AS Expr1
     UNION ALL
     SELECT 4 AS Expr1
     UNION ALL
     SELECT 5 AS Expr1
     UNION ALL
     SELECT 6 AS Expr1
     UNION ALL
     SELECT 7 AS Expr1
     UNION ALL
     SELECT 8 AS Expr1
     UNION ALL
     SELECT 9 AS Expr1
     UNION ALL
     SELECT 10 AS Expr1
     UNION ALL
     SELECT 11 AS Expr1
     UNION ALL
     SELECT 12 AS Expr1), base_proyeccion AS
    (SELECT cb.nit_real, cb.nit, cb.nombre_cliente, mm.mes, cb.id_zona, cb.zona, cb.id_sector, cb.sector, cb.id_subsector, cb.subsector, cb.id_tipo_empresa, cb.tipo_empresa, cb.vendedor, cb.nombre_vendedor, 
                       cf.ipc_proyectado AS ipc_proyectado_2026, cf.pib_proyectado AS pib_proyectado_2026, cf.devaluacion_proyectada AS devaluacion_proyectada_2026, cf.aumento_salario_minimo AS aumento_salarial_2026, 
                       cf.crecimiento_avantika AS crecimiento_avantika_2026, cf.crecimiento_sector AS crecimiento_sector_2026, cf.crecimiento_subsector AS crecimiento_subsector_2026, cf.crecimiento_cliente AS crecimiento_cliente_2026, 
                       cf.crecimiento_aplicado AS crecimiento_final_2026, ISNULL(cmp.promedio_mensual_2021_a_2024, 0) AS promedio_pedidos_mes_2021_2024, ISNULL(cmp.valor_total_pedidos_2025, 0) AS pedidos_mes_2025, 
                       ISNULL(pproj.valor_proj_promedio, 0) AS proyectado_mes_con_promedio, ISNULL(pproj.valor_proj_ultimo_anio, 0) AS proyectado_mes_con_ultimo_anio, ISNULL(pproj.valor_base_mayor, 0) AS valor_base_mayor, 
                       pproj.origen_base_mayor, ISNULL(pproj.valor_sf_proyectado_2026, 0) AS valor_sf_proyectado_2026, ISNULL(pproj.valor_total_proyectado_2026, 0) AS valor_total_proyectado_2026, ROUND(ISNULL(cot.promedio_cot_mensual, 0), 2) 
                       AS promedio_cotizaciones_mes_2021_2024, ISNULL(cot.valor_total_cot_2025, 0) AS cotizaciones_mes_2025, ISNULL(hr.hit_rate_cliente, 0) AS hit_rate_cliente, ISNULL(hr.hit_rate_zona, 0) AS hit_rate_zona, ISNULL(hr.hit_rate_sector, 0) 
                       AS hit_rate_sector, ISNULL(hr.hitrate_mayor, 0) AS hit_rate_aplicado_pedido, hr.origen_hitrate_mayor AS origen_hit_rate_aplicado, ISNULL(sf.valor_sf_2026, 0) AS proyecto_salesforces_2026, 
                       CASE WHEN hr.hitrate_mayor IS NOT NULL THEN ISNULL(sf.valor_sf_2026, 0) * (ISNULL(hr.hitrate_mayor, 0) / 100.0) ELSE ISNULL(sf.valor_sf_2026, 0) END AS proyectado_salesforces_ajustado, 
                       ISNULL(pproj.valor_total_proyectado_2026, 0) AS base_pedidos_2025, ISNULL(cot.valor_total_cot_2025, 0) AS base_cot_2025, ROUND(ISNULL(pproj.valor_total_proyectado_2026, 0) * (1 + ISNULL(cf.crecimiento_aplicado, 0) / 100.0), 2) 
                       AS pedidos_2026_proyectados, ROUND(ISNULL(cot.valor_total_cot_2025, 0) * (1 + ISNULL(cf.crecimiento_aplicado, 0) / 100.0), 2) AS cotizaciones_2026_proyectadas
     FROM      clientes_base AS cb CROSS JOIN
                       meses AS mm LEFT OUTER JOIN
                       cmp_mes AS cmp ON cmp.nit_cliente = cb.nit AND cmp.mes = mm.mes LEFT OUTER JOIN
                       pedidos_proj_2025 AS pproj ON pproj.nit_cliente = cb.nit AND pproj.mes = mm.mes LEFT OUTER JOIN
                       cot_mes AS cot ON cot.nit_cliente = cb.nit AND cot.mes = mm.mes LEFT OUTER JOIN
                       crecimiento_final AS cf ON cf.nit = cb.nit LEFT OUTER JOIN
                       hit_rate_cli_zona AS hr ON hr.nit = cb.nit AND hr.id_zona = cb.id_zona AND hr.id_sector = cb.id_sector LEFT OUTER JOIN
                       sf_2026 AS sf ON sf.nit = cb.nit AND sf.mes = mm.mes)
    SELECT nit_real, nit, nombre_cliente, id_zona, zona, id_sector, sector, id_subsector, subsector, id_tipo_empresa, tipo_empresa, vendedor, nombre_vendedor, ROUND(MAX(ipc_proyectado_2026), 2) AS ipc_proyectado_2026, 
                      ROUND(MAX(pib_proyectado_2026), 2) AS pib_proyectado_2026, ROUND(MAX(devaluacion_proyectada_2026), 2) AS devaluacion_proyectada_2026, ROUND(MAX(aumento_salarial_2026), 2) AS aumento_salarial_2026, 
                      ROUND(MAX(crecimiento_avantika_2026), 2) AS crecimiento_avantika_2026, ROUND(MAX(crecimiento_sector_2026), 2) AS crecimiento_sector_2026, ROUND(MAX(crecimiento_subsector_2026), 2) AS crecimiento_subsector_2026, 
                      ROUND(MAX(crecimiento_cliente_2026), 2) AS crecimiento_cliente_2026, ROUND(MAX(crecimiento_final_2026), 2) AS crecimiento_final_2026, ROUND(SUM(promedio_pedidos_mes_2021_2024), 2) AS promedio_pedido_mes_2021_2024, 
                      ROUND(SUM(pedidos_mes_2025), 2) AS pedido_mes_2025, ROUND(SUM(proyectado_mes_con_promedio), 2) AS proyectado_mes_con_promedio, ROUND(SUM(proyectado_mes_con_ultimo_anio), 2) 
                      AS proyectado_mes_con_ultimo_anio, ROUND(SUM(valor_base_mayor), 2) AS valor_base_mayor, MAX(origen_base_mayor) AS origen_base_mayor, ROUND(SUM(valor_sf_proyectado_2026), 2) AS valor_sf_proyectado_2026, 
                      ROUND(SUM(valor_total_proyectado_2026), 2) AS valor_total_proyectado_2026, ROUND(SUM(promedio_cotizaciones_mes_2021_2024), 2) AS promedio_cotizaciones_mes_2021_2024, ROUND(SUM(cotizaciones_mes_2025), 2) 
                      AS cotizaciones_mes_2025, ROUND(SUM(proyecto_salesforces_2026), 2) AS proyecto_salesforces_2026, ROUND(MAX(hit_rate_cliente), 2) AS hit_rate_cliente, ROUND(MAX(hit_rate_zona), 2) AS hit_rate_zona, 
                      ROUND(MAX(hit_rate_sector), 2) AS hit_rate_sector, ROUND(MAX(hit_rate_aplicado_pedido), 2) AS hit_rate_aplicado_pedido, MAX(origen_hit_rate_aplicado) AS origen_hit_rate_aplicado, 
                      ROUND(SUM(proyectado_salesforces_ajustado), 2) AS proyectado_salesforces_ajustado, ROUND(MAX(base_pedidos_2025), 2) AS base_pedidos_2025, ROUND(MAX(base_cot_2025), 2) AS base_cot_2025, 
                      ROUND(SUM(pedidos_2026_proyectados), 2) AS pedidos_2026_proyectados, ROUND(SUM(cotizaciones_2026_proyectadas), 2) AS cotizaciones_2026_proyectadas, 
                      ROUND(MAX(CASE WHEN b.mes = 1 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_ene_2026, ROUND(MAX(CASE WHEN b.mes = 2 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_feb_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 3 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_mar_2026, ROUND(MAX(CASE WHEN b.mes = 4 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_abr_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 5 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_may_2026, ROUND(MAX(CASE WHEN b.mes = 6 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_jun_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 7 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_jul_2026, ROUND(MAX(CASE WHEN b.mes = 8 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_ago_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 9 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_sep_2026, ROUND(MAX(CASE WHEN b.mes = 10 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_oct_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 11 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_nov_2026, ROUND(MAX(CASE WHEN b.mes = 12 THEN b.cotizaciones_2026_proyectadas END), 2) AS cot_dic_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 1 THEN b.pedidos_2026_proyectados END), 2) AS ped_ene_2026, ROUND(MAX(CASE WHEN b.mes = 2 THEN b.pedidos_2026_proyectados END), 2) AS ped_feb_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 3 THEN b.pedidos_2026_proyectados END), 2) AS ped_mar_2026, ROUND(MAX(CASE WHEN b.mes = 4 THEN b.pedidos_2026_proyectados END), 2) AS ped_abr_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 5 THEN b.pedidos_2026_proyectados END), 2) AS ped_may_2026, ROUND(MAX(CASE WHEN b.mes = 6 THEN b.pedidos_2026_proyectados END), 2) AS ped_jun_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 7 THEN b.pedidos_2026_proyectados END), 2) AS ped_jul_2026, ROUND(MAX(CASE WHEN b.mes = 8 THEN b.pedidos_2026_proyectados END), 2) AS ped_ago_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 9 THEN b.pedidos_2026_proyectados END), 2) AS ped_sep_2026, ROUND(MAX(CASE WHEN b.mes = 10 THEN b.pedidos_2026_proyectados END), 2) AS ped_oct_2026, 
                      ROUND(MAX(CASE WHEN b.mes = 11 THEN b.pedidos_2026_proyectados END), 2) AS ped_nov_2026, ROUND(MAX(CASE WHEN b.mes = 12 THEN b.pedidos_2026_proyectados END), 2) AS ped_dic_2026
    FROM     base_proyeccion AS b
    GROUP BY nit_real, nit, nombre_cliente, id_zona, zona, id_sector, sector, id_subsector, subsector, id_tipo_empresa, tipo_empresa, vendedor, nombre_vendedor -->