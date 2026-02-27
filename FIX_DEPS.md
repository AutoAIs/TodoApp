# 依赖修复指南

## 问题描述
项目声明依赖 "openclaw-core": "file:../openclaw-core"，但该目录并不存在，导致 npm ls 报错。

## 解决方案
有两种选择：

### 方案一：移除无效依赖（推荐）
由于项目已经实现了自己的 openclaw-adapter.js 来提供必要的功能，可以直接移除这个无效依赖。

### 方案二：创建符号链接
如果确实需要使用 openclaw-core 的功能，可以创建符号链接指向正确的目录。

## 实施步骤

### 方案一实施步骤：
1. 编辑 package.json，移除 "openclaw-core": "file:../openclaw-core" 行
2. 删除 node_modules 并重新安装依赖
3. 验证项目功能正常

### 方案二实施步骤：
1. 确定正确的 openclaw-core 目录位置
2. 创建符号链接：ln -s /正确路径/openclaw-core ../openclaw-core
3. 验证依赖正常加载

## 推荐
推荐使用方案一，因为项目已经实现了必要的适配器功能，无需额外依赖。