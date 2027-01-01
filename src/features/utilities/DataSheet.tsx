import { useState } from 'react';
import { Platform, View } from 'react-native';
import {
  Action,
  AppButton,
  AppText,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import {
  actions,
  localStorageEnabled,
  useAppDispatch,
  useSession,
} from '../../store';
import {
  ArchiveError,
  createArchive,
  parseArchive,
  type Archive,
} from '../../services/backup';
import { transactionsCsv } from '../../services/csv';
import { hasPremium } from '../../services/accountState';
import { cycleFor, dateLabel, localDate } from '../../services/cycle';
import { pickArchive, readImage, saveFile } from '../../database/files';
import { useColors } from '../../theme/Appearance';

interface Props {
  mode: 'backup' | 'csv';
  close: () => void;
}
export function DataSheet({ mode, close }: Props) {
  const c = useColors();
  const state = useSession((s) => s);
  const dispatch = useAppDispatch();
  const [archive, preview] = useState<Archive | null>(null);
  const [busy, lock] = useState(false);
  const [message, notify] = useState('');
  const [failed, fail] = useState(false);
  const [scope, choose] = useState(0);
  const csv = mode === 'csv';
  const period = cycleFor(state.today, state.day, scope === 2 ? -1 : 0);
  const entries = scope
    ? state.entries.filter(
        (e) => e.date >= period.start && e.date < period.next,
      )
    : state.entries;
  const data = archive?.data ?? state;
  const images = [
    ...data.entries,
    ...data.schedules.map((s) => s.template),
  ].reduce((total, e) => total + (e.images?.length ?? 0), 0);
  async function run(task: () => Promise<string>) {
    if (busy) return;
    lock(true);
    notify('');
    fail(false);
    try {
      notify(await task());
    } catch (err) {
      fail(true);
      notify(
        err instanceof ArchiveError
          ? err.message
          : 'Không thể hoàn tất. Hãy kiểm tra tệp, quyền truy cập và dung lượng trống.',
      );
    } finally {
      lock(false);
    }
  }
  async function save() {
    if (csv && !hasPremium()) return 'Bạn cần Premium để xuất CSV.';
    const name =
      'NhipVi-' + (state.demo ? 'mau-' : '') + localDate() + '-' + Date.now();
    const raw = csv
      ? transactionsCsv({ ...state, entries })
      : await createArchive(state, localDate(), state.demo, readImage);
    return saveFile(
      name + (csv ? '.csv' : '.json'),
      raw,
      csv ? 'text/csv' : 'application/json',
    );
  }
  async function load() {
    const raw = await pickArchive();
    if (raw !== null) preview(parseArchive(raw, state.demo));
    return '';
  }
  function restore() {
    if (!archive) return;
    if (dispatch(actions.restore(archive.data))) {
      preview(null);
      notify('Đã khôi phục sổ và cài đặt chu kỳ.');
      fail(false);
    }
  }
  return (
    <Sheet
      close={() => {
        if (!busy) close();
      }}
      title={
        archive
          ? 'Xác nhận khôi phục'
          : csv
            ? 'Xuất CSV'
            : 'Sao lưu và khôi phục'
      }
    >
      {csv && (
        <View style={[s.row, { flexWrap: 'wrap' }]}>
          {['Tất cả', 'Kỳ lương này', 'Kỳ trước'].map((title, i) => (
            <Action
              key={title}
              disabled={busy}
              accessibilityState={{ selected: i === scope }}
              onPress={() => {
                choose(i);
                notify('');
              }}
              style={[
                s.center,
                s.flex,
                {
                  minHeight: 44,
                  borderRadius: 12,
                  backgroundColor: scope === i ? c.action : c.canvas,
                },
              ]}
            >
              <AppText variant="small" color={scope === i ? c.onAction : c.sub}>
                {title}
              </AppText>
            </Action>
          ))}
        </View>
      )}
      <View
        style={{
          padding: 16,
          backgroundColor: c.tint,
          borderRadius: 16,
          gap: 6,
        }}
      >
        <AppText variant="value" color={c.link}>
          {archive
            ? 'Bản sao ngày ' + dateLabel(archive.created)
            : csv && scope
              ? dateLabel(period.start) + ' – ' + dateLabel(period.end)
              : state.demo
                ? 'Sổ minh họa'
                : 'Sổ cá nhân'}
        </AppText>
        <AppText variant="title">
          {csv ? entries.length : data.entries.length} giao dịch
        </AppText>
        {csv ? (
          <AppText variant="detail">
            Bao gồm chuyển tiền nội bộ. Số tiền tính bằng đồng, không kèm ảnh.
          </AppText>
        ) : (
          <>
            <AppText variant="detail">
              {data.accounts.length} ví · {data.catalog.length} danh mục ·{' '}
              {images} ảnh
            </AppText>
            <AppText variant="detail">
              {data.budgets.length} quy tắc ngân sách · {data.schedules.length}{' '}
              lịch định kỳ
            </AppText>
            <AppText variant="detail">
              {data.goals.length} mục tiêu tiết kiệm · Kỳ lương bắt đầu ngày{' '}
              {data.day} hằng tháng
            </AppText>
            <AppText variant="detail">
              Ví mặc định ·{' '}
              {data.accounts.find((w) => w.id === data.defaultWalletId)?.name ??
                'Tự động'}
            </AppText>
          </>
        )}
      </View>
      {!localStorageEnabled && (
        <AppText variant="caption" color={c.sub}>
          Thay đổi trong ứng dụng chỉ lưu trong phiên này.
        </AppText>
      )}
      {archive ? (
        <View style={{ gap: 12 }}>
          <AppText variant="strong" color={c.negative}>
            Thay thế toàn bộ sổ hiện tại?
          </AppText>
          <AppText variant="label">
            Sổ hiện tại có {state.entries.length} giao dịch và{' '}
            {state.goals.length} mục tiêu. Các khoản, mục tiêu và ảnh không có
            trong bản sao sẽ bị xóa. Hãy sao lưu sổ hiện tại trước khi tiếp tục.
          </AppText>
          <AppButton
            style={{ backgroundColor: c.destructive }}
            onPress={restore}
          >
            Xác nhận thay thế
          </AppButton>
          <Action
            style={[s.center, { minHeight: 44 }]}
            onPress={() => preview(null)}
          >
            <AppText color={c.link} variant="value">
              Giữ sổ hiện tại
            </AppText>
          </Action>
        </View>
      ) : (
        <>
          <AppText variant="detail" color={c.amber}>
            Tệp chưa mã hóa và chứa cả số tiền đang ẩn. Hãy lưu ở nơi riêng tư.
          </AppText>
          <AppText variant="detail" color={c.sub}>
            {csv
              ? 'Mở tệp CSV bằng Excel hoặc ứng dụng bảng tính.'
              : 'Tệp JSON gồm dữ liệu, cài đặt và ảnh đính kèm. Giới hạn 32 MB.'}
            {Platform.OS !== 'web' ? ' Chọn thư mục trên thiết bị để lưu.' : ''}
          </AppText>
          <AppButton
            disabled={busy || (csv && !entries.length)}
            onPress={() => run(save)}
          >
            {csv ? 'Xuất CSV' : 'Tạo bản sao lưu'}
          </AppButton>
          {!csv && (
            <Action
              disabled={busy}
              style={[
                s.center,
                { minHeight: 48, backgroundColor: c.canvas, borderRadius: 12 },
              ]}
              onPress={() => run(load)}
            >
              <AppText variant="value" color={c.link}>
                Chọn tệp khôi phục
              </AppText>
            </Action>
          )}
        </>
      )}
      {(busy || !!message) && (
        <AppText
          accessibilityLiveRegion="polite"
          variant="value"
          color={failed ? c.negative : busy ? c.sub : c.positive}
        >
          {busy ? 'Đang xử lý…' : message}
        </AppText>
      )}
    </Sheet>
  );
}
