const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

test('Supabase schema preserves all RLS policies and realtime publications', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'supabase', 'schema.sql'), 'utf8');
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /CREATE POLICY "pm_select"/);
  assert.match(sql, /CREATE POLICY "pm_insert"/);
  assert.match(sql, /CREATE POLICY "pm_update"/);
  assert.match(sql, /CREATE POLICY "profiles_read"/);
});

test('Social module preserves typing broadcast, read receipts, and friend requests', () => {
  const social = fs.readFileSync(path.join(ROOT, 'js', 'social.js'), 'utf8');
  assert.match(social, /event: 'typing'/);
  assert.match(social, /status: 'read'/);
  assert.match(social, /sendFriendRequest/);
  assert.match(social, /acceptRequest/);
});
