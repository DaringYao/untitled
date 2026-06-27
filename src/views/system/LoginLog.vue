<template>
  <div class="login-log-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>登录日志</span>
        </div>
      </template>

      <!-- 检索栏与表格分离，均为全局组件 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
        :collapsible="true"
        :visible-count="3"
        @search="onSearch"
        @reset="onSearchReset"
      />

      <ghost-table
        :data="tableData"
        :columns="columns"
        :loading="loading"
        :total="total"
        :page-num="queryParams.pageNum"
        :page-size="queryParams.pageSize"
        :border="true"
        :stripe="true"
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </el-card>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { getLoginLogList } from '@/api/loginlog'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({
  username: '',
  status: null,
  loginIp: '',
  startDate: null,
  endDate: null
})

const searchItems = [
  {
    key: 'username',
    label: '用户名',
    type: 'input',
    placeholder: '请输入用户名',
    width: 200
  },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    placeholder: '请选择状态',
    width: 160,
    options: [
      { value: 1, label: '成功' },
      { value: 0, label: '失败' }
    ]
  },
  {
    key: 'loginIp',
    label: '登录IP',
    type: 'input',
    placeholder: '请输入登录IP',
    width: 180
  },
  {
    key: 'loginTime',
    label: '登录时间',
    type: 'daterange',
    startKey: 'startDate',
    endKey: 'endDate',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    width: 260
  }
]

// ==================== useTable + useTableSearch ====================
const queryParams = reactive({ pageNum: 1, pageSize: 10 })

const { loading, tableData, total } = useTable({
  fetchApi: getLoginLogList,
  defaultQueryParams: { pageNum: 1, pageSize: 10 },
  autoLoad: false
})

const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: { username: '', status: null, loginIp: '', startDate: null, endDate: null },
  onSearch: async (payload) => {
    queryParams.pageNum = 1
    const res = await getLoginLogList({ ...payload, ...queryParams })
    tableData.value = res.records || []
    total.value = res.total || 0
  },
  onReset: async () => {
    queryParams.pageNum = 1
    queryParams.pageSize = 10
    const res = await getLoginLogList({ pageNum: 1, pageSize: 10 })
    tableData.value = res.records || []
    total.value = res.total || 0
  }
})

search.handleSearch()

// ==================== 列定义（声明式） ====================
const columns = [
  { prop: 'username', label: '用户名', width: 120 },
  {
    prop: 'loginTime',
    label: '登录时间',
    width: 180,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  { prop: 'loginIp', label: '登录IP', width: 140 },
  { prop: 'loginLocation', label: '登录地点', width: 150, showOverflowTooltip: true },
  { prop: 'browser', label: '浏览器', width: 120 },
  { prop: 'os', label: '操作系统', width: 140 },
  {
    prop: 'status',
    label: '状态',
    width: 80,
    align: 'center',
    type: 'tag',
    tagMap: {
      1: { type: 'success', text: '成功' },
      0: { type: 'danger', text: '失败' }
    }
  },
  { prop: 'errorMsg', label: '错误信息', showOverflowTooltip: true }
]

// ==================== 分页事件 ====================
async function handlePageChange(page) {
  queryParams.pageNum = page
  const res = await getLoginLogList({ ...search.getCleanPayload(), ...queryParams })
  tableData.value = res.records || []
  total.value = res.total || 0
}
async function handleSizeChange(size) {
  queryParams.pageSize = size
  queryParams.pageNum = 1
  const res = await getLoginLogList({ ...search.getCleanPayload(), ...queryParams })
  tableData.value = res.records || []
  total.value = res.total || 0
}
function onSearch() {/* 已触发 */}
function onSearchReset() {/* 已触发 */}
</script>

<style scoped>
.login-log-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 18px;
  font-weight: bold;
}
</style>