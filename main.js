import { Grid, Page, Sort, Filter, Search, Toolbar } from '@syncfusion/ej2-grids';
import { DocumentEditorContainer, Ribbon } from '@syncfusion/ej2-documenteditor';
import '@syncfusion/ej2-documenteditor/all-modules';
import { cases, templates, stages, makeDocument, caseStage, cleanSfdt } from './cases.js';
import { downloadPdf } from './pdf.js';
import '@syncfusion/ej2-material3-theme/styles/material3.css';
import './style.css';

const ui = id => document.getElementById(id);
const status = message => { ui('status').textContent = message; };
let record, saved, pending, editor, dirty = false, loading = false, revisionIndex = 0;
let role = 'worker';

Grid.Inject(Page, Sort, Filter, Search, Toolbar);
const gridRows = cases.map(item => ({ ...item, stage: caseStage(item) }));
const grid = new Grid({
  dataSource: gridRows, allowPaging: true, allowSorting: true, allowFiltering: true,
  pageSettings: { pageSize: 5 }, filterSettings: { type: 'Menu' }, toolbar: ['Search'],
  columns: [
    { field: 'number', headerText: 'Case number', isPrimaryKey: true, width: 130 },
    { field: 'client', headerText: 'Client', width: 160 },
    { field: 'program', headerText: 'Program', width: 160 },
    { field: 'stage', headerText: 'Stage', width: 135 },
    { field: 'worker', headerText: 'Assigned worker', width: 160 },
    { field: 'received', headerText: 'Opened on', width: 130 },
  ],
  rowSelecting: args => { if (args.data.number !== record?.number && !canLeave()) args.cancel = true; },
  rowSelected: args => {
    if (args.data.number === record?.number) return;
    record = cases.find(item => item.number === args.data.number);
    closeDocument();
    renderCase();
  },
});
grid.appendTo('#grid');

for (const title of templates) ui('template').add(new Option(title, title));
const current = () => pending ?? saved;
const drafting = () => role === 'worker' && current()?.stage === stages.draft;
const reviewing = () => role === 'supervisor' && current()?.stage === stages.review;

function canLeave() {
  return !(dirty || pending) || window.confirm('Discard unsaved document changes?');
}

function closeDocument() {
  saved = pending = undefined;
  dirty = false;
  ui('workspace').hidden = true;
}

function renderCase() {
  ui('case-panel').hidden = false;
  ui('case-title').textContent = `${record.number} · ${record.client}`;
  ui('case-details').textContent = `${record.program} · Assigned to ${record.worker}`;
  ui('new-document').hidden = role !== 'worker';
  ui('documents').replaceChildren(...record.documents.map(item => {
    const row = document.createElement('li');
    const open = document.createElement('button');
    open.textContent = item.title;
    if (saved === item) open.setAttribute('aria-current', 'true');
    open.onclick = () => {
      if (saved === item && !pending) return;
      if (!canLeave()) return;
      pending = undefined;
      saved = item;
      loadDocument();
      renderCase();
    };
    const badge = document.createElement('span');
    badge.textContent = `${item.stage} · Last saved ${new Date(item.lastSaved).toLocaleString(undefined, { dateStyle: 'medium', timeZone: 'UTC' })}`;
    row.append(open, badge);
    if (role === 'worker') {
      const remove = document.createElement('button');
      remove.textContent = 'Delete';
      remove.setAttribute('aria-label', `Delete ${item.title}`);
      remove.onclick = () => {
        if (!window.confirm(`Delete ${item.title} from ${record.number}?`)) return;
        record.documents.splice(record.documents.indexOf(item), 1);
        if (saved === item) closeDocument();
        refreshStage();
        renderCase();
        status('Document deleted.');
      };
      row.append(remove);
    }
    return row;
  }));
}

function refreshStage() {
  gridRows.find(item => item.number === record.number).stage = caseStage(record);
  grid.refresh();
}

function loadDocument() {
  ui('workspace').hidden = false;
  loading = true;
  try {
    if (!editor) {
      DocumentEditorContainer.Inject(Ribbon);
      const container = new DocumentEditorContainer({
        height: '660px', toolbarMode: 'Ribbon', enableToolbar: true, enableLocalPaste: true,
        enableSpellCheck: false, showPropertiesPane: false, fileMenuItems: [],
        beforeXmlHttpRequestSend: args => { args.cancel = true; },
        requestNavigate: args => { args.isHandled = true; },
        beforeAcceptRejectChanges: args => { if (!reviewing()) args.cancel = true; },
        contentChange: () => { if (!loading && (drafting() || reviewing())) dirty = true; },
      });
      container.appendTo('#editor');
      editor = container.documentEditor;
      editor.documentEditorSettings.optimizeSfdt = false;
      editor.element.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'KeyE') {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, true);
      editor.element.addEventListener('paste', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (drafting()) editor.editor.insertText(event.clipboardData.getData('text/plain'));
      }, true);
    }
    editor.open(current().sfdt);
    editor.currentUser = role === 'worker' ? record.worker : 'Case Supervisor';
    editor.enableTrackChanges = drafting();
    editor.showRevisions = true;
    editor.isReadOnly = !drafting();
  } finally {
    loading = dirty = false;
  }
  revisionIndex = 0;
  renderDocument();
}

function renderDocument() {
  const item = current();
  const count = editor.revisions.length;
  ui('document-title').textContent = item.title;
  ui('document-stage').textContent = `${item.stage}${pending ? ' · Not yet saved' : ''}`;
  const approved = item.stage === stages.approved;
  const visible = { save: drafting(), cancel: drafting() || reviewing(), send: drafting(), approve: reviewing(),
    previous: reviewing() && count > 0, next: reviewing() && count > 0,
    accept: reviewing() && count > 0, reject: reviewing() && count > 0, docx: approved, pdf: approved, print: approved };
  for (const [id, show] of Object.entries(visible)) ui(id).hidden = !show;
  ui('approve').disabled = count > 0;
  ui('revision-info').textContent = reviewing() ? (count ? `Change ${revisionIndex + 1} of ${count}. Resolve all changes before approving.` : 'No unresolved changes.') : '';
}

function save(stage, message) {
  try {
    const sfdt = cleanSfdt(editor.serialize());
    Object.assign(current(), { sfdt, stage, lastSaved: new Date().toISOString() });
    if (pending) record.documents.push(pending);
    saved = current();
    pending = undefined;
    loadDocument();
    refreshStage();
    renderCase();
    status(message);
  } catch (error) {
    status(`Could not save: ${error.message}`);
  }
}

ui('new-document').onsubmit = event => {
  event.preventDefault();
  if (role !== 'worker' || !canLeave()) return;
  saved = undefined;
  pending = makeDocument(record, ui('template').value, new Date().toISOString().slice(0, 10));
  loadDocument();
  renderCase();
};
ui('role').onchange = event => {
  if (!canLeave()) { event.target.value = role; return; }
  role = event.target.value;
  if (pending) closeDocument();
  if (saved) loadDocument();
  if (record) renderCase();
};
ui('save').onclick = () => save(stages.draft, 'Draft saved.');
ui('send').onclick = () => save(stages.review, 'Saved and sent for review. Switch to Supervisor to review it.');
ui('cancel').onclick = () => {
  if (!canLeave()) return;
  if (saved) loadDocument(); else closeDocument();
  renderCase();
  status('Unsaved changes discarded.');
};

function moveRevision(offset) {
  const count = editor.revisions.length;
  revisionIndex = (revisionIndex + offset + count) % count;
  editor.revisions.get(revisionIndex).select();
  renderDocument();
}
function resolveRevision(action) {
  editor.isReadOnly = false;
  try { editor.revisions.get(revisionIndex)[action](); }
  finally { editor.isReadOnly = true; }
  dirty = true;
  revisionIndex = Math.min(revisionIndex, Math.max(0, editor.revisions.length - 1));
  if (editor.revisions.length) moveRevision(0); else renderDocument();
}
ui('previous').onclick = () => moveRevision(-1);
ui('next').onclick = () => moveRevision(1);
ui('accept').onclick = () => resolveRevision('accept');
ui('reject').onclick = () => resolveRevision('reject');
ui('approve').onclick = () => { if (reviewing() && !editor.revisions.length) save(stages.approved, 'Document approved and saved.'); };
const fileName = () => `${record.number} - ${saved.title}`;
ui('docx').onclick = () => editor.save(fileName(), 'Docx');
ui('print').onclick = () => editor.print();
ui('pdf').onclick = async () => {
  try { await downloadPdf(editor, fileName()); status('PDF downloaded.'); }
  catch (error) { status(`Could not download PDF: ${error.message}`); }
};
