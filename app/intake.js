// Where the visitor's file comes from: a button, or dropped anywhere in the window.
/** What was dropped, along with the contents of folders: a Mixamo set is easy to drag as a whole. */
async function inside(data) {
  const out = [], walk = async (entry) => {
    if (entry.isFile) { out.push(await new Promise((ok, no) => { entry.file(ok, no); })); return; }
    const reader = entry.createReader(); for (let some; (some = await new Promise((ok, no) => { reader.readEntries(ok, no); })).length;) for (const e of some) await walk(e);
  };
  const files = [...data.files], entries = [...data.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean); if (!entries.some((e) => e.isDirectory)) return files;
  for (const e of entries) await walk(e); return out;
}
/** take(files) */
export function createIntake(input, veil, take) {
  let deep = 0; const files = (e) => [...e.dataTransfer?.types ?? []].includes('Files'), hide = () => { deep = 0; veil.hidden = true; };
  input.onchange = () => { const files = [...input.files]; input.value = ''; if (files.length) take(files); };
  window.addEventListener('dragenter', (e) => { if (files(e)) { e.preventDefault(); deep++; veil.hidden = false; } });
  window.addEventListener('dragover', (e) => { if (files(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  window.addEventListener('dragleave', (e) => { if (files(e) && --deep <= 0) hide(); });
  window.addEventListener('drop', (e) => { if (!files(e)) return; e.preventDefault(); hide(); inside(e.dataTransfer).then((list) => { if (list.length) take(list); }); });
  return { ask: () => input.click() };
}
