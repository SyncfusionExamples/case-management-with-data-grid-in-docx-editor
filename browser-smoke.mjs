import assert from 'node:assert/strict';
const url = process.argv[2] ?? 'http://127.0.0.1:5173';
const target = await fetch('http://127.0.0.1:9225/json/new?about:blank', { method: 'PUT' }).then(result => result.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
let sequence = 0;
const errors = [];
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description);
});
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const listener = event => {
      const message = JSON.parse(event.data);
      if (message.id !== id) return;
      socket.removeEventListener('message', listener);
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    };
    socket.addEventListener('message', listener);
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception.description);
  return response.result.value;
}
try {
  await send('Runtime.enable');
  await send('Page.navigate', { url });
  for (let i = 0; i < 120 && !await evaluate('!!document.querySelector(".e-row")'); i++) await new Promise(resolve => setTimeout(resolve, 500));
  assert.equal(await evaluate('document.querySelectorAll(".e-row").length'), 5, errors.join('\n'));
  const result = await evaluate(`(async () => {
    const el = id => document.getElementById(id);
    const click = id => el(id).click();
    const stage = () => el('document-stage').textContent;
    const expect = (condition, message) => { if (!condition) throw new Error(message + ' · ' + stage() + ' · ' + el('status').textContent); };
    document.querySelector('.e-rowcell').click();
    expect(el('documents').children.length === 2, 'seed documents');
    el('new-document').requestSubmit();
    const editor = el('editor').ej2_instances[0].documentEditor;
    expect(editor.enableTrackChanges && !editor.isReadOnly, 'draft is editable and tracked');
    editor.editor.insertText('Reviewed test text');
    expect(editor.revisions.length > 0, 'tracked insertion');
    click('save');
    expect(stage() === 'Draft' && el('documents').children.length === 3, 'draft persisted');
    expect(editor.revisions.length > 0, 'tracked insertion reopened');
    editor.editor.insertText('Unsaved text');
    window.confirm = () => true;
    click('cancel');
    expect(!editor.serialize().includes('Unsaved text'), 'cancel restores snapshot');
    click('send');
    expect(stage() === 'In Review' && editor.isReadOnly, 'submitted worker view is locked');
    el('role').value = 'supervisor';
    el('role').dispatchEvent(new Event('change'));
    expect(!el('accept').hidden && el('approve').disabled, 'supervisor sees unresolved changes');
    click('accept');
    expect(editor.revisions.length === 0 && !el('approve').disabled, 'supervisor resolved revision');
    click('approve');
    expect(stage() === 'Approved' && editor.isReadOnly, 'approval saved read-only');
    const docx = await editor.saveAsBlob('Docx');
    expect(new Uint8Array(await docx.slice(0, 2).arrayBuffer()).join(',') === '80,75', 'DOCX export produced a ZIP package');
    const printed = editor.exportAsImage(1, 'Png');
    await printed.decode();
    expect(printed.naturalWidth > 0, 'approved page can be rendered');
    click('pdf');
    for(let i = 0; i < 100 && el('status').textContent !== 'PDF downloaded.'; i++) await new Promise(resolve => setTimeout(resolve, 50));
    expect(el('status').textContent === 'PDF downloaded.', 'PDF export completed');
    el('role').value = 'worker';
    el('role').dispatchEvent(new Event('change'));
    el('documents').lastElementChild.lastElementChild.click();
    expect(el('documents').children.length === 2 && el('workspace').hidden, 'confirmed deletion');
    el('new-document').requestSubmit();
    editor.editor.insertText('Supervisor should reject this text');
    click('send');
    el('role').value = 'supervisor';
    el('role').dispatchEvent(new Event('change'));
    click('reject');
    expect(editor.revisions.length === 0 && !editor.serialize().includes('Supervisor should reject this text'), 'rejection removed the tracked insertion');
    return 'Draft, save, cancel, accept/reject, approval, DOCX/PDF export and deletion passed';
  })()`);
  assert.deepEqual(errors, []);
  console.log(result);
} finally {
  socket.close();
  await fetch(`http://127.0.0.1:9225/json/close/${target.id}`);
}
