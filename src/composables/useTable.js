import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

/**
 * useTable - 通用表格逻辑封装 Composable
 * ============================================================
 * 封装表格常见的：分页、加载、查询、重置、删除确认、批量删除等逻辑
 *
 * @param {Object} options 配置项
 * @param {Function} options.fetchApi - 数据查询 API 方法（必填），签名 (params) => Promise<{records, total}>
 * @param {Function} [options.deleteApi] - 单条删除 API（可选），签名 (id) => Promise<any>
 * @param {Function} [options.batchDeleteApi] - 批量删除 API（可选），签名 (ids) => Promise<any>
 * @param {Object} [options.defaultQueryParams] - 默认查询参数（pageNum、pageSize 会被自动注入）
 * @param {string} [options.recordsKey='records'] - 响应中数据列表字段名
 * @param {string} [options.totalKey='total'] - 响应中总数字段名
 * @param {string} [options.errorMessage='加载数据失败'] - 加载失败的提示
 * @param {boolean} [options.autoLoad=true] - 是否在 onMounted 时自动加载
 *
 * @example
 * // 最简用法
 * const {
 *   loading, tableData, total,
 *   queryParams, selectedRows,
 *   handleQuery, handleReset, handleDelete, handleBatchDelete,
 *   refresh
 * } = useTable({
 *   fetchApi: getUserList,
 *   deleteApi: deleteUser,
 *   defaultQueryParams: { username: '', status: null }
 * })
 *
 * @returns {Object} 表格相关的所有状态和方法
 */
export function useTable(options = {}) {
  const {
    fetchApi,
    deleteApi,
    batchDeleteApi,
    defaultQueryParams = {},
    recordsKey = 'records',
    totalKey = 'total',
    errorMessage = '加载数据失败',
    successMessage = '操作成功',
    deleteSuccessMessage = '删除成功',
    deleteConfirmMessage = '确定删除该记录吗？',
    autoLoad = true
  } = options

  // 参数校验
  if (typeof fetchApi !== 'function') {
    throw new Error('[useTable] fetchApi 必须是一个函数')
  }

  // ===== 响应式状态 =====
  const loading = ref(false)
  const tableData = ref([])
  const total = ref(0)
  const selectedRows = ref([])

  /** 查询参数（包含分页） */
  const queryParams = reactive({
    pageNum: 1,
    pageSize: 10,
    ...defaultQueryParams
  })

  /** 解析响应（兼容多种响应结构） */
  function resolveResponse(res) {
    if (!res) return { records: [], total: 0 }
    // 直接是 records/total
    if (Array.isArray(res[recordsKey])) {
      return { records: res[recordsKey], total: res[totalKey] || 0 }
    }
    // Axios 拦截器处理后的 res.data 形式
    if (res.data && Array.isArray(res.data[recordsKey])) {
      return { records: res.data[recordsKey], total: res.data[totalKey] || 0 }
    }
    // 直接是数组
    if (Array.isArray(res)) {
      return { records: res, total: res.length }
    }
    return { records: [], total: 0 }
  }

  // ===== 核心方法 =====

  /**
   * 加载数据
   */
  const loadData = async () => {
    loading.value = true
    try {
      const res = await fetchApi(queryParams)
      const { records, total: t } = resolveResponse(res)
      tableData.value = records
      total.value = t
      return res
    } catch (err) {
      console.error('[useTable] loadData error:', err)
      ElMessage.error(err?.message || errorMessage)
      tableData.value = []
      total.value = 0
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * 查询（重置到第一页）
   */
  const handleQuery = () => {
    queryParams.pageNum = 1
    return loadData()
  }

  /**
   * 重置查询条件
   * @param {Function} [resetFn] - 自定义重置函数，可用于清理嵌套对象等
   */
  const handleReset = (resetFn) => {
    // 遍历重置 defaultQueryParams 中定义的字段
    Object.keys(defaultQueryParams).forEach((key) => {
      queryParams[key] = Array.isArray(defaultQueryParams[key])
        ? []
        : defaultQueryParams[key]
    })
    if (typeof resetFn === 'function') {
      resetFn(queryParams)
    }
    return handleQuery()
  }

  /**
   * 分页大小变化
   */
  const handleSizeChange = (size) => {
    queryParams.pageSize = size
    queryParams.pageNum = 1
    return loadData()
  }

  /**
   * 当前页变化
   */
  const handlePageChange = (page) => {
    queryParams.pageNum = page
    return loadData()
  }

  /**
   * 刷新（保持当前页码）
   */
  const refresh = () => loadData()

  /**
   * 选择变化
   */
  const handleSelectionChange = (selection) => {
    selectedRows.value = selection
  }

  // ===== 删除相关 =====

  /**
   * 通用确认删除
   * @param {any} row - 要删除的行（或 id）
   * @param {Object} opts 选项
   * @returns {Promise<boolean>}
   */
  const handleDelete = async (row, opts = {}) => {
    const {
      api = deleteApi,
      getId = (r) => (r && r.id) || r,
      confirmMessage = deleteConfirmMessage,
      successMsg = deleteSuccessMessage,
      title = '提示',
      type = 'warning'
    } = opts

    if (typeof api !== 'function') {
      console.warn('[useTable] handleDelete: 未提供 deleteApi')
      return false
    }

    try {
      await ElMessageBox.confirm(confirmMessage, title, {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type
      })

      const id = getId(row)
      await api(id)
      ElMessage.success(successMsg)

      // 如果删除的是最后一条且当前页不是第一页，则回退一页
      if (tableData.value.length === 1 && queryParams.pageNum > 1) {
        queryParams.pageNum -= 1
      }
      await loadData()
      return true
    } catch (err) {
      // 用户取消
      if (err === 'cancel' || err?.message === 'cancel') {
        return false
      }
      ElMessage.error(err?.message || '删除失败')
      return false
    }
  }

  /**
   * 批量删除选中
   * @param {Object} opts 选项
   * @returns {Promise<boolean>}
   */
  const handleBatchDelete = async (opts = {}) => {
    const {
      api = batchDeleteApi || deleteApi,
      getIds = (rows) => rows.map((r) => r.id),
      confirmMessage = `确定删除选中的 ${selectedRows.value.length} 条记录吗？`,
      successMsg = '批量删除成功',
      title = '提示',
      type = 'warning'
    } = opts

    if (!selectedRows.value || selectedRows.value.length === 0) {
      ElMessage.warning('请先选择要删除的记录')
      return false
    }

    if (typeof api !== 'function') {
      console.warn('[useTable] handleBatchDelete: 未提供 deleteApi')
      return false
    }

    try {
      await ElMessageBox.confirm(confirmMessage, title, {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type
      })

      const ids = getIds(selectedRows.value)
      await api(ids)
      ElMessage.success(successMsg)
      selectedRows.value = []
      await loadData()
      return true
    } catch (err) {
      if (err === 'cancel' || err?.message === 'cancel') {
        return false
      }
      ElMessage.error(err?.message || '批量删除失败')
      return false
    }
  }

  // ===== 状态切换 =====

  /**
   * 通用状态切换
   * @param {Object} row - 行数据
   * @param {Object} opts 选项
   */
  const handleStatusChange = async (row, opts = {}) => {
    const {
      api,
      getActiveValue = (r) => 1,
      getInactiveValue = (r) => 0,
      confirmMessage = (r, active) =>
        `确定要${active ? '启用' : '禁用'}该记录吗？`,
      successMessage = '操作成功'
    } = opts

    if (typeof api !== 'function') {
      console.warn('[useTable] handleStatusChange: 未提供 api')
      return false
    }

    const active = getActiveValue(row) === row.status
    try {
      await ElMessageBox.confirm(confirmMessage(row, active), '提示', {
        type: 'warning'
      })
      const newValue = active ? getInactiveValue(row) : getActiveValue(row)
      await api(row.id, newValue)
      ElMessage.success(successMessage)
      await loadData()
      return true
    } catch (err) {
      if (err === 'cancel' || err?.message === 'cancel') return false
      ElMessage.error(err?.message || '操作失败')
      return false
    }
  }

  // ===== 自动加载 =====
  if (autoLoad) {
    onMounted(() => {
      loadData()
    })
  }

  return {
    // 状态
    loading,
    tableData,
    total,
    selectedRows,
    queryParams,
    // 方法
    loadData,
    handleQuery,
    handleReset,
    handleSizeChange,
    handlePageChange,
    handleSelectionChange,
    handleDelete,
    handleBatchDelete,
    handleStatusChange,
    refresh
  }
}

/**
 * 创建分页对象（兼容服务端 pageNum/pageSize）
 */
export function createPageParams(defaults = {}) {
  return reactive({
    pageNum: 1,
    pageSize: 10,
    ...defaults
  })
}

export default useTable