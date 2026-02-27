/**
 * 自然语言解析器
 */
const { parseDate } = require('./openclaw-adapter');

class NLPParser {
  constructor() {
    this.priorityMap = {'最高':5,'紧急':5,'非常重要':5,'urgent':5,'高':4,'重要':4,'high':4,'中':3,'一般':3,'medium':3,'低':2,'不重要':2,'low':2,'最低':1,'可忽略':1,'lowest':1};
    this.repeatMap = {'每天':'daily','每日':'daily','天天':'daily','daily':'daily','每周':'weekly','每星期':'weekly','weekly':'weekly','每月':'monthly','每个月':'monthly','monthly':'monthly'};
  }

  parse(input) {
    const result = { title:'', priority:3, dueDate:null, repeatRule:'none' };
    let r;
    if (r = this.parseRepeat(input)) { result.repeatRule = r.rule; input = r.cleanedInput; }
    if (r = this.parsePriority(input)) { result.priority = r.priority; input = r.cleanedInput; }
    if (r = this.parseTime(input)) { result.dueDate = r.dueDate; input = r.cleanedInput; }
    result.title = this.cleanTitle(input);
    return result;
  }

  parsePriority(input) {
    for (const [kw, lvl] of Object.entries(this.priorityMap)) {
      const re = new RegExp(`[优先级为]*\\s*${kw}[优先级]*[：:]?\\s*`, 'i');
      if (re.test(input)) return { priority: lvl, cleanedInput: input.replace(re, ' ').trim() };
    }
    return null;
  }

  parseRepeat(input) {
    for (const [kw, rule] of Object.entries(this.repeatMap)) {
      const re = new RegExp(`${kw}[的]?`, 'i');
      if (re.test(input)) return { rule, cleanedInput: input.replace(re, ' ').trim() };
    }
    return null;
  }

  parseTime(input) {
    const r = parseDate(input);
    return r ? { dueDate: r.date, cleanedInput: r.remainingText } : null;
  }

  cleanTitle(input) {
    return input.replace(/^(添加 | 创建 | 新建 | 插入)\s*/i, '').replace(/^(任务|todo|待办)\s*/i, '').replace(/^[:：]\s*/, '').replace(/[的]?任务$/i, '').trim();
  }

  parseEdit(input) {
    let id;
    const idMatch = input.match(/[#＃](\d+)/i);
    if (idMatch) { id = parseInt(idMatch[1], 10); } else {
      const tm = input.match(/把任务 (\d+)|任务 ([^\s]+)|([^\s]+) 任务/i);
      if (tm) id = tm[1] ? parseInt(tm[1],10) : (tm[2] || tm[3]);
    }
    if (!id || isNaN(id)) return null;
    
    // 先尝试匹配标题修改
    const titleMatch = input.match(/修改#?\d+.*?为\s*(.+)/i);
    if (titleMatch && titleMatch[1]) { 
      return { identifier:id, updates: { title: titleMatch[1].trim() } };
    }
    
    // 再尝试匹配截止时间修改
    const timeMatch = input.match(/截止时间(?:改为|设置为|调整为)?\s*(.+)/i);
    if (timeMatch) { 
      const tr = this.parseTime(timeMatch[1]); 
      if (tr) { 
        return { identifier:id, updates: { due_date: tr.dueDate } }; 
      } 
    }
    
    // 最后尝试匹配优先级修改
    const priorityMatch = input.match(/优先级(?:改为|设置为|调整为|是)?\s*(\d+|[高低中]|最高|最低|[1-5])/i);
    if (priorityMatch) {
      let v = priorityMatch[1];
      const updates = {};
      if (/^\d+$/.test(v)) { 
        v = parseInt(v, 10); 
        if (v >= 1 && v <= 5) updates.priority = v; 
      } else { 
        const m = {'高':4,'中':3,'低':2,'最高':5,'最低':1}; 
        if (m[v] !== undefined) updates.priority = m[v]; 
      }
      if (updates.priority !== undefined) return { identifier:id, updates };
    }
    
    return null;
  }
}

module.exports = NLPParser;
