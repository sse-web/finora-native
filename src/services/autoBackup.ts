import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

const AUTO_BACKUP_FILENAME = 'finora_auto_backup.json';

function parseFolderLabel(uri: string): string {
  try {
    const decoded = decodeURIComponent(uri);
    const afterColon = decoded.includes(':') ? decoded.split(':').pop() || decoded : decoded;
    const clean = afterColon.replace(/^\/+/, '').trim();
    return clean || 'Selected Folder';
  } catch {
    return 'Selected Folder';
  }
}

export async function pickAutoBackupFolder(): Promise<{
  granted: boolean;
  directoryUri: string | null;
  folderLabel: string;
  unsupported?: boolean;
}> {
  if (Platform.OS !== 'android' || !FileSystem.StorageAccessFramework) {
    return {
      granted: false,
      directoryUri: null,
      folderLabel: '',
      unsupported: true,
    };
  }
  try {
    const perm = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!perm.granted || !perm.directoryUri) {
      return { granted: false, directoryUri: null, folderLabel: '' };
    }
    return {
      granted: true,
      directoryUri: perm.directoryUri,
      folderLabel: parseFolderLabel(perm.directoryUri),
    };
  } catch {
    return { granted: false, directoryUri: null, folderLabel: '' };
  }
}

export async function writeAutoBackupFile(
  directoryUri: string,
  existingFileUri: string | null | undefined,
  jsonPayload: string
): Promise<{ ok: boolean; fileUri: string | null; savedAt: string }> {
  const savedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (Platform.OS !== 'android' || !FileSystem.StorageAccessFramework) {
    return { ok: false, fileUri: existingFileUri || null, savedAt };
  }

  const saf = FileSystem.StorageAccessFramework;

  // 1. Try overwriting the previously created file URI directly
  if (existingFileUri) {
    try {
      await saf.writeAsStringAsync(existingFileUri, jsonPayload, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      return { ok: true, fileUri: existingFileUri, savedAt };
    } catch {
      // File may have been deleted or renamed by user; fall through to find/create
    }
  }

  // 2. Check if finora_auto_backup.json already exists in the chosen folder
  try {
    const entries = await saf.readDirectoryAsync(directoryUri);
    const match = entries.find((u) => {
      try {
        return decodeURIComponent(u).toLowerCase().endsWith(AUTO_BACKUP_FILENAME);
      } catch {
        return u.toLowerCase().includes('finora_auto_backup');
      }
    });
    if (match) {
      await saf.writeAsStringAsync(match, jsonPayload, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      return { ok: true, fileUri: match, savedAt };
    }
  } catch {
    // Proceed to create file
  }

  // 3. Create new file in user-selected folder and write JSON
  try {
    const createdUri = await saf.createFileAsync(
      directoryUri,
      AUTO_BACKUP_FILENAME,
      'application/json'
    );
    await saf.writeAsStringAsync(createdUri, jsonPayload, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return { ok: true, fileUri: createdUri, savedAt };
  } catch {
    return { ok: false, fileUri: null, savedAt };
  }
}
