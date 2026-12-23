// Keeps uploaded files in this browser (IndexedDB), because the prototype has no server storage.
// Every function here must be called from an event handler or effect, never during render.
const DATABASE = "care-file-vault";
const STORE = "files";

function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open file storage"));
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const vault = await openVault();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(vault.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("File storage failed"));
    });
  } finally {
    vault.close();
  }
}

export async function saveFile(id: string, file: Blob): Promise<void> {
  await run("readwrite", (store) => store.put(file, id));
}

export async function readFile(id: string): Promise<Blob | null> {
  const found = await run<unknown>("readonly", (store) => store.get(id));
  return found instanceof Blob ? found : null;
}

export async function deleteFile(id: string): Promise<void> {
  await run("readwrite", (store) => store.delete(id));
}

export async function clearFiles(): Promise<void> {
  await run("readwrite", (store) => store.clear());
}

/** Starts a browser download for a file made or stored in the page. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
