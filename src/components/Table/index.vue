<!--
  GhostTable - 通用表格公共组件
  ============================================================
  功能特性：
  1. 支持服务端分页 / 客户端分页
  2. 支持加载状态、空状态、错误状态
  3. 支持多选、单选、树形数据
  4. 灵活列配置：prop、label、width、minWidth、fixed、align、sortable
  5. 内置列类型：tag（标签）、image（图片）、datetime（时间）、actions（操作列）
  6. 丰富的插槽：toolbar、search、append、empty、column-{prop}（自定义列）
  7. 集成权限指令 v-permission
  8. 配合 useTable composable 实现零样板代码
  9. 检索栏请独立使用 GhostTableSearch 全局组件（不在此组件内嵌）

  ============================================================
  使用示例（最小）：
  <ghost-table :data="list" :columns="columns" :loading="loading" />

  完整示例：检索栏与表格分离，分别在页面中独立使用两个全局组件。
-->
<template>
  <div class="ghost-table" :class="{ 'ghost-table--card': card }">
    <!-- 工具栏：左侧按钮 + 右侧自定义插槽 -->
    <div v-if="$slots.toolbar" class="ghost-table__toolbar">
      <div class="ghost-table__toolbar-left">
        <slot name="toolbar"/>
      </div>
      <div v-if="$slots.search" class="ghost-table__toolbar-right">
        <slot name="search"/>
      </div>
    </div>

    <!-- 表格主体 -->
    <el-table
        ref="tableRef"
        v-loading="actualLoading"
        :data="data"
        :border="border"
        :stripe="stripe"
        :size="size"
        :height="height"
        :max-height="maxHeight"
        :row-key="rowKey"
        :tree-props="treeProps"
        :default-expand-all="defaultExpandAll"
        :show-summary="showSummary"
        :sum-text="sumText"
        :summary-method="summaryMethod"
        :empty-text="emptyText"
        :highlight-current-row="highlightCurrentRow"
        :fit="fit"
        :style="{ width: tableWidth }"
        :row-class-name="rowClassName"
        :cell-class-name="cellClassName"
        :header-cell-class-name="headerCellClassName"
        :lazy="lazy"
        :load="load"
        @selection-change="handleSelectionChange"
        @row-click="handleRowClick"
        @row-dblclick="handleRowDblclick"
        @sort-change="handleSortChange"
        @current-change="handleCurrentChange"
        @expand-change="handleExpandChange"
    >
      <!-- 选择列 -->
      <el-table-column
          v-if="selection"
          :type="selectionType"
          :width="selectionWidth"
          :fixed="selectionFixed"
          :reserve-selection="reserveSelection"
          :selectable="selectable"
      />

      <!-- 序号列 -->
      <el-table-column
          v-if="index"
          type="index"
          :label="indexLabel"
          :width="indexWidth"
          :fixed="indexFixed"
          :index="indexMethod"
          align="center"
      />

      <!-- 展开列 -->
      <el-table-column
          v-if="expand"
          type="expand"
          :width="expandWidth"
          :fixed="expandFixed"
      >
        <template #default="{ row, $index }">
          <slot name="expand" :row="row" :index="$index"/>
        </template>
      </el-table-column>

      <!-- 数据列 -->
      <template v-for="(column, colIndex) in normalColumns" :key="column.prop || column.key || colIndex">
        <el-table-column
            :prop="column.prop"
            :label="column.label"
            :width="column.width"
            :min-width="column.minWidth"
            :fixed="column.fixed"
            :align="column.align || 'left'"
            :header-align="column.headerAlign || column.align || 'left'"
            :sortable="column.sortable"
            :sort-by="column.sortBy"
            :sort-orders="column.sortOrders"
            :show-overflow-tooltip="column.showOverflowTooltip !== false"
            :formatter="column.formatter"
            :class-name="column.className"
            :label-class-name="column.labelClassName"
            :resizable="column.resizable !== false"
        >
          <template v-if="column.type === 'tag'" #default="{ row, $index }">
            <el-tag
                :type="resolveTagType(row, column)"
                :size="column.tagSize || 'default'"
                :effect="column.effect"
                :disable-transitions="column.disableTransitions"
            >
              {{ resolveTagText(row, column) }}
            </el-tag>
          </template>

          <template v-else-if="column.type === 'image'" #default="{ row }">
            <el-image
                :src="getPropValue(row, column.prop)"
                :style="{
                width: (column.imageWidth || 40) + 'px',
                height: (column.imageHeight || 40) + 'px'
              }"
                :fit="column.fit || 'cover'"
                :preview-src-list="column.preview ? [getPropValue(row, column.prop)] : []"
                :hide-on-click-modal="true"
                :preview-teleported="true"
            />
          </template>

          <template v-else-if="column.type === 'datetime'" #default="{ row }">
            {{ formatDateTime(getPropValue(row, column.prop), column.format) }}
          </template>

          <template v-else-if="column.type === 'switch'" #default="{ row, $index }">
            <el-switch
                :model-value="getPropValue(row, column.prop)"
                :active-value="column.activeValue !== undefined ? column.activeValue : 1"
                :inactive-value="column.inactiveValue !== undefined ? column.inactiveValue : 0"
                :active-text="column.activeText"
                :inactive-text="column.inactiveText"
                :disabled="column.disabled ? column.disabled(row) : false"
                :loading="column.switchLoading ? column.switchLoading(row) : false"
                :before-change="() => handleBeforeSwitch(row, column)"
                @change="(val) => handleSwitchChange(row, column, val)"
            />
          </template>

          <template v-else-if="column.type === 'dict'" #default="{ row }">
            <el-tag :type="resolveDictType(row, column)">
              {{ resolveDictLabel(row, column) }}
            </el-tag>
          </template>

          <template v-else-if="column.type === 'actions'" #default="{ row, $index }">
            <slot name="column-actions" :row="row" :index="$index" :column="column">
              <template v-for="(action, actIndex) in column.actions" :key="actIndex">
                <!-- 权限控制：没有权限时不渲染 -->
                <template v-if="!action.permission || checkPermission(action.permission)">
                  <el-button
                      v-if="!action.show || action.show(row)"
                      :link="action.link !== false"
                      :type="action.type || 'primary'"
                      :size="action.size || 'small'"
                      :icon="action.icon"
                      :disabled="action.disabled ? action.disabled(row) : false"
                      :underline="action.underline"
                      @click="handleActionClick(action, row, $index)"
                  >
                    {{ action.text }}
                  </el-button>
                </template>
              </template>
            </slot>
          </template>

          <!-- 自定义插槽：column-{prop} -->
          <template
              v-else-if="$slots[`column-${column.prop}`]"
              #default="{ row, $index }"
          >
            <slot
                :name="`column-${column.prop}`"
                :row="row"
                :index="$index"
                :column="column"
                :value="getPropValue(row, column.prop)"
            />
          </template>
        </el-table-column>
      </template>

      <!-- 末尾操作列（与 type: actions 二选一；为兼容旧用法保留） -->
      <el-table-column
          v-if="actionsColumn && !hasActionsColumnType"
          :label="actionsLabel"
          :width="actionsWidth"
          :min-width="actionsMinWidth"
          :fixed="actionsFixed || 'right'"
          :align="actionsAlign || 'center'"
      >
        <template #default="{ row, $index }">
          <slot name="actions" :row="row" :index="$index"/>
        </template>
      </el-table-column>

      <!-- 末尾追加列 -->
      <el-table-column v-if="$slots.appendColumn" :width="appendColumnWidth" align="center">
        <template #default="{ row, $index }">
          <slot name="appendColumn" :row="row" :index="$index"/>
        </template>
      </el-table-column>

      <!-- 自定义空状态 -->
      <template #empty>
        <slot name="empty">
          <el-empty :description="emptyText"/>
        </slot>
      </template>

      <!-- 自定义 append 插槽（合计行下方） -->
      <template v-if="$slots.append" #append>
        <slot name="append"/>
      </template>
    </el-table>

    <!-- 分页 -->
    <div v-if="pagination" class="ghost-table__pagination">
      <slot name="pagination-left"/>
      <el-pagination
          v-model:current-page="innerPageNum"
          v-model:page-size="innerPageSize"
          :total="total"
          :page-sizes="pageSizes"
          :layout="paginationLayout"
          :background="paginationBackground"
          :small="paginationSmall"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
      />
      <slot name="pagination-right"/>
    </div>
  </div>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {useAuthStore} from '@/store/modules/auth'

/**
 * Props 定义
 */
const props = defineProps({
  // ===== 基础数据 =====
  /** 表格数据 */
  data: {type: Array, default: () => []},
  /** 列配置 */
  columns: {type: Array, default: () => []},
  /** 加载状态 */
  loading: {type: Boolean, default: false},

  // ===== 表格样式 =====
  /** 是否带边框 */
  border: {type: Boolean, default: true},
  /** 是否斑马纹 */
  stripe: {type: Boolean, default: false},
  /** 表格尺寸 */
  size: {type: String, default: 'default'},
  /** 表格高度 */
  height: {type: [String, Number], default: undefined},
  /** 表格最大高度 */
  maxHeight: {type: [String, Number], default: undefined},
  /** 表格宽度 */
  tableWidth: {type: String, default: '100%'},
  /** 是否包裹在 Card 中（仅样式） */
  card: {type: Boolean, default: false},
  /** 自适应列宽 */
  fit: {type: Boolean, default: true},
  /** 高亮当前行 */
  highlightCurrentRow: {type: Boolean, default: false},

  // ===== 行配置 =====
  /** 行 key */
  rowKey: {type: [String, Function], default: 'id'},
  /** 树形表格 props */
  treeProps: {type: Object, default: () => ({children: 'children', hasChildren: 'hasChildren'})},
  /** 默认展开所有行 */
  defaultExpandAll: {type: Boolean, default: false},
  /** 懒加载 */
  lazy: {type: Boolean, default: false},
  /** 懒加载方法 */
  load: {type: Function, default: undefined},

  // ===== 选择列 =====
  /** 是否显示选择列 */
  selection: {type: Boolean, default: false},
  /** 选择列类型：selection / radio */
  selectionType: {type: String, default: 'selection'},
  /** 选择列宽度 */
  selectionWidth: {type: Number, default: 55},
  /** 选择列固定 */
  selectionFixed: {type: [Boolean, String], default: false},
  /** 保留选择（分页） */
  reserveSelection: {type: Boolean, default: false},
  /** 选择项校验函数 */
  selectable: {type: Function, default: undefined},

  // ===== 序号列 =====
  /** 是否显示序号列 */
  index: {type: Boolean, default: false},
  /** 序号列标题 */
  indexLabel: {type: String, default: '#'},
  /** 序号列宽度 */
  indexWidth: {type: Number, default: 60},
  /** 序号列固定 */
  indexFixed: {type: [Boolean, String], default: false},
  /** 序号列方法 */
  indexMethod: {type: Function, default: undefined},

  // ===== 展开列 =====
  /** 是否显示展开列 */
  expand: {type: Boolean, default: false},
  /** 展开列宽度 */
  expandWidth: {type: Number, default: 48},
  /** 展开列固定 */
  expandFixed: {type: [Boolean, String], default: false},

  // ===== 操作列（通过插槽方式） =====
  /** 是否显示操作列 */
  actionsColumn: {type: Boolean, default: false},
  /** 操作列标题 */
  actionsLabel: {type: String, default: '操作'},
  /** 操作列宽度 */
  actionsWidth: {type: Number, default: undefined},
  /** 操作列最小宽度 */
  actionsMinWidth: {type: Number, default: 180},
  /** 操作列固定 */
  actionsFixed: {type: [Boolean, String], default: 'right'},
  /** 操作列对齐方式 */
  actionsAlign: {type: String, default: 'center'},

  // ===== 末尾追加列 =====
  appendColumnWidth: {type: Number, default: 60},

  // ===== 合计行 =====
  showSummary: {type: Boolean, default: false},
  sumText: {type: String, default: '合计'},
  summaryMethod: {type: Function, default: undefined},

  // ===== 行 / 单元格 样式 =====
  rowClassName: {type: [Function, String], default: undefined},
  cellClassName: {type: [Function, String], default: undefined},
  headerCellClassName: {type: [Function, String], default: undefined},

  // ===== 空状态 =====
  emptyText: {type: String, default: '暂无数据'},

  // ===== 分页 =====
  /** 是否显示分页 */
  pagination: {type: Boolean, default: true},
  /** 总条数（服务端分页） */
  total: {type: Number, default: 0},
  /** 当前页 */
  pageNum: {type: Number, default: 1},
  /** 每页条数 */
  pageSize: {type: Number, default: 10},
  /** 分页尺寸选项 */
  pageSizes: {type: Array, default: () => [10, 20, 50, 100]},
  /** 分页布局 */
  paginationLayout: {type: String, default: 'total, sizes, prev, pager, next, jumper'},
  /** 分页背景色 */
  paginationBackground: {type: Boolean, default: false},
  /** 小型分页 */
  paginationSmall: {type: Boolean, default: false}
})

/**
 * Emits 定义
 */
const emit = defineEmits([
  'update:pageNum',
  'update:pageSize',
  'page-change',
  'size-change',
  'selection-change',
  'row-click',
  'row-dblclick',
  'sort-change',
  'current-change',
  'expand-change',
  'action-click',
  'switch-change',
  'refresh'
])

// 权限检查（安全降级：Pinia 未挂载或 auth store 不可用时直接放行）
function checkPermission(permission) {
  if (!permission) return true
  try {
    const authStore = useAuthStore()
    if (authStore && typeof authStore.hasPermission === 'function') {
      return Boolean(authStore.hasPermission(permission))
    }
  } catch {
    // 静默失败，放行
  }
  return true
}

// 表格 ref
const tableRef = ref(null)

// 内部维护的分页状态（用于 v-model:current-page 等）
const innerPageNum = ref(props.pageNum)
const innerPageSize = ref(props.pageSize)

// 实际 loading（允许外部 props.loading 或 v-loading）
const actualLoading = computed(() => props.loading)

// 过滤掉特殊列，仅保留数据列
const normalColumns = computed(() => {
  return props.columns || []
})

// 是否已存在 type:'actions' 的列（避免重复渲染操作列）
const hasActionsColumnType = computed(() =>
    normalColumns.value.some(c => c && c.type === 'actions')
)

// 同步外部传入的 pageNum/pageSize
watch(() => props.pageNum, (val) => {
  innerPageNum.value = val
})
watch(() => props.pageSize, (val) => {
  innerPageSize.value = val
})
watch(innerPageNum, (val) => {
  emit('update:pageNum', val)
})
watch(innerPageSize, (val) => {
  emit('update:pageSize', val)
})

// ===== 通用工具 =====
function getPropValue(row, prop) {
  if (!prop) return row
  if (typeof prop === 'function') return prop(row)
  // 支持 a.b.c 嵌套取值
  if (prop.indexOf('.') !== -1) {
    return prop.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), row)
  }
  return row[prop]
}

// ===== Tag 列支持 =====
// tagMap: { 1: { type: 'success', text: '启用' }, 0: { type: 'danger', text: '禁用' } }
function resolveTagType(row, column) {
  const value = getPropValue(row, column.prop)
  const map = column.tagMap || {}
  const cfg = map[value]
  if (cfg && cfg.type) return cfg.type
  // 根据 column.tagTypeField 动态获取（不常用）
  if (typeof column.tagType === 'function') return column.tagType(row)
  return column.defaultTagType || ''
}

function resolveTagText(row, column) {
  const value = getPropValue(row, column.prop)
  const map = column.tagMap || {}
  const cfg = map[value]
  if (cfg && cfg.text) return cfg.text
  if (typeof column.tagFormatter === 'function') return column.tagFormatter(row)
  return value === null || value === undefined ? '-' : String(value)
}

// ===== Dict 列支持 =====
// dict: { items: [...], value: 'value', label: 'label', type: 'type' }
function resolveDictType(row, column) {
  const value = getPropValue(row, column.prop)
  const item = findDictItem(row, column, value)
  return item && item.type ? item.type : (column.defaultDictType || '')
}

function resolveDictLabel(row, column) {
  const value = getPropValue(row, column.prop)
  const item = findDictItem(row, column, value)
  if (item) return item[column.dict?.label || 'label']
  return value === null || value === undefined ? '-' : String(value)
}

function findDictItem(row, column, value) {
  const dict = column.dict || {}
  const items = typeof dict.items === 'function' ? dict.items(row) : dict.items
  if (!Array.isArray(items)) return null
  const valueKey = dict.value || 'value'
  return items.find(it => it[valueKey] === value)
}

// ===== 时间格式化 =====
function formatDateTime(value, format) {
  if (!value) return '-'
  const date = new Date(value)
  if (isNaN(date.getTime())) return String(value)
  const fmt = format || 'YYYY-MM-DD HH:mm:ss'
  const pad = (n) => String(n).padStart(2, '0')
  return fmt
      .replace('YYYY', date.getFullYear())
      .replace('MM', pad(date.getMonth() + 1))
      .replace('DD', pad(date.getDate()))
      .replace('HH', pad(date.getHours()))
      .replace('mm', pad(date.getMinutes()))
      .replace('ss', pad(date.getSeconds()))
}

// ===== 事件处理 =====
function handleSelectionChange(selection) {
  emit('selection-change', selection)
}

function handleRowClick(row, column, event) {
  emit('row-click', row, column, event)
}

function handleRowDblclick(row, column, event) {
  emit('row-dblclick', row, column, event)
}

function handleSortChange({column, prop, order}) {
  emit('sort-change', {column, prop, order})
}

function handleCurrentChange(currentRow, oldCurrentRow) {
  emit('current-change', currentRow, oldCurrentRow)
}

function handleExpandChange(row, expandedRows) {
  emit('expand-change', row, expandedRows)
}

function handlePageChange(page) {
  innerPageNum.value = page
  emit('page-change', page)
  emit('size-change', innerPageSize.value)
}

function handleSizeChange(size) {
  innerPageSize.value = size
  innerPageNum.value = 1
  emit('size-change', size)
  emit('page-change', 1)
}

// 操作列按钮点击
function handleActionClick(action, row, index) {
  emit('action-click', {action: action.key || action.text, row, index, actionConfig: action})
  if (typeof action.onClick === 'function') {
    action.onClick(row, index)
  }
}

// Switch 列
async function handleBeforeSwitch(row, column) {
  if (typeof column.beforeChange === 'function') {
    return await column.beforeChange(row)
  }
  return true
}

function handleSwitchChange(row, column, val) {
  emit('switch-change', {row, column, value: val})
  if (typeof column.onChange === 'function') {
    column.onChange(row, val)
  }
}

// ===== 对外暴露方法 =====
/** 清除选择 */
function clearSelection() {
  tableRef.value?.clearSelection()
}

/** 切换某一行的选择 */
function toggleRowSelection(row, selected) {
  tableRef.value?.toggleRowSelection(row, selected)
}

/** 设置当前行 */
function setCurrentRow(row) {
  tableRef.value?.setCurrentRow(row)
}

/** 清除排序 */
function clearSort() {
  tableRef.value?.clearSort()
}

/** 清除过滤 */
function clearFilter() {
  tableRef.value?.clearFilter()
}

/** 排序 */
function sort(prop, order) {
  tableRef.value?.sort(prop, order)
}

/** 重新加载（配合 useTable） */
function refresh() {
  emit('refresh')
  emit('page-change', innerPageNum.value)
}

/** 获取表格内部 ref（用于高级操作） */
function getTableRef() {
  return tableRef.value
}

defineExpose({
  clearSelection,
  toggleRowSelection,
  setCurrentRow,
  clearSort,
  clearFilter,
  sort,
  refresh,
  getTableRef,
  tableRef
})
</script>

<style lang="scss" scoped>
.ghost-table {
  width: 100%;

  &--card {
    padding: 16px;
    background-color: #fff;
    border-radius: 4px;
    box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  }

  &__toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    flex-wrap: wrap;
    gap: 8px;
  }

  &__toolbar-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__toolbar-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__pagination {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    margin-top: 16px;
    gap: 12px;
  }
}
</style>
