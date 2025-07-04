<template>
  <el-container style="margin-top: 10px">
    <!-- 头部 -->
    <el-header>
      <el-input placeholder="搜索..." prefix-icon="el-icon-search" v-model="searchText"></el-input>
    </el-header>

    <!-- 主体内容 -->
    <el-main>
      <el-row :gutter="20">
        <el-col :span="18">
          <div class="grid-content bg-purple">
            <!-- 文章列表区域 -->
            <el-card v-for="(article, index) in articles" :key="index" class="box-card" style="margin-bottom: 20px;">
              <div slot="header" class="clearfix">
                <span>{{ article.title }}</span>
              </div>
              <div>{{ article.content }}</div>
            </el-card>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="grid-content bg-purple-light">
            <!-- 侧边栏 -->
            <el-card class="box-card">
              <div slot="header" class="clearfix">
                <span>热门文章</span>
              </div>
              <div v-for="(hotArticle, index) in hotArticles" :key="index" class="text item">
                {{ hotArticle }}
              </div>
            </el-card>
          </div>
        </el-col>
      </el-row>
    </el-main>
  </el-container>
</template>

<script>
export default {
  data() {
    return {
      activeIndex: '1',
      searchText: '',
      articles: [
        {title: '标题一', content: '这里是文章的内容...'},
        // 更多文章...
      ],
      hotArticles: ['热门文章一', '热门文章二', '热门文章三']
    }
  }
}
</script>

<style>
/* 自定义样式 */
.el-header, .el-footer {
  background-color: #B3C0D1;
  color: #333;
  text-align: center;
  line-height: 60px;
}

.el-aside {
  background-color: #D3DCE6;
  color: #333;
  text-align: center;
  line-height: 200px;
}

.el-main {
  background-color: #E9EEF3;
  color: #333;
  text-align: center;
}

body > .el-container {
  margin-bottom: 40px;
}

.el-container:nth-child(5) .el-aside,
.el-container:nth-child(6) .el-aside {
  line-height: 260px;
}

.el-container:nth-child(7) .el-aside {
  line-height: 320px;
}

.text {
  font-size: 14px;
}

.item {
  margin-bottom: 18px;
}

.clearfix:before,
.clearfix:after {
  display: table;
  content: "";
}

.clearfix:after {
  clear: both
}
</style>
