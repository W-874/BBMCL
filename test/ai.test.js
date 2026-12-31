'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const ai = require('../src/core/ai');
const options = { enabled: true, apiKey: 'test-key', baseUrl: 'https://example.org/v1/', model: 'demo', messages: [{ role: 'user', content: 'hello' }] };

test('AI 默认关闭，缺少自有 Key 或模型时不发请求', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; };
  await assert.rejects(ai.chat({ ...options, enabled: false, fetchImpl }), /未启用/);
  await assert.rejects(ai.translate({ text: 'abc', fetchImpl }), /未启用/);
  await assert.rejects(ai.chat({ ...options, apiKey: '', fetchImpl }), /API Key/);
  await assert.rejects(ai.chat({ ...options, model: '', fetchImpl }), /Model/);
  await assert.rejects(ai.chat({ ...options, baseUrl: 'http://localhost.example.org', fetchImpl }), /HTTPS/);
  assert.equal(calls, 0);
});

test('自有接口直接使用指定模型与 Key，无重定向或供应商回退', async () => {
  let request;
  const fetchImpl = async (url, init) => {
    request = { url, ...init };
    return Response.json({ choices: [{ message: { content: '<think>x</think>回答' } }] });
  };
  assert.equal((await ai.chat({ ...options, fetchImpl })).reply, '回答');
  assert.equal(request.url, 'https://example.org/v1/chat/completions');
  assert.equal(request.headers.Authorization, 'Bearer test-key');
  assert.equal(request.redirect, 'error');
  assert.equal(JSON.parse(request.body).model, 'demo');
});

test('本地 Ollama 兼容路径可以不带 Key，聊天与翻译走同一接口', async (t) => {
  const seen = [];
  const server = http.createServer((req, res) => {
    seen.push([req.url, req.headers.authorization]);
    req.resume();
    res.end(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const local = { ...options, apiKey: '', baseUrl: 'http://127.0.0.1:' + server.address().port + '/v1/chat/completions' };
  assert.equal((await ai.chat(local)).reply, 'ok');
  assert.equal((await ai.translate({ ...local, text: 'text' })).text, 'ok');
  assert.deepEqual(seen, Array(2).fill(['/v1/chat/completions', undefined]));
});

test('接口错误与底层异常不转发 Key', async () => {
  for (const fetchImpl of [
    async () => Response.json({ error: { message: options.apiKey } }, { status: 401 }),
    async () => { throw new Error(options.apiKey); }
  ]) await assert.rejects(ai.chat({ ...options, fetchImpl }), err => !err.message.includes(options.apiKey));
});

test('回答被截断时给出明确提示', async () => {
  const fetchImpl = async () => Response.json({ choices: [{ finish_reason: 'length', message: { content: '' } }] });
  await assert.rejects(ai.chat({ ...options, fetchImpl }), /回答被截断/);
});
