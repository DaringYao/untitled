<template>
  <div class="group-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>执行器分组管理</span>
          <div>
            <el-button type="info" @click="search.handleSearch()">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
            <el-button
              v-permission="'job:group:add'"
              type="primary"
              @click="handleAdd"
            >
              <el-icon><Plus /></el-icon>
              新增分组
            </el-button>
          </div>
        </div>
      </template>

      <!-- 检索栏（独立）与表格分离 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
        :collapsible="false"
        :visible-count="2"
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
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
        @action-click="onActionClick"
      />

      <!-- 新增/编辑对话框 -->
      <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="550px"
        @close="handleDialogClose"
      >
        <el-form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          label-width="100px"
        >
          <el-form-item label="分组标识" prop="appName">
            <el-input
              v-model="formData.appName"
              placeholder="英文标识，如 ghost-executor"
            />
          </el-form-item>
          <el-form-item label="分组名称" prop="title">
            <el-input v-model="formData.title" placeholder="请输入分组名称" />
          </el-form-item>
          <el-form-item label="地址类型" prop="addressType">
            <el-radio-group v-model="formData.addressType">
              <el-radio :value="0">自动注册</el-radio>
              <el-radio :value="1">手动录入</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="执行器地址" v-if="formData.addressType === 1">
            <el-input
              v-model="formData.addressList"
              type="textarea"
              :rows="3"
              placeholder="多个地址换行或逗号分隔，如 192.168.1.10:9999"
            />
          </el-form-item>
          <el-form-item label="描述">
            <el-input
              v-model="formData.description"
              type="textarea"
              :rows="2"
              placeholder="分组描述（可选）"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import {
  getGroupList,
  createGroup,
  updateGroup,
  deleteGroup
} from '@/api/job'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({
  appName: '',
  title: ''
})

const searchItems = [
  {
    key: 'appName',
    label: '分组标识',
    type: 'input',
    placeholder: '请输入',
    clearable: true,
    width: 200
  },
  {
    key: 'title',
    label: '分组名称',
    type: 'input',
    placeholder: '请输入',
    clearable: true,
    width: 200
  }
]

// ==================== useTable 分页/加载 ====================
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
})

const { loading, tableData, total } = useTable({
  fetchApi: getGroupList,
  defaultQueryParams: { pageNum: 1, pageSize: 10 },
  autoLoad: false
})

// ==================== useTableSearch 检索逻辑 ====================
async function fetchPage() {
  const res = await getGroupList({
    ...search.getCleanPayload(),
    ...queryParams
  })
  tableData.value = res.records || []
  total.value = res.total || 0
}

const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: { appName: '', title: '' },
  onSearch: async () => {
    queryParams.pageNum = 1
    await fetchPage()
  },
  onReset: async () => {
    queryParams.pageNum = 1
    await fetchPage()
  }
})

search.handleSearch()

// ==================== 列定义（声明式） ====================
const columns = [
  { prop: 'id', label: 'ID', width: 70, align: 'center' },
  {
    prop: 'appName',
    label: '分组标识',
    width: 180,
    type: 'tag',
    showOverflowTooltip: true
  },
  {
    prop: 'title',
    label: '分组名称',
    width: 160,
    showOverflowTooltip: true
  },
  {
    prop: 'addressType',
    label: '地址类型',
    width: 110,
    align: 'center',
    type: 'tag',
    tagMap: {
      0: { type: 'success', text: '自动注册' },
      1: { type: 'warning', text: '手动录入' }
    }
  },
  {
    prop: 'addressList',
    label: '执行器地址',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'description',
    label: '描述',
    minWidth: 180,
    showOverflowTooltip: true
  },
  {
    prop: 'updateTime',
    label: '更新时间',
    width: 170,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    label: '操作',
    width: 160,
    fixed: 'right',
    align: 'center',
    type: 'actions',
    actions: [
      { key: 'edit', text: '编辑', type: 'primary', permission: 'job:group:edit' },
      { key: 'delete', text: '删除', type: 'danger', permission: 'job:group:delete' }
    ]
  }
]

// ==================== 事件处理 ====================
async function handlePageChange(page) {
  queryParams.pageNum = page
  await fetchPage()
}

async function handleSizeChange(size) {
  queryParams.pageSize = size
  queryParams.pageNum = 1
  await fetchPage()
}

function onSearch() {
  /* useTableSearch 已触发 onSearch */
}

function onSearchReset() {
  /* useTableSearch 已触发 onReset */
}

function onActionClick({ action, row }) {
  if (action === 'edit') handleEdit(row)
  else if (action === 'delete') handleDelete(row)
}

// ==================== 对话框逻辑 ====================
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)
const formData = reactive({
  id: null,
  appName: '',
  title: '',
  addressType: 0,
  addressList: '',
  description: ''
})
const formRules = {
  appName: [
    { required: true, message: '请输入分组标识', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9_-]*$/,
      message: '仅允许英文、数字、横线和下划线，且以英文开头',
      trigger: 'blur'
    }
  ],
  title: [{ required: true, message: '请输入分组名称', trigger: 'blur' }]
}

function handleAdd() {
  dialogTitle.value = '新增分组'
  dialogVisible.value = true
}

function handleEdit(row) {
  dialogTitle.value = '编辑分组'
  Object.assign(formData, row)
  dialogVisible.value = true
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `确定删除分组「${row.title}」（${row.appName}）？\n分组下存在任务时不可删除。`,
      '提示',
      { type: 'warning' }
    )
    await deleteGroup(row.id)
    ElMessage.success('删除成功')
    search.handleSearch()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '删除失败')
  }
}

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (formData.id) {
          await updateGroup(formData.id, formData)
          ElMessage.success('更新成功')
        } else {
          await createGroup(formData)
          ElMessage.success('创建成功')
        }
        dialogVisible.value = false
        search.handleSearch()
      } catch (e) {
        ElMessage.error(e.message || '操作失败')
      }
    }
  })
}

function handleDialogClose() {
  Object.assign(formData, {
    id: null,
    appName: '',
    title: '',
    addressType: 0,
    addressList: '',
    description: ''
  })
  formRef.value?.clearValidate()
}
</script>

<style scoped>
.group-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>