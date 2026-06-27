<template>
  <div class="menu-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>菜单管理</span>
          <el-button
            v-permission="'menu:add'"
            type="primary"
            :icon="Plus"
            @click="handleAdd"
          >
            新增菜单
          </el-button>
        </div>
      </template>

      <!-- 树形表格：GhostTable 支持 tree-props / default-expand-all -->
      <ghost-table
        :data="tableData"
        :columns="columns"
        :loading="loading"
        :row-key="'id'"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        :default-expand-all="true"
        :pagination="false"
        :border="true"
        @action-click="onActionClick"
      >
        <template #column-icon="{ row }">
          <el-icon v-if="row.icon">
            <component :is="row.icon" />
          </el-icon>
        </template>

        <template #column-actions="{ row }">
          <el-button
            v-permission="'menu:edit'"
            link
            type="primary"
            size="small"
            @click="onActionClick({ action: 'edit', row })"
          >
            编辑
          </el-button>
          <el-button
            v-permission="'menu:add'"
            link
            type="success"
            size="small"
            @click="onActionClick({ action: 'addChild', row })"
          >
            添加子菜单
          </el-button>
          <el-button
            v-permission="'menu:delete'"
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
      width="700px"
      @close="handleDialogClose"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="上级菜单" prop="parentId">
          <el-tree-select
            v-model="formData.parentId"
            :data="menuTreeOptions"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            placeholder="请选择上级菜单"
            clearable
            check-strictly
            :render-after-expand="false"
          />
        </el-form-item>
        <el-form-item label="菜单类型" prop="menuType">
          <el-radio-group v-model="formData.menuType">
            <el-radio value="M">目录</el-radio>
            <el-radio value="C">菜单</el-radio>
            <el-radio value="A">按钮</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="菜单名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入菜单名称" />
        </el-form-item>
        <el-form-item label="权限标识" prop="code">
          <el-input v-model="formData.code" placeholder="例如：system:user:view" />
        </el-form-item>
        <el-form-item v-if="formData.menuType !== 'A'" label="路由路径" prop="path">
          <el-input v-model="formData.path" placeholder="请输入路由路径" />
        </el-form-item>
        <el-form-item v-if="formData.menuType === 'C'" label="组件路径" prop="component">
          <el-input v-model="formData.component" placeholder="例如：system/User" />
        </el-form-item>
        <el-form-item v-if="formData.menuType !== 'A'" label="菜单图标" prop="icon">
          <el-input v-model="formData.icon" placeholder="请输入图标名称" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="formData.sort" :min="0" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="formData.menuType !== 'A'" label="可见" prop="visible">
          <el-switch v-model="formData.visible" />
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
import { Plus } from '@element-plus/icons-vue'
import {
  getMenuList,
  createMenu,
  updateMenu,
  deleteMenu
} from '@/api/menu'

// 树形表格：直接管理 state，无分页
const loading = ref(false)
const tableData = ref([])
const menuTreeOptions = ref([])

// 列定义（声明式）
const columns = [
  { prop: 'name', label: '菜单名称', minWidth: 200 },
  { prop: 'icon', label: '图标', width: 80, align: 'center' },
  { prop: 'sort', label: '排序', width: 80, align: 'center' },
  {
    prop: 'menuType',
    label: '类型',
    width: 100,
    align: 'center',
    type: 'tag',
    tagMap: {
      M: { type: 'warning', text: '目录' },
      C: { type: 'success', text: '菜单' },
      A: { type: 'info', text: '按钮' }
    }
  },
  { prop: 'path', label: '路由路径', minWidth: 150, showOverflowTooltip: true },
  { prop: 'code', label: '权限标识', minWidth: 150, showOverflowTooltip: true },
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
  {
    prop: 'visible',
    label: '可见',
    width: 80,
    align: 'center',
    type: 'tag',
    tagMap: {
      true: { type: 'success', text: '是' },
      false: { type: 'info', text: '否' }
    }
  },
  {
    label: '操作',
    width: 200,
    fixed: 'right',
    type: 'actions',
    actions: [
      { key: 'edit', text: '编辑', permission: 'menu:edit' },
      { key: 'addChild', text: '添加子菜单', permission: 'menu:add' },
      { key: 'delete', text: '删除', permission: 'menu:delete' }
    ]
  }
]

// 加载数据
async function loadData() {
  loading.value = true
  try {
    const res = await getMenuList()
    const menus = res || []

    // 构建树形结构
    tableData.value = buildTree(menus)

    // 构建树形选项（添加根节点）
    menuTreeOptions.value = [{ id: 0, name: '顶级菜单', children: menus }]
  } catch (err) {
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

function buildTree(menus) {
  const map = {}
  const tree = []
  menus.forEach(menu => {
    map[menu.id] = { ...menu, children: [] }
  })
  menus.forEach(menu => {
    if (menu.parentId === null || menu.parentId === 0) {
      tree.push(map[menu.id])
    } else if (map[menu.parentId]) {
      map[menu.parentId].children.push(map[menu.id])
    }
  })
  return tree
}

// 事件处理
async function onActionClick({ action, row }) {
  if (action === 'edit') handleEdit(row)
  else if (action === 'addChild') handleAddChild(row)
  else if (action === 'delete') await handleDelete(row)
}

// ==================== 对话框 ====================
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)
const formData = reactive({
  id: null,
  parentId: null,
  name: '',
  code: '',
  path: '',
  component: '',
  icon: '',
  sort: 0,
  menuType: 'C',
  status: 1,
  visible: true
})

const formRules = {
  name: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入权限标识', trigger: 'blur' }],
  menuType: [{ required: true, message: '请选择菜单类型', trigger: 'change' }]
}

function handleAdd() {
  dialogTitle.value = '新增菜单'
  formData.parentId = 0
  dialogVisible.value = true
}

function handleAddChild(row) {
  dialogTitle.value = '新增子菜单'
  formData.parentId = row.id
  if (row.menuType === 'M') formData.menuType = 'C'
  else if (row.menuType === 'C') formData.menuType = 'A'
  dialogVisible.value = true
}

function handleEdit(row) {
  dialogTitle.value = '编辑菜单'
  Object.assign(formData, {
    id: row.id,
    parentId: row.parentId || 0,
    name: row.name,
    code: row.code,
    path: row.path,
    component: row.component,
    icon: row.icon,
    sort: row.sort,
    menuType: row.menuType,
    status: row.status,
    visible: row.visible
  })
  dialogVisible.value = true
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm('确定要删除该菜单吗？', '提示', { type: 'warning' })
    await deleteMenu(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error(err.message || '删除失败')
    }
  }
}

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      const data = {
        ...formData,
        parentId: formData.parentId === 0 ? null : formData.parentId
      }
      if (formData.id) {
        await updateMenu(formData.id, data)
        ElMessage.success('更新成功')
      } else {
        await createMenu(data)
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadData()
    } catch (err) {
      ElMessage.error(err.message || '操作失败')
    }
  })
}

function handleDialogClose() {
  Object.assign(formData, {
    id: null,
    parentId: null,
    name: '',
    code: '',
    path: '',
    component: '',
    icon: '',
    sort: 0,
    menuType: 'C',
    status: 1,
    visible: true
  })
  formRef.value?.clearValidate()
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.menu-container {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>