# OpenClaw Heartbeat 集成指南

本文档描述如何在 OpenClaw Heartbeat 中使用 TodoApp CLI。

## 检查提醒任务

在 OpenClaw 的 `HEARTBEAT.md` 中添加：

```bash
# 检查 TodoApp 提醒
cd /Users/lfs/TodoApp
result=$(node cli.js check --hours 24)
has_reminders=$(echo $result | jq -r '.hasReminders')

if [ "$has_reminders" = "true" ]; then
  overdue_count=$(echo $result | jq '.counts.overdue')
  upcoming_count=$(echo $result | jq '.counts.upcoming')
  
  echo "REMINDER_NEEDED"
  echo "$result" | jq -r '.data.overdue[] | "⚠️ 逾期: \(.title) (\(.code))"'
  echo "$result" | jq -r '.data.upcoming[] | "🔔 即将到期: \(.title) 在 \(.due_date)"'
fi
```

## 处理重复任务

定期执行（如每天凌晨）：

```bash
# 获取重复任务
cd /Users/lfs/TodoApp
result=$(node cli.js repeat-tasks)
tasks=$(echo $result | jq -c '.data[]')

echo "$tasks" | while read -r task; do
  id=$(echo $task | jq -r '.id')
  title=$(echo $task | jq -r '.title')
  due_date=$(echo $task | jq -r '.due_date')
  repeat_rule=$(echo $task | jq -r '.repeat_rule')
  priority=$(echo $task | jq -r '.priority')
  
  # 计算下一次执行时间
  next_date=$(calculate_next_date "$due_date" "$repeat_rule")
  
  # 检查是否已存在该日期的实例
  existing=$(node cli.js list --status pending | jq --arg title "$title" --arg date "$next_date" \
    '.data[] | select(.title == $title and .due_date | startswith($date))')
  
  if [ -z "$existing" ]; then
    # 创建新任务实例
    node cli.js add --title "$title" --due "$next_date" --priority "$priority" --repeat "$repeat_rule"
    
    # 为任务创建定时提醒 Cron（由 OpenClaw 实现）
    # create_cron_reminder "$next_date" "$title"
  fi
done
```

## 定时提醒管理

对于每个有待办截止时间的任务：

```bash
# 获取所有待办且有截止时间的任务
cd /Users/lfs/TodoApp
result=$(node cli.js list --status pending)
tasks=$(echo $result | jq -c '.data[] | select(.due_date != null)')

echo "$tasks" | while read -r task; do
  id=$(echo $task | jq -r '.id')
  title=$(echo $task | jq -r '.title')
  due_date=$(echo $task | jq -r '.due_date')
  
  # OpenClaw 根据 due_date 创建 Cron 提醒
  # create_cron_at "$due_date" "提醒: $title"
done
```

## JavaScript 调用示例

如果使用 OpenClaw 的 exec 工具：

```javascript
// 检查提醒
const result = exec('cd /Users/lfs/TodoApp && node cli.js check --hours 24');
const data = JSON.parse(result);

if (data.hasReminders) {
  if (data.counts.overdue > 0) {
    message({ 
      action: 'send', 
      message: `⚠️ 有 ${data.counts.overdue} 个任务已逾期` 
    });
  }
  if (data.counts.upcoming > 0) {
    message({ 
      action: 'send', 
      message: `🔔 有 ${data.counts.upcoming} 个任务即将到期` 
    });
  }
}

// 获取重复任务
const repeatResult = exec('cd /Users/lfs/TodoApp && node cli.js repeat-tasks');
const repeatData = JSON.parse(repeatResult);

for (const task of repeatData.data) {
  // 计算下一次执行时间
  const nextDate = calculateNextDate(task.due_date, task.repeat_rule);
  
  // 创建 Cron 提醒（OpenClaw 功能）
  // cron.create(nextDate, () => sendReminder(task.title));
}
```

## 完整 Heartbeat 检查脚本

```bash
#!/bin/bash
# save as: /Users/lfs/TodoApp/heartbeat_check.sh

cd /Users/lfs/TodoApp

# 检查提醒
result=$(node cli.js check --hours 24)
has_reminders=$(echo $result | jq -r '.hasReminders')

if [ "$has_reminders" = "true" ]; then
  echo "REMINDER_NEEDED"
  echo "$result"
  exit 0
fi

echo "NO_REMINDER"
exit 0
```

然后在 `HEARTBEAT.md` 中：
```bash
bash /Users/lfs/TodoApp/heartbeat_check.sh
```
