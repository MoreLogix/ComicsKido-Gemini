// Custom IndexedDB storage manager to bypass the limited 5MB localStorage browser quota.
// This supports hundreds of Megabytes or several Gigabytes of high-quality comic book stories!
import { ComicStory } from '../types';

const DB_NAME = 'ComicsSkidoDB';
const STORE_NAME = 'library';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error("Failed to open local comic database. Please make sure private browsing permits storage."));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

export async function getStoredLibrary(): Promise<ComicStory[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result || []);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (e) {
    console.error("IndexedDB getStoredLibrary failure, falling back to empty library", e);
    return [];
  }
}

export async function saveStoryToDB(story: ComicStory): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      // Ensure it has an ID
      if (!story.id) {
        story.id = 'comic_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      }

      // Check if existing record exists by ID so existing panel images are never wiped
      const getReq = store.get(story.id);
      getReq.onsuccess = () => {
        let existing = getReq.result as ComicStory | undefined;
        const commitSave = (rec?: ComicStory) => {
          if (rec) {
            // Merge panels so existing image data is never wiped by blank panel entries
            const mergedPanels = (story.panels || []).map((panel, idx) => {
              const existingPanel = rec.panels?.[idx];
              if (!panel.imageUrl && existingPanel?.imageUrl) {
                return { ...panel, imageUrl: existingPanel.imageUrl };
              }
              return panel;
            });
            story.panels = mergedPanels;

            // Merge characters so avatars and reference photos are preserved
            if (rec.characters && rec.characters.length > 0) {
              story.characters = (story.characters || []).map((char, idx) => {
                const existingChar = rec.characters?.find(c => c.name.toLowerCase() === char.name.toLowerCase()) || rec.characters?.[idx];
                return {
                  ...char,
                  drawnPortraitUrl: char.drawnPortraitUrl || existingChar?.drawnPortraitUrl,
                  photoUrls: (char.photoUrls && char.photoUrls.length > 0) ? char.photoUrls : (existingChar?.photoUrls || [])
                };
              });
            }
          }

          store.put(story);
        };

        if (existing) {
          commitSave(existing);
        } else {
          // If ID is new, check if a story with the exact same title exists to prevent duplicate overwrite loss
          const allReq = store.getAll();
          allReq.onsuccess = () => {
            const allStories = (allReq.result || []) as ComicStory[];
            const matchByTitle = allStories.find(s => s.title && s.title === story.title);
            commitSave(matchByTitle);
          };
          allReq.onerror = () => commitSave(undefined);
        }
      };

      getReq.onerror = () => {
        store.put(story);
      };

      transaction.oncomplete = () => {
        resolve();
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error("IndexedDB transaction error saving story"));
      };

      transaction.onabort = () => {
        reject(transaction.error || new Error("IndexedDB transaction aborted"));
      };
    });
  } catch (e) {
    console.error("IndexedDB saveStoryToDB failed", e);
    throw e;
  }
}

export async function deleteStoryFromDB(storyIdOrTitle: string, titleFallback?: string): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      if (storyIdOrTitle) {
        store.delete(storyIdOrTitle);
      }

      // Also cursor-scan all entries to delete any matching record by id OR title
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = (e: any) => {
        const cursor = e.target.result;
        if (cursor) {
          const val = cursor.value;
          const matchId = storyIdOrTitle && val?.id === storyIdOrTitle;
          const matchTitle = (storyIdOrTitle && val?.title === storyIdOrTitle) || 
                             (titleFallback && val?.title === titleFallback);
          if (matchId || matchTitle) {
            cursor.delete();
          }
          cursor.continue();
        }
      };

      transaction.oncomplete = () => {
        resolve();
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error("IndexedDB transaction error deleting story"));
      };

      transaction.onabort = () => {
        reject(transaction.error || new Error("IndexedDB transaction aborted"));
      };
    });
  } catch (e) {
    console.error("IndexedDB deleteStoryFromDB failed", e);
    throw e;
  }
}

export async function clearEntireLibraryFromDB(): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (e) {
    console.error("IndexedDB clearEntireLibraryFromDB failed", e);
    throw e;
  }
}

// Estimates stored bytes used by calculating string lengths in IndexedDB (UTF-16 strings roughly double byte count)
export async function calculateStorageUsage(): Promise<{ usedMB: string; percent: number; isUnlimited: boolean }> {
  try {
    const stories = await getStoredLibrary();
    let totalChars = 0;
    stories.forEach(s => {
      totalChars += JSON.stringify(s).length;
    });
    
    // Convert to MB
    const bytes = totalChars * 2;
    const usedMB = (bytes / (1024 * 1024)).toFixed(2);
    
    // Browser IndexedDB allows up to 50% of free disk space (hundreds of MBs to GBs).
    // We will show a generous 500MB scale in the UI to denote premium spacious storage.
    const quotaMB = 500;
    const percent = Math.min(Math.round((parseFloat(usedMB) / quotaMB) * 100), 100);
    
    return {
      usedMB,
      percent,
      isUnlimited: true
    };
  } catch (e) {
    return { usedMB: '0.00', percent: 0, isUnlimited: true };
  }
}
