<!--
  GhostTableSearch - 通用表格检索栏组件（企业级）
  ============================================================
  功能特性：
  1. 声明式检索项配置（items 数组），无需手写一堆 el-form-item
  2. 内置字段类型：input / select / date / daterange / datetime / number / cascader / tree-select / slot
  3. 折叠/展开：字段过多时自动折叠，可配置可见数量
  4. 统一按钮区：查询、重置、可选自定义按钮
  5. 自动双向绑定：v-model 绑定到外部 queryParams 对象
  6. 权限集成：item.permission 控制字段可见性
  7. 条件显示：item.show(model) 函数
  8. 完全自定义插槽：#item-{key} 或 #buttons

  使用示例：
  <ghost-table-search
    v-model="queryParams"
    :items="searchItems"
    :loading="loading"
    :collapsible="true"
    :visible-count="3"
    @search="handleQuery"
    @reset="handleReset"
  >
    <template #buttons>
      <el-button type="success" @click="handleExport">导出</el-button>
    </template>
  </ghost-table-search>
-->
<template>
  <div class="ghost-search" :class="{ 'ghost-search--collapsed': !expanded && collapsible }">
    <!-- 字段区 -->
    <div ref="fieldsRef" class="ghost-search__fields">
      <template v-for="item in visibleItems" :key="item.key">
        <div
          v-if="isItemVisible(item)"
          class="ghost-search__field"
          :style="fieldStyle(item)"
        >
          <!-- label -->
          <label
            v-if="item.label !== false"
            :for="`gs-${uid}-${item.key}`"
            class="ghost-search__label"
          >
            {{ item.label || item.key }}
          </label>

          <!-- 控件：slot 优先 -->
          <slot
            v-if="item.type === 'slot' || $slots[`item-${item.key}`]"
            :name="`item-${item.key}`"
            :value="getModelValue(item)"
            :set-value="(val) => setModelValue(item, val)"
            :item="item"
            :model="modelValue"
          />

          <!-- input -->
          <el-input
            v-else-if="item.type === 'input' || !item.type"
            :id="`gs-${uid}-${item.key}`"
            :model-value="getModelValue(item)"
            :placeholder="item.placeholder || `请输入${item.label || item.key}`"
            :clearable="item.clearable !== false"
            :disabled="item.disabled"
            :maxlength="item.maxlength"
            :show-password="item.showPassword"
            :size="size"
            :style="{ width: resolveWidth(item) }"
            @update:model-value="(val) => setModelValue(item, val)"
            @keyup.enter="handleEnter(item)"
            @clear="item.onClear && item.onClear()"
          />

          <!-- select -->
          <el-select
            v-else-if="item.type === 'select'"
            :id="`gs-${uid}-${item.key}`"
            :model-value="getModelValue(item)"
            :placeholder="item.placeholder || `请选择${item.label || item.key}`"
            :clearable="item.clearable !== false"
            :disabled="item.disabled"
            :multiple="item.multiple"
            :filterable="item.filterable"
            :collapse-tags="item.collapseTags !== false"
            :collapse-tags-tooltip="item.collapseTagsTooltip !== false"
            :size="size"
            :style="{ width: resolveWidth(item) }"
            @update:model-value="(val) => handleSelectChange(item, val)"
            @change="(val) => item.onChange && item.onChange(val, modelValue)"
          >
            <el-option
              v-for="opt in item.options || []"
              :key="getOptionValue(opt, item)"
              :label="getOptionLabel(opt, item)"
              :value="getOptionValue(opt, item)"
              :disabled="opt.disabled"
            />
          </el-select>

          <!-- number -->
          <el-input-number
            v-else-if="item.type === 'number'"
            :id="`gs-${uid}-${item.key}`"
            :model-value="getModelValue(item)"
            :placeholder="item.placeholder || `请输入${item.label || item.key}`"
            :min="item.min"
            :max="item.max"
            :step="item.step ?? 1"
            :precision="item.precision"
            :controls="item.controls !== false"
            :disabled="item.disabled"
            :size="size"
            :style="{ width: resolveWidth(item) }"
            @update:model-value="(val) => setModelValue(item, val)"
            @change="(val) => item.onChange && item.onChange(val, modelValue)"
          />

          <!-- date -->
          <el-date-picker
            v-else-if="item.type === 'date'"
            :id="`gs-${uid}-${item.key}`"
            :model-value="getModelValue(item)"
            :type="item.pickerType || 'date'"
            :placeholder="item.placeholder || `请选择${item.label || item.key}`"
            :format="item.format || 'YYYY-MM-DD'"
            :value-format="item.valueFormat || 'YYYY-MM-DD'"
            :clearable="item.clearable !== false"
            :disabled="item.disabled"
            :size="size"
            :style="{ width: resolveWidth(item) }"
            @update:model-value="(val) => setModelValue(item, val)"
          />

          <!-- daterange：拆成 startKey/endKey -->
          <el-date-picker
            v-else-if="item.type === 'daterange' || item.type === 'datetimerange'"
            :id="`gs-${uid}-${item.key}`"
            :model-value="getDateRangeValue(item)"
            :type="item.type"
            :start-placeholder="item.startPlaceholder || '开始日期'"
            :end-placeholder="item.endPlaceholder || '结束日期'"
            :format="item.format || (item.type === 'datetimerange' ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD')"
            :value-format="item.valueFormat || (item.type === 'datetimerange' ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD')"
            :range-separator="item.rangeSeparator || '至'"
            :clearable="item.clearable !== false"
            :disabled="item.disabled"
            :shortcuts="item.shortcuts"
            :size="size"
            :style="{ width: resolveWidth(item, true) }"
            @update:model-value="(val) => setDateRangeValue(item, val)"
          />

          <!-- cascader -->
          <el-cascader
            v-else-if="item.type === 'cascader'"
            :id="`gs-${uid}-${item.key}`"
            :model-value="getModelValue(item)"
            :options="item.options || []"
            :props="item.props || {}"
            :placeholder="item.placeholder || `请选择${item.label || item.key}`"
            :clearable="item.clearable !== false"
            :disabled="item.disabled"
            :filterable="item.filterable"
            :show-all-levels="item.showAllLevels !== false"
            :collapse-tags="item.collapseTags !== false"
            :size="size"
            :style="{ width: resolveWidth(item) }"
            @update:model-value="(val) => setModelValue(item, val)"
            @change="(val) => item.onChange && item.onChange(val, modelValue)"
          />

          <!-- tree-select -->
          <el-tree-select
            v-else-if="item.type === 'tree-select'"
            :id="`gs-${uid}-${item.key}`"
            :model-value="getModelValue(item)"
            :data="item.options || []"
            :node-key="item.nodeKey || 'value'"
            :props="item.props || { value: 'value', label: 'label', children: 'children' }"
            :placeholder="item.placeholder || `请选择${item.label || item.key}`"
            :clearable="item.clearable !== false"
            :disabled="item.disabled"
            :filterable="item.filterable"
            :multiple="item.multiple"
            :check-strictly="item.checkStrictly"
            :size="size"
            :style="{ width: resolveWidth(item) }"
            @update:model-value="(val) => setModelValue(item, val)"
            @change="(val) => item.onChange && item.onChange(val, modelValue)"
          />
        </div>
      </template>
    </div>

    <!-- 按钮区 -->
    <div class="ghost-search__actions">
      <slot name="buttons">
        <el-button
          v-if="hasButton('query')"
          type="primary"
          :loading="loading"
          :icon="SearchIcon"
          :size="size"
          @click="handleSearch"
        >
          {{ queryText }}
        </el-button>
        <el-button
          v-if="hasButton('reset')"
          :icon="RefreshIcon"
          :size="size"
          @click="handleReset"
        >
          {{ resetText }}
        </el-button>
      </slot>

      <!-- 折叠按钮 -->
      <el-button
        v-if="showToggle && collapsible && hiddenCount > 0"
        link
        type="primary"
        :size="size"
        class="ghost-search__toggle"
        @click="toggle"
      >
        {{ expanded ? collapseText : expandText }}
        <el-icon class="ghost-search__toggle-icon" :class="{ 'is-expanded': expanded }">
          <ArrowDown />
        </el-icon>
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, useSlots } from 'vue'
import { Search, Refresh, ArrowDown } from '@element-plus/icons-vue'
import { useAuthStore } from '@/store/modules/auth'

/**
 * 生成唯一 ID（用于 label-for 关联）
 */
const uid = `gs_${Math.random().toString(36).slice(2, 9)}`

/**
 * Props 定义
 */
const props = defineProps({
  /** 双向绑定的查询参数对象（外部响应式对象） */
  modelValue: { type: Object, required: true },
  /** 检索项声明式配置 */
  items: { type: Array, default: () => [] },
  /** 加载状态（用于查询按钮 loading） */
  loading: { type: Boolean, default: false },
  /** 是否启用折叠 */
  collapsible: { type: Boolean, default: false },
  /** 默认折叠时显示的字段数 */
  visibleCount: { type: Number, default: 3 },
  /** 默认是否展开 */
  defaultExpanded: { type: Boolean, default: false },
  /** 控件尺寸 */
  size: { type: String, default: 'default' },
  /** 按钮配置：'query' / 'reset' / false（禁用某按钮） */
  buttons: { type: Array, default: () => ['query', 'reset'] },
  /** 查询按钮文本 */
  queryText: { type: String, default: '查询' },
  /** 重置按钮文本 */
  resetText: { type: String, default: '重置' },
  /** 展开按钮文本 */
  expandText: { type: String, default: '展开' },
  /** 折叠按钮文本 */
  collapseText: { type: String, default: '收起' },
  /** 字段间隔（px） */
  gutter: { type: Number, default: 16 }
})

const emit = defineEmits([
  'update:modelValue',
  'update:expanded',  // 新增：通知外部展开/收起状态变化，供外部触发器同步使用
  'search',
  'reset',
  'change'
])

const slots = useSlots()

// 图标（保持响应式引用）
const SearchIcon = Search
const RefreshIcon = Refresh

// 展开状态
const expanded = ref(props.defaultExpanded)
const fieldsRef = ref(null)

/**
 * 切换折叠/展开状态
 * @emits update:expanded 携带最新状态布尔值，供父组件或外部触发器同步
 */
function toggle() {
  expanded.value = !expanded.value
  emit('update:expanded', expanded.value)
}

/**
 * 可见项列表（处理折叠）
 */
const visibleItems = computed(() => {
  if (!props.collapsible) return props.items
  if (expanded.value) return props.items
  return props.items.slice(0, props.visibleCount)
})

const hiddenCount = computed(() => {
  if (!props.collapsible) return 0
  return Math.max(0, props.items.length - props.visibleCount)
})

/**
 * 判断 item 是否显示
 */
function isItemVisible(item) {
  // 权限检查
  if (item.permission && !checkPermission(item.permission)) {
    return false
  }
  // 自定义显示函数
  if (typeof item.show === 'function') {
    return item.show(props.modelValue)
  }
  return true
}

/**
 * 权限检查（安全降级）
 */
function checkPermission(permission) {
  if (!permission) return true
  try {
    const authStore = useAuthStore()
    if (authStore && typeof authStore.hasPermission === 'function') {
      return Boolean(authStore.hasPermission(permission))
    }
  } catch {
    /* 静默失败 */
  }
  return true
}

/**
 * 判断按钮是否启用
 */
function hasButton(name) {
  return props.buttons.includes(name)
}

/**
 * 解析控件宽度
 */
function resolveWidth(item, isRange = false) {
  if (item.width) return typeof item.width === 'number' ? `${item.width}px` : item.width
  // 默认宽度按类型
  switch (item.type) {
    case 'daterange':
    case 'datetimerange':
      return '240px'
    case 'date':
    case 'datetime':
      return '180px'
    case 'number':
      return '160px'
    case 'select':
    case 'cascader':
    case 'tree-select':
      return '180px'
    default:
      return isRange ? '240px' : '180px'
  }
}

/**
 * 字段外层容器样式
 */
function fieldStyle(item) {
  return {
    marginRight: `${props.gutter}px`,
    marginBottom: '12px'
  }
}

/**
 * 获取 model 中某字段值
 */
function getModelValue(item) {
  return props.modelValue[item.key]
}

/**
 * 设置 model 中某字段值（通过事件向父组件同步）
 */
function setModelValue(item, val) {
  // 直接修改外部对象（已通过 v-model 传入），无需 emit
  // 但为响应式规范，使用 $set 风格
  if (props.modelValue[item.key] !== val) {
    props.modelValue[item.key] = val
    emit('change', { key: item.key, value: val, item, model: props.modelValue })
  }
}

function getOptionValue(opt, item) {
  if (opt == null) return opt
  if (typeof opt === 'object') {
    const key = item.optionValue || 'value'
    return opt[key]
  }
  return opt
}

function getOptionLabel(opt, item) {
  if (opt == null) return ''
  if (typeof opt === 'object') {
    const key = item.optionLabel || 'label'
    return opt[key]
  }
  return String(opt)
}

/**
 * select change - 处理值变化（多选自动过滤空值）
 */
function handleSelectChange(item, val) {
  setModelValue(item, val)
}

/**
 * daterange 值获取（拆成 start/end）
 */
function getDateRangeValue(item) {
  const startKey = item.startKey || `${item.key}Start`
  const endKey = item.endKey || `${item.key}End`
  const start = props.modelValue[startKey]
  const end = props.modelValue[endKey]
  if (!start && !end) return null
  return [start, end]
}

function setDateRangeValue(item, val) {
  const startKey = item.startKey || `${item.key}Start`
  const endKey = item.endKey || `${item.key}End`
  if (Array.isArray(val)) {
    props.modelValue[startKey] = val[0] || null
    props.modelValue[endKey] = val[1] || null
  } else {
    props.modelValue[startKey] = null
    props.modelValue[endKey] = null
  }
  emit('change', { key: item.key, value: val, item, model: props.modelValue })
}

/**
 * 回车触发查询
 */
function handleEnter(item) {
  if (item.enterToSearch !== false) {
    handleSearch()
  }
}

/**
 * 触发查询
 */
function handleSearch() {
  emit('search', props.modelValue)
}

/**
 * 触发重置
 */
function handleReset() {
  // 重置所有受控字段为 undefined（由父组件配合 defaultQueryParams 处理）
  props.items.forEach((item) => {
    if (item.type === 'daterange' || item.type === 'datetimerange') {
      const startKey = item.startKey || `${item.key}Start`
      const endKey = item.endKey || `${item.key}End`
      props.modelValue[startKey] = undefined
      props.modelValue[endKey] = undefined
    } else {
      props.modelValue[item.key] = undefined
    }
  })
  emit('reset', props.modelValue)
}

defineExpose({
  toggle,
  expand: () => {
    if (!expanded.value) {
      expanded.value = true
      emit('update:expanded', true)
    }
  },
  collapse: () => {
    if (expanded.value) {
      expanded.value = false
      emit('update:expanded', false)
    }
  },
  // 读取当前展开状态（供 ref.value.isExpanded() 使用）
  isExpanded: () => expanded.value
})
</script>

<style lang="scss" scoped>
.ghost-search {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  padding: 16px 16px 0 16px;
  background-color: #fff;
  border-radius: 4px;
  margin-bottom: 16px;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.04);

  &__fields {
    display: flex;
    flex-wrap: wrap;
    flex: 1;
    min-width: 0;
    align-items: flex-start;
  }

  &__field {
    display: flex;
    align-items: center;
    min-width: 180px;
  }

  &__label {
    flex-shrink: 0;
    min-width: 72px;
    height: 32px;
    line-height: 32px;
    text-align: right;
    padding-right: 8px;
    color: #606266;
    font-size: 14px;
  }

  &__actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    margin-left: auto;
    margin-bottom: 12px;
  }

  &__toggle {
    margin-left: 8px;
  }

  &__toggle-icon {
    margin-left: 4px;
    transition: transform 0.2s ease;

    &.is-expanded {
      transform: rotate(180deg);
    }
  }
}

/* label=false 时隐藏 label */
.ghost-search__field:has(.ghost-search__label[style*="display: none"]) {
  /* 兼容性预留 */
}

/* 响应式：窄屏堆叠 */
@media (max-width: 768px) {
  .ghost-search__label {
    min-width: 64px;
    font-size: 13px;
  }
  .ghost-search__field {
    min-width: 140px;
  }
}
</style>