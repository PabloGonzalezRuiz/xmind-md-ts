/* global JSZip, fflate, document */
async function probe() {
  const entries = {
    'content.json': fflate.strToU8(JSON.stringify([{ id: 's', rootTopic: { id: 'r', title: 'Árbol' } }])),
    'resources/demo.bin': Uint8Array.of(0, 1, 128, 255),
  };
  const equal = (actual, expected) => actual.length === expected.length && actual.every((v, i) => v === expected[i]);
  const js = new JSZip();
  for (const [name, bytes] of Object.entries(entries)) js.file(name, bytes, { createFolders: false });
  const archive = await js.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const readF = fflate.unzipSync(archive);
  const readJ = await JSZip.loadAsync(fflate.zipSync(entries), { checkCRC32: true });
  for (const [name, bytes] of Object.entries(entries)) {
    if (!equal(readF[name], bytes) || !equal(await readJ.file(name).async('uint8array'), bytes)) throw new Error('Diferencia de bytes');
  }
  document.body.dataset.result = 'pass';
  document.body.textContent = '2 cruces ZIP en navegador; 2 entradas exactas por cruce';
}
probe().catch((error) => {
  document.body.dataset.result = 'fail';
  document.body.textContent = String(error);
});
