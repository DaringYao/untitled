# 使用 Nginx 基础镜像
FROM nginx:alpine
# 复制构建产物到 Nginx 目录
COPY dist/ /usr/share/nginx/html
# 暴露 80 端口
EXPOSE 81
# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
