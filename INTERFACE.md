# TodoApp 接口文档

> 版本: 2.0.0
> 更新日期: 2025-02-28

本文档描述 TodoApp 的命令行接口，供 OpenClaw 或其他自动化工具调用。

---

## 设计原则

1. **纯业务逻辑** - 只操作数据，不发送通知、不创建定时任务
2. **JSON 输出** - 所有命令返回结构化 JSON
3. **自然语言支持** - `add` 命令支持自然语言解析

---

## 快速开始

```bash
# 添加任务（自然语言）
node cli.js add "明天下午3点开会 优先级高"

# 添加任务（结构化）
node cli.js add --title "开会" --due "2025-02-28 15:00" --priority 4

# 列出待办
node cli.js list --status pending

# 检查提醒
node cli.js check --hours 24
```

---

## 命令详解

### 1. add - 添加任务

**自然语言方式**（推荐）
```bash
node cli.js add "<任务描述>"
```

支持解析：
- 时间：`明天下午3点`、`3月1日上午10点`、`2025-02-28 15:00`
- 优先级：`优先级高/中/低`、`优先级5/4/3/2/1`
- 重复：`每天`、`每周`、`每月`

**结构化方式**
```bash
node cli.js add --title "任务标题" [--due "时间"] [--priority 1-5] [--repeat none|daily|weekly|monthly]
```

**返回示例**
```json
{
  "success": true,
  "command": "add",
  "data": {
    "id": 1,
    "code": "红色苹果42",
    "title": "开会",
    "priority": 4,
    "due_date": "2025-02-28T15:00:00+08:00",
    "repeat_rule": "none",
    "completed": 0,
    "created_at": "2025-02-28T08:00:00+08:00",
    "updated_at": "2025-02-28T08:00:00+08:00"
  },
  "message": "✅ 已添加任务：开会\n   优先级：⭐⭐⭐⭐\n   截止时间：02-28 15:00"
}
```

---

### 2. list - 列出任务

```bash
node cli.js list [--status all|pending|completed|overdue|today]
```

**返回示例**
```json
{
  "success": true,
  "command": "list",
  "data": [
    {
      "id": 1,
      "code": "红色苹果42",
      "title": "开会",
      "priority": 4,
      "due_date": "2025-02-28T15:00:00+08:00",
      "repeat_rule": "none",
      "completed": 0,
      "created_at": "2025-02-28T08:00:00+08:00",
      "updated_at": "2025-02-28T08:00:00+08:00"
    }
  ],
  "message": "📋 待办任务 (1项)"
}
```

---

### 3. complete - 完成任务

```bash
node cli.js complete <id>
node cli.js complete --code <代号>
```

**返回示例**
```json
{
  "success": true,
  "command": "complete",
  "data": {
    "id": 1,
    "code": "红色苹果42",
    "completed": 1
  },
  "message": "✅ 已完成任务：#1 开会"
}
```

---

### 4. delete - 删除任务

```bash
node cli.js delete <id>
node cli.js delete --code <代号>
```

**返回示例**
```json
{
  "success": true,
  "command": "delete",
  "message": "🗑️ 已删除任务 #1(红色苹果42): 开会"
}
```

---

### 5. edit - 编辑任务

```bash
node cli.js edit <id> --title "新标题"
node cli.js edit <id> --due "2025-03-01 10:00"
node cli.js edit <id> --priority 5
```

**返回示例**
```json
{
  "success": true,
  "command": "edit",
  "data": { /* 完整的任务对象 */ },
  "message": "✅ 已修改任务：#1(红色苹果42) 开会"
}
```

---

### 6. search - 搜索任务

```bash
node cli.js search <关键词>
```

**返回示例**
```json
{
  "success": true,
  "command": "search",
  "data": [ /* 匹配的任务列表 */ ],
  "message": "🔍 搜索结果 \"开会\" (2项)"
}
```

---

### 7. detail - 查看详情

```bash
node cli.js detail <id>
```

**返回示例**
```json
{
  "success": true,
  "command": "detail",
  "data": { /* 完整的任务对象 */ },
  "message": "📋 任务详情 #1(红色苹果42)\n==============================\n标题：开会\n..."
}
```

---

### 8. check - 检查提醒 ⭐重要

用于 OpenClaw Heartbeat 检查逾期和即将到期的任务。

```bash
node cli.js check [--hours <小时数>]
```

- `--hours`: 检查未来多少小时内的任务，默认 24

**返回示例**
```json
{
  "success": true,
  "command": "check",
  "data": {
    "overdue": [
      {
        "id": 2,
        "code": "蓝色香蕉17",
        "title": "逾期任务示例",
        "due_date": "2025-02-27T10:00:00+08:00",
        "priority": 5
      }
    ],
    "upcoming": [
      {
        "id": 1,
        "code": "红色苹果42",
        "title": "即将到期任务",
        "due_date": "2025-02-28T14:00:00+08:00",
        "priority": 4
      }
    ]
  },
  "message": "⚠️ 逾期任务 (1项)\n🔔 即将到期 (1项)"
}
```

**OpenClaw 使用示例**
```javascript
const result = exec('node /Users/lfs/TodoApp/cli.js check --hours 24');
const data = JSON.parse(result);

if (data.success && data.data.overdue.length > 0) {
  // 发送逾期提醒
  message({ action: 'send', message: `⚠️ 有 ${data.data.overdue.length} 个任务已逾期` });
}

if (data.success && data.data.upcoming.length > 0) {
  // 创建定时提醒 Cron
  for (const task of data.data.upcoming) {
    const dueTime = new Date(task.due_date);
    // 创建 Cron 在 dueTime 触发提醒
  }
}
```

---

### 9. repeat-tasks - 获取重复任务 ⭐重要

用于 OpenClaw 管理重复任务的实例生成。

```bash
node cli.js repeat-tasks
```

**返回示例**
```json
{
  "success": true,
  "command": "repeat-tasks",
  "data": [
    {
      "id": 3,
      "code": "绿色葡萄88",
      "title": "每日站会",
      "due_date": "2025-02-28T09:00:00+08:00",
      "repeat_rule": "daily",
      "priority": 3
    },
    {
      "id": 4,
      "code": "黄色西瓜33",
      "title": "周会",
      "due_date": "2025-03-03T14:00:00+08:00",
      "repeat_rule": "weekly",
      "priority": 4
    }
  ],
  "message": "🔄 找到 2 个重复任务"
}
```

**OpenClaw 使用示例**
```javascript
const result = exec('node /Users/lfs/TodoApp/cli.js repeat-tasks');
const data = JSON.parse(result);

for (const task of data.data) {
  // 根据 repeat_rule 计算下一次执行时间
  const nextDate = calculateNextDate(task.due_date, task.repeat_rule);
  
  // 检查是否已存在该日期的实例
  const existing = checkIfInstanceExists(task.title, nextDate);
  
  if (!existing) {
    // 创建新任务实例
    exec(`node cli.js add --title "${task.title}" --due "${nextDate}" --priority ${task.priority} --repeat ${task.repeat_rule}`);
  }
  
  // 创建 Cron 在 nextDate 触发提醒
  createCronReminder(nextDate, task);
}
```

---

## 数据模型

### Task 对象

| 字段 | 类型 | 说明 |
|------|------|------|
| id | integer | 自增主键 |
| code | string | 唯一代号（如：红色苹果42）|
| title | string | 任务标题 |
| priority | integer | 优先级 1-5 |
| due_date | string | ISO 8601 格式，带 +08:00 时区 |
| repeat_rule | string | none/daily/weekly/monthly |
| completed | boolean | 0=未完成, 1=已完成 |
| created_at | string | 创建时间 |
| updated_at | string | 更新时间 |

---

## 错误处理

所有错误返回统一格式：

```json
{
  "success": false,
  "command": "add",
  "error": "任务标题不能为空",
  "data": null
}
```

常见错误码：
- 命令行参数错误
- 任务不存在
- 数据验证失败

---

## OpenClaw 集成建议

### 1. Heartbeat 检查

在 `HEARTBEAT.md` 中：
```bash
# 检查逾期和即将到期的任务
cd /Users/lfs/TodoApp
result=$(node cli.js check --hours 24)
overdue_count=$(echo $result | jq '.data.overdue | length')
upcoming_count=$(echo $result | jq '.data.upcoming | length')

if [ "$overdue_count" -gt 0 ] || [ "$upcoming_count" -gt 0 ]; then
  echo "REMINDER_NEEDED"
  echo "$result"
fi
```

### 2. 重复任务管理

定期执行（如每天凌晨）：
```bash
node cli.js repeat-tasks | jq '.data[] | select(.repeat_rule != "none")'
```

OpenClaw 根据返回数据：
1. 计算下一个实例的时间
2. 检查是否已存在
3. 创建新任务实例
4. 创建定时提醒 Cron

### 3. 定时提醒

对于每个有 `due_date` 的 pending 任务：
1. 使用 `node cli.js list --status pending` 获取所有待办
2. 筛选出有 `due_date` 的任务
3. 为每个任务创建 Cron 在截止时间触发提醒

---

## 版本历史

### v2.0.0 (2025-02-28)
- 重构为纯 CLI 工具
- 移除与 OpenClaw 的直接耦合
- 所有输出改为 JSON 格式
- 新增 `check` 和 `repeat-tasks` 命令

### v1.0.0
- 初始版本
- 支持自然语言解析
- 支持重复任务
