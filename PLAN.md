# TodoApp 重构计划

## 重构目标

将项目精简为**纯业务逻辑工具**，只通过命令行参数调用，与 OpenClaw 解耦。

---

## 已完成工作

### ✅ Phase 1: 创建 CLI 入口
- [x] 新建 `cli.js` 作为主入口
- [x] 支持命令：`add`, `list`, `edit`, `delete`, `complete`, `detail`, `search`, `check`, `repeat-tasks`
- [x] 统一输出为 JSON 格式
- [x] 支持自然语言和结构化参数两种方式

### ✅ Phase 2: 清理代码
- [x] 重写 `check_reminders.js` - 只返回 JSON 数据，不调用 `message()`
- [x] 清理 `openclaw-adapter.js` - 移除 `schedule` 函数，只保留 `parseDate`
- [x] 简化 `src/index.js` - 移除自动重复任务生成逻辑
- [x] 删除测试文件：`src/test.js`, `src/test_repeat.js`
- [x] 删除 `src/migrate.js`

### ✅ Phase 3: 接口文档
- [x] 创建 `INTERFACE.md` - 详细接口说明（供人类阅读）
- [x] 创建 `INTERFACE.json` - 机器可读的接口定义（供大模型读取）
- [x] 包含：命令列表、参数说明、返回值格式、示例

### ✅ Phase 4: 更新文档
- [x] 更新 `README.md` - 全新的 v2.0 文档
- [x] 创建 `HEARTBEAT.md` - OpenClaw 集成指南
- [x] 更新 `package.json` - 版本 2.0.0，更新 scripts

---

## 文件结构

```
TodoApp/
├── cli.js              # ⭐ CLI 入口（新增）
├── check_reminders.js  # 检查提醒（重写，JSON输出）
├── package.json        # 更新至 v2.0.0
├── INTERFACE.md        # ⭐ 接口文档（新增）
├── INTERFACE.json      # ⭐ 机器可读接口（新增）
├── README.md           # 重写
├── HEARTBEAT.md        # ⭐ Heartbeat集成指南（新增）
├── data/
│   └── todo.db         # SQLite 数据库
└── src/
    ├── index.js        # TodoApp 类（清理）
    ├── database.js     # 数据库操作（不变）
    ├── parser.js       # 自然语言解析（不变）
    ├── validator.js    # 数据校验（不变）
    └── openclaw-adapter.js  # 日期解析（清理）
```

---

## 使用方式

### 基本命令

```bash
cd /Users/lfs/TodoApp

# 添加任务（自然语言）
node cli.js add "明天下午3点开会 优先级高"

# 添加任务（结构化）
node cli.js add --title "开会" --due "2025-02-28 15:00" --priority 4 --repeat daily

# 列出任务
node cli.js list --status pending

# 完成/删除任务
node cli.js complete 1
node cli.js delete 1

# 检查提醒
node cli.js check --hours 24

# 获取重复任务
node cli.js repeat-tasks
```

### OpenClaw 集成

Heartbeat 检查：
```javascript
const result = exec('cd /Users/lfs/TodoApp && node cli.js check --hours 24');
const data = JSON.parse(result);
if (data.hasReminders) {
  // 发送提醒
}
```

重复任务管理：
```javascript
const result = exec('cd /Users/lfs/TodoApp && node cli.js repeat-tasks');
const data = JSON.parse(result);
// OpenClaw 根据数据创建 Cron 和生成新实例
```

---

## 设计原则

1. **纯业务逻辑** - 只操作数据，不发送通知、不管理定时任务
2. **JSON 输出** - 所有命令返回结构化 JSON
3. **解耦** - 与 OpenClaw 无直接依赖，通过 CLI 调用
4. **自文档化** - `INTERFACE.json` 供大模型自动理解接口

---

## 版本

**v2.0.0** - 2025-02-28
