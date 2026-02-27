/**
 * 主应用 - TodoApp
 */

const TodoDatabase = require('./database');
const NLPParser = require('./parser');
const TaskValidator = require('./validator');

class TodoApp {
  constructor() {
    this.db = new TodoDatabase();
    this.parser = new NLPParser();
    this.validator = new TaskValidator();
  }

  add(input) {
    try {
      const parsed = this.parser.parse(input);
      if (!parsed.title || parsed.title.trim().length === 0) {
        return { success: false, error: '无法解析任务标题，请重新描述' };
      }
      return this.addStructured(parsed);
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  addStructured(parsed) {
    try {
      const validationErrors = this.validator.validate(parsed);
      if (validationErrors) {
        return { success: false, error: this.validator.formatErrors(validationErrors) };
      }
      const todo = this.db.addTodo({ title: parsed.title, priority: parsed.priority, dueDate: parsed.dueDate, repeatRule: parsed.repeatRule });
      return { success: true, data: todo, message: this.formatAddSuccess(todo) };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  list(type = 'all') {
    try {
      let todos;
      switch (type) {
        case 'pending': todos = this.db.getPendingTodos(); break;
        case 'completed': todos = this.db.getAllTodos(true); break;
        case 'overdue': todos = this.db.getOverdueTodos(); break;
        case 'today':
          const today = new Date(); today.setHours(0, 0, 0, 0);
          const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
          todos = this.db.prepare(`SELECT * FROM todos WHERE completed = 0 AND (due_date >= ? AND due_date < ?) ORDER BY priority DESC, due_date ASC`).all(today.toISOString(), tomorrow.toISOString());
          break;
        default: todos = this.db.getAllTodos();
      }
      return { success: true, data: todos, message: this.formatList(todos, type) };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  search(keyword) {
    try {
      const todos = this.db.searchTodos(keyword);
      return { success: true, data: todos, message: this.formatSearchResults(todos, keyword) };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  edit(input) {
    try {
      const editResult = this.parser.parseEdit(input);
      if (!editResult) return { success: false, error: '无法解析编辑指令' };
      const { identifier, updates } = editResult;
      let updatedTodo;
      if (typeof identifier === 'number') {
        updatedTodo = this.db.updateTodo(identifier, updates);
        if (!updatedTodo) return { success: false, error: `任务 #${identifier} 不存在` };
      } else {
        const todo = this.db.getTodoByCode(identifier);
        if (!todo) return { success: false, error: `任务代号 ${identifier} 不存在` };
        updatedTodo = this.db.updateTodo(todo.id, updates);
        if (!updatedTodo) return { success: false, error: `任务代号 ${identifier} 更新失败` };
      }
      return { success: true, data: updatedTodo, message: `✅ 已修改任务：#${updatedTodo.id}(${updatedTodo.code}) ${updatedTodo.title}` };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  delete(identifier) {
    try {
      let exists, deleted;
      if (typeof identifier === 'number' || /^\d+$/.test(identifier)) {
        exists = this.db.getTodoById(identifier);
        if (!exists) return { success: false, error: `任务 #${identifier} 不存在` };
        deleted = this.db.deleteTodo(identifier);
        if (!deleted) return { success: false, error: `删除任务 #${identifier} 失败` };
        return { success: true, message: `🗑️ 已删除任务 #${identifier}(${exists.code}): ${exists.title}` };
      } else {
        exists = this.db.getTodoByCode(identifier);
        if (!exists) return { success: false, error: `任务代号 ${identifier} 不存在` };
        deleted = this.db.deleteTodoByCode(identifier);
        if (!deleted) return { success: false, error: `删除任务代号 ${identifier} 失败` };
        return { success: true, message: `🗑️ 已删除任务 ${identifier}(${exists.title})` };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  deleteByKeyword(keyword) {
    try {
      if (keyword.includes('所有已完成的任务')) {
        const completedTasks = this.db.db.prepare('SELECT id FROM todos WHERE completed = 1').all();
        let deletedCount = 0;
        for (const task of completedTasks) { if (this.db.deleteTodo(task.id)) deletedCount++; }
        return { success: true, data: { count: deletedCount }, message: `🗑️ 已删除 ${deletedCount} 个已完成的任务` };
      }
      const count = this.db.deleteTodosByKeyword(keyword);
      return { success: true, data: { count }, message: `🗑️ 已删除 ${count} 个包含 "${keyword}" 的任务` };
    } catch (error) {
      console.error('删除任务时出错:', error);
      return { success: false, error: error.message };
    }
  }

  complete(id) {
    try {
      const completedTodo = this.db.completeTodo(id);
      if (!completedTodo) return { success: false, error: `任务 #${id} 不存在或已完成` };
      return { success: true, data: completedTodo, message: `✅ 已完成任务：#${id} ${completedTodo.title}` };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  detail(id) {
    try {
      const todo = this.db.getTodoById(id);
      if (!todo) return { success: false, error: `任务 #${id} 不存在` };
      return { success: true, data: todo, message: this.formatDetail(todo) };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  generateRepeatTasks() {
    try {
      const repeatTasks = this.db.getRepeatTasks();
      const newInstances = [];
      for (const task of repeatTasks) {
        const newInstance = this.createRepeatInstance(task);
        if (newInstance) newInstances.push(newInstance);
      }
      return { success: true, data: { count: newInstances.length }, message: `🔄 重复任务实例生成完成\n✅ 新增 ${newInstances.length} 个任务实例` };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  createRepeatInstance(task) {
    const now = new Date();
    const nextDate = new Date(task.due_date);
    switch (task.repeat_rule) {
      case 'daily': nextDate.setDate(nextDate.getDate() + 1); break;
      case 'weekly': nextDate.setDate(nextDate.getDate() + 7); break;
      case 'monthly': nextDate.setMonth(nextDate.getMonth() + 1); break;
      default: return null;
    }
    if (nextDate > now) {
      return this.db.addTodo({ title: task.title, priority: task.priority, dueDate: nextDate.toISOString().replace('Z', '+08:00'), repeatRule: task.repeat_rule });
    }
    return null;
  }

  checkReminders() {
    try {
      const overdue = this.db.getOverdueTodos();
      const upcoming = this.db.getUpcomingTodos(24);
      const messages = [];
      if (overdue.length > 0) messages.push(`⚠️ 逾期任务 (${overdue.length}项):\n${this.formatTaskList(overdue)}`);
      if (upcoming.length > 0) messages.push(`🔔 即将到期 (${upcoming.length}项):\n${this.formatTaskList(upcoming)}`);
      if (messages.length === 0) return { success: true, message: '✅ 没有需要提醒的任务' };
      return { success: true, data: { overdue, upcoming }, message: messages.join('\n\n') };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 格式化方法
  _fmtDate(ds) { if (!ds) return ''; const d = new Date(ds); return `${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }
  _fmtDateTime(ds) { if (!ds) return ''; const d = new Date(ds); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }
  _stars(n) { return '⭐'.repeat(n || 3); }

  formatAddSuccess(t) {
    let m = `✅ 已添加任务：${t.title}`;
    if (t.priority) m += `\n   优先级：${this._stars(t.priority)}`;
    if (t.due_date) m += `\n   截止时间：${this._fmtDate(t.due_date)}`;
    if (t.repeat_rule !== 'none') m += `\n   重复：${{daily:'每天',weekly:'每周',monthly:'每月'}[t.repeat_rule]}`;
    return m;
  }

  formatList(todos, type) {
    const names = {all:'全部',pending:'待办',completed:'已完成',overdue:'逾期',today:'今日'};
    if (!todos.length) return `📋 ${names[type]||type}任务 (0 项)`;
    let m = `📋 ${names[type]||type}任务 (${todos.length}项)\n========================================`;
    todos.forEach(t => { m += `\n${t.completed?'✅':'⬜'} #${t.id}(${t.code}) ${t.title}\n   ${this._stars(t.priority)} ${t.due_date?`📅 ${this._fmtDate(t.due_date)}`:''}`.trim(); });
    return m;
  }

  formatSearchResults(todos, kw) {
    if (!todos.length) return `🔍 没有找到包含 "${kw}" 的任务`;
    let m = `🔍 搜索结果 "${kw}" (${todos.length}项)\n========================================`;
    todos.forEach(t => { m += `\n${t.completed?'✅':'⬜'} #${t.id}(${t.code}) ${t.title}\n   ${this._stars(t.priority)} ${t.due_date?`📅 ${this._fmtDate(t.due_date)}`:''}`.trim(); });
    return m;
  }

  formatDetail(t) {
    return `📋 任务详情 #${t.id}(${t.code})
==============================
标题：${t.title}
优先级：${this._stars(t.priority)} (${t.priority}/5)
截止时间：${t.due_date?this._fmtDate(t.due_date):'无'}
重复规则：${{none:'无',daily:'每天',weekly:'每周',monthly:'每月'}[t.repeat_rule]}
状态：${t.completed?'已完成':'未完成'}
创建时间：${this._fmtDateTime(t.created_at)}
更新时间：${this._fmtDateTime(t.updated_at)}`;
  }

  formatTaskList(todos) {
    return todos.map(t => `• #${t.id}(${t.code}) ${t.title} ${this._stars(t.priority)} ${this._fmtDate(t.due_date)}`).join('\n');
  }

  close() { if (this.db) this.db.close(); }
}

module.exports = TodoApp;
