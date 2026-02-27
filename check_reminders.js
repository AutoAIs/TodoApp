/**
 * 检查提醒 - 纯数据输出
 * 返回 JSON 格式，供 OpenClaw 调用后决定是否发送通知
 * 
 * 使用方式:
 *   node check_reminders.js [hours]
 * 
 * 示例:
 *   node check_reminders.js 24
 */

const TodoApp = require('./src/index.js');

const hours = parseInt(process.argv[2]) || 24;

const app = new TodoApp();
const overdue = app.db.getOverdueTodos();
const upcoming = app.db.getUpcomingTodos(hours);
app.close();

const result = {
  success: true,
  timestamp: new Date().toISOString(),
  checkHours: hours,
  data: {
    overdue: overdue,
    upcoming: upcoming
  },
  hasReminders: overdue.length > 0 || upcoming.length > 0,
  counts: {
    overdue: overdue.length,
    upcoming: upcoming.length
  }
};

console.log(JSON.stringify(result, null, 2));
process.exit(result.hasReminders ? 0 : 0);
