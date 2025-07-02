<template>
  <div style="padding: 20px">
    <el-card style="margin-bottom: 10px">
      <el-row :gutter="20">
        <el-col :span="10">
          <el-input v-model="queryParams.searchText" placeholder="流程名称"></el-input>
        </el-col>
        <el-col :span="10">
          <el-button type="primary">搜索</el-button>
        </el-col>
      </el-row>
    </el-card>

    <el-card style="margin-top: 10px">
      <el-button type="primary" @click="drawerVisible = true">设计流程</el-button>
      <el-table :data="tableData" border style="width: 100%;margin-top: 10px">
        <el-table-column prop="flowId" label="流程编号" width="120"></el-table-column>
        <el-table-column prop="flowKey" label="流程标识" width="150"></el-table-column>
        <el-table-column prop="category" label="流程分类" width="150"></el-table-column>
        <el-table-column prop="name" label="流程名称" width="200"></el-table-column>
        <el-table-column prop="form" label="业务表单" width="150"></el-table-column>
        <el-table-column prop="version" label="流程版本" width="120"></el-table-column>
        <el-table-column prop="status" label="状态" width="100"></el-table-column>
        <el-table-column prop="deployTime" label="部署时间" width="160"></el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ $index }">
            <el-button size="small" @click="handleEdit($index)">设计</el-button>
            <el-button size="small" type="danger" @click="handleDelete($index)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-drawer
        v-model="drawerVisible"
        title="新增设计" size="90%"
        :with-header="false">
      <Add/>
    </el-drawer>
  </div>
</template>

<script setup>
import Add from './Add.vue'
import {ref, reactive, onMounted} from 'vue'

const tableData = ref([])
let queryParams = reactive({
  searchText: null
})
let drawerVisible = ref(false)

const designerClick = () => {
  drawerVisible = true
  console.log(drawerVisible)
}

// 模拟后端返回的每条数据结构
const generateRow = (index) => {
  const statusMap = ['激活', '停用', '草稿']
  const statuses = statusMap.map(s => s)
  return {
    flowId: (10000 + index).toString(),
    flowKey: `flow_key_${(Math.random() + 1).toString(36).substring(7)}`,
    category: ['审批流', '任务流', '通知流'][Math.floor(Math.random() * 3)],
    name: `流程名称 - ${index + 1}`,
    form: `表单模板-${Math.floor(Math.random() * 5)}`,
    version: `v${Math.floor(Math.random() * 5) + 1}`,
    status: statuses[Math.floor(Math.random() * statuses.length)],
    deployTime: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toLocaleString()
  }
}

// 生成 N 条测试数据
const generateTestData = (count = 10) => {
  const data = []
  for (let i = 0; i < count; i++) {
    data.push(generateRow(i))
  }
  return data
}

onMounted(() => {
  tableData.value = generateTestData(10) // 生成 100 条测试数据
})

const handleEdit = (index) => {
  alert(`编辑第 ${index + 1} 行`)
}

const handleDelete = (index) => {
  tableData.value.splice(index, 1)
}
</script>

<style scoped>
h2 {
  margin-bottom: 20px;
}
</style>