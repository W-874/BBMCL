'use strict';

const SYSTEM_PROMPT = [
  '你是 BBMCL 启动器内置的 Minecraft 技术助手。',
  '回答要简洁、可执行，优先给出具体步骤，不要长篇大论。',
  '涉及启动器功能时，用「设置 → xxx」这样的路径描述，不要编造不存在的按钮。',
  '不知道的就说不知道，不要虚构报错原因。'
].join('');

function normalizeMessages(input) {
  const list = Array.isArray(input) ? input : [];
  return list
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .slice(-20)
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content.slice(0, 12000) }));
}

function resolveConfig(options = {}) {
  if (options.enabled !== true) throw new Error('AI 未启用');
  const apiKey = String(options.apiKey || '').trim();
  const model = String(options.model || '').trim();
  let url;
  try { url = new URL(options.baseUrl); }
  catch { throw new Error('请填写 API Endpoint'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash ||
      !(url.protocol === 'https:' || (local && url.protocol === 'http:'))) {
    throw new Error('请使用 HTTPS 或本机 HTTP 接口，地址不能含凭据、参数或片段');
  }
  if (!model) throw new Error('请填写 Model');
  if (!apiKey && !local) throw new Error('请填写自己的 API Key');
  const baseUrl = url.href.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
  return { apiKey, baseUrl, model };
}

function fromSettings(s) {
  return { enabled: s.aiEnabled, apiKey: s.aiApiKey, model: s.aiModel, baseUrl: s.aiBaseUrl };
}

async function chat(options = {}) {
  const cfg = await resolveConfig(options);
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const base = cfg.baseUrl;
  const model = cfg.model;
  const messages = normalizeMessages(options.messages);
  if (!messages.length) throw new Error('没有可发送的内容');
  const system = options.system ? String(options.system) : SYSTEM_PROMPT;

  let res;
  let data;
  try {
    res = await fetchImpl(base + '/chat/completions', {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        ...(cfg.apiKey ? { Authorization: 'Bearer ' + cfg.apiKey } : {})
      },
      body: JSON.stringify({
        model, messages: [{ role: 'system', content: system }, ...messages],
        temperature: 0.3, max_tokens: Number(options.maxTokens) || 1800, stream: false
      }),
      signal: AbortSignal.timeout(90000)
    });
    if (res.ok) data = await res.json();
  } catch (err) {
    // 不把请求头、服务端正文或底层异常拼入 IPC 错误。
    throw new Error(err.name === 'TimeoutError' ? 'AI 请求超时' : 'AI 请求失败，请检查接口和响应格式');
  }
  if (!res.ok) throw new Error('AI 接口返回 HTTP ' + res.status);
  const choice = data?.choices?.[0];
  const reply = String(choice?.message?.content || '').replace(/<think[\s\S]*?<\/think>/gi, '').trim();
  if (!reply && choice?.finish_reason === 'length') throw new Error('AI 回答被截断，请把问题缩短后再试');
  if (!reply) throw new Error('AI 没有返回内容');
  return { reply, model };
}

const TRANSLATE_TARGETS = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文（台灣）',
  'zh-HK': '繁體中文（香港）',
  'en-US': 'English',
  'en-GB': 'English',
  'en-AU': 'English',
  'ja-JP': '日本語',
  'de-DE': 'Deutsch'
};

/** 把资源介绍翻译成玩家选择的语言 */
async function translate(options = {}) {
  const text = String(options.text || '').trim();
  if (!text) throw new Error('没有需要翻译的内容');
  const target = TRANSLATE_TARGETS[options.target] || TRANSLATE_TARGETS['zh-CN'];
  const clipped = text.slice(0, Number(options.maxChars) || 6000);
  const res = await chat({
    ...options,
    maxTokens: 2400,
    system: [
      '你是 Minecraft 社区资源简介的翻译器。',
      '把用户给出的英文介绍翻译成' + target + '，保留模组名、作者名、命令与技术术语原文。',
      '不要添加解释、不要省略段落，只输出译文。',
      '原文里的 Markdown 标记（标题、列表、链接）要保留原格式。'
    ].join(''),
    messages: [{ role: 'user', content: clipped }]
  });
  return { text: res.reply, target, truncated: text.length > clipped.length };
}

/** 把崩溃诊断结果整理成给 AI 的提问 */
function buildCrashQuestion(diagnosis) {
  const d = diagnosis || {};
  const lines = ['我的 Minecraft 启动后崩溃了，请帮我分析原因并给出修复步骤。'];
  if (d.summary) lines.push('诊断摘要：' + d.summary);
  if (d.exitCode != null) lines.push('退出码：' + d.exitCode);
  if (Array.isArray(d.causes) && d.causes.length) {
    lines.push('启动器已匹配到的可能原因：' + d.causes.map((c) => c.cause).join('、'));
  }
  if (Array.isArray(d.causedBy) && d.causedBy.length) {
    lines.push('Caused by：\n' + d.causedBy.slice(0, 6).join('\n'));
  }
  if (Array.isArray(d.stack) && d.stack.length) {
    lines.push('堆栈：\n' + d.stack.slice(0, 10).join('\n'));
  }
  if (d.logTail) lines.push('日志末尾：\n' + String(d.logTail).slice(-4000));
  return lines.join('\n');
}

module.exports = { chat, translate, buildCrashQuestion, resolveConfig, fromSettings };
