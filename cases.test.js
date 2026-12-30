import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, caseStage, cleanSfdt, stages } from './cases.js';

test('eight fictional cases across three programs include sixteen merged notices and letters', () => {
  assert.equal(cases.length, 8);
  assert.equal(new Set(cases.map(item => item.program)).size, 3);
  assert.equal(new Set(cases.flatMap(item => item.documents.map(doc => doc.id))).size, 16);
  for (const item of cases) {
    assert.equal(item.documents.length, 2);
    for (const doc of item.documents) {
      const text = JSON.parse(doc.sfdt).sections[0].blocks.map(block => block.inlines[0].text).join('\n');
      for (const field of [item.client, item.number, item.worker, item.program, item.received, doc.date]) assert.ok(text.includes(field));
    }
  }
});

test('case stage reflects the document with outstanding work first', () => {
  assert.equal(caseStage(cases[0]), stages.review);
  assert.equal(caseStage(cases[2]), stages.draft);
  assert.equal(caseStage({ documents: [{ stage: stages.approved }] }), stages.approved);
  assert.equal(caseStage({ documents: [] }), 'No Documents');
});

test('SFDT cleaner preserves formatting and revisions while removing invalid controls and unsafe keys', () => {
  const content = cleanSfdt('{"sections":[{"text":"A\\u0000B\\nC","__proto__":{"polluted":true},"characterFormat":{"bold":true},"revisionIds":["r1"]}],"revisions":[{"revisionId":"r1"}]}');
  assert.deepEqual(JSON.parse(content), { sections: [{ text: 'AB\nC', characterFormat: { bold: true }, revisionIds: ['r1'] }], revisions: [{ revisionId: 'r1' }] });
  assert.throws(() => cleanSfdt('{"sfdt":"compressed"}'));
});
