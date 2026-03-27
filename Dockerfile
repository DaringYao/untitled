# 使用 Nginx 基础镜像
FROM nginx:alpine
# 复制构建产物到 Nginx 目录
COPY dist/ /usr/share/nginx/html
# 复制 nginx 配置模板
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
# 暴露 80 端口
EXPOSE 80
# 使用 envsubst 替换环境变量并启动 Nginx
CMD ["sh", "-c", "envsubst '${API_TARGET}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
