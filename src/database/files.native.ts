import { Directory, File } from 'expo-file-system';
import { ArchiveError, checkSize } from '../services/backup';
export async function saveFile(name: string, raw: string, mime: string) {
  const folder = await Directory.pickDirectoryAsync();
  const file = folder.createFile(name, mime);
  await file.write(raw);
  return 'Đã lưu ' + name + ' vào thư mục đã chọn.';
}
export async function pickArchive() {
  const selection = await File.pickFileAsync({ mimeTypes: 'application/json' });
  if (selection.canceled) return null;
  checkSize(selection.result.size);
  return selection.result.text();
}
export async function readImage(uri: string) {
  if (uri.startsWith('data:')) return uri;
  if (!uri.startsWith('file://') && !uri.startsWith('content://'))
    throw new ArchiveError('Không đọc được ảnh đính kèm.');
  const file = new File(uri);
  checkSize(file.size);
  const base64 = await file.base64();
  const ext = uri.split('.').pop()?.toLowerCase();
  const type = base64.startsWith('/9j/')
    ? 'jpeg'
    : base64.startsWith('iVBOR')
      ? 'png'
      : base64.startsWith('R0lGOD')
        ? 'gif'
        : base64.startsWith('UklGR')
          ? 'webp'
          : ext;
  return 'data:image/' + type + ';base64,' + base64;
}
