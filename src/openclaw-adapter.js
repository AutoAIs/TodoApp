/**
 * 日期解析器
 * 纯工具函数，不依赖 OpenClaw
 */

function parseDate(text) {
  const rules = [
    { p: /明天\s*下午(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(parseInt(m[1]) + 12, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /明天\s*上午(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); d.setDate(d.getDate() + 1); const h = parseInt(m[1]); d.setHours(h === 12 ? 0 : h, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /明天\s*晚上(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(parseInt(m[1]) + 12, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /今天\s*下午(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); d.setHours(parseInt(m[1]) + 12, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /今天\s*上午(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); const h = parseInt(m[1]); d.setHours(h === 12 ? 0 : h, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /今天\s*晚上(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); d.setHours(parseInt(m[1]) + 12, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /下午(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); d.setHours(parseInt(m[1]) + 12, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /上午(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); const h = parseInt(m[1]); d.setHours(h === 12 ? 0 : h, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /晚上(\d{1,2})点(\d{2})?/, h: (m) => { const d = new Date(); d.setHours(parseInt(m[1]) + 12, m[2] ? parseInt(m[2]) : 0, 0, 0); return d; } },
    { p: /(\d{1,2}):(\d{2})/, h: (m) => { const d = new Date(); d.setHours(parseInt(m[1]), parseInt(m[2]), 0, 0); return d; } },
    { p: /(\d{1,2})点(\d{2})/, h: (m) => { const d = new Date(); d.setHours(parseInt(m[1]), parseInt(m[2]), 0, 0); return d; } },
    { p: /(\d{1,2})点/, h: (m) => { const d = new Date(); d.setHours(parseInt(m[1]), 0, 0, 0); return d; } }
  ];
  
  for (const rule of rules) {
    const match = text.match(rule.p);
    if (match) {
      const date = rule.h(match);
      const isoStr = date.toISOString().replace('Z', '+08:00');
      const cleanText = text.replace(rule.p, '').trim();
      return { date: isoStr, remainingText: cleanText };
    }
  }
  return null;
}

module.exports = { parseDate };
