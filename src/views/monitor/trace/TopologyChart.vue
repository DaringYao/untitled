<!--
  TopologyChart - OpenTelemetry 风格微服务链路拓扑图
  ============================================================
  数据模型遵循 OpenTelemetry 语义约定 (semconv):
    - 服务节点使用 OTel Resource 属性 (service.name / service.namespace 等)
    - 调用边使用 SPAN_KIND (SERVER/CLIENT/PRODUCER/CONSUMER)
    - 指标 (RPM/errorRate/latencyP50/P95/P99) 来自 OTel Metrics 聚合
    - 健康度由前端根据 errorRate + latencyP99 阈值派生

  后端接入:
    通过 @/api/trace/otelAdapter 的 BACKEND_PRESETS 切换
    当前已实现 Mock, Jaeger/Zipkin/Tempo/SkyWalking/OTLP 预留接口
-->
<template>
  <div class="topology-container" :class="{ 'topology-container--fullscreen': isFullscreen }">
    <!-- ============ 顶部工具栏 ============ -->
    <div class="topology-toolbar">
      <!-- 系统选择器 -->
      <!-- :teleported="false" 避免下拉项被传送到 body 后被全屏 fixed 容器遮挡 -->
      <el-select
          v-model="currentSystemId"
          size="small"
          class="topology-toolbar__system"
          :teleported="false"
          @change="handleSystemChange"
      >
        <template #prefix>
          <el-icon class="topology-toolbar__system-icon"><Connection /></el-icon>
        </template>
        <el-option
            v-for="sys in systems"
            :key="sys.id"
            :label="sys.name"
            :value="sys.id"
        >
          <span class="system-option">
            <span class="system-option__dot" :style="{ background: sys.color || 'var(--color-primary)' }"></span>
            <span>{{ sys.name }}</span>
            <el-tag
                v-if="sys.env"
                size="small"
                :type="envTagType(sys.env)"
                effect="plain"
                class="system-option__tag"
            >{{ sys.env }}</el-tag>
          </span>
        </el-option>
      </el-select>

      <el-divider direction="vertical" />

      <!-- 后端选择 (OTel 数据源) -->
      <!-- :teleported="false" 同上, 全屏时不被遮挡 -->
      <el-select
          v-model="currentBackend"
          size="small"
          class="topology-toolbar__backend"
          :teleported="false"
          @change="handleBackendChange"
      >
        <template #prefix>
          <el-icon class="topology-toolbar__backend-icon"><DataAnalysis /></el-icon>
        </template>
        <el-option
            v-for="b in BACKEND_PRESETS"
            :key="b.backend"
            :label="b.name"
            :value="b.backend"
        />
      </el-select>

      <el-divider direction="vertical" />

      <!-- 时间窗 (OTel: startTime/endTime) -->
      <el-radio-group v-model="currentTimeRange" size="small" @change="handleTimeRangeChange">
        <el-radio-button
            v-for="r in timeRangeOptions"
            :key="r.key"
            :value="r.key"
        >{{ r.shortLabel || r.label }}</el-radio-button>
      </el-radio-group>

      <el-divider direction="vertical" />

      <!-- 布局 -->
      <!-- :teleported="false" 同上, 全屏时不被遮挡 -->
      <el-select
          v-model="layoutType"
          size="small"
          class="topology-toolbar__layout"
          :teleported="false"
          :loading="layoutSwitching"
          :disabled="layoutSwitching"
          @change="handleLayoutChange"
      >
        <el-option
            v-for="(label, key) in LAYOUT_LABELS"
            :key="key"
            :label="label"
            :value="key"
        />
      </el-select>

      <!-- 重置布局: 恢复当前布局算法的初始位置 (覆盖用户拖拽) -->
      <el-tooltip content="重置布局 (L)" placement="top" :teleported="false">
        <el-button
            size="small"
            :icon="RefreshLeft"
            :loading="layoutSwitching"
            :disabled="layoutSwitching"
            @click="handleResetLayout"
        />
      </el-tooltip>

      <!-- 锁定位置: 开启后拖拽节点会逐帧回拉, 防止误动 -->
      <el-tooltip :content="lockPositions ? '解锁节点位置' : '锁定节点位置'" placement="top" :teleported="false">
        <el-button
            size="small"
            :icon="lockPositions ? Lock : Unlock"
            :type="lockPositions ? 'primary' : 'default'"
            @click="lockPositions = !lockPositions"
        />
      </el-tooltip>

      <!-- 画布操作 -->
      <!-- el-tooltip 也加 :teleported="false", 避免 tooltip 飘到 body 被全屏遮挡 -->
      <el-button-group size="small" class="topology-toolbar__actions">
        <el-tooltip content="放大 (+)" placement="top" :teleported="false"><el-button :icon="ZoomIn" @click="handleZoomIn" /></el-tooltip>
        <el-tooltip content="缩小 (-)" placement="top" :teleported="false"><el-button :icon="ZoomOut" @click="handleZoomOut" /></el-tooltip>
        <el-tooltip content="适应画布 (F)" placement="top" :teleported="false"><el-button :icon="FullScreen" @click="handleFitView" /></el-tooltip>
        <el-tooltip content="刷新数据 (R)" placement="top" :teleported="false"><el-button :icon="Refresh" @click="handleRefresh" /></el-tooltip>
        <el-tooltip content="导出 PNG" placement="top" :teleported="false"><el-button :icon="Download" @click="handleExportPng" /></el-tooltip>
        <el-tooltip :content="isFullscreen ? '退出全屏 (Esc)' : '画板全屏'" placement="top" :teleported="false">
          <el-button :icon="isFullscreen ? Expand : FullScreen" @click="toggleFullscreen" />
        </el-tooltip>
      </el-button-group>

      <div class="topology-toolbar__spacer" />

      <!-- 状态筛选 -->
      <div class="topology-toolbar__filters">
        <span class="topology-toolbar__filter-label">状态:</span>
        <el-checkbox-group v-model="statusFilters" size="small" @change="handleFilterChange">
          <el-checkbox-button label="healthy">
            <span class="filter-dot" style="background:var(--color-health-healthy)"></span>正常
            <span class="filter-count">({{ healthCounts.healthy }})</span>
          </el-checkbox-button>
          <el-checkbox-button label="warning">
            <span class="filter-dot" style="background:var(--color-health-warning)"></span>告警
            <span class="filter-count">({{ healthCounts.warning }})</span>
          </el-checkbox-button>
          <el-checkbox-button label="error">
            <span class="filter-dot" style="background:var(--color-health-error)"></span>异常
            <span class="filter-count">({{ healthCounts.error }})</span>
          </el-checkbox-button>
        </el-checkbox-group>
      </div>

      <!-- 搜索节点 -->
      <el-input
          v-model="searchKeyword"
          size="small"
          placeholder="搜索 service.name / namespace"
          clearable
          class="topology-toolbar__search"
          :prefix-icon="Search"
          @input="handleSearchInput"
      />
    </div>

    <!-- ============ 摘要指标卡 (OTel 全局概览) ============ -->
    <div class="topology-summary">
      <div class="summary-card">
        <div class="summary-card__label">服务数</div>
        <div class="summary-card__value">{{ summary.total }}</div>
        <div class="summary-card__sub">
          <span class="sub-tag" style="color:var(--color-health-healthy)">●{{ summary.healthy }}</span>
          <span class="sub-tag" style="color:var(--color-health-warning)">●{{ summary.warning }}</span>
          <span class="sub-tag" style="color:var(--color-health-error)">●{{ summary.error }}</span>
        </div>
      </div>
      <div class="summary-card">
        <div class="summary-card__label">总调用量</div>
        <div class="summary-card__value">{{ formatRate(summary.totalRate) }}</div>
        <div class="summary-card__sub">RPM (过去 {{ currentTimeRange }})</div>
      </div>
      <div class="summary-card">
        <div class="summary-card__label">平均错误率</div>
        <div class="summary-card__value" :style="{ color: summary.avgErrorRate > 1 ? 'var(--color-health-error)' : 'var(--color-health-healthy)' }">
          {{ summary.avgErrorRate }}%
        </div>
        <div class="summary-card__sub">基于 {{ summary.total }} 个服务</div>
      </div>
      <div class="summary-card">
        <div class="summary-card__label">调用边</div>
        <div class="summary-card__value">{{ summary.edgeCount }}</div>
        <div class="summary-card__sub">{{ filteredEdgeCount }} 显示中</div>
      </div>
      <div class="summary-card summary-card--time">
        <div class="summary-card__label">OTel 时间窗</div>
        <div class="summary-card__value time-value">
          <el-icon><Clock /></el-icon>
          <span>{{ formatOtelTime(timeRange?.startNs) }}</span>
          <span class="time-arrow">→</span>
          <span>{{ formatOtelTime(timeRange?.endNs) }}</span>
        </div>
        <div class="summary-card__sub">
          最后更新: {{ formatRelative(lastUpdate) }}
        </div>
      </div>
    </div>

    <!-- ============ Namespace 分组概览 (跨 namespace 调用可视化) ============ -->
    <div v-if="namespaceGroups.length > 1" class="topology-namespaces">
      <span class="namespace-chips__title">
        <el-icon><Folder /></el-icon>
        Namespace
        <el-tag size="small" type="info" effect="plain">{{ summary.namespaceCount }}</el-tag>
        <el-divider direction="vertical" />
        <span class="namespace-chips__stat">
          跨 ns 边: <b :style="{ color: summary.crossNamespaceEdgeCount > 0 ? 'var(--color-warning-strong)' : 'var(--color-disabled)' }">
            {{ summary.crossNamespaceEdgeCount }}
          </b>
        </span>
      </span>
      <div class="namespace-chips">
        <span
            v-for="ns in namespaceGroups"
            :key="ns.name"
            class="ns-chip"
            :class="{
              'ns-chip--inactive': isNamespaceHidden(ns.name),
              'ns-chip--k8s': nsSourceOf(ns.name) === 'k8s',
            }"
            :style="chipStyle(ns)"
            @click="toggleNamespace(ns.name)"
        >
          <span class="ns-chip__dot" :style="{ background: resolveNamespaceColor(ns.name) }" />
          <!-- SkyWalking K8s service-map 对齐: K8s 命名空间 chip 顶部加 "k8s" 标签徽标,
               区分 OTel service.namespace / deployment.environment 等其他来源 -->
          <el-tag
              v-if="nsSourceOf(ns.name) === 'k8s'"
              size="small"
              effect="dark"
              type="success"
              class="ns-chip__k8s"
              title="来自 OTel Resource 的 k8s.namespace.name"
          >k8s</el-tag>
          <el-tag
              v-else-if="nsSourceOf(ns.name) === 'otel'"
              size="small"
              effect="plain"
              type="info"
              class="ns-chip__k8s"
              title="来自 OTel Resource 的 service.namespace"
          >otel</el-tag>
          <span class="ns-chip__name">{{ ns.label }}</span>
          <span class="ns-chip__count">{{ ns.serviceCount }}</span>
          <span v-if="ns.error > 0" class="ns-chip__alert ns-chip__alert--error">!</span>
          <span v-else-if="ns.warning > 0" class="ns-chip__alert ns-chip__alert--warning">!</span>
        </span>
      </div>
    </div>

    <!-- ============ 主体: 拓扑画布 + 右侧详情面板 ============ -->
    <div class="topology-main">
      <!-- 拓扑画布 -->
      <div
          ref="containerRef"
          class="topology-canvas"
          :class="{
            'is-layout-switching': layoutSwitching,
            'is-locked': lockPositions,
          }"
      />

      <!-- (hover tooltip 已移除: 所有信息集中在右侧点击面板) -->

      <!-- 内嵌节点详情面板 (右侧浮动) -->
      <transition name="slide-panel">
        <div v-if="selectedNode && panelVisible" class="topology-side-panel">
          <div class="side-panel__header" :style="{ background: getHeaderGradient(selectedNode) }">
            <img :src="resolveLogo(selectedNode)" class="side-panel__avatar" :alt="getServiceName(selectedNode)" />
            <div class="side-panel__title">
              <div class="side-panel__name">{{ getServiceName(selectedNode) }}</div>
              <div class="side-panel__meta">
                <el-tag size="small" :type="statusTagType(selectedNode.health)" effect="dark">
                  {{ statusText(selectedNode.health) }}
                </el-tag>
                <el-tag size="small" effect="plain">{{ serviceTypeLabel(selectedNode.serviceType) }}</el-tag>
                <el-tag v-if="selectedNode.resource?.[SEMRES.DEPLOYMENT_ENV]" size="small" type="info" effect="plain">
                  {{ selectedNode.resource[SEMRES.DEPLOYMENT_ENV] }}
                </el-tag>
              </div>
            </div>
            <el-button :icon="Close" circle size="small" class="side-panel__close" @click="closePanel" />
          </div>

          <div class="side-panel__body">
            <!-- SkyWalking 风格: 命名规则展示 (当 service.name 含 `<group>::<base>` 时拆开显示) -->
            <div v-if="(selectedNode?.resource?.[SEMRES.SERVICE_NAME] || '').includes('::')" class="side-panel__naming">
              <el-tag size="small" type="info" effect="plain" class="side-panel__naming-tag">
                {{ namingRule?.alias || 'group' }}
              </el-tag>
              <span class="side-panel__naming-value">
                {{ (selectedNode.resource[SEMRES.SERVICE_NAME] || '').split('::')[0] }}
              </span>
              <span class="side-panel__naming-sep">·</span>
              <span class="side-panel__naming-base">
                {{ (selectedNode.resource[SEMRES.SERVICE_NAME] || '').split('::').slice(1).join('::') }}
              </span>
            </div>

            <!-- OTel Resource 属性 -->
            <div class="side-panel__section">
              <div class="side-panel__section-title">
                <el-icon><InfoFilled /></el-icon> OTel Resource 属性
              </div>
              <div class="resource-table">
                <div v-for="row in resourceRows" :key="row.key" class="resource-row">
                  <span class="resource-row__key">{{ row.key }}</span>
                  <span class="resource-row__val" :title="row.value">{{ row.value || '-' }}</span>
                </div>
              </div>
            </div>

            <!-- SkyWalking 风格: 错误率环指标 (4 段梯度指示) -->
            <div class="side-panel__section">
              <div class="side-panel__section-title">
                <el-icon><DataLine /></el-icon> 错误率环指标
                <el-tag size="small" effect="plain" class="side-panel__section-sub">
                  errorRate · OTel Metrics
                </el-tag>
              </div>
              <div class="ring-indicator">
                <div class="ring-indicator__bar">
                  <div
                      v-for="(seg, idx) in ringSegments"
                      :key="idx"
                      class="ring-indicator__seg"
                      :class="{ 'is-active': errorRateBandIndex === idx }"
                      :style="{ background: seg.color }"
                  />
                </div>
                <div class="ring-indicator__legend">
                  <div
                      v-for="(seg, idx) in ringSegments"
                      :key="`l-${idx}`"
                      class="ring-indicator__legend-item"
                      :class="{ 'is-active': errorRateBandIndex === idx }"
                  >
                    <span class="ring-indicator__dot" :style="{ background: seg.color }" />
                    <span class="ring-indicator__label">{{ seg.label }}</span>
                    <span class="ring-indicator__value">{{ seg.threshold }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 实时指标 (OTel Metrics 聚合) -->
            <div class="side-panel__section">
              <div class="side-panel__section-title">
                <el-icon><DataLine /></el-icon> 实时指标
              </div>
              <div class="side-panel__metrics">
                <div class="metric-item">
                  <div class="metric-item__label">RPM</div>
                  <div class="metric-item__value">{{ formatNumber(selectedNode.metrics?.rate) }}</div>
                  <div class="metric-item__unit">req/min</div>
                </div>
                <div class="metric-item">
                  <div class="metric-item__label">P50</div>
                  <div class="metric-item__value">{{ selectedNode.metrics?.latencyP50 || 0 }}</div>
                  <div class="metric-item__unit">ms</div>
                </div>
                <div class="metric-item">
                  <div class="metric-item__label">P95</div>
                  <div class="metric-item__value" :style="{ color: (selectedNode.metrics?.latencyP95 || 0) > 300 ? 'var(--color-health-warning)' : 'var(--color-primary)' }">
                    {{ selectedNode.metrics?.latencyP95 || 0 }}
                  </div>
                  <div class="metric-item__unit">ms</div>
                </div>
                <div class="metric-item">
                  <div class="metric-item__label">P99</div>
                  <div class="metric-item__value" :style="{ color: (selectedNode.metrics?.latencyP99 || 0) > 800 ? 'var(--color-health-error)' : 'var(--color-primary)' }">
                    {{ selectedNode.metrics?.latencyP99 || 0 }}
                  </div>
                  <div class="metric-item__unit">ms</div>
                </div>
                <div class="metric-item">
                  <div class="metric-item__label">错误率</div>
                  <div class="metric-item__value" :style="{ color: (selectedNode.metrics?.errorRate || 0) > 1 ? 'var(--color-health-error)' : 'var(--color-health-healthy)' }">
                    {{ selectedNode.metrics?.errorRate || 0 }}%
                  </div>
                  <div class="metric-item__unit">最近 {{ currentTimeRange }}</div>
                </div>
                <div class="metric-item">
                  <div class="metric-item__label">实例数</div>
                  <div class="metric-item__value">{{ selectedNode.instances || 1 }}</div>
                  <div class="metric-item__unit">运行中</div>
                </div>
              </div>
            </div>

            <!-- 依赖关系 (基于 SpanKind 过滤) -->
            <div class="side-panel__section">
              <div class="side-panel__section-title">
                <span>上游调用方</span>
                <el-tag size="small" type="info" effect="plain">{{ relatedEdges.upstream.length }}</el-tag>
              </div>
              <div v-if="relatedEdges.upstream.length === 0" class="side-panel__empty">无上游依赖 (入口节点)</div>
              <div
                  v-for="edge in relatedEdges.upstream"
                  :key="`up-${edge.id || `${edge.source}-${edge.target}`}`"
                  class="dep-item"
                  @click="focusNodeById(edge.source)"
              >
                <img :src="resolveLogoByServiceId(edge.source)" class="dep-item__icon" :alt="edge.source" />
                <span class="dep-item__name">{{ edge.source }}</span>
                <el-tag size="small" effect="plain" :type="spanKindTagType(edge.spanKind)">{{ spanKindLabel(edge.spanKind) }}</el-tag>
                <span class="dep-item__rate">{{ edge.metrics?.rate || 0 }} RPM</span>
              </div>
            </div>

            <div class="side-panel__section">
              <div class="side-panel__section-title">
                <span>下游被调方</span>
                <el-tag size="small" type="info" effect="plain">{{ relatedEdges.downstream.length }}</el-tag>
              </div>
              <div v-if="relatedEdges.downstream.length === 0" class="side-panel__empty">无下游依赖 (出口节点)</div>
              <div
                  v-for="edge in relatedEdges.downstream"
                  :key="`down-${edge.id || `${edge.source}-${edge.target}`}`"
                  class="dep-item"
                  @click="focusNodeById(edge.target)"
              >
                <img :src="resolveLogoByServiceId(edge.target)" class="dep-item__icon" :alt="edge.target" />
                <span class="dep-item__name">{{ edge.target }}</span>
                <el-tag size="small" effect="plain" :type="spanKindTagType(edge.spanKind)">{{ spanKindLabel(edge.spanKind) }}</el-tag>
                <span class="dep-item__rate">{{ edge.metrics?.rate || 0 }} RPM</span>
              </div>
            </div>

            <!-- 操作区 -->
            <div class="side-panel__section">
              <div class="side-panel__section-title"><el-icon><Operation /></el-icon> 操作</div>
              <div class="side-panel__actions">
                <el-button size="small" :icon="View" @click="handleViewTraces">查看 Trace</el-button>
                <el-button size="small" :icon="Position" @click="focusNodeById(getServiceName(selectedNode))">居中视图</el-button>
              </div>
            </div>
          </div>
        </div>
      </transition>

      <!-- 加载状态 -->
      <div v-if="loading" class="topology-loading">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>正在加载链路拓扑...</span>
      </div>

      <!-- 空状态 / 错误状态 -->
      <el-empty
          v-if="!loading && filteredServices.length === 0 && !lastError"
          class="topology-empty"
          description="暂无符合条件的节点"
      />
      <div v-if="!loading && lastError" class="topology-error">
        <el-icon><WarningFilled /></el-icon>
        <div class="topology-error__title">数据加载失败</div>
        <div class="topology-error__msg">{{ lastError }}</div>
        <el-button size="small" type="primary" @click="handleRefresh">重试</el-button>
      </div>
    </div>

    <!-- ============ 浮动图例 (SkyWalking 风格) ============ -->
    <div class="topology-legend">
      <div class="topology-legend__section">
        <div class="topology-legend__title">服务状态</div>
        <div class="topology-legend__item"><span class="legend-dot" style="background:var(--color-health-healthy)"></span>正常</div>
        <div class="topology-legend__item"><span class="legend-dot" style="background:var(--color-health-warning)"></span>告警</div>
        <div class="topology-legend__item"><span class="legend-dot" style="background:var(--color-health-error)"></span>异常</div>
      </div>
      <div class="topology-legend__divider" />

      <!-- SkyWalking 风格: 错误率环颜色梯度 (与节点外环 / 右侧面板联动) -->
      <div class="topology-legend__section">
        <div class="topology-legend__title">错误率环</div>
        <div class="legend-gradient">
          <div
              v-for="(seg, idx) in ringSegments"
              :key="`grad-${idx}`"
              class="legend-gradient__seg"
              :style="{ background: seg.color }"
              :title="`${seg.label} · ${seg.threshold}`"
          />
        </div>
        <div class="legend-gradient__axis">
          <span>0%</span>
          <span>low</span>
          <span class="legend-gradient__axis-mid">中</span>
          <span>high</span>
          <span>› {{ ringThresholds?.danger || 5 }}%</span>
        </div>
      </div>
      <div class="topology-legend__divider" />

      <!-- SkyWalking 风格: OTel SpanKind + 方向说明 -->
      <div class="topology-legend__section">
        <div class="topology-legend__title">OTel SpanKind</div>
        <div class="topology-legend__item">
          <span class="legend-arrow">
            <span class="legend-arrow__src">CLIENT</span>
            <span class="legend-arrow__line legend-arrow__line--server"></span>
            <span class="legend-arrow__dst">SERVER</span>
          </span>
          <span>HTTP / RPC</span>
        </div>
        <div class="topology-legend__item">
          <span class="legend-arrow">
            <span class="legend-arrow__src">PRODUCER</span>
            <span class="legend-arrow__line legend-arrow__line--producer"></span>
            <span class="legend-arrow__dst">CONSUMER</span>
          </span>
          <span>MQ / 事件</span>
        </div>
        <div class="topology-legend__item">
          <span class="legend-line legend-line--internal"></span>
          <span>INTERNAL (进程内)</span>
        </div>
      </div>
      <div class="topology-legend__divider" />

      <!-- SkyWalking 风格: 跨 namespace 流量指示 -->
      <div class="topology-legend__section">
        <div class="topology-legend__title">流量指示</div>
        <div class="topology-legend__item">
          <span class="legend-flow">
            <span class="legend-flow__pipe"></span>
            <span class="legend-flow__dot"></span>
            <span class="legend-flow__pipe"></span>
          </span>
          <span>同 namespace</span>
        </div>
        <div class="topology-legend__item">
          <span class="legend-flow legend-flow--cross">
            <span class="legend-flow__pipe"></span>
            <span class="legend-flow__dot"></span>
            <span class="legend-flow__pipe"></span>
          </span>
          <span>跨 namespace <el-tag size="small" type="warning" effect="plain" class="legend-flow__tag">{{ crossNamespaceEdges?.length || 0 }}</el-tag></span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  ref, shallowRef, computed, onMounted, onBeforeUnmount, nextTick, watch, markRaw,
} from 'vue';
import { Graph } from '@antv/g6';
import {
  Connection,
  ZoomIn,
  ZoomOut,
  FullScreen,
  Refresh,
  RefreshLeft,
  Lock,
  Unlock,
  Close,
  Search,
  Loading,
  Download,
  Clock,
  DataAnalysis,
  DataLine,
  InfoFilled,
  Operation,
  Position,
  View,
  WarningFilled,
  Folder,
  Expand,
} from '@element-plus/icons-vue';

import {
  SPAN_KIND,
  SPAN_KIND_LABEL,
  SPAN_KIND_PROTOCOL,
  SPAN_KIND_EDGE_STYLE,
  SEMRES,
  SERVICE_HEALTH,
  HEALTH_COLORS,
  HEALTH_LABELS,
  SERVICE_TYPE_LABELS,
  BACKEND_TYPE,
  TIME_RANGES,
  LAYOUT_TYPE,
  LAYOUT_LABELS,
  HEALTH_BORDER_COLOR,
  resolveNamespaceColor,
  resolveLogo as resolveLogoFromType,
  buildNodeId,
  buildComboId,
  getServiceName as getServiceNameConst,
  getServiceNamespace,
  parseNodeId,
  isCrossNamespaceEdge,
  resolveServiceIdentity,
  ringColor,
  RING_THRESHOLDS,
  DEFAULT_NAMING_RULE,
} from '@/constants/trace/topologyConstants';
import { BACKEND_PRESETS } from '@/api/trace/otelAdapter';
import { useOtelTopology } from '@/composables/useOtelTopology';
import {
  formatNumber as fmtNum,
  formatRate as fmtRate,
  formatOtelTime as fmtOtelTime,
  formatRelative as fmtRelative,
  hexToRgba as hex2rgba,
  // SkyWalking booster 风格常量 (K8s service-map 对齐)
  GROUP_PAD_X,
  GROUP_PAD_TOP,
  GROUP_PAD_BOTTOM,
  GROUP_GAP_X,
  NODE_R,
  clusterRects,
  buildBoosterResolver,
  pickClusterKey,
  ckeyEnc,
} from '@/utils/topologyUtils';

// ============== Props ==============
const props = defineProps({
  defaultSystemId:  { type: String, default: 'global' },
  defaultBackend:   { type: String, default: BACKEND_TYPE.MOCK },
  defaultTimeRange: { type: String, default: '5m' },
  /**
   * OTel 命名规则 (Naming Rule)
   * - 传给 `resolveServiceIdentity` 用于拆分 `<group>::<base>` 格式的服务名
   * - 默认 null (OFF), 仅作直通显示
   * - SkyWalking 场景可传入: { mode: 'group-prefix', separator: '::', alias: 'namespace' }
   *   这样服务名 `payment::gateway` 会显示为 "gateway" 并归类到 "payment" 集群
   */
  namingRule: {
    type: Object,
    default: () => DEFAULT_NAMING_RULE,
  },
});

const emit = defineEmits(['system-change', 'node-click', 'refresh', 'view-traces', 'backend-change']);

// ============== 命名规则与环颜色阈值 (OTel/SkyWalking 兼容) ==============
// namingRule 用于 transformData 中按 group-prefix 拆分服务名.
// 可由父组件 prop 传入, 未传时使用 DEFAULT_NAMING_RULE (OFF, 不拆分).
const namingRule = computed(() => props.namingRule || DEFAULT_NAMING_RULE);
// ringThresholds 决定节点外环的 4 段颜色梯度 (SkyWalking ringColor 移植).
// 当前使用错误率 (errorRate %) 默认阈值 0.1/1/5, 与该项目的 serviceMap 体验一致.
// 可由父组件传入 props.ringThresholds 覆盖.
const ringThresholds = computed(() => RING_THRESHOLDS);

// ============== 数据 (composable) ==============
const {
  currentBackend,
  currentSystemId,
  currentTimeRange,
  loading,
  lastError,
  lastUpdate,
  timeRange,
  searchKeyword,
  statusFilters,
  visibleNamespaces,
  services,
  edges,
  namespaces,
  systems,
  serviceMap,
  filteredServices,
  filteredEdges,
  crossNamespaceEdges,
  namespaceGroups,
  summary,
  healthCounts,
  fetchTopology,
  toggleNamespace,
  showAllNamespaces,
} = useOtelTopology({
  defaultBackend:   props.defaultBackend   || BACKEND_TYPE.MOCK,
  defaultSystemId:  props.defaultSystemId  || 'global',
  defaultTimeRange: props.defaultTimeRange || '5m',
});

// ============== 视图状态 ==============
const containerRef = ref(null);
const graphInstance = shallowRef(null);
const layoutType = ref(LAYOUT_TYPE.DAGRE);
const selectedNode = ref(null);
const selectedEdgeId = ref(null);   // SkyWalking 风格: 边也可以独立选中
const panelVisible = ref(false);
// 全屏模式: 点击工具栏"全屏"按钮后, 画布覆盖整个浏览器视口
const isFullscreen = ref(false);
// 布局切换中: 用于显示 loading 防误操作
const layoutSwitching = ref(false);
// 锁定节点位置: 开启后禁止拖拽节点/combo (通过 drag-element 的 enable 回调实现)
const lockPositions = ref(false);
// 标记用户是否已手动拖动节点: 为 true 时, applyData() 仍会重算布局 (覆盖用户位置);
//   可用于后续扩展"保留用户调整"功能 (例如仅在 system/backend 切换时保留).
const userMovedNodes = ref(false);

// ============== 调优常量 (统一管理, 避免散落在各函数中的魔法数字) ==============
// Combo (namespace 分组) 视觉与碰撞参数
// SkyWalking booster K8s service-map 对齐: combo padding 来自 booster 的 GROUP_PAD_*
//   顺序: [top, right, bottom, left] — G6 5.x 接收数组语义
//   - top/bottom  沿用 booster 的 GROUP_PAD_TOP(38) / GROUP_PAD_BOTTOM(28)
//   - left/right  沿用 booster 的 GROUP_PAD_X(36), 留出 cluster chip 与节点呼吸空间
const COMBO_PADDING              = [GROUP_PAD_TOP, 56, GROUP_PAD_BOTTOM, GROUP_PAD_X];
const COMBO_COLLISION_GAP        = 100;   // 两个 combo 之间额外间距 (px)
const COMBO_NODE_HALF            = 52;    // 节点碰撞半径 (含 label/icon 缓冲)
const COMBO_BOX_MIN_HW           = 90;    // combo 半宽最小值
const COMBO_BOX_MIN_HH           = 72;    // combo 半高最小值
const COMBO_COLLISION_MAX_ITER   = 40;    // combo 碰撞解算最大迭代次数
// 节点碰撞解算参数
const NODE_MIN_DIST              = 78;    // 节点最小中心距 (>= hex size 64 + label + 8px)
const NODE_COLLISION_MAX_ITER    = 30;    // 节点碰撞解算最大迭代次数
// 碰撞解算阈值与重试
const COLLISION_EPS              = 0.5;   // 位置变化小于该值视为稳定 (px)
const FULLSCREEN_RETRY_TIMES     = 4;     // 全屏后 setSize 重试次数 (容器尺寸为 0)
const FULLSCREEN_FIT_RETRY_TIMES = 3;     // 全屏后 fitView 额外重试次数 (容器尺寸已就绪后)
const FIT_RETRY_DELAY_MS         = 120;   // 阶梯重绘间隔 (ms)
const INIT_RETRY_MAX             = 15;    // 容器尺寸为 0 时的最大重试次数
const INIT_RETRY_DELAY_MS        = 200;   // 重试间隔 (ms)
const FULLSCREEN_FIT_DELAY_MS    = 80;    // 全屏后首次重绘延迟 (ms)
// 布局与动画
const LAYOUT_FITVIEW_PADDING     = 60;    // 布局后 fitView 内边距 (px)
const LAYOUT_FITVIEW_FOCUS_PAD   = 80;    // 点击节点定位时的 fitView 内边距 (px)
const LAYOUT_SWITCH_MIN_INTERVAL = 200;   // 布局切换最小间隔防抖 (ms)
const FITVIEW_ANIMATE_DURATION   = 400;   // fitView 动画时长 (ms)
const FOCUS_ANIMATE_DURATION     = 300;   // focusElement 动画时长 (ms)
const SEARCH_DEBOUNCE_MS         = 200;   // 搜索输入防抖 (ms)
const FIT_DELAY_AFTER_LAYOUT     = 16;    // 布局完成后下一帧再 fitView (rAF 量化)
// 节点拖拽约束
const DRAG_COLLISION_THROTTLE_MS = 80;    // 拖拽中实时碰撞检测节流间隔 (ms)
const DRAG_BOUNDARY_PADDING      = 60;    // 拖拽节点时与画布边的最小距离 (px)
const DRAG_BOUNDARY_MIN_NODES    = 4;     // 少于该数量节点时不强制边界 (避免无意义限制)

// ============== 布局预设 (G6 5.x) ==============
// 集中可调布局参数, 避免散落在 getLayoutConfig 函数体中. 间距调大是为了
// 避免选择 namespace / 切换布局后节点 (及其 logo) 互相重叠:
//   - nodesep / ranksep / nodeSize: 调大保证 dagre/force/concentric 输出时节点本身已经拉开
//   - minNodeSpacing: 保证 concentric 布局的最小间距
const LAYOUT_PRESETS = Object.freeze({
  // d3-force: nodeSize 节点排斥半径, linkDistance 边长, nodeStrength 排斥力
  [LAYOUT_TYPE.FORCE]:      { type: 'd3-force', preventOverlap: true, nodeSize: 120, linkDistance: 280, nodeStrength: -480, collide: { strength: 1 } },
  [LAYOUT_TYPE.CIRCULAR]:   { type: 'circular', radius: 380, preventOverlap: true, nodeSize: 90 },
  [LAYOUT_TYPE.CONCENTRIC]: { type: 'concentric', minNodeSpacing: 120, preventOverlap: true },
  [LAYOUT_TYPE.GRID]:       { type: 'grid', rows: 4, cols: 4, preventOverlap: true, nodeSize: 90 },
  // dagre 层次布局: nodesep 同层间距, ranksep 跨层间距, 两者都调到 100/200 避免节点重叠
  [LAYOUT_TYPE.DAGRE]:      { type: 'dagre', rankdir: 'LR', nodesep: 100, ranksep: 200, preventOverlap: true, nodeSize: 80 },
});

const getLayoutConfig = (type) => LAYOUT_PRESETS[type] || LAYOUT_PRESETS[LAYOUT_TYPE.DAGRE];

// 视图记忆
const VIEW_MEM_KEY = 'topology:view';
const viewMemory = ref(loadViewMemory());

// 边数
const filteredEdgeCount = computed(() => filteredEdges.value.length);

// 时间窗选项
const timeRangeOptions = computed(() =>
    Object.values(TIME_RANGES).map((r) => ({
      ...r,
      shortLabel: r.key,
    })),
);

// 后端预设: 直接使用 BACKEND_PRESETS (已在企业级位置 @/api/trace/otelAdapter 中定义)

// 资源属性显示顺序 (使用 SEMRES 常量避免硬编码 OTel Resource 键名)
const RESOURCE_FIELD_ORDER = [
  { key: SEMRES.SERVICE_NAME,        label: 'service.name' },
  { key: SEMRES.SERVICE_NAMESPACE,   label: 'namespace' },
  { key: SEMRES.SERVICE_VERSION,     label: 'version' },
  { key: SEMRES.SERVICE_INSTANCE_ID, label: 'instance.id' },
  { key: SEMRES.DEPLOYMENT_ENV,      label: 'env' },
  { key: SEMRES.HOST_NAME,           label: 'host' },
  { key: SEMRES.PROCESS_RUNTIME,     label: 'runtime' },
  { key: SEMRES.SDK_NAME,            label: 'sdk' },
  { key: SEMRES.SDK_VERSION,         label: 'sdk.ver' },
  { key: SEMRES.CLOUD_PROVIDER,      label: 'cloud' },
  { key: SEMRES.K8S_CLUSTER_NAME,    label: 'k8s.cluster' },
  { key: SEMRES.K8S_NAMESPACE_NAME,  label: 'k8s.ns' },
];

// 当前选中节点的 Resource 行
const resourceRows = computed(() => {
  if (!selectedNode.value) return [];
  return RESOURCE_FIELD_ORDER
      .map((f) => ({
        key: f.label,
        value: selectedNode.value.resource?.[f.key],
      }))
      .filter((r) => r.value != null && r.value !== '');
});

// ============== 工具函数 ==============
const statusText = (s) => HEALTH_LABELS[s] || s || '未知';
const statusTagType = (s) => ({
  healthy: 'success',
  warning: 'warning',
  error: 'danger',
  unknown: 'info',
}[s] || 'info');
const envTagType = (env) => {
  if (env === 'production') return 'danger';
  if (env === 'staging') return 'warning';
  if (env === 'development' || env === 'dev') return 'info';
  return '';
};
const serviceTypeLabel = (t) => SERVICE_TYPE_LABELS[t] || t || '-';
const spanKindLabel = (k) => SPAN_KIND_LABEL[k] || 'INTERNAL';
const spanKindTagType = (k) => ({
  [SPAN_KIND.SERVER]:   'success',
  [SPAN_KIND.CLIENT]:   '',
  [SPAN_KIND.PRODUCER]: 'warning',
  [SPAN_KIND.CONSUMER]: 'warning',
  [SPAN_KIND.INTERNAL]: 'info',
}[k] ?? '');

const resolveLogo = (service) => resolveLogoFromType(service?.serviceType);
const resolveLogoByServiceId = (id) => resolveLogoFromType(serviceMap.value.get(id)?.serviceType);
const getServiceName = (service) => getServiceNameConst(service);
const getBorderColor = (s) => HEALTH_BORDER_COLOR[s?.health] || HEALTH_BORDER_COLOR[SERVICE_HEALTH.UNKNOWN];
const getHeaderGradient = (service) => {
  const c = getBorderColor(service);
  return `linear-gradient(135deg, ${c} 0%, ${c}dd 100%)`;
};

// namespace 可见性判断 (空集合 = 全部可见)
const isNamespaceHidden = (nsName) => {
  const v = visibleNamespaces.value;
  return v && v.size > 0 && !v.has(nsName);
};

// SkyWalking K8s service-map 对齐: 依据 OTel Resource 字段推导 namespace 来源
//   1. k8s.namespace.name        → 'k8s'  (OTel semconv 1.27+, K8s 场景)
//   2. service.namespace         → 'otel' (传统 OTel 语义)
//   3. deployment.environment*   → 'env'  (兜底, 避免同环境服务被拆散)
//   4. 默认                       → 'default'
// 走前端 Service 列表而非 ServiceMap, 这样过滤后的 visible namespace 也能推导
const nsSourceCache = computed(() => {
  const m = new Map();
  for (const s of filteredServices.value || []) {
    const ns = getServiceNamespace(s);
    if (!ns || m.has(ns)) continue;
    const r = s.resource || {};
    let source = 'default';
    if (r[SEMRES.K8S_NAMESPACE_NAME])      source = 'k8s';
    else if (r[SEMRES.SERVICE_NAMESPACE])  source = 'otel';
    else if (r[SEMRES.DEPLOYMENT_ENV_NAME] || r[SEMRES.DEPLOYMENT_ENV]) source = 'env';
    m.set(ns, source);
  }
  return m;
});
// 在模板中使用: nsSourceOf(nsName) => 'k8s' | 'otel' | 'env' | 'default'
const nsSourceOf = (nsName) => nsSourceCache.value.get(nsName) || 'default';

// chip 样式 (边框颜色由 namespace 决定, inactive 态用灰色)
const chipStyle = (ns) => {
  const hidden = isNamespaceHidden(ns.name);
  const color = hidden ? 'var(--color-disabled)' : resolveNamespaceColor(ns.name);
  return {
    borderColor: color,
    color: hidden ? 'var(--color-disabled-soft)' : color,
  };
};

const formatNumber   = fmtNum;
const formatRate     = fmtRate;
const formatOtelTime = fmtOtelTime;
const formatRelative = fmtRelative;
const hexToRgba      = hex2rgba;

// 当前节点的上下游边 (按 name@namespace 匹配)
const relatedEdges = computed(() => {
  if (!selectedNode.value) return { upstream: [], downstream: [] };
  const nodeId = buildNodeId(selectedNode.value);
  return {
    upstream:   edges.value.filter((e) => e.target === nodeId),
    downstream: edges.value.filter((e) => e.source === nodeId),
  };
});

// ============== 环指标 4 段颜色梯度 (SkyWalking 风格) ==============
// ringSegments 在面板上呈现 4 段颜色条 + 图例, 与 RING_THRESHOLDS 联动.
// errorRateBandIndex 根据当前 selectedNode 错误率动态点亮对应段.
const ringSegments = computed(() => {
  const t = ringThresholds.value;
  return [
    { color: '#52c41a', label: '正常',   threshold: `0 – ${t.ok}%`,       weight: 1 },
    { color: '#faad14', label: '偏低压', threshold: `${t.ok} – ${t.warn}%`,   weight: 1 },
    { color: '#fa8c16', label: '警告',   threshold: `${t.warn} – ${t.danger}%`, weight: 1 },
    { color: '#f5222d', label: '异常',   threshold: `> ${t.danger}%`,        weight: 1 },
  ];
});

const errorRateBandIndex = computed(() => {
  const er = selectedNode.value?.metrics?.errorRate;
  if (er == null) return -1;
  const t = ringThresholds.value;
  if (er > t.danger) return 3;
  if (er > t.warn)   return 2;
  if (er > t.ok)     return 1;
  return 0;
});

// 视图记忆 (localStorage)
function loadViewMemory() {
  try {
    const raw = localStorage.getItem(VIEW_MEM_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function saveViewMemory() {
  try {
    localStorage.setItem(VIEW_MEM_KEY, JSON.stringify({
      layout: layoutType.value,
      systemId: currentSystemId.value,
      backend: currentBackend.value,
      timeRange: currentTimeRange.value,
    }));
  } catch {}
}

// ============== G6 5.x 数据转换 (多 namespace + G6 combo) ==============
// 输出结构:
//   { nodes, edges, combos }
//   - nodes: 每节点 id = `service.name@service.namespace`
//           并携带 combo 字段, 指向 namespace 分组
//   - combos: namespace 分组框, 虚线 + 背景色 + 顶部 pill 标签
//   - edges: 跨 namespace 的边用橘色 + 较粗 + 虚点画, 在主视图区分
//
// SkyWalking K8s service-map 对齐 (K8s service topology 拓扑对齐):
//   1. namespace 识别优先 k8s.namespace.name, 回退 service.namespace, 再回退 deployment.environment.
//   2. namespace 来源记录在 combo.data.__source (K8s / OTel / env / default), 用于 UI 标识.
//   3. combo chip 顶部按 alias + 来源前缀展示, K8s 来源在 UI 上加 "k8s" 前缀.
const transformData = (svcList, edgeList, nsList = []) => {
  // 1) Namespace 分组 (combo)
  // 防御性兑底: 如果后端没传 namespaces (老版适配器/中间件丢失),
  // 从 services 中反向聚合出 namespace 集合, 保证节点 combo 有归属,
  // 避免节点变成 orphan 被 G6 丢弃不渲染.
  //
  // 同时记录每个 namespace 的来源: K8s / OTel / env / default.
  // 这个 map 会被 combos 与 nodes 共享, 以保证二者一致.
  const nsSourceMap = new Map();
  for (const s of svcList || []) {
    const ns = getServiceNamespace(s);
    if (!ns || nsSourceMap.has(ns)) continue;
    const r = s.resource || {};
    let source = 'default';
    if (r[SEMRES.K8S_NAMESPACE_NAME])      source = 'k8s';
    else if (r[SEMRES.SERVICE_NAMESPACE])  source = 'otel';
    else if (r[SEMRES.DEPLOYMENT_ENV_NAME] || r[SEMRES.DEPLOYMENT_ENV]) source = 'env';
    nsSourceMap.set(ns, source);
  }
  let effectiveNsList = nsList;
  if (!effectiveNsList || effectiveNsList.length === 0) {
    const nsSet = new Set();
    for (const s of svcList || []) {
      const ns = getServiceNamespace(s);
      if (ns) nsSet.add(ns);
    }
    effectiveNsList = Array.from(nsSet).map((name) => ({
      name,
      label: name,
      source: nsSourceMap.get(name) || 'default',
    }));
  } else {
    // 后端传了 nsList, 但 source 以后端为准; 后端未传时以前端识别为准.
    effectiveNsList = effectiveNsList.map((ns) => ({
      ...ns,
      source: ns.source || nsSourceMap.get(ns.name) || 'default',
    }));
  }

  const combos = effectiveNsList.map((ns) => {
    const color = ns.color || resolveNamespaceColor(ns.name);
    // SkyWalking booster 风格: 顶部显示 "alias · value" chip
    // alias 来自 namingRule.alias (默认 'namespace'), value 是 ns 名称
    const alias = namingRule.value?.alias || 'namespace';
    const nsLabel = ns.label || ns.name;
    // SkyWalking K8s service-map 风格: K8s 来源加 "k8s" 前缀 chip, 便于区分
    // OTel 与 K8s 命名空间 (两者实际都可能同名, 在 K8s 场景下应明确标注).
    const isK8s = ns.source === 'k8s';
    const sourceTag = isK8s ? 'k8s' : (ns.source === 'otel' ? 'otel' : (ns.source === 'env' ? 'env' : ''));
    const chipText = sourceTag
      ? `${alias} · ${sourceTag} · ${nsLabel}`
      : `${alias} · ${nsLabel}`;
    // chip 宽度估算: 14px padding + 4px/字符 (alias) + 4px/字符 (value) + 12px 中点
    // 走近似估算, G6 5.x 不支持 width 自适应
    const approxCharW = 6.5;
    const chipWidth = Math.max(80, Math.round(14 + chipText.length * approxCharW + 18));
    return {
      id: buildComboId(ns.name),
      type: 'rect',
      data: {
        name: ns.name,
        label: nsLabel,
        description: ns.description,
        alias,
        source: ns.source,
        isK8s,
      },
      style: {
        // G6 5.x: 虚线边框 + 背景 + padding
        stroke: color,
        lineWidth: 1.5,
        lineDash: [6, 4],
        fill: hexToRgba(color, 0.05),
        fillOpacity: 1,
        radius: 14,
        // 加大 padding: 给碰撞解决器留够推开空间, 并避免节点 (含 label/icon) 贴边
        padding: COMBO_PADDING,
        // chip 显示在顶部, 以一个近似宽度的矩形 + 文字营造“alias · value”样式
        // G6 5.x combo label 不支持嵌套, 这里采用 labelText 表达
        label: true,
        // 顶部 chip 文本: “namespace · shop”
        labelText: chipText,
        labelFill: color,
        labelFontSize: 12,
        labelFontWeight: 700,
        labelPlacement: 'top-left',
        labelPadding: [-4, 0, 0, 14],   // 上偏 4px 让 chip 越出矩形边
        labelBackground: true,
        labelBackgroundFill: '#ffffff',
        labelBackgroundRadius: 10,
        labelBackgroundOpacity: 1,
        // Combo 可拖动
        draggable: true,
        // 保留近似宽度提示 (G6 5.x 暂不直接生效, 仅供调试)
        __chipWidth: chipWidth,
      },
    };
  });

  // 2) 服务节点
  // SkyWalking booster 风格节点视觉:
  //   - 外环 stroke = health color (粗细表示严重程度)
  //   - 内圈 icon = 组件 logo
  //   - label (节点下方) = name (主行) + "X.X ms" (次行, 表示 P99 latency)
  //   - badges = ! (error/warning) 或健康计数
  //   - halo = error 节点脉冲提示
  //   - states = selected/dim/focus (供 G6 5.x setElementState 切换)
  const nodes = svcList.map((s) => {
    const status = s.health || SERVICE_HEALTH.UNKNOWN;
    const isError = status === SERVICE_HEALTH.ERROR;
    const isWarning = status === SERVICE_HEALTH.WARNING;
    const isHealthy = status === SERVICE_HEALTH.HEALTHY;
    const borderColor = getBorderColor(s);
    const name = getServiceName(s);
    const namespace = getServiceNamespace(s);
    const ident = resolveServiceIdentity(name, namingRule.value);
    const displayName = ident.display || name;
    const latencyP99 = s.metrics?.latencyP99 || 0;
    const errorRate = s.metrics?.errorRate || 0;
    const rate = s.metrics?.rate || 0;
    const nodeId = buildNodeId(s);
    // SkyWalking K8s service-map 对齐: 节点级 namespace source
    //   - 用于侧边栏 chip "k8s · namespace · shop" 表达
    //   - 与 combo.data.source 保持一致 (来自上方 nsSourceMap)
    const resource = s.resource || {};
    let nsSource = 'default';
    if (resource[SEMRES.K8S_NAMESPACE_NAME])      nsSource = 'k8s';
    else if (resource[SEMRES.SERVICE_NAMESPACE])  nsSource = 'otel';
    else if (resource[SEMRES.DEPLOYMENT_ENV_NAME] || resource[SEMRES.DEPLOYMENT_ENV]) nsSource = 'env';
    // SkyWalking 风格: errorRate 驱动 4 段环颜色, health 是粗粒度推导
    const ringStroke = ringColor(errorRate, ringThresholds.value);
    return {
      id: nodeId,
      // 归属 namespace combo
      combo: buildComboId(namespace),
      data: {
        raw: s,
        label: displayName,
        fullName: name,
        namespace,
        // SkyWalking K8s 对齐: 节点携带 nsSource, 供侧边栏 / tooltip 识别 K8s 命名空间
        nsSource,
        isK8s: nsSource === 'k8s',
        group: ident.group,
        hasGroup: ident.hasGroup,
        status,
        rate,
        errorRate,
        latencyP99,
      },
      type: 'hexagon',
      style: {
        size: 64,
        fill: '#ffffff',
        // 外环: 4 段环颜色 (与 booster ringColor 一致)
        stroke: ringStroke,
        // error 虚线 + 加粗, warning 加粗实线, healthy 细实线
        lineWidth: isError ? 3.5 : (isWarning ? 3 : 2.5),
        lineDash: isError ? [4, 4] : undefined,
        // G6 5.x icon API: 使用平铺字段 iconSrc / iconWidth / iconHeight
        icon: true,
        iconSrc: resolveLogo(s),
        iconWidth: 38,
        iconHeight: 38,
        // label: 名称 (主行) + P99 延迟 (次行)
        label: true,
        labelText: `${displayName}\n${latencyP99} MS`,
        labelPlacement: 'bottom',
        labelFill: '#262626',
        labelFontSize: 11,
        labelFontWeight: 600,
        labelBackground: false,
        // 状态徽章: 错误/警告显示 !, 健康不显示
        badges: isError
          ? [{
              text: '!',
              fill: '#f5222d',
              fontSize: 10,
              fontWeight: 700,
              placement: 'top-right',
              stroke: '#ffffff',
              lineWidth: 1.5,
            }]
          : isWarning
            ? [{
                text: '!',
                fill: '#faad14',
                fontSize: 10,
                fontWeight: 700,
                placement: 'top-right',
                stroke: '#ffffff',
                lineWidth: 1.5,
              }]
            : [],
        // halo 脉冲: error 节点必现, warning 可选
        halo: isError,
        haloStroke: '#f5222d',
        haloLineWidth: 10,
        haloStrokeOpacity: 0.25,
      },
      // G6 5.x 状态样式 (SkyWalking selection focus)
      // - selected: 当前选中, 提亮 + 提粗
      // - focus:    相关子图节点, 保持高亮
      // - dim:      不相关节点, 降低不透明度
      states: [
        {
          name: 'selected',
          style: {
            lineWidth: 4,
            halo: true,
            haloStroke: '#1890ff',
            haloLineWidth: 14,
            haloStrokeOpacity: 0.4,
          },
        },
        {
          name: 'focus',
          style: {
            lineWidth: 3.5,
          },
        },
        {
          name: 'dim',
          style: {
            opacity: 0.18,
          },
        },
      ],
    };
  });

  // 3) 边
  // SkyWalking booster 风格:
  //   - 跨 namespace 边用橘色 + 加粗 + 点划线, 视觉突出
  //   - 所有边加 `is-flow` class 走 CSS dash 动画 (3s 流动)
  //   - 选中的边后续会由 `applyFocusHighlight()` 改粗 + 提亮
  //   - MQ/PRODUCER 边保留黄色 (语义) + 黄色 + 双倍粗
  //   - label 显示 "X.X RPM" + "X.X MS" 组合
  const edges = edgeList.map((e, idx) => {
    const style = SPAN_KIND_EDGE_STYLE[e.spanKind] || SPAN_KIND_EDGE_STYLE[SPAN_KIND.SERVER];
    const isCross = isCrossNamespaceEdge(e);
    const isProducer = e.spanKind === SPAN_KIND.PRODUCER || e.spanKind === SPAN_KIND.CONSUMER;
    // 跨 namespace 边用橘色 + 加粗 + 点划线, 视觉突出
    const stroke = isCross ? '#fa8c16' : style.color;
    const lineWidth = isCross ? 2.4 : (isProducer ? 2.2 : 1.8);
    const dash = isCross ? [8, 4] : style.dash;
    // 双向检测: 同 A<->B 对反向边存在时, 后续在 runLayout 中可附加曲线
    const labelParts = [];
    if (e.metrics?.rate != null) labelParts.push(`${formatRate(e.metrics.rate)}`);
    if (e.metrics?.latencyP99) labelParts.push(`${e.metrics.latencyP99}ms`);
    const labelText = labelParts.join(' · ');
    return {
      id: e.id || `edge-${e.source}-${e.target}-${idx}`,
      source: e.source,
      target: e.target,
      type: 'line',
      data: { raw: e, isCrossNamespace: isCross, isProducer },
      style: {
        stroke,
        lineWidth,
        endArrow: style.arrow,
        endArrowSize: isCross ? 10 : 8,
        lineDash: dash,
        // 流量提示: 默认采用 booster 风格的暗化, 流量由 label 表达
        opacity: 0.78,
        labelText,
        labelFill: isCross ? '#fa8c16' : (isProducer ? '#faad14' : '#595959'),
        labelFontSize: 10,
        labelFontWeight: isCross || isProducer ? 600 : 500,
        labelBackground: true,
        labelBackgroundFill: '#ffffff',
        labelBackgroundRadius: 3,
        labelPadding: [1, 4],
      },
      // G6 5.x 边状态 (SkyWalking selection focus)
      states: [
        {
          name: 'selected',
          style: {
            lineWidth: (lineWidth || 2) + 1.5,
            opacity: 1,
            shadowColor: '#1890ff',
            shadowBlur: 8,
          },
        },
        {
          name: 'focus',
          style: {
            lineWidth: (lineWidth || 2) + 0.6,
            opacity: 0.95,
          },
        },
        {
          name: 'dim',
          style: {
            opacity: 0.15,
          },
        },
      ],
    };
  });

  return { nodes, edges, combos };
};

// ============== 辅助: 十六进制颜色 → rgba ==============
// 已抽取至 @/utils/topologyUtils.js 中的 hexToRgba, 此处仅为 alias 保留.

// ============== 布局配置 ==============
// 间距调大是为了避免选择 namespace / 切换布局后节点 (及其 logo) 互相重叠.
//   - nodesep / ranksep / nodeSize: 调大保证 dagre/force/concentric 输出时节点本身已经拉开
//   - minNodeSpacing: 保证 concentric 布局的最小间距
// getLayoutConfig 已抽取为顶部 LAYOUT_PRESETS 常量 + 简单包装, 此处不再重复定义.

// ============== 图表操作 ==============
const closePanel = () => {
  panelVisible.value = false;
  setTimeout(() => { selectedNode.value = null; }, 300);
  // 同时清除聚焦状态
  clearFocusHighlight();
};

/**
 * 清除所有节点/边的聚焦状态
 * 在 closePanel 与新数据加载后调用, 避免旧聚焦态透到新图.
 */
const clearFocusHighlight = () => {
  const graph = graphInstance.value;
  if (!graph) return;
  try {
    const nodeIds = (graph.getNodeData && graph.getNodeData()) || [];
    const edgeIds = (graph.getEdgeData && graph.getEdgeData()) || [];
    for (const n of nodeIds) {
      try { graph.setElementState(n.id, []); } catch {}
    }
    for (const e of edgeIds) {
      try { graph.setElementState(e.id, []); } catch {}
    }
  } catch (err) {
    console.debug('[TopologyChart] clearFocusHighlight 失败:', err);
  }
};

/**
 * SkyWalking booster 风格: 选中节点/边后, 高亮相关子图, 其他暗化.
 * 计算逻辑 (与 LayerServiceMapView.hasReverse/highlightedNodeIds 一致):
 *   - 选中节点: 节点 + 上下游 + 连接边高亮 (focus), 其余 dim
 *   - 选中边:   边 + 两端节点高亮 (focus), 其余 dim
 *   - 无选择:   全部高亮 (无 dim)
 *   - 选中节点 + 边: 取并集
 *
 * 实现: G6 5.x setElementState(id, ['focus' | 'dim' | 'selected' | ...])
 */
const applyFocusHighlight = (graph = graphInstance.value) => {
  if (!graph) return;
  const nodeIds = (graph.getNodeData && graph.getNodeData()) || [];
  const edgeIds = (graph.getEdgeData && graph.getEdgeData()) || [];
  if (nodeIds.length === 0) return;

  // 1. 计算高亮集合
  const focusNodeSet = new Set();
  const focusEdgeSet = new Set();

  if (selectedNode.value) {
    const sid = buildNodeId(selectedNode.value);
    if (sid) focusNodeSet.add(sid);
    for (const e of edgeIds) {
      if (!e || !e.source || !e.target) continue;
      if (e.source === sid) {
        focusNodeSet.add(e.target);
        focusEdgeSet.add(e.id);
      }
      if (e.target === sid) {
        focusNodeSet.add(e.source);
        focusEdgeSet.add(e.id);
      }
    }
  }
  if (selectedEdgeId.value) {
    focusEdgeSet.add(selectedEdgeId.value);
    const e = edgeIds.find((x) => x.id === selectedEdgeId.value);
    if (e) {
      focusNodeSet.add(e.source);
      focusNodeSet.add(e.target);
    }
  }

  const hasFocus = focusNodeSet.size > 0 || focusEdgeSet.size > 0;

  // 2. 应用 state
  for (const n of nodeIds) {
    if (!n || !n.id) continue;
    const states = [];
    if (selectedNode.value && n.id === buildNodeId(selectedNode.value)) {
      states.push('selected');
    }
    if (hasFocus) {
      if (focusNodeSet.has(n.id)) {
        states.push('focus');
      } else {
        states.push('dim');
      }
    }
    try { graph.setElementState(n.id, states); } catch {}
  }
  for (const e of edgeIds) {
    if (!e || !e.id) continue;
    const states = [];
    if (selectedEdgeId.value && e.id === selectedEdgeId.value) {
      states.push('selected');
    }
    if (hasFocus) {
      if (focusEdgeSet.has(e.id)) {
        states.push('focus');
      } else {
        states.push('dim');
      }
    }
    try { graph.setElementState(e.id, states); } catch {}
  }
};

const handleZoomIn = () => graphInstance.value?.zoomBy(1.2);
const handleZoomOut = () => graphInstance.value?.zoomBy(0.8);
const handleFitView = () => graphInstance.value?.fitView({ padding: LAYOUT_FITVIEW_PADDING });

// ============== 通用布局执行 ==============
// 封装 "setLayout → layout() → 碰撞解算 → fitView" 流程, 被 handleLayoutChange /
// applyData / handleResetLayout 共用, 避免重复逻辑. opts.fitView=false 可跳过最后
// 的 fitView (在批量初始化阶段避免多次重排).
const runLayout = async (graph, type, opts = {}) => {
  if (!graph) return;
  const layoutCfg = getLayoutConfig(type);
  graph.setLayout(layoutCfg);
  await graph.layout();
  // 布局切换后: combo 不重叠 + 节点不重叠 (跨 combo 边缘也保证)
  // 节点解算在后 — 节点推开后 G6 会自动重算 combo bounding box, 让 combo 随之扩张.
  resolveComboCollisions(graph);
  resolveNodeCollisions(graph);
  if (opts.fitView !== false) {
    // 下一帧再 fitView, 避免 layout() 返回后位置尚未完全稳定的中间状态被截取
    requestAnimationFrame(() => {
      try { graph.fitView({ padding: LAYOUT_FITVIEW_PADDING, animate: opts.animate !== false, duration: FITVIEW_ANIMATE_DURATION }); } catch {}
      try { graph.fitCenter(); } catch {}
    });
  }
};

// ============== 全屏切换 ==============
// 1. 使用浏览器 Fullscreen API (用户手势下可靠工作)
// 2. 同时附加 fixed + z-index 覆盖层, 在不允许 Fullscreen 的场景 (iframe/沙箱)
//    仍能呈现"画板铺满屏幕"的视觉
// 3. 监听 fullscreenchange 事件, ESC 退出后同步 isFullscreen 状态
//
// 重要: G6 5.x 在 setSize 后的 canvas 内部 hit-detection 坐标系更新不总是及时.
//   全屏切换中单次 setSize 经常不够, 需要延迟多重绘才能让节点点击 / 拖拽
//   事件路由恢复. 这里用 setSize + fitView + (可选 draw) 在 80/200/400ms 三次
//   阶梯重绘, 避免点击失灵.
const fitGraphToContainer = (graph, attempt = 0) => {
  if (!graph) return;
  const w = containerRef.value?.clientWidth;
  const h = containerRef.value?.clientHeight;
  if (!w || !h || w <= 0 || h <= 0) {
    if (attempt < FULLSCREEN_RETRY_TIMES) setTimeout(() => fitGraphToContainer(graph, attempt + 1), FIT_RETRY_DELAY_MS);
    return;
  }
  try { graph.setSize(w, h); } catch (err) { console.debug('[TopologyChart] setSize 失败:', err); }
  try { graph.fitView({ padding: LAYOUT_FITVIEW_PADDING }); } catch {}
  try { graph.fitCenter(); } catch {}
  // 画布重建后 hit-detection 坐标系同步, 必要时再补一帧
  if (attempt < FULLSCREEN_FIT_RETRY_TIMES) {
    setTimeout(() => fitGraphToContainer(graph, attempt + 1), FIT_RETRY_DELAY_MS);
  }
};

const toggleFullscreen = async () => {
  if (isFullscreen.value) {
    exitFullscreen();
    return;
  }
  isFullscreen.value = true;
  const rootEl = document.querySelector('.topology-container');
  const target = rootEl || containerRef.value;
  if (!target) return;
  try {
    if (target.requestFullscreen) {
      await target.requestFullscreen();
    } else if (target.webkitRequestFullscreen) {
      target.webkitRequestFullscreen();
    } else if (target.msRequestFullscreen) {
      target.msRequestFullscreen();
    }
  } catch (err) {
    console.warn('[TopologyChart] requestFullscreen 失败, 使用 fixed 覆盖作为兜底:', err);
  }
  // 阶梯重绘: 80 / 200 / 320 / 440ms, 避免 setSize 早于 layout 完成导致点击失灵
  setTimeout(() => fitGraphToContainer(graphInstance.value, 0), FULLSCREEN_FIT_DELAY_MS);
};

const exitFullscreen = () => {
  isFullscreen.value = false;
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen();
    } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    } else if (document.msFullscreenElement && document.msExitFullscreen) {
      document.msExitFullscreen();
    }
  } catch (err) {
    console.warn('[TopologyChart] exitFullscreen 失败:', err);
  }
  // 恢复尺寸: 阶梯重绘, 同 toggleFullscreen
  setTimeout(() => fitGraphToContainer(graphInstance.value, 0), FULLSCREEN_FIT_DELAY_MS);
};

const onFullscreenChange = () => {
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
  if (!fsEl) {
    // 外部 ESC 退出, 同步本地状态
    if (isFullscreen.value) {
      isFullscreen.value = false;
      setTimeout(() => fitGraphToContainer(graphInstance.value, 0), FULLSCREEN_FIT_DELAY_MS);
    }
  } else {
    // 进入全屏 (可能被外部触发, 如 F11). 重绘以保证 hit-detection 同步.
    setTimeout(() => fitGraphToContainer(graphInstance.value, 0), FULLSCREEN_FIT_DELAY_MS);
  }
};

const handleRefresh = async () => {
  emit('refresh', currentSystemId.value);
  await fetchTopology();
};

const handleLayoutChange = async () => {
  layoutSwitching.value = true;
  try {
    await runLayout(graphInstance.value, layoutType.value);
  } finally {
    // 防抖结束, 避免快速切换布局时 loading 闪烁
    setTimeout(() => { layoutSwitching.value = false; }, LAYOUT_SWITCH_MIN_INTERVAL);
  }
  saveViewMemory();
};

// 重置布局: 重新跑当前布局算法, 恢复初始位置 (覆盖用户拖拽).
// 在用户拖乱节点后一键恢复. 不会修改 layoutType, 保持用户选择的布局算法.
const handleResetLayout = async () => {
  const graph = graphInstance.value;
  if (!graph) return;
  layoutSwitching.value = true;
  userMovedNodes.value = false;
  try {
    await runLayout(graph, layoutType.value, { animate: true });
  } finally {
    setTimeout(() => { layoutSwitching.value = false; }, LAYOUT_SWITCH_MIN_INTERVAL);
  }
};

const handleSystemChange = async () => {
  emit('system-change', currentSystemId.value);
  closePanel();
  await nextTick();
  await applyData();
  saveViewMemory();
};

const handleBackendChange = () => {
  emit('backend-change', currentBackend.value);
  saveViewMemory();
};

const handleTimeRangeChange = () => saveViewMemory();

let searchDebounceTimer = null;
const handleSearchInput = () => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => applyData(), SEARCH_DEBOUNCE_MS);
};

const handleFilterChange = () => applyData();

const handleExportPng = async () => {
  const graph = graphInstance.value;
  if (!graph) return;
  try {
    const dataUrl = await graph.toDataURL({ type: 'image/png', pixelRatio: 2, backgroundColor: '#f5f7fa' });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `topology-${currentSystemId.value}-${Date.now()}.png`;
    a.click();
  } catch (err) {
    console.error('[TopologyChart] 导出 PNG 失败:', err);
  }
};

const handleViewTraces = () => {
  if (!selectedNode.value) return;
  emit('view-traces', {
    service: getServiceName(selectedNode.value),
    timeRange: timeRange.value,
  });
};

const focusNodeById = (id) => {
  const svc = serviceMap.value.get(id);
  if (!svc) return;
  selectedNode.value = svc;
  panelVisible.value = true;
  const graph = graphInstance.value;
  if (!graph) return;
  try {
    if (typeof graph.focusElement === 'function') {
      graph.focusElement(id, { animate: true, duration: FOCUS_ANIMATE_DURATION });
    } else {
      graph.fitView({ padding: LAYOUT_FITVIEW_FOCUS_PAD });
    }
  } catch {}
};

// ============== G6 批量 translate 退化辅助 ==============
// G6 5.x 提供 translateElementBy(offsets: Record<ID, [dx, dy]>, animation?)
// 批量接口; 但某些版本不支持批量, 需要逐个 fallback.
// 这里抽出统一入口, 避免重复的 try/catch + 双层循环.
const safeTranslateBatch = (graph, batch) => {
  if (!graph || !batch || Object.keys(batch).length === 0) return;
  try {
    graph.translateElementBy(batch, false);
  } catch (err) {
    console.debug('[TopologyChart] 批量 translateElementBy 失败, 退化逐个调用:', err);
    for (const [id, offset] of Object.entries(batch)) {
      try { graph.translateElementBy(id, offset, false); } catch {}
    }
  }
};

// ============== 节点拖拽中实时约束 (轻量级局部版) ==============
// 与全局的 resolveNodeCollisions 区别:
//   - resolveNodeCollisions 是 O(n²) 全量解算, 仅在拖拽结束后调用.
//   - 这里是 O(n) 轻量版, 只检查 "被拖拽节点" 与其它节点的距离,
//     在拖拽过程中节流调用以提供即时反馈.
// 返回需要补偿的位移量 (dx, dy), 调用方 translateElementBy 回去.
const constrainNodeDuringDrag = (graph, draggingId) => {
  if (!graph || !draggingId) return [0, 0];
  const me = graph.getElementPosition(draggingId);
  if (!me) return [0, 0];
  const nodes = (graph.getNodeData && graph.getNodeData()) || [];
  let dxTotal = 0;
  let dyTotal = 0;
  for (const n of nodes) {
    if (!n || n.id === draggingId) continue;
    const p = graph.getElementPosition(n.id);
    if (!p) continue;
    const dx = me[0] + dxTotal - p[0];
    const dy = me[1] + dyTotal - p[1];
    const dist = Math.hypot(dx, dy);
    if (dist >= NODE_MIN_DIST || dist < 0.01) continue;
    // 沿最小轴推开, 避免节点互相揌进对方内部
    const push = (NODE_MIN_DIST - dist) / dist;
    dxTotal += dx * push;
    dyTotal += dy * push;
  }
  if (Math.abs(dxTotal) < COLLISION_EPS && Math.abs(dyTotal) < COLLISION_EPS) return [0, 0];
  return [-dxTotal, -dyTotal];
};

// ============== 节点边界限制 (防止拖出画布) ==============
// 根据画布尺寸 + zoom + translate 反推出 “画布中心点在 world 坐标中的范围”。
// 实际使用的是 graph.getViewportBBox / getCanvasBBox 不一定可用,
// 这里采用  “节点初始位置 + 初始画布范围” 的启发式:
//   - 计算所有节点位置的 min/max 包围盒
//   - 在该包围盒外保留 DRAG_BOUNDARY_PADDING 作为可拖拽最大范围
// 节点数较少时不启用 (避免布局本身被压缩).
const clampNodeToBoundary = (graph, nodeId) => {
  if (!graph || !nodeId) return [0, 0];
  const nodes = (graph.getNodeData && graph.getNodeData()) || [];
  if (nodes.length < DRAG_BOUNDARY_MIN_NODES) return [0, 0];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    const p = graph.getElementPosition(n.id);
    if (!p) continue;
    if (p[0] < minX) minX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] > maxY) maxY = p[1];
  }
  if (!isFinite(minX)) return [0, 0];
  const boundsMinX = minX - DRAG_BOUNDARY_PADDING;
  const boundsMaxX = maxX + DRAG_BOUNDARY_PADDING;
  const boundsMinY = minY - DRAG_BOUNDARY_PADDING;
  const boundsMaxY = maxY + DRAG_BOUNDARY_PADDING;
  const me = graph.getElementPosition(nodeId);
  if (!me) return [0, 0];
  let dx = 0;
  let dy = 0;
  if (me[0] < boundsMinX) dx = boundsMinX - me[0];
  else if (me[0] > boundsMaxX) dx = boundsMaxX - me[0];
  if (me[1] < boundsMinY) dy = boundsMinY - me[1];
  else if (me[1] > boundsMaxY) dy = boundsMaxY - me[1];
  return [dx, dy];
};

// 合并两个补偿位移 (碰撞 + 边界), 返回总补偿
const sumAdjustments = (a, b) => [a[0] + b[0], a[1] + b[1]];

// ============== Combo 碰撞解决器 (namespace 不重叠约束) ==============
// 需求: 任何时候 (布局后 / 拖拽后 / 重绘后), 两个 namespace 分组框都不得重叠,
//       且跨 combo 的边缘节点也不能重叠 (这是 "选择后图标重叠" 的根因).
// 策略:
//   1. 以每个 combo 的子节点位置 + padding 计算真实包围盒 (含 label buffer).
//   2. 对每对 combo 检测重叠, 沿重叠量更小的轴推开.
//   3. 迭代到不再重叠 (收敛阈值 0.5px), 最多 30 轮.
//   4. 调用 graph.translateElementBy 应用位移 (combo + 子节点同步移动).
// 约束: 此函数不会修改任何数据, 纯运行时位姿修正, 可在任意时机重入调用.
//
// 尺寸说明 (为什么这些值比 hex 节点 size=64 还大):
//   - hex 节点 visual size=64 (即半边 32), 加上 label (multi-line, 占用下方 30px 左右)
//     实际占用上下约 60px, 左右 64px. icon 38px 内嵌.
//   - COMBO_NODE_HALF=52 给节点预留 52px 半径 (含 label buffer + icon buffer),
//     比 hex size 64/2=32 多 20px 作为视觉呼吸空间.
//   - COMBO_COLLISION_GAP=100 让两个 combo 之间额外保留 100px 间距, 防止跨组合边缘
//     节点挤在一起.
// 各常量定义已上提至顶部"调优常量"区, 此处仅保留使用.
//
// 计算单个 combo 的实际包围盒 (中心 + 半宽半高 + 子节点 id 列表)
const computeComboBox = (graph, comboId) => {
  const children = graph.getChildrenData(comboId) || [];
  const nodeIds = children.map((c) => c.id).filter((id) => graph.hasNode(id));
  let cx;
  let cy;
  if (nodeIds.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const nid of nodeIds) {
      const p = graph.getElementPosition(nid);
      if (!p) continue;
      minX = Math.min(minX, p[0]);
      minY = Math.min(minY, p[1]);
      maxX = Math.max(maxX, p[0]);
      maxY = Math.max(maxY, p[1]);
    }
    cx = (minX + maxX) / 2;
    cy = (minY + maxY) / 2;
    // 半宽半高: 子节点外接矩形 + 节点碰撞半径 + combo 内 padding.
    // 这里 padding 给 24/28 比 transformData 的 [60,56,56,56] 略小,
    // 因为 combo 的视觉 padding 已经保证了节点到边框的距离,
    // 这层 padding 主要是给 "碰撞解算" 的视觉冗余.
    const halfW = Math.max(COMBO_BOX_MIN_HW, (maxX - minX) / 2 + COMBO_NODE_HALF + 24);
    const halfH = Math.max(COMBO_BOX_MIN_HH, (maxY - minY) / 2 + COMBO_NODE_HALF + 28);
    return { id: comboId, cx, cy, halfW, halfH, nodeIds };
  }
  // 空 combo: 用 combo 自身位置估算
  const pos = graph.getElementPosition(comboId);
  cx = pos ? pos[0] : 0;
  cy = pos ? pos[1] : 0;
  return { id: comboId, cx, cy, halfW: COMBO_BOX_MIN_HW, halfH: COMBO_BOX_MIN_HH, nodeIds: [] };
};

// 关键: G6 5.x 的 graph.translateElementBy(id, ...) 只移动传入的 id 一个元素,
// 不会自动带动 combo 的子节点. 因此碰撞推开时必须把 combo + 全部子节点
// 一起 translate, 否则框会跑, 节点留在原位, 视觉上反而比原来更糟.
// 这里用批量接口 translateElementBy({[id]: [dx, dy], ...}) 一次性挪动一组元素.
const resolveComboCollisions = (graph, draggingId = null) => {
  if (!graph) return;
  const combos = (graph.getComboData && graph.getComboData()) || [];
  if (!combos || combos.length < 2) return;

  // 1. 收集当前每个 combo 的包围盒
  const boxes = combos.map((c) => computeComboBox(graph, c.id));

  // 2. 迭代推开. draggingId 视为"钉子", 不主动移动.
  for (let iter = 0; iter < COMBO_COLLISION_MAX_ITER; iter++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const dx = b.cx - a.cx;
        const dy = b.cy - a.cy;
        // 允许的最小中心距
        const minDistX = a.halfW + b.halfW + COMBO_COLLISION_GAP;
        const minDistY = a.halfH + b.halfH + COMBO_COLLISION_GAP;
        const overlapX = minDistX - Math.abs(dx);
        const overlapY = minDistY - Math.abs(dy);
        if (overlapX <= 0 || overlapY <= 0) continue;
        // 沿重叠量更小的方向推开
        // dx = b.cx - a.cx; 若 dx>0, b 在 a 右侧, 想分开则推 b 向右(+) / a 向左(-)
        // 即: pushB 方向 = sign(dx), pushA 方向 = -sign(dx)
        const aLocked = a.id === draggingId;
        const bLocked = b.id === draggingId;
        if (overlapX < overlapY) {
          const sign = dx >= 0 ? 1 : -1;
          const amount = overlapX;
          if (aLocked) {
            a.cx += 0;
            b.cx += sign * amount;
          } else if (bLocked) {
            a.cx += -sign * amount;
            b.cx += 0;
          } else {
            a.cx += -sign * (amount / 2);
            b.cx += sign * (amount / 2);
          }
        } else {
          const sign = dy >= 0 ? 1 : -1;
          const amount = overlapY;
          if (aLocked) {
            a.cy += 0;
            b.cy += sign * amount;
          } else if (bLocked) {
            a.cy += -sign * amount;
            b.cy += 0;
          } else {
            a.cy += -sign * (amount / 2);
            b.cy += sign * (amount / 2);
          }
        }
        moved = true;
      }
    }
    if (!moved) break;
  }

  // 3. 应用最终位移. 批量 translate: 每个被推开的 combo + 它的子节点一起挪.
  //    draggingId 保持原位, 它已经被用户拖到那里去了.
  const batch = {};
  for (const b of boxes) {
    if (b.id === draggingId) continue;
    const cur = graph.getElementPosition(b.id);
    if (!cur) continue;
    const dx = b.cx - cur[0];
    const dy = b.cy - cur[1];
    if (Math.abs(dx) < COLLISION_EPS && Math.abs(dy) < COLLISION_EPS) continue;
    // combo 自身
    batch[b.id] = [dx, dy];
    // combo 内的所有节点也按同一 offset 移动, 否则框跑了节点不动
    if (b.nodeIds && b.nodeIds.length > 0) {
      for (const nid of b.nodeIds) {
        if (graph.hasNode && !graph.hasNode(nid)) continue;
        batch[nid] = [dx, dy];
      }
    }
  }
  if (Object.keys(batch).length === 0) return;
  safeTranslateBatch(graph, batch);
};

// 在拖拽过程中限制: combo:drag 事件触发时, G6 已经应用了 (dx, dy) 的位移.
// 此时直接读取 selfBox 当前位置, 检查与其它 combo 是否重叠, 若重叠则将该
// combo 退到最近的非重叠边界 (返回需要补偿的位移, 调用方再 translateElementBy).
const constrainComboDrag = (graph, comboId) => {
  if (!graph) return [0, 0];
  const combos = (graph.getComboData && graph.getComboData()) || [];
  if (!combos || combos.length < 2) return [0, 0];
  const selfBox = computeComboBox(graph, comboId);
  // selfBox.cx 是当前位置 (G6 拖拽位移已生效)
  let targetCx = selfBox.cx;
  let targetCy = selfBox.cy;
  let needsAdjust = false;
  for (const other of combos) {
    if (other.id === comboId) continue;
    const o = computeComboBox(graph, other.id);
    const dxC = targetCx - o.cx;
    const dyC = targetCy - o.cy;
    const minDistX = selfBox.halfW + o.halfW + COMBO_COLLISION_GAP;
    const minDistY = selfBox.halfH + o.halfH + COMBO_COLLISION_GAP;
    const overlapX = minDistX - Math.abs(dxC);
    const overlapY = minDistY - Math.abs(dyC);
    if (overlapX <= 0 || overlapY <= 0) continue;
    // 沿重叠量更小的轴, 推到刚好不重叠的边界
    if (overlapX < overlapY) {
      const dir = dxC >= 0 ? 1 : -1; // 远离对方的方向
      targetCx = o.cx + dir * minDistX;
    } else {
      const dir = dyC >= 0 ? 1 : -1;
      targetCy = o.cy + dir * minDistY;
    }
    needsAdjust = true;
  }
  if (!needsAdjust) return [0, 0];
  return [targetCx - selfBox.cx, targetCy - selfBox.cy];
};

// ============== 节点级碰撞解决器 (跨 combo 的边缘节点不重叠) ==============
// 根因: combo 之间不重叠后, 两个 combo 边缘上的节点仍可能重叠 (因为节点半径
//   大于 combo padding). 这会让 "选择后图标重叠".
// 策略: 对每对节点检测最小距离, 沿重叠量小的轴推开; 迭代到稳定.
//   节点不必知道所属 combo — 节点推节点后 G6 会自动重算所属 combo 的
//   bounding box (updateComboPosition).
// 复杂度: O(n²) 2 层迭代, 但节点数量 一般 < 100, 每次只移动 "冲突点对".
// 相关常量 (NODE_MIN_DIST / NODE_COLLISION_MAX_ITER / COLLISION_EPS) 已上提至顶部 "调优常量" 区.
const resolveNodeCollisions = (graph) => {
  if (!graph) return;
  const nodes = (graph.getNodeData && graph.getNodeData()) || [];
  if (!nodes || nodes.length < 2) return;
  // 读取每个节点的当前位置
  const points = [];
  for (const n of nodes) {
    const p = graph.getElementPosition(n.id);
    if (!p) continue;
    points.push({ id: n.id, x: p[0], y: p[1] });
  }
  for (let iter = 0; iter < NODE_COLLISION_MAX_ITER; iter++) {
    let moved = false;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const overlap = NODE_MIN_DIST - dist;
        if (overlap <= 0) continue;
        // 单位向量 (避免除零)
        const ux = dist > 0.001 ? dx / dist : 1;
        const uy = dist > 0.001 ? dy / dist : 0;
        const half = overlap / 2;
        a.x -= ux * half;
        a.y -= uy * half;
        b.x += ux * half;
        b.y += uy * half;
        moved = true;
      }
    }
    if (!moved) break;
  }
  // 应用位移: 批量
  const batch = {};
  for (const p of points) {
    const cur = graph.getElementPosition(p.id);
    if (!cur) continue;
    const dx = p.x - cur[0];
    const dy = p.y - cur[1];
    if (Math.abs(dx) < COLLISION_EPS && Math.abs(dy) < COLLISION_EPS) continue;
    batch[p.id] = [dx, dy];
  }
  if (Object.keys(batch).length === 0) return;
  safeTranslateBatch(graph, batch);
};

// ============== 统一数据应用入口 ==============
const applyData = async () => {
  const graph = graphInstance.value;
  if (!graph) return;
  const transformed = transformData(
      filteredServices.value,
      filteredEdges.value,
      namespaces.value,
  );
  graph.setData(transformed);
  // 数据变化 (system / 搜索 / 筛选) 一定全量重计算布局, runLayout 内含 fitView + 动画.
  await runLayout(graph, layoutType.value);
  userMovedNodes.value = false;
  // 数据变更后重置选择 + 聚焦, 避免旧选中态透到新图
  selectedEdgeId.value = null;
  // selectedNode 保留, 用户切换系统时通常希望保留上下文; 仅清聚焦
  requestAnimationFrame(() => {
    if (selectedNode.value) applyFocusHighlight(graph);
    else clearFocusHighlight();
  });
};

// ============== 初始化图表 ==============
let initRetryTimer = null;
let resizeObserver = null;

const initGraph = () => {
  const container = containerRef.value;
  if (!container) return null;

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;
  const transformed = transformData(
      filteredServices.value,
      filteredEdges.value,
      namespaces.value,
  );

  let graph;
  try {
    graph = markRaw(new Graph({
      container,
      width,
      height,
      padding: 30,
      data: transformed,
      layout: getLayoutConfig(layoutType.value),
      edge: {
        type: 'line',
        style: {
          stroke: '#91caff',
          lineWidth: 2,
          endArrow: true,
          endArrowSize: 8,
          lineDash: [4, 4],
        },
      },
      // Combo 交互 (namespace 分组)
      combo: {
        type: 'rect',
        style: {
          stroke: '#bfbfbf',
          lineWidth: 1.5,
          lineDash: [6, 4],
          fillOpacity: 0.06,
          radius: 16,
          // 默认 padding: 与 transformData 中的 combo 保持一致,
          // 避免 transformData 缺席时的 fallback 形态重叠.
          padding: COMBO_PADDING,
          labelText: '',
          labelPlacement: 'top-left',
          draggable: true,
        },
      },
      behaviors: [
        'zoom-canvas',
        'drag-canvas',
        {
          // drag-element 同时处理 node 和 combo 拖拽 (G6 5.x enableElements=['node','combo'])
          // enable 回调替代 lockPositions 逐帧回拉: 返回 false 时 G6 不触发拖拽
          type: 'drag-element',
          enable: (event) => {
            if (lockPositions.value) return false;
            return ['node', 'combo'].includes(event.targetType);
          },
          dropEffect: 'move',   // 'move' = 拖拽时自动更新 combo bounding box
          onFinish: () => {
            // 拖拽结束后统一做全量碰撞解算 (combo 不重叠 + 节点不重叠)
            // graph 是闭包变量, 拖拽结束时已就绪
            requestAnimationFrame(() => {
              try {
                resolveComboCollisions(graph);
                resolveNodeCollisions(graph);
              } catch (err) {
                console.debug('[TopologyChart] drag onFinish 解算失败:', err);
              }
            });
          },
        },
        'collapse-expand',     // 点击 combo 标题折叠/展开 (G6 5.x 名称)
      ],
    }));
  } catch (err) {
    console.error('[TopologyChart] G6 初始化失败:', err);
    return null;
  }

  graph.render().catch((err) => console.error('[TopologyChart] G6 render 失败:', err));

  // 节点点击
  graph.on('node:click', (event) => {
    const id = event.target.id;
    const svc = serviceMap.value.get(id);
    if (!svc) return;
    selectedNode.value = svc;
    selectedEdgeId.value = null;   // 切换到节点选择, 清除边选择
    panelVisible.value = true;
    emit('node-click', { service: svc, timeRange: timeRange.value });
    // 触发 SkyWalking 风格 selection focus
    requestAnimationFrame(() => applyFocusHighlight(graph));
  });

  // 鼠标进入节点: 变手型, 提示可点击
  // (tooltip 已移除, 仅保留 cursor 反馈)
  // G6 v5 移除了 graph.setElementCursor(id, cursor), 正确做法是 graph.getCanvas().setCursor(cursor)
  graph.on('node:pointerenter', () => {
    const canvas = graph.getCanvas();
    if (canvas && typeof canvas.setCursor === 'function') canvas.setCursor('pointer');
  });
  graph.on('node:pointerleave', () => {
    const canvas = graph.getCanvas();
    if (canvas && typeof canvas.setCursor === 'function') canvas.setCursor('default');
  });

  // 拖拽节点结束: 标记用户已手动移动
  // 碰撞解算由 drag-element 的 onFinish 回调统一处理 (避免与 G6 拖拽冲突)
  graph.on('node:dragend', () => {
    userMovedNodes.value = true;
  });

  // 边点击 - SkyWalking 风格: 边可独立选中, 高亮两端节点
  graph.on('edge:click', (event) => {
    const id = event.target.id;
    const raw = event.target.data?.raw;
    if (!raw) return;
    // 切换选择: 再次点击同一条边取消, 点击其他边切换
    if (selectedEdgeId.value === id) {
      selectedEdgeId.value = null;
      selectedNode.value = null;
    } else {
      selectedEdgeId.value = id;
      // 同步选中该边的源/目标节点之一 (用 source 为主)
      const src = serviceMap.value.get(raw.source);
      if (src) {
        selectedNode.value = src;
        panelVisible.value = true;
      }
    }
    console.info('[TopologyChart] edge clicked:', id, raw);
    requestAnimationFrame(() => applyFocusHighlight(graph));
  });

  // 画布点击取消选择
  graph.on('canvas:click', () => {
    selectedNode.value = null;
    selectedEdgeId.value = null;
    closePanel();
    requestAnimationFrame(() => applyFocusHighlight(graph));
  });

  // combo 拖拽的碰撞解算统一由 drag-element 的 onFinish 回调处理
  // (combo 拖拽也是 drag-element 触发的, onFinish 会对 node + combo 一起解算)

  graph.once('afterrender', () => {
    // 首屏渲染后立刻做一次碰撞解算, 避免部分布局器下初始重叠
    try {
      resolveComboCollisions(graph);
      resolveNodeCollisions(graph);
    } catch (err) {
      console.debug('[TopologyChart] 首屏碰撞解算失败:', err);
    }
    try { graph.fitView({ padding: LAYOUT_FITVIEW_PADDING }); } catch {}
    try { graph.fitCenter(); } catch {}
  });

  graphInstance.value = graph;
  return graph;
};

// 容器尺寸变化
const resizeAndFit = () => {
  const graph = graphInstance.value;
  const container = containerRef.value;
  if (!graph || !container) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (w <= 0 || h <= 0) return;
  graph.setSize(w, h);
  requestAnimationFrame(() => {
    try { graph.fitView({ padding: LAYOUT_FITVIEW_PADDING }); } catch {}
    try { graph.fitCenter(); } catch {}
  });
};

// 延迟初始化 (处理 tab-pane 隐藏场景)
const tryInitWithRetry = (attempts = 0) => {
  if (initRetryTimer) { clearTimeout(initRetryTimer); initRetryTimer = null; }
  if (graphInstance.value) return;
  const container = containerRef.value;
  if (!container) {
    if (attempts < INIT_RETRY_MAX) initRetryTimer = setTimeout(() => tryInitWithRetry(attempts + 1), INIT_RETRY_DELAY_MS);
    return;
  }
  const w = container.clientWidth;
  const h = container.clientHeight;
  if ((w === 0 || h === 0) && attempts < INIT_RETRY_MAX) {
    initRetryTimer = setTimeout(() => tryInitWithRetry(attempts + 1), INIT_RETRY_DELAY_MS);
    return;
  }
  initGraph();
};

// ============== 响应式: 数据变化自动重绘 ==============
// 设计: filteredServices / filteredEdges 为 computed, 其依赖变化时会重新生成
//   新数组引用, 所以不需要 deep:true.
//   visibleNamespaces 是 ref<Set>, 但 toggleNamespace/showAllNamespaces 都采用
//   “赋值新 Set” 的方式修改 (visibleNamespaces.value = next), 引用也会变.
// 因此使用三个独立 watch 更明确、可读, 且避免了 deep:true 对大数组的性能开销.
watch(filteredServices, async () => {
  if (graphInstance.value) await applyData();
});
watch(filteredEdges, async () => {
  if (graphInstance.value) await applyData();
});
watch(visibleNamespaces, async () => {
  if (graphInstance.value) await applyData();
});

// ============== 键盘快捷键 ==============
const onKeyDown = (e) => {
  // 输入框聚焦时不响应
  const tag = (e.target?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
  switch (e.key.toLowerCase()) {
    case 'r': handleRefresh(); break;
    case 'f': handleFitView(); break;
    case 'l': handleResetLayout(); break;
    case '+': case '=': handleZoomIn(); break;
    case '-': handleZoomOut(); break;
    case 'escape': closePanel(); break;
  }
};

// ============== 生命周期 ==============
onMounted(() => {
  // 恢复视图记忆
  if (viewMemory.value) {
    if (viewMemory.value.layout)    layoutType.value = viewMemory.value.layout;
    if (viewMemory.value.systemId)  currentSystemId.value = viewMemory.value.systemId;
    if (viewMemory.value.backend)   currentBackend.value = viewMemory.value.backend;
    if (viewMemory.value.timeRange) currentTimeRange.value = viewMemory.value.timeRange;
  }

  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          if (!graphInstance.value) tryInitWithRetry();
          else resizeAndFit();
        }
      }
    });
    resizeObserver.observe(containerRef.value);
  }

  nextTick(() => setTimeout(() => tryInitWithRetry(), 150));
  window.addEventListener('keydown', onKeyDown);
  // 同步浏览器原生全屏事件 (ESC 退出 / F11 进入后)
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  document.addEventListener('msfullscreenchange', onFullscreenChange);
});

onBeforeUnmount(() => {
  if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
  if (initRetryTimer) { clearTimeout(initRetryTimer); initRetryTimer = null; }
  if (graphInstance.value) { graphInstance.value.destroy(); graphInstance.value = null; }
  window.removeEventListener('keydown', onKeyDown);
  document.removeEventListener('fullscreenchange', onFullscreenChange);
  document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
  document.removeEventListener('msfullscreenchange', onFullscreenChange);
});

// ============== 暴露给父组件 ==============
defineExpose({
  redraw: () => {
    if (!graphInstance.value) tryInitWithRetry();
    else resizeAndFit();
  },
  fitView: () => graphInstance.value?.fitView({ padding: LAYOUT_FITVIEW_PADDING }),
  getGraph: () => graphInstance.value,
  refresh: handleRefresh,
  resetLayout: handleResetLayout,
  toggleLock: () => { lockPositions.value = !lockPositions.value; },
});

</script>

<style scoped>
/* ============== 容器 ============== */
.topology-container {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 720px;
  background:
    radial-gradient(circle at 20% 20%, rgba(24, 144, 255, 0.05) 0%, transparent 40%),
    radial-gradient(circle at 80% 80%, rgba(114, 46, 209, 0.04) 0%, transparent 45%),
    linear-gradient(135deg, #f5f7fa 0%, #e8eef5 100%);
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* ============== 顶部工具栏 ============== */
.topology-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(228, 232, 237, 0.6);
  box-shadow: 0 1px 4px rgba(15, 33, 68, 0.04);
  flex-shrink: 0;
  flex-wrap: wrap;
}
.topology-toolbar__system { width: 200px; }
.topology-toolbar__backend { width: 180px; }
.topology-toolbar__system-icon { margin-right: 4px; color: var(--color-primary); }
.topology-toolbar__backend-icon { margin-right: 4px; color: #722ed1; }
.topology-toolbar__layout { width: 140px; }
.topology-toolbar__actions { display: inline-flex; }
.topology-toolbar__spacer { flex: 1; min-width: 12px; }
.topology-toolbar__filters { display: flex; align-items: center; gap: 6px; }
.topology-toolbar__filter-label {
  font-size: 13px; color: #595959; font-weight: 500;
}
.topology-toolbar__search { width: 220px; }

/* ============== 布局与拖拽增强 ==============
   以下控制"重置布局 / 锁定位置"按钮的视觉反馈.
   锁定时按钮高亮 (primary 类型已提供 active 态) + cursor 变为 not-allowed,
   提示当前画布节点不可拖动. */
.topology-canvas.is-layout-switching {
  cursor: progress !important;
}
.topology-canvas.is-locked .g6-node {
  cursor: not-allowed !important;
}
.topology-canvas.is-locked .g6-node:hover {
  filter: brightness(0.95);
}

.system-option { display: flex; align-items: center; gap: 8px; }
.system-option__dot {
  width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
}
.system-option__tag { margin-left: auto; }

.filter-dot {
  display: inline-block;
  width: 8px; height: 8px; border-radius: 50%;
  margin-right: 4px; vertical-align: middle;
}
.filter-count {
  font-size: 11px; color: var(--color-disabled-soft); margin-left: 4px;
}

/* ============== 摘要指标卡 ============== */
.topology-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(140px, 1fr)) 1.4fr;
  gap: 10px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.6);
  border-bottom: 1px solid rgba(228, 232, 237, 0.5);
  flex-shrink: 0;
}
.summary-card {
  padding: 10px 12px;
  background: linear-gradient(135deg, #ffffff 0%, #fafbff 100%);
  border: 1px solid #e8eaff;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: transform 0.2s, box-shadow 0.2s;
}
.summary-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(15, 33, 68, 0.06);
}
.summary-card__label {
  font-size: 12px; color: var(--color-disabled-soft); font-weight: 500;
}
.summary-card__value {
  font-size: 22px; font-weight: 600; color: #262626; line-height: 1.2;
}
.summary-card__sub {
  font-size: 11px; color: var(--color-disabled-soft); display: flex; gap: 8px;
}
.summary-card--time .time-value {
  font-size: 13px; font-weight: 500;
  display: flex; align-items: center; gap: 6px; color: #262626;
}
.time-arrow { color: var(--color-disabled-soft); }
.sub-tag { font-weight: 600; }

/* ============== 主体 ============== */
.topology-main {
  flex: 1;
  position: relative;
  overflow: hidden;
  display: flex;
}
.topology-canvas {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 480px;
  position: relative;
  overflow: hidden;
}
.topology-canvas :deep(canvas),
.topology-canvas :deep(svg) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}

/* ============== (Hover Tooltip 样式已删除, 信息集中在右侧详情面板) ============== */

/* ============== 内嵌详情面板 ============== */
.topology-side-panel {
  position: absolute;
  top: 16px; right: 16px; bottom: 16px;
  width: 380px;
  background: #ffffff;
  border-radius: 10px;
  box-shadow: 0 6px 24px rgba(15, 33, 68, 0.12);
  z-index: 10;
  display: flex; flex-direction: column;
  overflow: hidden;
}
.slide-panel-enter-active,
.slide-panel-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}
.slide-panel-enter-from,
.slide-panel-leave-to {
  transform: translateX(110%); opacity: 0;
}
.side-panel__header {
  position: relative;
  padding: 16px 20px;
  color: #fff;
  display: flex; align-items: center; gap: 14px;
  flex-shrink: 0;
}
.side-panel__avatar {
  width: 52px; height: 52px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.95);
  padding: 6px;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
}
.side-panel__title { flex: 1; min-width: 0; }
.side-panel__name {
  font-size: 17px; font-weight: 600; margin-bottom: 6px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.side-panel__meta { display: flex; gap: 6px; flex-wrap: wrap; }
.side-panel__close {
  position: absolute; top: 12px; right: 12px;
  background: rgba(255, 255, 255, 0.25); color: #fff; border: none;
}
.side-panel__close:hover { background: rgba(255, 255, 255, 0.35); }
.side-panel__body {
  flex: 1; overflow-y: auto; padding: 14px 18px 20px;
}
.side-panel__section { margin-bottom: 18px; }
.side-panel__section-title {
  font-size: 13px; font-weight: 600; color: #262626;
  margin-bottom: 10px;
  display: flex; align-items: center; gap: 8px;
}
/* 区块标题右侧的副标签 (例如: errorRate · OTel Metrics) */
.side-panel__section-sub {
  margin-left: 4px;
  font-weight: 500;
  font-size: 11px;
  color: var(--color-disabled-soft);
}
.side-panel__empty {
  font-size: 12px; color: var(--color-disabled-soft); padding: 6px 0;
}
.side-panel__actions {
  display: flex; gap: 8px; flex-wrap: wrap;
}

/* ============== SkyWalking 风格: 命名规则展示 ============== */
/* 当 service.name 含 `<group>::<base>` 时, 在面板头部下方展示
   "<alias> · <group> · <base>" 形式, 与 namespace chips 风格保持一致. */
.side-panel__naming {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  margin-bottom: 14px;
  background: linear-gradient(135deg, #fafbff 0%, #f0f5ff 100%);
  border: 1px solid #e8eaff;
  border-radius: 6px;
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.side-panel__naming-tag {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-weight: 600;
  letter-spacing: 0.2px;
}
.side-panel__naming-value {
  color: #722ed1;
  font-weight: 600;
}
.side-panel__naming-sep {
  color: var(--color-disabled);
  font-weight: 400;
  margin: 0 -2px;
}
.side-panel__naming-base {
  color: #262626;
  font-weight: 600;
}

/* ============== SkyWalking 风格: 错误率环指标 (4 段颜色条 + 图例) ============== */
.ring-indicator {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  background: linear-gradient(135deg, #fafbff 0%, #f5f7fa 100%);
  border: 1px solid #e8eaff;
  border-radius: 8px;
}
.ring-indicator__bar {
  display: flex;
  width: 100%;
  height: 8px;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: inset 0 1px 2px rgba(15, 33, 68, 0.08);
  background: rgba(0, 0, 0, 0.04);
}
.ring-indicator__seg {
  flex: 1;
  height: 100%;
  transition: flex 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease;
  position: relative;
  opacity: 0.45;
  filter: saturate(0.65);
}
.ring-indicator__seg.is-active {
  flex: 1.6;
  opacity: 1;
  filter: saturate(1.2);
  box-shadow:
    0 0 0 2px #fff,
    0 0 8px 0 currentColor;
  z-index: 1;
}
.ring-indicator__legend {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px 14px;
}
.ring-indicator__legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--color-disabled-soft);
  transition: color 0.2s ease, font-weight 0.2s ease;
}
.ring-indicator__legend-item.is-active {
  color: #262626;
  font-weight: 600;
}
.ring-indicator__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}
.ring-indicator__legend-item.is-active .ring-indicator__dot {
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 1), 0 0 0 3px currentColor;
  transform: scale(1.15);
}
.ring-indicator__label {
  font-weight: 500;
}
.ring-indicator__value {
  margin-left: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  color: var(--color-disabled);
}

.resource-table {
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  overflow: hidden;
}
.resource-row {
  display: flex; justify-content: space-between; gap: 8px;
  padding: 6px 10px;
  font-size: 12px;
  border-bottom: 1px solid #f5f5f5;
}
.resource-row:last-child { border-bottom: none; }
.resource-row:nth-child(odd) { background: #fafafa; }
.resource-row__key { color: var(--color-disabled-soft); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.resource-row__val {
  color: #262626; font-weight: 500;
  max-width: 60%;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  text-align: right;
}

.side-panel__metrics {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}
.metric-item {
  padding: 12px;
  background: linear-gradient(135deg, #fafbff 0%, #f0f5ff 100%);
  border: 1px solid #e8eaff;
  border-radius: 8px;
  text-align: center;
}
.metric-item__label { font-size: 12px; color: var(--color-disabled-soft); margin-bottom: 4px; }
.metric-item__value {
  font-size: 22px; font-weight: 600; color: var(--color-primary); line-height: 1.2;
  transition: color 0.2s;
}
.metric-item__unit { font-size: 11px; color: var(--color-disabled); margin-top: 2px; }

.dep-item {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 10px; margin-bottom: 6px;
  background: #fafafa;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}
.dep-item:hover { background: #e6f7ff; transform: translateX(2px); }
.dep-item__icon {
  width: 24px; height: 24px;
  border-radius: 4px;
  flex-shrink: 0;
  background: #fff;
  padding: 2px;
}
.dep-item__name {
  flex: 1; font-size: 13px; color: #262626;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.dep-item__rate { font-size: 12px; color: var(--color-disabled-soft); }

/* ============== 加载与空/错误状态 ============== */
.topology-loading {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  flex-direction: column; gap: 8px;
  background: rgba(255, 255, 255, 0.6);
  color: var(--color-primary);
  font-size: 13px;
  z-index: 5;
}
.topology-empty {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  flex-direction: column; gap: 8px;
  background: rgba(255, 255, 255, 0.6);
  color: var(--color-primary);
  font-size: 13px;
  z-index: 5;
}
.topology-error {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  flex-direction: column; gap: 8px;
  color: var(--color-health-error);
  font-size: 13px;
  z-index: 5;
}
.topology-error__title { font-size: 15px; font-weight: 600; }
.topology-error__msg {
  color: var(--color-disabled-soft); font-size: 12px; max-width: 480px; text-align: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  background: #fff1f0;
  padding: 6px 12px; border-radius: 4px;
}

/* ============== 浮动图例 ============== */
.topology-legend {
  position: absolute;
  bottom: 16px; right: 16px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  padding: 12px 16px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(15, 33, 68, 0.1);
  font-size: 12px;
  z-index: 4;
  max-width: 240px;
}
.topology-side-panel ~ .topology-legend { display: none; }
.topology-legend__section + .topology-legend__section { margin-top: 8px; }
.topology-legend__title {
  font-weight: 600; margin-bottom: 6px; color: #262626; font-size: 12px;
}
.topology-legend__item {
  display: flex; align-items: center; gap: 8px;
  margin-bottom: 4px; color: #595959;
}
.topology-legend__divider {
  height: 1px; background: #e4e7ed; margin: 8px 0;
}
.legend-dot {
  width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0;
}
.legend-line {
  display: inline-block;
  width: 28px; height: 0;
  flex-shrink: 0;
}
.legend-line--server   { border-top: 2px solid #5b8ff9; }
.legend-line--producer { border-top: 2px dashed var(--color-health-warning); }
.legend-line--internal { border-top: 2px dotted #d9d9d9; }

/* ============== 错误率环颜色梯度 (4 段) ============== */
.legend-gradient {
  display: flex;
  width: 100%;
  height: 6px;
  border-radius: 3px;
  overflow: hidden;
  box-shadow: inset 0 1px 2px rgba(15, 33, 68, 0.1);
  margin: 4px 0 6px;
}
.legend-gradient__seg {
  flex: 1;
  height: 100%;
  transition: transform 0.2s ease;
}
.legend-gradient__seg:hover { transform: scaleY(1.5); }
.legend-gradient__axis {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10px;
  color: var(--color-disabled-soft);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.legend-gradient__axis-mid {
  color: #faad14;
  font-weight: 600;
}

/* ============== SpanKind 方向箭头说明 (CLIENT→SERVER / PRODUCER→CONSUMER) ============== */
.legend-arrow {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  color: var(--color-disabled-soft);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  min-width: 110px;
  flex-shrink: 0;
}
.legend-arrow__src,
.legend-arrow__dst {
  font-weight: 600;
  letter-spacing: 0.3px;
  white-space: nowrap;
}
.legend-arrow__src { color: #5b8ff9; }
.legend-arrow__dst { color: #5b8ff9; }
.legend-arrow__line {
  display: inline-block;
  width: 24px;
  height: 0;
  position: relative;
  flex-shrink: 0;
}
.legend-arrow__line--server {
  border-top: 2px solid #5b8ff9;
}
.legend-arrow__line--server::after {
  content: '';
  position: absolute;
  right: -1px;
  top: -4px;
  width: 0;
  height: 0;
  border-left: 5px solid #5b8ff9;
  border-top: 3px solid transparent;
  border-bottom: 3px solid transparent;
}
.legend-arrow__line--producer {
  border-top: 2px dashed var(--color-health-warning);
}
.legend-arrow__line--producer + .legend-arrow__dst,
.legend-arrow:has(.legend-arrow__line--producer) .legend-arrow__src,
.legend-arrow:has(.legend-arrow__line--producer) .legend-arrow__dst {
  color: var(--color-health-warning);
}

/* ============== 跨 namespace 流量指示 (静态示意) ============== */
.legend-flow {
  display: inline-flex;
  align-items: center;
  gap: 0;
  width: 28px;
  flex-shrink: 0;
  position: relative;
}
.legend-flow__pipe {
  flex: 1;
  height: 2px;
  background: #5b8ff9;
  border-radius: 1px;
}
.legend-flow__dot {
  width: 6px;
  height: 6px;
  background: #5b8ff9;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(91, 143, 249, 0.18);
}
.legend-flow--cross .legend-flow__pipe {
  background: #fa8c16;
  background-image: linear-gradient(90deg, #fa8c16 50%, transparent 50%);
  background-size: 6px 2px;
  background-repeat: repeat-x;
}
.legend-flow--cross .legend-flow__dot {
  background: #fa8c16;
  box-shadow: 0 0 0 2px rgba(250, 140, 22, 0.22);
}
.legend-flow__tag {
  margin-left: 6px;
  transform: scale(0.9);
  transform-origin: left center;
}

/* ============== 异常节点脉冲动画 (G6 lineDash 配合) ============== */
@keyframes pulse-error {
  0%, 100% { opacity: 1; }
  50%      { opacity: 0.55; }
}
.topology-canvas :deep(.error-pulse) {
  animation: pulse-error 1.4s ease-in-out infinite;
}

/* ============== Namespace 分组概览条 ============== */
.topology-namespaces {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.65);
  border-bottom: 1px solid rgba(228, 232, 237, 0.45);
  flex-shrink: 0;
  flex-wrap: wrap;
}
.namespace-chips__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #595959;
  font-weight: 600;
}
.namespace-chips__stat {
  font-size: 12px;
  color: #595959;
}
.namespace-chips__stat b { font-weight: 700; }
.namespace-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}
.ns-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px 4px 8px;
  background: #ffffff;
  border-width: 1.5px;
  border-style: solid;
  border-radius: 14px;
  font-size: 12px;
  color: #262626;
  cursor: pointer;
  user-select: none;
  transition: opacity 0.2s, transform 0.15s;
  position: relative;
}
.ns-chip:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(15, 33, 68, 0.1);
}
.ns-chip--inactive {
  opacity: 0.4;
  border-style: dashed !important;
  background: #fafafa !important;
}
.ns-chip--inactive .ns-chip__name { color: var(--color-disabled-soft); }
.ns-chip__dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-block;
}
.ns-chip__name { font-weight: 600; }
.ns-chip__count {
  font-size: 11px;
  color: var(--color-disabled-soft);
  background: rgba(0, 0, 0, 0.05);
  padding: 0 6px;
  border-radius: 8px;
  min-width: 18px;
  text-align: center;
  font-weight: 600;
}
.ns-chip__alert {
  position: absolute;
  top: -4px; right: -4px;
  width: 14px; height: 14px;
  border-radius: 50%;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 0 2px #fff;
}
.ns-chip__alert--error   { background: var(--color-health-error); }
.ns-chip__alert--warning { background: var(--color-health-warning); }

/* ============== SkyWalking K8s service-map 对齐: K8s namespace 视觉增强 ============== */
/* K8s 来源的 namespace chip 加小徽标 + 柔和绿色边框背景, 视觉上突出 “这是 K8s 命名空间” */
.ns-chip__k8s {
  height: 16px !important;
  line-height: 14px !important;
  padding: 0 5px !important;
  font-size: 9.5px !important;
  font-weight: 700 !important;
  letter-spacing: 0.3px;
  margin-right: -2px;
  border-radius: 5px !important;
}
.ns-chip--k8s {
  /* K8s 来源: 柔和绿色描边 (与 type=success 对齐), 与普通 namespace 区分 */
  border-color: #52c41a !important;
  background: linear-gradient(135deg, #ffffff 0%, #f6ffed 100%) !important;
}
.ns-chip--k8s.ns-chip--inactive {
  background: #fafafa !important;
  opacity: 0.55;
}

/* ============== G6 Combo (namespace 分组框) 增强样式 ============== */
/* G6 5.x 默认 combo 内 label 控件。 这里重点加强 label 背景与定位 */
.topology-canvas :deep(.g6-combo-rect) {
  transition: stroke 0.2s;
}
.topology-canvas :deep(.g6-combo-label) {
  font-weight: 600 !important;
}

/* ============== SkyWalking booster 风格: 边状态与聚焦 ==============
   G6 5.x 默认是 canvas 渲染, CSS 动画对 canvas 路径无效.
   这里采用 G6 5.x 原生 states 机制实现聚焦高亮:
   - transformData 中为每个 node/edge 定义 state 样式
   - applyFocusHighlight() 根据 selectedNode/selectedEdge 调用 setElementState 切换
   - 选中节点显示 halo 脉冲动画 (G6 5.x halo 字段原生支持)
   - 跨 namespace 边保留虚线 + 加粗 (静态), 不依赖 CSS 动画 */

/* ============== 全屏模式 ==============
   工具栏按钮点击后, 容器升级为 fixed 覆盖全屏;
   1. 浏览器 Fullscreen API + 监听 ESC 由脚本控制;
   2. 即使 Fullscreen API 被拦截 (iframe / 沙箱), CSS 也能呈现全屏铺满.
*/
.topology-container--fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  min-height: 100vh;
  z-index: 9999;
  border-radius: 0;
  box-shadow: 0 8px 32px rgba(15, 33, 68, 0.18);
  animation: topology-fs-in 0.18s ease-out;
  /* 创建独立 stacking context, 使子元素 z-index 在容器内可比 */
  isolation: isolate;
}
@keyframes topology-fs-in {
  from { opacity: 0.6; transform: scale(0.985); }
  to   { opacity: 1;   transform: scale(1); }
}
/* 全屏下隐去摘要卡 (纯展示) — namespace 选择条必须保留, 否则用户无法切换 ns */
.topology-container--fullscreen .topology-summary {
  display: none;
}
/* 全屏下 namespace 选择条改为画布浮层, 贴工具栏下方, 可点击.
   这样既不挤占垂直空间 (画布仍接近全屏), 又保留选择能力. */
.topology-container--fullscreen .topology-namespaces {
  position: absolute;
  top: 56px;            /* 工具栏下方 */
  left: 16px;
  right: 16px;
  z-index: 100;         /* 高于画布, 低于右侧详情面板 (.topology-side-panel z-index 10 已经被
                           topology-container isolation: isolate 限定在容器内,
                           这里 z-index 100 足够且不与全局 Modal/Popover 冲突) */
  display: flex;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(228, 232, 237, 0.6);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(15, 33, 68, 0.08);
  padding: 6px 12px;
  gap: 10px;
  flex-shrink: 0;
  /* 明确开启 pointer events, 避免被父容器误屏蔽 */
  pointer-events: auto;
}
.topology-container--fullscreen .topology-namespaces .namespace-chips__title {
  font-size: 12px;
}
.topology-container--fullscreen .topology-namespaces .ns-chip {
  font-size: 11px;
  padding: 3px 9px 3px 7px;
}
/* 全屏下工具栏也提升到较高 z-index, 避免被画布遮挡 */
.topology-container--fullscreen .topology-toolbar {
  z-index: 50;
  position: relative;
  pointer-events: auto;
}
/* 全屏时工具栏更紧凑, 留出更大画布空间 */
.topology-container--fullscreen .topology-toolbar {
  padding: 6px 14px;
  background: rgba(255, 255, 255, 0.85);
}
/* 全屏下右侧面板直接用相对画布定位, 留更大空间 */
.topology-container--fullscreen .topology-side-panel {
  top: 10px;
  right: 10px;
  bottom: 10px;
  width: 400px;
}
/* 全屏图例移到左下角, 避免与可能的右下角元素重叠 */
.topology-container--fullscreen .topology-legend {
  bottom: 14px;
  left: 14px;
  right: auto;
}

/* ============== 响应式: 小屏适配 ============== */
@media (max-width: 1280px) {
  .topology-summary {
    grid-template-columns: repeat(2, 1fr);
  }
  .summary-card--time { grid-column: span 2; }
  .topology-toolbar__search { width: 160px; }
  .topology-side-panel { width: 320px; }
}
@media (max-width: 900px) {
  .topology-side-panel { width: 280px; top: 8px; right: 8px; bottom: 8px; }
  .topology-toolbar__system,
  .topology-toolbar__backend { width: 150px; }
}
</style>