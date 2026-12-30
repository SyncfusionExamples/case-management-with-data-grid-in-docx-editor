export const templates = ['Eligibility Notice', 'Benefit Determination Letter', 'Case Summary'];
export const stages = { draft: 'Draft', review: 'In Review', approved: 'Approved' };

const rows = [
  ['Amira Patel', 'Food Assistance', 'Jordan Lee', '2026-02-03'],
  ['Mateo Rivera', 'Housing Support', 'Samira Cole', '2026-02-05'],
  ['Nora Bennett', 'Family Services', 'Casey Brooks', '2026-02-09'],
  ['Elijah Kim', 'Food Assistance', 'Jordan Lee', '2026-02-11'],
  ['Sofia Nguyen', 'Housing Support', 'Samira Cole', '2026-02-12'],
  ['Isaac Morgan', 'Family Services', 'Casey Brooks', '2026-02-16'],
  ['Leila Hassan', 'Food Assistance', 'Jordan Lee', '2026-02-18'],
  ['Gabriel Santos', 'Housing Support', 'Samira Cole', '2026-02-20'],
];

const followUp = {
  'Food Assistance': 'Keep your household and income information up to date so we can assess any changes to your food assistance.',
  'Housing Support': 'Let your worker know if your address, lease, or share of housing costs changes.',
  'Family Services': 'Contact your worker if your household’s needs change or if you need help arranging your next appointment.',
};

export function makeDocument(record, title, date, stage = stages.draft) {
  const summary = title === templates[2];
  const paragraphs = [title, `Case ${record.number} | ${date}`, summary ? `Client: ${record.client}` : `Dear ${record.client},`,
    summary ? `The case office opened this ${record.program} case on ${record.received}. ${record.worker} is assigned to verify the documents on file and record the next contact with the client.`
    : title === templates[0]
      ? `We reviewed your application for ${record.program}, received on ${record.received}. Based on the information currently on file, your household meets the program’s initial eligibility requirements.`
      : `This letter confirms the outcome of our review of your ${record.program} application, received on ${record.received}. Your case has been approved for services. Your worker will contact you to discuss the next steps and explain when services can begin.`,
    summary ? 'At the next check-in, confirm contact details and ask whether the client needs help submitting supporting records.' : followUp[record.program],
    summary ? 'Record the outcome of the check-in before sending any decision notice.' : 'If any information in this letter is incorrect or you would like the decision reviewed, contact the case office. Keep a copy of this letter for your records.',
    `Sincerely,\n${record.worker}\n${record.program} case worker`,
  ];
  return { id: crypto.randomUUID(), caseNumber: record.number, title, date, lastSaved: date, stage, sfdt: JSON.stringify({ sections: [{
    blocks: paragraphs.flatMap((text, index) => text.split('\n').map(line => ({
      paragraphFormat: { afterSpacing: index === 0 ? 10 : 7 },
      inlines: [{ text: line, characterFormat: index === 0 ? { bold: true, fontSize: 18 } : {} }],
    }))),
  }] }) };
}

export const cases = rows.map(([client, program, worker, received], index) => {
  const record = { number: `HS-${26041 + index}`, client, program, worker, received };
  record.documents = templates.slice(0, 2).map((title, i) => makeDocument(record, title, '2026-02-24',
    i === 0 ? stages.approved : index < 2 ? stages.review : stages.draft));
  return record;
});

export function caseStage(record) {
  return [stages.review, stages.draft, stages.approved].find(stage =>
    record.documents.some(document => document.stage === stage)) ?? 'No Documents';
}

export function cleanSfdt(serialized) {
  const document = JSON.parse(serialized, (key, value) => {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) return undefined;
    if (typeof value !== 'string') return value;
    const clean = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
    if (key === 'imageString' && clean && !/^data:image\/(?:png|jpeg|gif|webp|bmp);base64,[a-z\d+/=]+$/i.test(clean)) {
      throw new Error('Use a local raster image (PNG, JPEG, GIF, WebP or BMP).');
    }
    if (key === 'text' && /^\s*HYPERLINK\s+"?\s*(?:javascript|data|vbscript|file):/i.test(clean)) {
      throw new Error('Remove the unsafe hyperlink before saving.');
    }
    return clean;
  });
  if (!Array.isArray(document.sections)) throw new Error('Expected uncompressed editor content.');
  return JSON.stringify(document);
}
