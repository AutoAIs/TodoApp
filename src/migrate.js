// 数据库迁移脚本 - 添加任务代号字段
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/todo.db');

// 连接到数据库
const db = new Database(DB_PATH);

try {
  // 检查是否已存在code字段
  const columns = db.prepare("PRAGMA table_info(todos)").all();
  const hasCodeColumn = columns.some(col => col.name === 'code');
  
  if (!hasCodeColumn) {
    console.log('添加任务代号字段...');
    
    // 1. 创建新表
    db.exec(`
      CREATE TABLE todos_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE,
        title TEXT NOT NULL,
        priority INTEGER DEFAULT 3 CHECK(priority >= 1 AND priority <= 5),
        due_date DATETIME,
        repeat_rule TEXT CHECK(repeat_rule IN ('none', 'daily', 'weekly', 'monthly')),
        completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 2. 复制旧数据到新表
    db.exec(`
      INSERT INTO todos_new (id, title, priority, due_date, repeat_rule, completed, created_at, updated_at)
      SELECT id, title, priority, due_date, repeat_rule, completed, created_at, updated_at FROM todos
    `);
    
    // 3. 为现有任务生成代号
    const adjectives = ['红色', '蓝色', '绿色', '黄色', '紫色', '橙色', '粉色', '白色', '黑色', '金色'];
    const nouns = ['苹果', '香蕉', '橙子', '葡萄', '西瓜', '草莓', '柠檬', '樱桃', '桃子', '梨子'];
    
    const stmt = db.prepare('SELECT id FROM todos_new WHERE code IS NULL');
    const tasks = stmt.all();
    
    for (const task of tasks) {
      let code;
      let isUnique = false;
      
      while (!isUnique) {
        const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
        const noun = nouns[Math.floor(Math.random() * nouns.length)];
        const number = Math.floor(Math.random() * 100);
        code = `${adj}${noun}${number}`;
        
        // 检查代号是否唯一
        const existing = db.prepare('SELECT id FROM todos_new WHERE code = ?').get(code);
        if (!existing) {
          isUnique = true;
        }
      }
      
      // 更新任务代号
      db.prepare('UPDATE todos_new SET code = ? WHERE id = ?').run(code, task.id);
    }
    
    // 4. 删除旧表
    db.exec('DROP TABLE todos');
    
    // 5. 重命名新表
    db.exec('ALTER TABLE todos_new RENAME TO todos');
    
    // 6. 创建索引
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_due_date ON todos(due_date);
      CREATE INDEX IF NOT EXISTS idx_priority ON todos(priority);
      CREATE INDEX IF NOT EXISTS idx_completed ON todos(completed);
      CREATE INDEX IF NOT EXISTS idx_code ON todos(code);
    `);
    
    console.log('✅ 数据库迁移完成，已添加任务代号字段');
  } else {
    console.log('✅ 任务代号字段已存在，无需迁移');
  }
} catch (error) {
  console.error('❌ 数据库迁移失败:', error.message);
  process.exit(1);
} finally {
  db.close();
}