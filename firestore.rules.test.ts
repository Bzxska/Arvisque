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

test('firestore.rules covers all blueprint collections with validation helpers', () => {
  for (const col of ['products', 'pastWorks', 'bulkOrders', 'orderStatusIndex', 'orders', 'storeConfig', 'admins', 'adminEmails']) {
    assert.match(rulesText, new RegExp(`match /${col}/\\{`));
  }
  assert.match(rulesText, /function isValidProduct\(data\)/);
  assert.match(rulesText, /function isValidPastWork\(data\)/);
  assert.match(rulesText, /function isValidBulkOrder\(data\)/);
  assert.match(rulesText, /function isValidOrderTrackingSnapshot\(data, docOrderNumber\)/);
  assert.match(rulesText, /function isValidOrder\(data\)/);
  assert.match(rulesText, /function isValidStoreConfig\(data\)/);
  assert.match(rulesText, /function isValidAdmin\(data, docUid\)/);
  assert.match(rulesText, /match \/pastWorks\/\{workId\}[\s\S]*?isValidPastWork\(incoming\(\)\)[\s\S]*?isAdmin\(\)/);
});

test('firestore.rules prevents email spoofing, guest identity forgery, and bulk order status shortcutting', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /incoming\(\)\.status == 'quote_requested'/);
  assert.match(rulesText, /incoming\(\)\.status == 'pending_verification'/);
  assert.match(rulesText, /incoming\(\)\.stockDeducted == false/);
  assert.match(rulesText, /request\.auth == null && incoming\(\)\.userId == ''/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(\['status', 'adminNote', 'updatedAt'\]\)/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(\['status', 'stockDeducted', 'adminNote', 'updatedAt'\]\)/);
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/bulkOrders\/\$\(incoming\(\)\.orderId\)\)/);
});

test('firestore.rules enforces PII isolation on bulkOrders, orders, and list-denial on orderStatusIndex', () => {
  const matches = rulesText.match(
    /allow list: if \(isVerifiedUser\(\) && existing\(\)\.userId == request\.auth\.uid\) \|\| isAdmin\(\);/g
  );
  assert.ok(matches && matches.length >= 2);
  assert.match(rulesText, /match \/orderStatusIndex\/\{orderNumber\}[\s\S]*?allow list: if false;/);
});

test('firestore.rules includes baasankhuu1470@gmail.com as verified bootstrap admin', () => {
  assert.match(rulesText, /function isBootstrapAdminEmail\(\)[\s\S]*?'baasankhuu1470@gmail\.com'/);
  assert.match(rulesText, /function isAdmin\(\)[\s\S]*?isBootstrapAdminEmail\(\)/);
});

test('firestore.rules enforces phone-partitioned tracking isolation and validation on phoneOrders', () => {
  assert.match(rulesText, /function isValidPhoneDigits\(phone\)/);
  assert.match(rulesText, /function isValidPhoneOrderTrackingEntry\(data, phoneDigits, docOrderId\)/);
  assert.match(
    rulesText,
    /match \/phoneOrders\/\{phoneDigits\}\/entries\/\{orderId\}[\s\S]*?allow list: if isValidPhoneDigits\(phoneDigits\) && existing\(\)\.phoneKey == phoneDigits;/
  );
  assert.match(
    rulesText,
    /match \/phoneOrders\/\{phoneDigits\}\/entries\/\{orderId\}[\s\S]*?existsAfter\(\/databases\/\$\(database\)\/documents\/bulkOrders\/\$\(orderId\)\)/
  );
});
