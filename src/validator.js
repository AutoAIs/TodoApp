/**
 * 任务校验器 - 确保任务数据的合法性和合理性
 */

class TaskValidator {
  /**
   * 验证任务对象
   * @param {object} task - 任务对象 { title, dueDate, repeatRule, priority }
   * @returns {string[]|null} - 错误列表或 null（无错误）
   */
  validate(task) {
    const errors = [];

    // 标题验证
    if (!task.title || typeof task.title !== 'string' || task.title.trim().length === 0) {
      errors.push('任务标题不能为空');
    }

    // 优先级验证
    if (typeof task.priority !== 'number' || task.priority < 1 || task.priority > 5) {
      errors.push('优先级必须是 1-5 的数字');
    }

    // 时间验证
    if (task.dueDate) {
      // 时区验证
      if (!task.dueDate.includes('+08:00')) {
        errors.push('时间必须包含 Asia/Singapore 时区（+08:00）');
      }

      // 未来时间验证
      if (new Date(task.dueDate) < new Date()) {
        errors.push('截止时间不能是过去时间');
      }

      // 月度重复任务特殊验证
      if (task.repeatRule === 'monthly') {
        const dayOfMonth = new Date(task.dueDate).getDate();
        if (dayOfMonth > 28) {
          errors.push('月度重复任务建议设置在 28 号前，避免 2 月日期问题');
        }
      }
    }

    // 重复规则验证
    const validRepeatRules = ['none', 'daily', 'weekly', 'monthly'];
    if (!validRepeatRules.includes(task.repeatRule)) {
      errors.push('重复规则必须是 none/daily/weekly/monthly 之一');
    }

    return errors.length > 0 ? errors : null;
  }

  /**
   * 生成用户友好的错误消息
   * @param {string[]} errors - 错误列表
   * @returns {string} - 格式化错误消息
   */
  formatErrors(errors) {
    return '❌ 任务创建失败：\n' + errors.map((err, i) => `${i + 1}. ${err}`).join('\n');
  }
}

module.exports = TaskValidator;
