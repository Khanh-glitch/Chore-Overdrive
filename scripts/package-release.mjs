/** Put the generated build into the offline source entry without modifying the runtime. */
import {copyFile,mkdir} from 'node:fs/promises';import {fileURLToPath} from 'node:url';import {join} from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));await mkdir(join(root,'play'),{recursive:true});await copyFile(join(root,'dist/index.html'),join(root,'play/index.html'));
