#!/usr/bin/env node
/**
 * TodoApp CLI - 纯业务逻辑工具
 * 所有输出为 JSON 格式，供 OpenClaw 或其他工具调用
 */

const TodoApp = require('./src/index.js');

const app = new TodoApp();

function output(result) {
  console.log(JSON.stringify(result, null, 2));
}

function showHelp() {
  console.log(`
TodoApp CLI - 任务管理工具

用法: node cli.js <命令> [选项]

命令:
  add <任务描述>           添加任务（支持自然语言）
  add --title <标题>       结构化添加任务
  list [选项]              列出任务
  complete <id>            完成任务
  delete <id>              删除任务
  edit <id> [选项]         编辑任务
  search <关键词>          搜索任务
  detail <id>              查看详情
  check [选项]             检查提醒（逾期/即将到期）
  repeat-tasks             获取所有重复任务

选项:
  --title <标题>           任务标题
  --due <时间>             截止时间 (ISO格式或自然语言)
  --priority <1-5>         优先级
  --repeat <规则>          重复规则: none|daily|weekly|monthly
  --status <状态>          list时使用: all|pending|completed|overdue|today
  --code <代号>            通过代号操作任务
  --hours <数字>           check时使用，默认24小时
  --help                   显示帮助

示例:
  node cli.js add "明天下午3点开会 优先级高"
  node cli.js add --title "开会" --due "2025-02-28 15:00" --priority 4
  node cli.js list --status pending
  node cli.js complete 1
  node cli.js check --hours 48
`);
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    showHelp();
    process.exit(0);
  }

  const command = args[0];
  const params = {};
  const positional = [];

  // 解析参数
  for (let i = 1; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].replace(/^--/, '');
      const value = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true;
      params[key] = value;
    } else {
      positional.push(args[i]);
    }
  }

  let result;

  try {
    switch (command) {
      case 'add': {
        // 支持自然语言或结构化参数
        if (positional.length > 0) {
          // 自然语言方式
          const input = positional.join(' ');
          result = app.add(input);
        } else if (params.title) {
          // 结构化方式
          const parsed = {
            title: params.title,
            priority: parseInt(params.priority) || 3,
            dueDate: params.due || null,
            repeatRule: params.repeat || 'none'
          };
          result = app.addStructured(parsed);
        } else {
          result = { success: false, error: '请提供任务描述或 --title 参数' };
        }
        result.command = 'add';
        break;
      }

      case 'list': {
        const type = params.status || 'all';
        result = app.list(type);
        result.command = 'list';
        break;
      }

      case 'complete': {
        const id = params.code ? params.code : parseInt(positional[0]);
        if (!id) {
          result = { success: false, error: '请提供任务ID或 --code 代号' };
        } else {
          result = app.complete(id);
        }
        result.command = 'complete';
        break;
      }

      case 'delete': {
        const id = params.code ? params.code : (positional[0] || params.id);
        if (!id) {
          result = { success: false, error: '请提供任务ID或 --code 代号' };
        } else {
          const numId = parseInt(id);
          result = app.delete(isNaN(numId) ? id : numId);
        }
        result.command = 'delete';
        break;
      }

      case 'edit': {
        const id = parseInt(positional[0]);
        if (!id) {
          result = { success: false, error: '请提供任务ID' };
        } else if (params.title) {
          result = app.edit(`修改#${id}标题为 ${params.title}`);
        } else if (params.due) {
          result = app.edit(`修改#${id}截止时间为 ${params.due}`);
        } else if (params.priority) {
          result = app.edit(`修改#${id}优先级为 ${params.priority}`);
        } else {
          result = { success: false, error: '请提供要修改的字段 (--title, --due, --priority)' };
        }
        result.command = 'edit';
        break;
      }

      case 'search': {
        const keyword = positional.join(' ') || params.keyword;
        if (!keyword) {
          result = { success: false, error: '请提供搜索关键词' };
        } else {
          result = app.search(keyword);
        }
        result.command = 'search';
        break;
      }

      case 'detail': {
        const id = parseInt(positional[0]);
        if (!id) {
          result = { success: false, error: '请提供任务ID' };
        } else {
          result = app.detail(id);
        }
        result.command = 'detail';
        break;
      }

      case 'check': {
        const hours = parseInt(params.hours) || 24;
        const overdue = app.db.getOverdueTodos();
        const upcoming = app.db.getUpcomingTodos(hours);
        const messages = [];
        if (overdue.length > 0) {
          messages.push(`⚠️ 逾期任务 (${overdue.length}项)`);
        }
        if (upcoming.length > 0) {
          messages.push(`🔔 即将到期 (${upcoming.length}项)`);
        }
        result = {
          success: true,
          command: 'check',
          data: { overdue, upcoming },
          message: messages.length > 0 ? messages.join('\n') : '✅ 没有需要提醒的任务'
        };
        break;
      }

      case 'repeat-tasks': {
        const tasks = app.db.getRepeatTasks();
        result = {
          success: true,
          command: 'repeat-tasks',
          data: tasks,
          message: `🔄 找到 ${tasks.length} 个重复任务`
        };
        break;
      }

      default:
        result = { success: false, error: `未知命令: ${command}` };
    }
  } catch (error) {
    result = { success: false, error: error.message, stack: error.stack };
  }

  app.close();
  output(result);
  process.exit(result.success ? 0 : 1);
}

main().catch(err => {
  console.error(JSON.stringify({ success: false, error: err.message }, null, 2));
  process.exit(1);
});
