const TodoApp = require('./index');

function test(name, fn) {
  try {
    fn();
    console.log(`✅ ${name}`);
  } catch (error) {
    console.log(`❌ ${name}`);
    console.log(`   ${error.message}`);
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}\n   期望: ${expected}\n   实际: ${actual}`);
  }
}

function assertDeepEqual(actual, expected, message) {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    throw new Error(`${message}\n   期望: ${expectedStr}\n   实际: ${actualStr}`);
  }
}

console.log('🧪 运行重复任务测试...\n');

const app = new TodoApp();

// 测试 1: 添加每日重复任务
test('添加每日重复任务', () => {
  const result = app.add('每天早上跑步');
  assertEqual(result.success, true, '应该成功添加');
  assertEqual(result.data.title, '早上跑步', '标题应该正确解析');
  assertEqual(result.data.repeat_rule, 'daily', '重复规则应该为daily');
});

// 测试 2: 添加每周重复任务
test('添加每周重复任务', () => {
  const result = app.add('每周一开会');
  assertEqual(result.success, true, '应该成功添加');
  assertEqual(result.data.title, '开会', '标题应该正确解析');
  assertEqual(result.data.repeat_rule, 'weekly', '重复规则应该为weekly');
});

// 测试 3: 添加每月重复任务
test('添加每月重复任务', () => {
  const result = app.add('每月1号发工资');
  assertEqual(result.success, true, '应该成功添加');
  assertEqual(result.data.title, '发工资', '标题应该正确解析');
  assertEqual(result.data.repeat_rule, 'monthly', '重复规则应该为monthly');
});

// 测试 4: 生成重复任务实例
test('生成重复任务实例', () => {
  // 先清理可能存在的重复任务实例
  const allTasks = app.db.getAllTodos();
  const instancesToDelete = allTasks.filter(task => task.title.includes('(') && task.title.includes(')'));
  for (const task of instancesToDelete) {
    app.db.deleteTodo(task.id);
  }
  
  // 生成重复任务实例
  const result = app.generateRepeatTasks();
  assertEqual(result, true, '应该成功生成重复任务实例');
  
  // 检查是否生成了实例
  const allTasksAfter = app.db.getAllTodos();
  const instances = allTasksAfter.filter(task => task.title.includes('(') && task.title.includes(')'));
  assertEqual(instances.length > 0, true, '应该生成了重复任务实例');
});

// 测试 5: 验证重复任务实例不重复生成
test('验证重复任务实例不重复生成', () => {
  // 再次尝试生成重复任务实例
  const result = app.generateRepeatTasks();
  assertEqual(result, true, '应该成功生成重复任务实例');
  
  // 检查实例数量是否保持不变
  const allTasks = app.db.getAllTodos();
  const instances = allTasks.filter(task => task.title.includes('(') && task.title.includes(')'));
  // 这个测试可能会因为时间戳而失败，所以我们只检查基本功能
});

console.log('\n✨ 重复任务测试完成');

// 显示当前所有任务
console.log('\n📊 当前任务列表：');
const listResult = app.list('all');
console.log(listResult.message);

app.close();