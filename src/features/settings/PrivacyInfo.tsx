import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { Action, AppText, Icon, styles as s } from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { useColors } from '../../theme/Appearance';
import { UtilityIcon } from '../utilities/UtilityIcon';
import policy from './privacy.json';
import { version } from '../../../package.json';

export function PrivacyInfo() {
  const [open, setOpen] = useState(false);
  const [linkFailed, setLinkFailed] = useState(false);
  const c = useColors();
  return (
    <>
      <Action
        style={[
          s.row,
          { gap: 12, minHeight: 64, borderTopColor: c.line, borderTopWidth: 1 },
        ]}
        onPress={() => setOpen(true)}
        accessibilityLabel={policy.title}
      >
        <UtilityIcon name="privacy" />
        <View style={s.flex}>
          <AppText variant="strong">{policy.title}</AppText>
          <AppText variant="caption" color={c.sub}>
            Nhịp Ví · Phiên bản {version}
          </AppText>
        </View>
        <Icon name="right" />
      </Action>
      {open && (
        <Sheet title="Quyền riêng tư" close={() => setOpen(false)}>
          <AppText variant="section">{policy.title}</AppText>
          <AppText variant="caption" color={c.sub}>
            Nhịp Ví · Cập nhật ngày {policy.updated}
          </AppText>
          {Platform.OS === 'web' && (
            <AppText variant="detail">
              Bản web chỉ lưu sổ trong phiên hiện tại. Các hướng dẫn lưu trữ
              dưới đây dành cho ứng dụng di động.
            </AppText>
          )}
          {policy.sections.map(({ heading, text }) => (
            <View key={heading} style={{ gap: 5 }}>
              <AppText variant="strong">{heading}</AppText>
              <AppText variant="detail" color={c.sub}>
                {text}
              </AppText>
            </View>
          ))}
          <Action
            accessibilityRole="link"
            style={{ minHeight: 48, justifyContent: 'center' }}
            onPress={() => {
              setLinkFailed(false);
              Linking.openURL(policy.url).catch(() => setLinkFailed(true));
            }}
          >
            <AppText variant="strong" color={c.link}>
              Mở chính sách trên trình duyệt
            </AppText>
          </Action>
          {linkFailed && (
            <AppText selectable>
              Không mở được trình duyệt. Bạn có thể sao chép liên kết{' '}
              {policy.url}
            </AppText>
          )}
          <AppText selectable color={c.link}>
            {policy.email}
          </AppText>
        </Sheet>
      )}
    </>
  );
}
