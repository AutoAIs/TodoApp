const TodoApp = require('./src/index.js');

const app = new TodoApp();
const result = app.checkReminders();
app.close();

if (result.success && result.data && (result.data.overdue.length > 0 || result.data.upcoming.length > 0)) {
  message({
    action: 'send',
    channel: 'feishu',
    message: result.message,
    target: 'user:ou_9ba705e64cca9b3ad10d153886e8f4dc'
  });
}