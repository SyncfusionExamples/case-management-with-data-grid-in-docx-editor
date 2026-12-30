# Syncfusion® DOCX Editor – case management

## Introduction

This standalone JavaScript sample uses the Syncfusion Essential JS 2 DataGrid and DOCX Editor. It includes eight fictional cases across three programs and sixteen generated notices and letters. It needs no database, conversion service, or backend URL.

## How to Run the Sample

From this folder, with Node.js 20.19+ or 22.12+ and npm:

```bash
npm install
npm run dev
```

## Project Features

1. In the case grid, use Search, sort a column, or filter by program or stage. Select a case to see its documents.
2. As **Case worker**, choose a template and select **New Document**. The editor fills in the client's name, case number, program, worker, and dates. Edit the text with tracking on, then select **Save**. **Cancel** restores the last saved copy or closes a new unsaved draft.
3. Select **Send for Review** to save the document and lock it for the case worker. Switch **View as** to **Supervisor**. Use **Previous Change** and **Next Change** to locate revisions, then accept or reject each one. **Approve** saves the final read-only copy once no revisions remain.
4. From an approved document, select **Download DOCX**, **Download PDF**, or **Print**. PDF download renders pages locally as images, so PDF text is not selectable or searchable.
5. As case worker, select **Delete** next to a document and confirm removal from the case list.

The role selector demonstrates the workflow. It is not authentication or authorization. The app keeps changes for the current page session only. Reloading resets the fictional data. External clipboard content is pasted as plain text. Before saving, the app cleans the editor's SFDT JSON (Syncfusion's editable document format) without discarding revision metadata.

## Resources
 
- **Product page:** [Syncfusion Blazor DOCX Editor](https://www.syncfusion.com/docx-editor-sdk/blazor-docx-editor?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples)
- **Documentation:** [Syncfusion Blazor DOCX Editor - Documentation](https://help.syncfusion.com/document-processing/word/word-processor/blazor/overview?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples)
- **Online demo:** [Syncfusion Blazor DOCX Editor - Online demo](https://document.syncfusion.com/demos/docx-editor/blazor-server/document-editor/default-functionalities?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples)
 
## Support and feedback
 
For any other queries, reach our [Syncfusion support team](https://support.syncfusion.com/?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples) or post the queries through the [community forums](https://www.syncfusion.com/forums?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples). 

Request new feature through [Syncfusion feedback portal](https://www.syncfusion.com/feedback?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples).
 
## License
 
This is a commercial product and requires a paid license for possession or use. Syncfusion's licensed software, including this component, is subject to the terms and conditions of [Syncfusion's EULA](https://www.syncfusion.com/license/studio/35.1.37/syncfusion_essential_studio_eula.pdf?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples). You can purchase a license [here](https://www.syncfusion.com/sales/products?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples) or start a free 30-day trial [here](https://www.syncfusion.com/account/manage-trials/start-trials?utm_source=github&utm_medium=listing&utm_campaign=github-github-documenteditor-examples).

