const Database = require('better-sqlite3');
const path = require('path');

class TodoDatabase {
  constructor() {
    this.db = new Database(path.join(__dirname, '../data/todo.db'));
    this.init();
  }

  init() {
    this.db.exec(`CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE, title TEXT NOT NULL,
      priority INTEGER DEFAULT 3 CHECK(priority >= 1 AND priority <= 5),
      due_date DATETIME, repeat_rule TEXT CHECK(repeat_rule IN ('none','daily','weekly','monthly')),
      completed BOOLEAN DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_due_date ON todos(due_date);
      CREATE INDEX IF NOT EXISTS idx_priority ON todos(priority);
      CREATE INDEX IF NOT EXISTS idx_completed ON todos(completed);`);
  }

  generateUniqueCode() {
    const adj = ['红色','蓝色','绿色','黄色','紫色','橙色','粉色','白色','黑色','金色'];
    const noun = ['苹果','香蕉','橙子','葡萄','西瓜','草莓','柠檬','樱桃','桃子','梨子'];
    let code, exists;
    do {
      code = `${adj[Math.floor(Math.random()*adj.length)]}${noun[Math.floor(Math.random()*noun.length)]}${Math.floor(Math.random()*100)}`;
      exists = this.db.prepare('SELECT id FROM todos WHERE code = ?').get(code);
    } while (exists);
    return code;
  }

  addTodo({ title, priority=3, dueDate=null, repeatRule='none' }) {
    const code = this.generateUniqueCode();
    const r = this.db.prepare('INSERT INTO todos (code,title,priority,due_date,repeat_rule) VALUES (?,?,?,?,?)')
      .run(code, title, priority, dueDate, repeatRule);
    return this.getTodoById(r.lastInsertRowid);
  }

  getTodoById(id) { return this.db.prepare('SELECT * FROM todos WHERE id = ?').get(id); }
  getTodoByCode(code) { return this.db.prepare('SELECT * FROM todos WHERE code = ?').get(code); }
  deleteTodoByCode(code) { return this.db.prepare('DELETE FROM todos WHERE code = ?').run(code).changes > 0; }
  getAllTodos(completed=null) {
    if (completed !== null) return this.db.prepare('SELECT * FROM todos WHERE completed = ?').all(completed?1:0);
    return this.db.prepare('SELECT * FROM todos').all();
  }
  getPendingTodos() { return this.db.prepare('SELECT * FROM todos WHERE completed = 0 ORDER BY priority DESC, due_date ASC').all(); }

  updateTodo(id, updates) {
    const allowed = ['title','priority','due_date','repeat_rule','completed'];
    const fields = [], values = [];
    for (const [k,v] of Object.entries(updates)) {
      if (allowed.includes(k)) { fields.push(`${k} = ?`); values.push(v); }
    }
    if (!fields.length) return null;
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    this.db.prepare(`UPDATE todos SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.getTodoById(id);
  }

  batchUpdateTodos(ids, updates) {
    if (!Array.isArray(ids) || !ids.length) return 0;
    const allowed = ['title','priority','due_date','repeat_rule','completed'];
    const fields = [], values = [];
    for (const [k,v] of Object.entries(updates)) {
      if (allowed.includes(k)) { fields.push(`${k} = ?`); values.push(v); }
    }
    if (!fields.length) return 0;
    fields.push('updated_at = CURRENT_TIMESTAMP');
    return this.db.prepare(`UPDATE todos SET ${fields.join(', ')} WHERE id IN (${ids.map(()=>'?').join(',')})`).run(...values, ...ids).changes;
  }

  deleteTodo(id) { return this.db.prepare('DELETE FROM todos WHERE id = ?').run(id).changes > 0; }
  getTodosByKeyword(kw) { return this.db.prepare('SELECT * FROM todos WHERE title LIKE ? OR code LIKE ? ORDER BY created_at DESC').all(`%${kw}%`, `%${kw}%`); }
  deleteTodosByKeyword(kw) { return this.db.prepare('DELETE FROM todos WHERE title LIKE ? OR code LIKE ?').run(`%${kw}%`, `%${kw}%`).changes; }
  getCompletedCount() { return this.db.prepare('SELECT COUNT(*) as count FROM todos WHERE completed = 1').get().count; }
  getPendingCount() { return this.db.prepare('SELECT COUNT(*) as count FROM todos WHERE completed = 0').get().count; }
  completeTodo(id) { return this.updateTodo(id, { completed: 1 }); }
  getOverdueTodos() { return this.db.prepare("SELECT * FROM todos WHERE completed = 0 AND due_date IS NOT NULL AND datetime(due_date) < datetime('now') ORDER BY due_date ASC").all(); }
  getUpcomingTodos(hours=24) { return this.db.prepare(`SELECT * FROM todos WHERE completed = 0 AND due_date IS NOT NULL AND datetime(due_date) <= datetime('now', '+${hours} hours') AND datetime(due_date) > datetime('now') ORDER BY due_date ASC`).all(); }
  getRepeatTasks() { return this.db.prepare("SELECT * FROM todos WHERE repeat_rule != 'none' AND completed = 0 ORDER BY created_at DESC").all(); }
  searchTodos(kw) { return this.db.prepare('SELECT * FROM todos WHERE title LIKE ? OR code LIKE ? ORDER BY created_at DESC').all(`%${kw}%`, `%${kw}%`); }
  close() { this.db.close(); }
}

module.exports = TodoDatabase;
