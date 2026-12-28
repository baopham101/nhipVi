import { ArchiveError, checkSize } from '../services/backup';
export async function saveFile(name: string, raw: string, mime: string) {
  const url = URL.createObjectURL(new Blob([raw], { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'Đã yêu cầu tải tệp. Kiểm tra mục tải xuống của trình duyệt.';
}
export async function pickArchive() {
  const file = await new Promise<File | undefined>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => resolve(input.files?.[0]);
    input.oncancel = () => resolve(undefined);
    input.click();
  });
  if (!file) return null;
  checkSize(file.size);
  return file.text();
}
export async function readImage(uri: string) {
  if (uri.startsWith('data:')) return uri;
  if (!uri.startsWith('blob:'))
    throw new ArchiveError('Không đọc được ảnh đính kèm.');
  const blob = await (await fetch(uri)).blob();
  checkSize(blob.size);
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
