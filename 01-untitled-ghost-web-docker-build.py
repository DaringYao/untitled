import os
import subprocess
import sys

def run_cmd(cmd, cwd=None):
    """运行系统命令"""
    print(f"【执行】 {cmd}")
    result = subprocess.run(cmd, shell=True, cwd=cwd)
    if result.returncode != 0:
        print(f"❌ 命令失败: {cmd}")
        sys.exit(1)

def main():
    if len(sys.argv) < 2:
        print("⚠️ 用法: python3 docker_build_vue.py <项目路径或镜像名前缀>")
        sys.exit(1)

    project_name_or_path = sys.argv[1]
    project_path = os.path.abspath(project_name_or_path)

    print(f"📁 使用项目路径: {project_path}")

    if not os.path.isdir(project_path):
        print(f"❌ 错误：路径不存在: {project_path}")
        sys.exit(1)

    # 切换到项目目录
    os.chdir(project_path)
    print(f"📂 当前工作目录: {os.getcwd()}")

    # 拉取最新代码
    print("\n🔄 正在执行 git pull...")
    run_cmd("git pull")

    # 清理 dist 目录
    print("\n🧹 清理 dist 目录...")
    if os.path.exists("dist"):
        run_cmd("rm -rf dist")

    # 清除 npm 缓存
    print("\n🧼 清除 npm 缓存...")
    run_cmd("npm cache clean --force")

    # 安装依赖
    print("\n📦 安装 npm 依赖...")
    run_cmd("npm install")

    # 构建项目
    print("\n🛠️ 执行 npm run build...")
    run_cmd("npm run build")

    # 构建 Docker 镜像
    image_name = os.path.basename(project_path).lower().replace(" ", "-")
    tag = "latest"
    print(f"\n🐋 构建 Docker 镜像: {image_name}:{tag} ...")
    run_cmd(f"docker build -t {image_name}:{tag} .")

    print("\n🎉  构建完成！")

    print("\n⭕  启动docker compose up -d...")
    run_cmd("docker compose up -d")

if __name__ == "__main__":
    main()
