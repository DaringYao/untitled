<template>
  <div class="app-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>岗位列表</span>
          <el-button
            v-permission="'post:add'"
            type="primary"
            :icon="Plus"
            @click="handleAdd"
          >
            新增岗位
          </el-button>
        </div>
      </template>

      <!-- 检索栏（独立组件）与表格分离 -->
      <ghost-table-search
        v-model="searchParams"
        :items="searchItems"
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
        :row-key="'id'"
        @page-change="handlePageChange"
        @size-change="handleSizeChange"
      >
        <template #column-actions="{ row }">
          <el-button
            v-permission="'post:edit'"
            link
            type="primary"
            size="small"
            @click="onActionClick({ action: 'edit', row })"
          >
            编辑
          </el-button>
          <el-button
            v-permission="'post:delete'"
            link
            type="danger"
            size="small"
            @click="onActionClick({ action: 'delete', row })"
          >
            删除
          </el-button>
        </template>
      </ghost-table>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @close="handleDialogClose"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="100px"
      >
        <el-form-item label="岗位名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入岗位名称" />
        </el-form-item>
        <el-form-item label="岗位编码" prop="code">
          <el-input v-model="formData.code" placeholder="请输入岗位编码" />
        </el-form-item>
        <el-form-item label="岗位描述">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入岗位描述"
          />
        </el-form-item>
        <el-form-item label="状态" prop="isActive">
          <el-radio-group v-model="formData.isActive">
            <el-radio :label="true">启用</el-radio>
            <el-radio :label="false">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getPositionList,
  getPosition,
  addPosition,
  updatePosition,
  deletePosition
} from '@/api/position'
import { useTable } from '@/composables/useTable'
import { useTableSearch } from '@/composables/useTableSearch'

// ==================== 检索栏（声明式） ====================
const searchParams = reactive({ keyword: '' })

const searchItems = [
  {
    key: 'keyword',
    label: '关键词',
    type: 'input',
    placeholder: '岗位名称/编码/描述',
    width: 240
  }
]

// ==================== useTable 分页/加载 ====================
const queryParams = reactive({ pageNum: 1, pageSize: 10 })

const {
  loading,
  tableData,
  total,
  refresh
} = useTable({
  fetchApi: getPositionList,
  deleteApi: deletePosition,
  defaultQueryParams: { pageNum: 1, pageSize: 10 },
  autoLoad: false
})

// ==================== useTableSearch 检索逻辑 ====================
const search = useTableSearch({
  searchParams,
  items: searchItems,
  defaults: { keyword: '' },
  onSearch: async (payload) => {
    queryParams.pageNum = 1
    const res = await getPositionList({ ...payload, ...queryParams })
    tableData.value = res.records || []
    total.value = res.total || 0
  },
  onReset: async () => {
    queryParams.pageNum = 1
    queryParams.pageSize = 10
    const res = await getPositionList({ pageNum: 1, pageSize: 10 })
    tableData.value = res.records || []
    total.value = res.total || 0
  }
})

// 触发首次加载
search.handleSearch()

// ==================== 列定义（声明式） ====================
const columns = [
  { prop: 'id', label: 'ID', width: 80 },
  { prop: 'name', label: '岗位名称', minWidth: 150 },
  { prop: 'code', label: '岗位编码', width: 150 },
  { prop: 'description', label: '岗位描述', minWidth: 200, showOverflowTooltip: true },
  {
    prop: 'isActive',
    label: '状态',
    width: 100,
    align: 'center',
    type: 'tag',
    tagMap: {
      true: { type: 'success', text: '启用' },
      false: { type: 'danger', text: '禁用' }
    }
  },
  {
    prop: 'createdAt',
    label: '创建时间',
    width: 180,
    type: 'datetime',
    format: 'YYYY-MM-DD HH:mm:ss'
  },
  {
    label: '操作',
    width: 200,
    align: 'center',
    fixed: 'right',
    type: 'actions',
    actions: [
      { key: 'edit', text: '编辑', permission: 'post:edit' },
      { key: 'delete', text: '删除', permission: 'post:delete' }
    ]
  }
]

// ==================== 事件处理 ====================
async function handlePageChange(page) {
  queryParams.pageNum = page
  const res = await getPositionList({ ...search.getCleanPayload(), ...queryParams })
  tableData.value = res.records || []
  total.value = res.total || 0
}

async function handleSizeChange(size) {
  queryParams.pageSize = size
  queryParams.pageNum = 1
  const res = await getPositionList({ ...search.getCleanPayload(), ...queryParams })
  tableData.value = res.records || []
  total.value = res.total || 0
}

function onSearch() {/* useTableSearch 已触发 */}
function onSearchReset() {/* useTableSearch 已触发 */}

async function onActionClick({ action, row }) {
  if (action === 'edit') handleEdit(row)
  else if (action === 'delete') await handleDelete(row)
}

// ==================== 对话框 ====================
const dialogVisible = ref(false)
const dialogTitle = ref('')
const submitLoading = ref(false)
const formRef = ref(null)
const formData = reactive({
  id: null,
  name: '',
  code: '',
  description: '',
  isActive: true
})

const rules = {
  name: [
    { required: true, message: '请输入岗位名称', trigger: 'blur' },
    { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入岗位编码', trigger: 'blur' },
    { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
  ]
}

function handleAdd() {
  dialogTitle.value = '新增岗位'
  Object.assign(formData, { id: null, name: '', code: '', description: '', isActive: true })
  dialogVisible.value = true
}

async function handleEdit(row) {
  dialogTitle.value = '编辑岗位'
  try {
    const res = await getPosition(row.id)
    Object.assign(formData, {
      id: row.id,
      name: res.name,
      code: res.code,
      description: res.description,
      isActive: res.isActive
    })
    dialogVisible.value = true
  } catch (err) {
    ElMessage.error('获取岗位信息失败')
  }
}

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      if (formData.id) {
        await updatePosition(formData.id, formData)
        ElMessage.success('修改成功')
      } else {
        await addPosition(formData)
        ElMessage.success('新增成功')
      }
      dialogVisible.value = false
      search.handleSearch()
    } catch (err) {
      ElMessage.error(formData.id ? '修改失败' : '新增失败')
    } finally {
      submitLoading.value = false
    }
  })
}

function handleDialogClose() {
  Object.assign(formData, {
    id: null,
    name: '',
    code: '',
    description: '',
    isActive: true
  })
  formRef.value?.resetFields()
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除岗位 "${row.name}" 吗？`, '提示', { type: 'warning' })
    await deletePosition(row.id)
    ElMessage.success('删除成功')
    search.handleSearch()
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}
</script>

<style scoped>
.app-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>