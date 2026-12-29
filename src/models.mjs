// Serves models at /models/..., the address the app asks for. Files live in app/models: <id>.glb, <id>.json with the clips, and <id>-<Coat>.png when a coat is a separate picture.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const folder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app/models');

export const model = (name) => readFile(path.join(folder, name));
