import { reactive, computed, watch } from 'vue'

/**
 * useTableSearch - 通用表格检索栏 Composable
 * ============================================================
 * 与 useTable 互补，专门管理检索栏的状态：
 * - 分离检索参数与分页参数（searchParams vs queryParams）
 * - 内置字段定义（searchItems）
 * - 自动 reset 时恢复到默认值
 * - 支持"按字段展开"的折叠配置
 *
 * 设计原则：
 * 1. 检索参数独立于分页参数，reset 时只重置检索条件
 * 2. 字段定义即文档，每个字段的 placeholder/label 都从配置推导
 * 3. 提供 immutable 的 reset / getPayload 工具方法
 *
 * @param {Object} options 配置项
 * @param {Object} options.searchParams 初始检索参数（响应式对象）
 * @param {Array} [options.items] 检索项定义
 * @param {Function} [options.onSearch] 触发查询回调
 * @param {Function} [options.onReset] 触发重置回调
 *
 * @example
 * const search = useTableSearch({
 *   searchParams: { username: '', status: null },
 *   items: [
 *     { key: 'username', label: '用户名', type: 'input' },
 *     { key: 'status', label: '状态', type: 'select', options: [...] },
 *     { key: 'createdAt', label: '创建时间', type: 'daterange',
 *       startKey: 'startDate', endKey: 'endDate' }
 *   ],
 *   onSearch: (params) => loadData({ ...params, pageNum: 1 }),
 *   onReset: (params) => loadData({ ...params, pageNum: 1 })
 * })
 *
 * <ghost-table-search
 *   v-model="search.searchParams.value"
 *   :items="search.items.value"
 *   @search="search.handleSearch"
 *   @reset="search.handleReset"
 * />
 */
export function useTableSearch(options = {}) {
  const {
    searchParams: externalSearchParams,
    items: externalItems = [],
    onSearch,
    onReset,
    /** 默认值快照，用于 reset 时恢复 */
    defaults = {}
  } = options

  if (!externalSearchParams || typeof externalSearchParams !== 'object') {
    throw new Error('[useTableSearch] 必须提供 searchParams 响应式对象')
  }

  /**
   * 内部搜索参数对象
   * 直接复用外部引用（v-model 已经双向绑定）
   */
  const searchParams = externalSearchParams

  /**
   * 检索项定义
   */
  const items = externalItems

  /**
   * 是否启用折叠（由字段数量自动判断）
   */
  const collapsible = computed(() => items.length > 4)

  /**
   * 默认折叠可见数量（用户也可手动指定）
   */
  const visibleCount = computed(() => {
    return options.visibleCount ?? Math.min(3, Math.max(1, items.length - 1))
  })

  /**
   * 触发查询
   * @returns {Object} 当前 searchParams
   */
  function handleSearch() {
    const payload = getCleanPayload()
    if (typeof onSearch === 'function') {
      return onSearch(payload, 'search')
    }
    return payload
  }

  /**
   * 触发重置
   * - 把 searchParams 重置为 defaults 或空值
   * - 然后调用 onReset
   */
  function handleReset() {
    Object.keys(searchParams).forEach((key) => {
      const def = defaults[key]
      if (Array.isArray(def)) {
        searchParams[key] = [...def]
      } else {
        searchParams[key] = def === undefined ? null : def
      }
    })
    // 处理 items 中声明但 searchParams 没有的字段（特别是 daterange）
    items.forEach((item) => {
      if (item.type === 'daterange' || item.type === 'datetimerange') {
        const startKey = item.startKey || `${item.key}Start`
        const endKey = item.endKey || `${item.key}End`
        if (!(startKey in searchParams)) searchParams[startKey] = null
        if (!(endKey in searchParams)) searchParams[endKey] = null
        searchParams[startKey] = null
        searchParams[endKey] = null
      } else if (!(item.key in searchParams)) {
        searchParams[item.key] = null
      }
    })

    const payload = getCleanPayload()
    if (typeof onReset === 'function') {
      return onReset(payload, 'reset')
    }
    return payload
  }

  /**
   * 获取干净的检索参数（过滤 null/undefined/空字符串）
   * 用于请求接口时去掉无用字段
   * @param {Object} [extra] 附加参数（如 pageNum/pageSize）
   * @returns {Object}
   */
  function getCleanPayload(extra = {}) {
    const payload = {}
    Object.keys(searchParams).forEach((key) => {
      const val = searchParams[key]
      // 过滤空值
      if (val === null || val === undefined || val === '') return
      // 过滤空数组
      if (Array.isArray(val) && val.length === 0) return
      payload[key] = val
    })
    return { ...payload, ...extra }
  }

  /**
   * 监听 searchParams 变化，自动派发 change 事件（可选）
   */
  if (typeof options.onChange === 'function') {
    watch(
      () => ({ ...searchParams }),
      (newVal, oldVal) => {
        options.onChange(newVal, oldVal)
      },
      { deep: true }
    )
  }

  return {
    searchParams,
    items,
    collapsible,
    visibleCount,
    handleSearch,
    handleReset,
    getCleanPayload
  }
}

/**
 * 创建搜索参数对象（带默认值）
 * @param {Object} defaults 默认值
 * @returns {Object} 响应式搜索参数
 */
export function createSearchParams(defaults = {}) {
  const params = {}
  Object.keys(defaults).forEach((key) => {
    const val = defaults[key]
    if (Array.isArray(val)) {
      params[key] = [...val]
    } else {
      params[key] = val === undefined ? null : val
    }
  })
  return reactive(params)
}

export default useTableSearch