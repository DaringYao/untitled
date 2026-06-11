<template>
  <div class="group-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>执行器分组管理</span>
          <div>
            <el-button type="info" @click="loadData"><el-icon><Refresh /></el-icon> 刷新</el-button>
            <el-button type="primary" @click="handleAdd"><el-icon><Plus /></el-icon> 新增分组</el-button>
          </div>
        </div>
      </template>

      <!-- 搜索栏 -->
      <el-form :inline="true" :model="queryParams" class="search-form">
        <el-form-item label="分组标识">
          <el-input v-model="queryParams.appName" placeholder="请输入" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="分组名称">
          <el-input v-model="queryParams.title" placeholder="请输入" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 分组表格 -->
      <el-table :data="tableData" border style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="appName" label="分组标识" width="180" show-overflow-tooltip>
          <template #default="scope">
            <el-tag size="small">{{ scope.row.appName }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="分组名称" width="160" show-overflow-tooltip />
        <el-table-column label="地址类型" width="110" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.addressType === 0 ? 'success' : 'warning'" size="small">
              {{ scope.row.addressType === 0 ? '自动注册' : '手动录入' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="addressList" label="执行器地址" min-width="200" show-overflow-tooltip>
          <template #default="scope">
            <span>{{ scope.row.addressList || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip>
          <template #default="scope">
            <span>{{ scope.row.description || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170">
          <template #default="scope">
            {{ formatTime(scope.row.updateTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="scope">
            <el-button link type="primary" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="queryParams.pageNum"
        v-model:page-size="queryParams.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadData"
        @current-change="loadData"
        class="pagination"
      />
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="550px" @close="handleDialogClose">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-form-item label="分组标识" prop="appName">
          <el-input v-model="formData.appName" placeholder="英文标识，如 ghost-executor" />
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
          <el-input v-model="formData.addressList" type="textarea" :rows="3"
                    placeholder="多个地址换行或逗号分隔，如 192.168.1.10:9999" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="formData.description" type="textarea" :rows="2" placeholder="分组描述（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { getGroupList, createGroup, updateGroup, deleteGroup } from '@/api/job'

const queryParams = reactive({ appName: '', title: '', pageNum: 1, pageSize: 10 })
const tableData = ref([])
const total = ref(0)
const loading = ref(false)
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
    { pattern: /^[a-zA-Z][a-zA-Z0-9_-]*$/, message: '仅允许英文、数字、横线和下划线，且以英文开头', trigger: 'blur' }
  ],
  title: [{ required: true, message: '请输入分组名称', trigger: 'blur' }]
}

const formatTime = (t) => {
  if (!t) return '-'
  if (typeof t === 'string') return t.replace('T', ' ').substring(0, 19)
  return String(t)
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getGroupList(queryParams)
    tableData.value = res.records || []
    total.value = res.total || 0
  } catch (e) { /* handled by interceptor */ } finally {
    loading.value = false
  }
}

const handleQuery = () => { queryParams.pageNum = 1; loadData() }

const handleReset = () => {
  queryParams.appName = ''
  queryParams.title = ''
  handleQuery()
}

const handleAdd = () => {
  dialogTitle.value = '新增分组'
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑分组'
  Object.assign(formData, row)
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除分组「${row.title}」（${row.appName}）？\n分组下存在任务时不可删除。`, '提示', { type: 'warning' })
    await deleteGroup(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '删除失败')
  }
}

const handleSubmit = async () => {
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
        loadData()
      } catch (e) {
        ElMessage.error(e.message || '操作失败')
      }
    }
  })
}

const handleDialogClose = () => {
  Object.assign(formData, { id: null, appName: '', title: '', addressType: 0, addressList: '', description: '' })
  formRef.value?.clearValidate()
}

onMounted(loadData)
</script>

<style scoped>
.group-container { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.search-form { margin-bottom: 20px; }
.pagination { margin-top: 20px; justify-content: flex-end; }
</style>
