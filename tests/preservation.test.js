const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

test('Supabase schema preserves auth, profiles, friends, and 1-to-1 private_messages', () => {
  const schema = fs.readFileSync(path.join(ROOT, 'supabase', 'schema.sql'), 'utf8');
  assert.match(schema, /CREATE TABLE IF NOT EXISTS public\.profiles/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS public\.friends/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS public\.friend_requests/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS public\.private_messages/);
  assert.match(schema, /ALTER PUBLICATION supabase_realtime ADD TABLE public\.private_messages/);
});

test('Public config API endpoint remains intact', () => {
  const api = fs.readFileSync(path.join(ROOT, 'api', 'public-config.js'), 'utf8');
  assert.match(api, /supabaseUrl/);
  assert.match(api, /supabaseAnonKey/);
});

test('Social module preserves login, registration, logout, and 1-to-1 messaging', () => {
  const social = fs.readFileSync(path.join(ROOT, 'js', 'social.js'), 'utf8');
  assert.match(social, /signInWithPassword/);
  assert.match(social, /signUp/);
  assert.match(social, /signOut/);
  assert.match(social, /handleStartupAuth/);
  assert.match(social, /private_messages/);
  assert.match(social, /sendPrivateMessage/);
  assert.match(social, /loadConversation/);
  assert.match(social, /openConversation/);
});

test('Server preserves WebSocket arena and public-config route', () => {
  const srv = fs.readFileSync(path.join(ROOT, 'server', 'server.js'), 'utf8');
  assert.match(srv, /\/api\/public-config/);
  assert.match(srv, /ROBOT_BASE/);
});
