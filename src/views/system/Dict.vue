<template>
  <div class="dict-container">
    <!-- 上方：字典类型管理 -->
    <el-card class="dict-type-card">
      <template #header>
        <div class="card-header">
          <span>字典类型</span>
        </div>
      </template>

      <!-- 查询表单 -->
      <el-form :model="typeQueryParams" :inline="true" class="query-form">
        <el-form-item label="字典类型">
          <el-input v-model="typeQueryParams.dictType" placeholder="请输入字典类型" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleTypeQuery">查询</el-button>
          <el-button @click="handleTypeReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 操作按钮 -->
      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5">
          <el-button type="primary" @click="handleTypeAdd">新增</el-button>
        </el-col>
      </el-row>

      <!-- 数据表格 -->
      <el-table 
        :data="typeTableData" 
        v-loading="typeLoading" 
        border 
        stripe 
        highlight-current-row
        @current-change="handleTypeSelect"
        style="width: 100%"
      >
        <el-table-column label="字典类型" prop="dictType" width="200" />
        <el-table-column label="字典名称" prop="dictName" width="200" />
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" show-overflow-tooltip />
        <el-table-column label="操作" width="150" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleTypeEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleTypeDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        v-model:current-page="typeQueryParams.pageNum"
        v-model:page-size="typeQueryParams.pageSize"
        :total="typeTotal"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleTypeQuery"
        @current-change="handleTypeQuery"
        class="pagination"
      />
    </el-card>

    <!-- 下方：字典数据管理 -->
    <el-card class="dict-data-card">
      <template #header>
        <div class="card-header">
          <span>字典数据 - {{ selectedType?.dictType || '请选择字典类型' }}</span>
        </div>
      </template>

      <!-- 查询表单 -->
      <el-form :model="dataQueryParams" :inline="true" class="query-form">
        <el-form-item label="字典键">
          <el-input v-model="dataQueryParams.dictKey" placeholder="请输入字典键" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleDataQuery">查询</el-button>
          <el-button @click="handleDataReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 操作按钮 -->
      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5">
          <el-button type="primary" @click="handleDataAdd" :disabled="!selectedType">新增</el-button>
        </el-col>
      </el-row>

      <!-- 数据表格 -->
      <el-table :data="dataTableData" v-loading="dataLoading" border stripe>
        <el-table-column label="ID" prop="id" width="80" />
        <el-table-column label="字典键" prop="dictKey" width="120" />
        <el-table-column label="字典值" prop="dictValue" width="200" />
        <el-table-column label="字典标签" prop="dictLabel" width="150" />
        <el-table-column label="排序" prop="sort" width="80" />
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" show-overflow-tooltip />
        <el-table-column label="操作" width="150" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleDataEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDataDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        v-model:current-page="dataQueryParams.pageNum"
        v-model:page-size="dataQueryParams.pageSize"
        :total="dataTotal"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleDataQuery"
        @current-change="handleDataQuery"
        class="pagination"
      />
    </el-card>

    <!-- 字典类型对话框 -->
    <el-dialog v-model="typeDialogVisible" :title="typeDialogTitle" width="600px">
      <el-form :model="typeForm" :rules="typeRules" ref="typeFormRef" label-width="100px">
        <el-form-item label="字典类型" prop="dictType">
          <el-input v-model="typeForm.dictType" placeholder="请输入字典类型" :disabled="isTypeEdit" />
        </el-form-item>
        <el-form-item label="字典名称" prop="dictName">
          <el-input v-model="typeForm.dictName" placeholder="请输入字典名称" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="typeForm.status">
            <el-radio :label="1">启用</el-radio>
            <el-radio :label="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="typeForm.remark" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="typeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitTypeForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 字典数据对话框 -->
    <el-dialog v-model="dataDialogVisible" :title="dataDialogTitle" width="600px">
      <el-form :model="dataForm" :rules="dataRules" ref="dataFormRef" label-width="100px">
        <el-form-item label="字典类型" prop="dictType">
          <el-input v-model="dataForm.dictType" disabled />
        </el-form-item>
        <el-form-item label="字典键" prop="dictKey">
          <el-input v-model="dataForm.dictKey" placeholder="请输入字典键" :disabled="isDataEdit" />
        </el-form-item>
        <el-form-item label="字典值" prop="dictValue">
          <el-input v-model="dataForm.dictValue" placeholder="请输入字典值" />
        </el-form-item>
        <el-form-item label="字典标签" prop="dictLabel">
          <el-input v-model="dataForm.dictLabel" placeholder="请输入字典标签" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="dataForm.sort" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="dataForm.status">
            <el-radio :label="1">启用</el-radio>
            <el-radio :label="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="dataForm.remark" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dataDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitDataForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getDictList, createDict, updateDict, deleteDict, getDictByType } from '@/api/dict'

// ==================== 字典类型管理 ====================
const typeLoading = ref(false)
const typeTableData = ref([])
const typeTotal = ref(0)
const typeDialogVisible = ref(false)
const typeDialogTitle = ref('')
const isTypeEdit = ref(false)
const typeFormRef = ref(null)

const typeQueryParams = reactive({
  dictType: '',
  pageNum: 1,
  pageSize: 10
})

const typeForm = reactive({
  dictType: '',
  dictName: '',
  status: 1,
  remark: ''
})

const typeRules = {
  dictType: [{ required: true, message: '请输入字典类型', trigger: 'blur' }],
  dictName: [{ required: true, message: '请输入字典名称', trigger: 'blur' }]
}

// 查询字典类型列表
const handleTypeQuery = async () => {
  typeLoading.value = true
  try {
    const res = await getDictList(typeQueryParams)
    // 对字典类型去重
    const uniqueTypes = []
    const seen = new Set()
    res.records.forEach(record => {
      if (!seen.has(record.dictType)) {
        seen.add(record.dictType)
        uniqueTypes.push({
          dictType: record.dictType,
          dictName: record.dictLabel || record.dictType,
          status: record.status,
          remark: record.remark
        })
      }
    })
    typeTableData.value = uniqueTypes
    typeTotal.value = res.total || 0
  } catch (error) {
    ElMessage.error('查询失败: ' + error.message)
  } finally {
    typeLoading.value = false
  }
}

// 重置
const handleTypeReset = () => {
  typeQueryParams.dictType = ''
  typeQueryParams.pageNum = 1
  handleTypeQuery()
}

// 新增
const handleTypeAdd = () => {
  typeDialogTitle.value = '新增字典类型'
  isTypeEdit.value = false
  Object.assign(typeForm, {
    dictType: '',
    dictName: '',
    status: 1,
    remark: ''
  })
  typeDialogVisible.value = true
}

// 编辑
const handleTypeEdit = (row) => {
  typeDialogTitle.value = '编辑字典类型'
  isTypeEdit.value = true
  Object.assign(typeForm, row)
  typeDialogVisible.value = true
}

// 提交表单
const submitTypeForm = async () => {
  if (!typeFormRef.value) return
  
  await typeFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (isTypeEdit.value) {
          ElMessage.success('更新成功')
        } else {
          ElMessage.success('新增成功')
        }
        typeDialogVisible.value = false
        handleTypeQuery()
      } catch (error) {
        ElMessage.error('操作失败: ' + error.message)
      }
    }
  })
}

// 删除
const handleTypeDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除字典类型 "${row.dictType}" 吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    ElMessage.success('删除成功')
    handleTypeQuery()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败: ' + error.message)
    }
  }
}

// 选中字典类型
const selectedType = ref(null)
const handleTypeSelect = (row) => {
  selectedType.value = row
  dataQueryParams.dictType = row?.dictType || ''
  dataQueryParams.pageNum = 1
  handleDataQuery()
}

// ==================== 字典数据管理 ====================
const dataLoading = ref(false)
const dataTableData = ref([])
const dataTotal = ref(0)
const dataDialogVisible = ref(false)
const dataDialogTitle = ref('')
const isDataEdit = ref(false)
const dataFormRef = ref(null)

const dataQueryParams = reactive({
  dictType: '',
  dictKey: '',
  pageNum: 1,
  pageSize: 10
})

const dataForm = reactive({
  id: null,
  dictType: '',
  dictKey: '',
  dictValue: '',
  dictLabel: '',
  sort: 0,
  status: 1,
  remark: ''
})

const dataRules = {
  dictKey: [{ required: true, message: '请输入字典键', trigger: 'blur' }],
  dictValue: [{ required: true, message: '请输入字典值', trigger: 'blur' }],
  dictLabel: [{ required: true, message: '请输入字典标签', trigger: 'blur' }]
}

// 查询字典数据列表
const handleDataQuery = async () => {
  if (!dataQueryParams.dictType) {
    dataTableData.value = []
    dataTotal.value = 0
    return
  }

  dataLoading.value = true
  try {
    const res = await getDictList(dataQueryParams)
    dataTableData.value = res.records || []
    dataTotal.value = res.total || 0
  } catch (error) {
    ElMessage.error('查询失败: ' + error.message)
  } finally {
    dataLoading.value = false
  }
}

// 重置
const handleDataReset = () => {
  dataQueryParams.dictKey = ''
  dataQueryParams.pageNum = 1
  handleDataQuery()
}

// 新增
const handleDataAdd = () => {
  dataDialogTitle.value = '新增字典数据'
  isDataEdit.value = false
  Object.assign(dataForm, {
    id: null,
    dictType: selectedType.value.dictType,
    dictKey: '',
    dictValue: '',
    dictLabel: '',
    sort: 0,
    status: 1,
    remark: ''
  })
  dataDialogVisible.value = true
}

// 编辑
const handleDataEdit = (row) => {
  dataDialogTitle.value = '编辑字典数据'
  isDataEdit.value = true
  Object.assign(dataForm, row)
  dataDialogVisible.value = true
}

// 提交表单
const submitDataForm = async () => {
  if (!dataFormRef.value) return
  
  await dataFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (isDataEdit.value) {
          await updateDict(dataForm.id, dataForm)
          ElMessage.success('更新成功')
        } else {
          await createDict(dataForm)
          ElMessage.success('新增成功')
        }
        dataDialogVisible.value = false
        handleDataQuery()
      } catch (error) {
        ElMessage.error('操作失败: ' + error.message)
      }
    }
  })
}

// 删除
const handleDataDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除字典 "${row.dictType}/${row.dictKey}" 吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await deleteDict(row.id)
    ElMessage.success('删除成功')
    handleDataQuery()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败: ' + error.message)
    }
  }
}

onMounted(() => {
  handleTypeQuery()
})
</script>

<style scoped>
.dict-container {
  padding: 20px;
}

.dict-type-card {
  margin-bottom: 20px;
}

.dict-data-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: bold;
  font-size: 16px;
}

.query-form {
  margin-bottom: 20px;
}

.mb8 {
  margin-bottom: 8px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
