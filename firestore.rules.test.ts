import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}[\s\S]*?allow read, write: if false;/);
});

test('firestore.rules covers all 4 blueprint collections with validation helpers', () => {
  for (const col of ['products', 'orders', 'storeConfig', 'admins']) {
    assert.match(rulesText, new RegExp(`match /${col}/\\{`));
  }
  assert.match(rulesText, /function isValidProduct\(data\)/);
  assert.match(rulesText, /function isValidOrder\(data\)/);
  assert.match(rulesText, /function isValidStoreConfig\(data\)/);
  assert.match(rulesText, /function isValidAdmin\(data, docUid\)/);
});

test('firestore.rules prevents email spoofing, guest identity forgery, and order status shortcutting', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /incoming\(\)\.status == 'pending_verification'/);
  assert.match(rulesText, /incoming\(\)\.stockDeducted == false/);
  assert.match(rulesText, /request\.auth == null && incoming\(\)\.userId == ''/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(\['status', 'stockDeducted', 'adminNote', 'updatedAt'\]\)/);
});

test('firestore.rules enforces PII isolation on orders list & get', () => {
  assert.match(rulesText, /allow list: if \(isVerifiedUser\(\) && existing\(\)\.userId == request\.auth\.uid\) \|\| isAdmin\(\);/);
});

test('firestore.rules includes baasankhuu1470@gmail.com as verified bootstrap admin', () => {
  assert.match(rulesText, /function isBootstrapAdminEmail\(\)[\s\S]*?'baasankhuu1470@gmail\.com'/);
  assert.match(rulesText, /function isAdmin\(\)[\s\S]*?isBootstrapAdminEmail\(\)/);
});
