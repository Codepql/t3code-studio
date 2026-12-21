import { studioText } from './overlay.mjs';

export function usageWarning(value, limit = 80) {
  if (value?.contextRate >= limit/100) return studioText('上下文已用至少 '+limit+'%，建议开新会话。','Context above '+limit+'%. Consider a new session.');
  const turns = value?.history?.slice(-6) ?? [];
  if (turns.length >= 4 && turns.every(t => !t.partial && Number.isFinite(t.input) && Number.isFinite(t.output))) {
    const totals = turns.map(t => t.input + t.output);
    const last = totals.pop();
    const mean = totals.reduce((a,b) => a+b,0) / totals.length;
    if (mean > 0 && last > mean*3) return studioText('本轮 Token 超过近期均值三倍，请检查输入长度。','Token spike above 3× average. Review input length.');
  }
  if (turns.length >= 3 && turns.slice(-3).every(t => !t.partial && t.input>0 && Number.isFinite(t.cached) && t.cached/t.input<.2))
    return studioText('连续三轮缓存命中率低于 20%，可复用稳定前缀。','Cache below 20% for three turns. Reuse stable prefixes.');
  return '';
}

// Never interpolate arbitrary model identifiers, titles, prompts or environment labels.
export function usageMarkdown(summary, days) {
  const dates = days.filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)).sort();
  const num = n => Number.isFinite(n) && n>=0 ? n : '—';
  const usd = n => typeof num(n)==='number' ? '$'+n.toFixed(4) : '—';
  const lines = ['# Studio · '+(dates[0]??'—')+' – '+(dates.at(-1)??'—'), '',
    '- '+studioText('会话数（按分桶累加）','Sessions (bucket sum)')+' '+num(summary.sessions),
    '- Tokens '+num(summary.totalTokens),
    '- '+studioText('预估费用','Estimated cost')+' '+usd(summary.costUsd),
    '- '+studioText('缓存节省','Cache savings')+' '+usd(summary.cacheSavingsUsd),
    '', '## Top models'];
  for (const row of summary.models.slice(0,5)) {
    const model = /^(?:gpt-\d|o[134]|claude-(?:opus|sonnet|haiku)|gemini-\d)(?:[.\-]\d+|-(?:mini|nano|pro|flash|codex|preview))*$/i.test(row.model) ? row.model : 'Other';
    lines.push('- '+model+' · '+num(row.totalTokens)+' tokens');
  }
  if (!summary.coverageComplete) lines.push('',studioText('仅包含可用环境。','Partial coverage.'));
  return lines.join('\n');
}
