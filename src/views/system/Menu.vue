<template>
  <div class="menu-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>菜单管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增菜单
          </el-button>
        </div>
      </template>

      <!-- 菜单表格 -->
      <el-table
        :data="tableData"
        border
        row-key="id"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        v-loading="loading"
        default-expand-all
      >
        <el-table-column prop="name" label="菜单名称" min-width="200" />
        <el-table-column prop="icon" label="图标" width="80" align="center">
          <template #default="scope">
            <el-icon v-if="scope.row.icon">
              <component :is="scope.row.icon" />
            </el-icon>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" align="center" />
        <el-table-column prop="menuType" label="类型" width="100" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.menuType === 'M'" type="warning">目录</el-tag>
            <el-tag v-else-if="scope.row.menuType === 'C'" type="success">菜单</el-tag>
            <el-tag v-else-if="scope.row.menuType === 'A'" type="info">按钮</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="path" label="路由路径" min-width="150" show-overflow-tooltip />
        <el-table-column prop="code" label="权限标识" min-width="150" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="80" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.status === 1 ? 'success' : 'danger'">
              {{ scope.row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="visible" label="可见" width="80" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.visible ? 'success' : 'info'">
              {{ scope.row.visible ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button link type="primary" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button link type="success" @click="handleAddChild(scope.row)">添加子菜单</el-button>
            <el-button link type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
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
        <el-form-item label="路由路径" prop="path" v-if="formData.menuType !== 'A'">
          <el-input v-model="formData.path" placeholder="请输入路由路径" />
        </el-form-item>
        <el-form-item label="组件路径" prop="component" v-if="formData.menuType === 'C'">
          <el-input v-model="formData.component" placeholder="例如：system/User" />
        </el-form-item>
        <el-form-item label="菜单图标" prop="icon" v-if="formData.menuType !== 'A'">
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
        <el-form-item label="可见" prop="visible" v-if="formData.menuType !== 'A'">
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

const loading = ref(false)
const tableData = ref([])
const menuTreeOptions = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)

// 表单数据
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

// 表单验证规则
const formRules = {
  name: [
    { required: true, message: '请输入菜单名称', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入权限标识', trigger: 'blur' }
  ],
  menuType: [
    { required: true, message: '请选择菜单类型', trigger: 'change' }
  ]
}

// 加载数据
const loadData = async () => {
  loading.value = true
  try {
    const res = await getMenuList()
    const menus = res || []
    
    // 构建树形结构
    tableData.value = buildTree(menus)
    
    // 构建树形选项（添加根节点）
    menuTreeOptions.value = [
      { id: 0, name: '顶级菜单', children: menus }
    ]
  } catch (error) {
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

// 构建树形结构
const buildTree = (menus) => {
  const map = {}
  const tree = []
  
  // 创建映射
  menus.forEach(menu => {
    map[menu.id] = { ...menu, children: [] }
  })
  
  // 构建树
  menus.forEach(menu => {
    if (menu.parentId === null || menu.parentId === 0) {
      // 根节点
      tree.push(map[menu.id])
    } else if (map[menu.parentId]) {
      // 子节点
      map[menu.parentId].children.push(map[menu.id])
    }
  })
  
  return tree
}

// 新增
const handleAdd = () => {
  dialogTitle.value = '新增菜单'
  formData.parentId = 0
  dialogVisible.value = true
}

// 添加子菜单
const handleAddChild = (row) => {
  dialogTitle.value = '新增子菜单'
  formData.parentId = row.id
  // 根据父菜单类型设置默认类型
  if (row.menuType === 'M') {
    formData.menuType = 'C'
  } else if (row.menuType === 'C') {
    formData.menuType = 'A'
  }
  dialogVisible.value = true
}

// 编辑
const handleEdit = (row) => {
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

// 删除
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该菜单吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await deleteMenu(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '删除失败')
    }
  }
}

// 提交
const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        // 处理 parentId，如果是 0 则设为 null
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
      } catch (error) {
        ElMessage.error(error.message || '操作失败')
      }
    }
  })
}

// 关闭对话框
const handleDialogClose = () => {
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
