import { jsPDF } from 'jspdf';

export async function downloadPdf(editor, name) {
  // Capture every page before yielding so switching cases cannot mix documents in one export.
  const pages = Array.from({ length: editor.pageCount }, (_, index) => editor.exportAsImage(index + 1, 'Png'));
  await Promise.all(pages.map(image => image.decode()));
  let pdf;
  for (const image of pages) {
    const width = image.naturalWidth * 0.75;
    const height = image.naturalHeight * 0.75;
    const orientation = width > height ? 'landscape' : 'portrait';
    if (pdf) pdf.addPage([width, height], orientation);
    else pdf = new jsPDF({ orientation, unit: 'pt', format: [width, height], compress: true });
    pdf.addImage(image, 'PNG', 0, 0, width, height);
  }
  pdf.save(`${name}.pdf`);
}
