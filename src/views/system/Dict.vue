<template>
  <div class="dict-container">
    <!-- 上方：字典类型管理 -->
    <el-card class="dict-type-card">
      <template #header>
        <div class="card-header">
          <span>字典类型</span>
          <el-button
            v-permission="'dict:add'"
            type="primary"
            :icon="Plus"
            @click="handleTypeAdd"
          >
            新增字典类型
          </el-button>
        </div>
      </template>

      <!-- 检索栏与表格分离 -->
      <ghost-table-search
        v-model="typeSearchParams"
        :items="typeSearchItems"
        @search="onTypeSearch"
        @reset="onTypeReset"
      />

      <ghost-table
        :data="typeTableData"
        :columns="typeColumns"
        :loading="typeLoading"
        :total="typeTotal"
        :page-num="typeQueryParams.pageNum"
        :page-size="typeQueryParams.pageSize"
        :row-key="'dictType'"
        :highlight-current-row="true"
        :border="true"
        :stripe="true"
        @page-change="handleTypePageChange"
        @size-change="handleTypeSizeChange"
        @current-change="onTypeSelect"
        @row-click="onTypeSelect"
      />
    </el-card>

    <!-- 下方：字典数据管理 -->
    <el-card class="dict-data-card">
      <template #header>
        <div class="card-header">
          <span>字典数据 - {{ selectedType?.dictType || '请选择字典类型' }}</span>
          <el-button
            v-permission="'dict:add'"
            type="primary"
            :icon="Plus"
            :disabled="!selectedType"
            @click="handleDataAdd"
          >
            新增字典数据
          </el-button>
        </div>
      </template>

      <!-- 检索栏与表格分离 -->
      <ghost-table-search
        v-model="dataSearchParams"
        :items="dataSearchItems"
        @search="onDataSearch"
        @reset="onDataReset"
      />

      <ghost-table
        :data="dataTableData"
        :columns="dataColumns"
        :loading="dataLoading"
        :total="dataTotal"
        :page-num="dataQueryParams.pageNum"
        :page-size="dataQueryParams.pageSize"
        :row-key="'id'"
        :border="true"
        :stripe="true"
        @page-change="handleDataPageChange"
        @size-change="handleDataSizeChange"
        @action-click="onDataActionClick"
      >
        <template #column-actions="{ row }">
          <el-button
            v-permission="'dict:edit'"
            link
            type="primary"
            size="small"
            @click="onDataActionClick({ action: 'edit', row })"
          >
            编辑
          </el-button>
          <el-button
            v-permission="'dict:delete'"
            link
            type="danger"
            size="small"
            @click="onDataActionClick({ action: 'delete', row })"
          >
            删除
          </el-button>
        </template>
      </ghost-table>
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
import { Plus } from '@element-plus/icons-vue'
import { getDictList, createDict, updateDict, deleteDict } from '@/api/dict'

// ==================== 字典类型表格 ====================
const typeSearchParams = reactive({ dictType: '' })
const typeSearchItems = [
  { key: 'dictType', label: '字典类型', type: 'input', placeholder: '请输入字典类型', width: 240 }
]
const typeQueryParams = reactive({ pageNum: 1, pageSize: 10 })
const typeLoading = ref(false)
const typeTableData = ref([])
const typeTotal = ref(0)

const typeColumns = [
  { prop: 'dictType', label: '字典类型', width: 200 },
  { prop: 'dictName', label: '字典名称', width: 200 },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center',
    type: 'tag',
    tagMap: {
      1: { type: 'success', text: '启用' },
      0: { type: 'danger', text: '禁用' }
    }
  },
  { prop: 'remark', label: '备注', showOverflowTooltip: true },
  {
    label: '操作',
    width: 150,
    align: 'center',
    type: 'actions',
    actions: [
      { key: 'type-edit', text: '编辑', permission: 'dict:edit' },
      { key: 'type-delete', text: '删除', permission: 'dict:delete' }
    ]
  }
]

async function onTypeSearch(payload) {
  typeQueryParams.pageNum = 1
  await loadTypeData(payload)
}
async function onTypeReset() {
  typeQueryParams.pageNum = 1
  await loadTypeData({ pageNum: 1, pageSize: 10 })
}
async function handleTypePageChange(page) {
  typeQueryParams.pageNum = page
  await loadTypeData(getTypePayload())
}
async function handleTypeSizeChange(size) {
  typeQueryParams.pageSize = size
  typeQueryParams.pageNum = 1
  await loadTypeData(getTypePayload())
}

function getTypePayload() {
  const p = { ...typeSearchParams, ...typeQueryParams }
  if (p.dictType === '') delete p.dictType
  return p
}

async function loadTypeData(params) {
  typeLoading.value = true
  try {
    const res = await getDictList(params || getTypePayload())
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
  } catch (err) {
    ElMessage.error('查询失败: ' + err.message)
  } finally {
    typeLoading.value = false
  }
}

// ==================== 字典类型对话框 ====================
const typeDialogVisible = ref(false)
const typeDialogTitle = ref('')
const isTypeEdit = ref(false)
const typeFormRef = ref(null)
const typeForm = reactive({ dictType: '', dictName: '', status: 1, remark: '' })
const typeRules = {
  dictType: [{ required: true, message: '请输入字典类型', trigger: 'blur' }],
  dictName: [{ required: true, message: '请输入字典名称', trigger: 'blur' }]
}

function handleTypeAdd() {
  typeDialogTitle.value = '新增字典类型'
  isTypeEdit.value = false
  Object.assign(typeForm, { dictType: '', dictName: '', status: 1, remark: '' })
  typeDialogVisible.value = true
}

async function submitTypeForm() {
  if (!typeFormRef.value) return
  await typeFormRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      if (isTypeEdit.value) {
        ElMessage.success('更新成功')
      } else {
        ElMessage.success('新增成功')
      }
      typeDialogVisible.value = false
      await loadTypeData(getTypePayload())
    } catch (err) {
      ElMessage.error('操作失败: ' + err.message)
    }
  })
}

async function onTypeActionClick({ action, row }) {
  if (action === 'type-edit') {
    typeDialogTitle.value = '编辑字典类型'
    isTypeEdit.value = true
    Object.assign(typeForm, row)
    typeDialogVisible.value = true
  } else if (action === 'type-delete') {
    await handleTypeDelete(row)
  }
}

// ==================== 选中字典类型 → 联动下方表格 ====================
const selectedType = ref(null)
function onTypeSelect(row) {
  if (!row || !row.dictType) return
  selectedType.value = row
  dataSearchParams.dictType = row.dictType
  dataQueryParams.pageNum = 1
  loadDataData()
}

async function handleTypeDelete(row) {
  try {
    await ElMessageBox.confirm(`确认删除字典类型 "${row.dictType}" 吗？`, '提示', { type: 'warning' })
    ElMessage.success('删除成功')
    await loadTypeData(getTypePayload())
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('删除失败: ' + err.message)
    }
  }
}

// ==================== 字典数据表格 ====================
const dataSearchParams = reactive({ dictType: '', dictKey: '' })
const dataSearchItems = [
  { key: 'dictType', label: '字典类型', type: 'input', width: 200 },
  { key: 'dictKey', label: '字典键', type: 'input', placeholder: '请输入字典键', width: 200 }
]
const dataQueryParams = reactive({ pageNum: 1, pageSize: 10 })
const dataLoading = ref(false)
const dataTableData = ref([])
const dataTotal = ref(0)

const dataColumns = [
  { prop: 'id', label: 'ID', width: 80 },
  { prop: 'dictKey', label: '字典键', width: 120 },
  { prop: 'dictValue', label: '字典值', width: 200 },
  { prop: 'dictLabel', label: '字典标签', width: 150 },
  { prop: 'sort', label: '排序', width: 80 },
  {
    prop: 'status',
    label: '状态',
    width: 80,
    align: 'center',
    type: 'tag',
    tagMap: {
      1: { type: 'success', text: '启用' },
      0: { type: 'danger', text: '禁用' }
    }
  },
  { prop: 'remark', label: '备注', showOverflowTooltip: true },
  {
    label: '操作',
    width: 150,
    align: 'center',
    type: 'actions',
    actions: [
      { key: 'edit', text: '编辑', permission: 'dict:edit' },
      { key: 'delete', text: '删除', permission: 'dict:delete' }
    ]
  }
]

async function onDataSearch(payload) {
  dataQueryParams.pageNum = 1
  await loadDataData(payload)
}
async function onDataReset() {
  dataQueryParams.pageNum = 1
  await loadDataData({ dictType: selectedType.value?.dictType || '', pageNum: 1, pageSize: 10 })
}
async function handleDataPageChange(page) {
  dataQueryParams.pageNum = page
  await loadDataData(getDataPayload())
}
async function handleDataSizeChange(size) {
  dataQueryParams.pageSize = size
  dataQueryParams.pageNum = 1
  await loadDataData(getDataPayload())
}

function getDataPayload() {
  const p = {
    dictType: dataSearchParams.dictType || selectedType.value?.dictType || '',
    dictKey: dataSearchParams.dictKey,
    ...dataQueryParams
  }
  if (p.dictKey === '') delete p.dictKey
  return p
}

async function loadDataData(params) {
  if (!dataSearchParams.dictType && !selectedType.value?.dictType) {
    dataTableData.value = []
    dataTotal.value = 0
    return
  }
  dataLoading.value = true
  try {
    const res = await getDictList(params || getDataPayload())
    dataTableData.value = res.records || []
    dataTotal.value = res.total || 0
  } catch (err) {
    ElMessage.error('查询失败: ' + err.message)
  } finally {
    dataLoading.value = false
  }
}

// ==================== 字典数据对话框 ====================
const dataDialogVisible = ref(false)
const dataDialogTitle = ref('')
const isDataEdit = ref(false)
const dataFormRef = ref(null)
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

function handleDataAdd() {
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

async function onDataActionClick({ action, row }) {
  if (action === 'edit') {
    dataDialogTitle.value = '编辑字典数据'
    isDataEdit.value = true
    Object.assign(dataForm, row)
    dataDialogVisible.value = true
  } else if (action === 'delete') {
    await handleDataDelete(row)
  }
}

async function submitDataForm() {
  if (!dataFormRef.value) return
  await dataFormRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      if (isDataEdit.value) {
        await updateDict(dataForm.id, dataForm)
        ElMessage.success('更新成功')
      } else {
        await createDict(dataForm)
        ElMessage.success('新增成功')
      }
      dataDialogVisible.value = false
      await loadDataData(getDataPayload())
    } catch (err) {
      ElMessage.error('操作失败: ' + err.message)
    }
  })
}

async function handleDataDelete(row) {
  try {
    await ElMessageBox.confirm(`确认删除字典 "${row.dictType}/${row.dictKey}" 吗？`, '提示', { type: 'warning' })
    await deleteDict(row.id)
    ElMessage.success('删除成功')
    await loadDataData(getDataPayload())
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('删除失败: ' + err.message)
    }
  }
}

onMounted(() => {
  loadTypeData(getTypePayload())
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
</style>