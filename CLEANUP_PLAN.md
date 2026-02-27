# Todo项目清理与重构计划

## 目标
将项目精简为纯业务逻辑插件（<300行核心代码），完全依赖OpenClaw基础设施

## 清理步骤

### 1. 移除冗余依赖
```diff
- "feishu-sdk": "^2.3.0"
- "cron-parser": "^4.0.0"
- "date-fns": "^2.29.0"
+ "openclaw-core": "workspace:*"
```

### 2. 核心文件改造

**src/main.js**
```javascript
// BEFORE
const cron = require('node-cron');
const { parseDate } = require('./date-utils');

// AFTER
const { schedule, parseDate } = openclaw;
```

**src/handlers/message.js**
```javascript
// BEFORE
if (msg.platform === 'feishu') { ... }

// AFTER
// 仅处理标准agentTurn payload
if (payload.kind !== 'agentTurn') return;
```

### 3. 删除废弃文件
```
rm -f src/services/feishu-adapter.js
rm -f src/utils/date-parser.js
rm -rf src/scheduler/
```

### 4. 验证清单
- [ ] 所有日期解析调用替换为 `openclaw.parseDate()`
- [ ] 消息处理仅接收 `agentTurn` 格式
- [ ] 无任何平台特定代码（feishu/telegram等）
- [ ] 定时任务通过 `openclaw.schedule()` 注册

## 重构后结构
```
todo_app/
├── core/
│   ├── task-manager.js   # 仅保留任务CRUD逻辑
│   └── parser.js       # 自然语言指令解析
├── openclaw-adapter.js # 标准化接口适配层
└── package.json        # 仅依赖openclaw-core
```