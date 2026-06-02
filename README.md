# 并行任务舱

一个帮助你管理“当前并行中的事情”和“每件事此刻最该专注的一步”的轻量工具。

## 本地开发

```bash
npm install
npm run dev
```

## Web 构建

```bash
npm run build
```

## mac 桌面版

项目已经接入 `Tauri`，可以直接打 mac 应用和 `dmg` 安装包。

### 前置依赖

```bash
curl https://sh.rustup.rs -sSf | sh -s -- -y --no-modify-path
```

如果当前 shell 没有自动拿到 Rust 路径，可以先执行：

```bash
export PATH="$HOME/.cargo/bin:$PATH"
```

### 桌面调试

```bash
npm run tauri:dev
```

### 生成 dmg

```bash
npm run tauri:build:dmg
```

默认产物路径：

```bash
src-tauri/target/release/bundle/dmg/并行任务舱_0.1.0_aarch64.dmg
```

## 质量检查

```bash
npm run check
npm run lint
npm test
```
