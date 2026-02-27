# TodoApp v2.0

纯业务逻辑任务管理工具，通过 CLI 参数调用，返回结构化 JSON 数据。

## 设计原则

1. **纯业务逻辑** - 只操作数据，不发送通知、不管理定时任务
2. **JSON 输出** - 所有命令返回结构化 JSON
3. **自然语言支持** - `add` 命令支持自然语言解析

## 安装

```bash
cd /Users/lfs/TodoApp
npm install
```

## 使用

### CLI 入口

```bash
node cli.js <命令> [选项]
```

### 常用命令

```bash
# 添加任务（自然语言）
node cli.js add "明天下午3点开会 优先级高"

# 添加任务（结构化）
node cli.js add --title "开会" --due "2025-02-28 15:00" --priority 4

# 列出任务
node cli.js list
node cli.js list --status pending
node cli.js list --status overdue

# 完成任务
node cli.js complete 1
node cli.js complete --code "红色苹果42"

# 删除任务
node cli.js delete 1

# 编辑任务
node cli.js edit 1 --title "新标题"
node cli.js edit 1 --due "2025-03-01 10:00"

# 搜索任务
node cli.js search "开会"

# 检查提醒（返回 JSON）
node cli.js check --hours 24

# 获取重复任务
node cli.js repeat-tasks
```

## 输出格式

所有命令返回统一 JSON 格式：

```json
{
  "success": true,
  "command": "list",
  "data": [...],
  "message": "📋 待办任务 (3项)"
}
```

错误时：

```json
{
  "success": false,
  "command": "add",
  "error": "任务标题不能为空"
}
```

## 接口文档

- `INTERFACE.md` - 详细接口说明（供人类阅读）
- `INTERFACE.json` - 机器可读的接口定义（供大模型读取）

## OpenClaw 集成

### Heartbeat 检查提醒

```bash
cd /Users/lfs/TodoApp
result=$(node cli.js check --hours 24)
overdue=$(echo $result | jq '.data.overdue | length')
upcoming=$(echo $result | jq '.data.upcoming | length')

if [ "$overdue" -gt 0 ] || [ "$upcoming" -gt 0 ]; then
  # 发送提醒
fi
```

### 重复任务管理

```bash
node cli.js repeat-tasks | jq '.data[]'
```

OpenClaw 根据返回数据：
1. 计算下一次执行时间
2. 检查是否已存在实例
3. 创建新任务（如需）
4. 创建 Cron 定时提醒

### 定时提醒

```bash
node cli.js list --status pending | jq '.data[] | select(.due_date != null)'
```

OpenClaw 为每个有截止时间的任务创建 Cron 提醒。

## 数据存储

数据存储在 `data/todo.db`（SQLite）。

## 文件结构

```
TodoApp/
├── cli.js              # CLI 入口
├── check_reminders.js  # 检查提醒（JSON 输出）
├── package.json
├── INTERFACE.md        # 接口文档
├── INTERFACE.json      # 机器可读接口定义
├── README.md
├── data/
│   └── todo.db         # SQLite 数据库
└── src/
    ├── index.js        # TodoApp 类
    ├── database.js     # 数据库操作
    ├── parser.js       # 自然语言解析
    ├── validator.js    # 数据校验
    └── openclaw-adapter.js  # 日期解析
```

## 版本历史

### v2.0.0
- 重构为纯 CLI 工具
- 移除与 OpenClaw 的直接耦合
- 所有输出改为 JSON 格式
- 新增 `check` 和 `repeat-tasks` 命令
- 新增 `INTERFACE.md` 和 `INTERFACE.json`

### v1.0.0
- 初始版本
- 支持自然语言解析
- 支持重复任务
