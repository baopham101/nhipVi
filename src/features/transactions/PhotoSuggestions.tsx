import { FormInput } from '../../components/KeyboardForm';
import { useState } from 'react';
import { View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { Action, AppText, styles as s } from '../../components/common';
import { useColors } from '../../theme/Appearance';
import { typography } from '../../theme';
import { dateLabel } from '../../services/cycle';
import { money } from '../../services/ledger';
import { suggestions, type Suggestion } from '../../services/ocr';
import { types } from '../../services/transactions';
import { useSession } from '../../store';

const reader = requireOptionalNativeModule<{
  read: (uri: string) => Promise<string>;
}>('OceanOcr');
interface Props {
  images: string[];
  apply: (row: Suggestion) => void;
}
export function PhotoSuggestions({ images, apply }: Props) {
  const c = useColors();
  const { catalog, hidden } = useSession((state) => state);
  const [rows, setRows] = useState<{ row: Suggestion; image: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [text, setText] = useState('');
  const [choice, choose] = useState(-1);
  async function scan() {
    if (busy) return;
    setBusy(true);
    setRows([]);
    choose(-1);
    setMessage('');
    const results: typeof rows = [];
    const failed: number[] = [];
    try {
      for (const [i, uri] of (reader ? images : ['']).entries()) {
        try {
          const lines = suggestions(
            reader ? await reader.read(uri) : text,
            catalog,
          );
          if (!lines.length) failed.push(i + 1);
          for (const row of lines) results.push({ row, image: i + 1 });
        } catch {
          failed.push(i + 1);
        }
      }
      setRows(results);
      if (failed.length)
        setMessage(
          (reader
            ? 'Không đọc được số tiền ở ảnh ' + failed.join(', ')
            : 'Không tìm thấy số tiền') +
            '. Hãy kiểm tra lại hoặc nhập tay bên dưới.',
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {!reader && (
        <>
          <AppText variant="detail" color={c.sub}>
            Bản này chưa đọc trực tiếp được ảnh. Bạn có thể dán nội dung hóa đơn
            để lấy gợi ý.
          </AppText>
          <FormInput
            multiline
            maxLength={4000}
            value={text}
            onChangeText={(v) => {
              setText(v);
              setRows([]);
              setMessage('');
            }}
            accessibilityLabel="Nội dung hóa đơn"
            placeholder="Dán nội dung hóa đơn"
            placeholderTextColor={c.sub}
            style={[
              typography.label,
              {
                color: c.ink,
                borderWidth: 1,
                borderColor: c.line,
                borderRadius: 12,
                padding: 12,
                minHeight: 64,
                maxHeight: 128,
              },
            ]}
          />
        </>
      )}
      <Action
        disabled={busy || (!reader && !text.trim())}
        onPress={scan}
        style={[
          s.center,
          { backgroundColor: c.foam, minHeight: 46, borderRadius: 12 },
        ]}
      >
        <AppText variant="value" color={c.lagoon}>
          {busy
            ? 'Đang đọc…'
            : reader
              ? 'Đọc ảnh trên thiết bị'
              : 'Tìm giao dịch'}
        </AppText>
      </Action>
      {!!message && (
        <AppText variant="detail" color={c.amber}>
          {message}
        </AppText>
      )}
      {!!rows.length && (
        <AppText variant="detail" color={c.sub}>
          Chọn một khoản để điền vào biểu mẫu. Kiểm tra lại ngày, ví và danh mục
          trước khi lưu.
        </AppText>
      )}
      {rows.map(({ row, image }, i) => (
        <Action
          key={i}
          accessibilityState={{ selected: i === choice }}
          onPress={() => {
            choose(i);
            apply(row);
          }}
          style={{
            padding: 12,
            gap: 4,
            borderRadius: 12,
            backgroundColor: i === choice ? c.foam : c.canvas,
          }}
        >
          <View style={s.row}>
            <AppText variant="value" style={s.flex}>
              {reader ? 'Ảnh ' + image + ' · ' : ''}
              {types[row.type]}
            </AppText>
            <AppText variant="strong" color={c.link}>
              {money(row.amount, hidden)}
            </AppText>
          </View>
          <AppText variant="caption" color={c.sub}>
            {row.date ? dateLabel(row.date) : 'Kiểm tra ngày'} ·{' '}
            {row.category?.name ?? 'Kiểm tra danh mục'}
          </AppText>
          <AppText variant="link" color={c.link}>
            {i === choice ? 'Đã điền bên dưới' : 'Dùng gợi ý này'}
          </AppText>
        </Action>
      ))}
    </>
  );
}
