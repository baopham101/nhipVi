import { useState } from 'react';
import { adIssue, resolveConsent } from '../services/advertising';
import {
  Image,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import mobileAds, {
  AdsConsent,
  NativeAdView,
  NativeMediaView,
  NativeAsset,
  NativeAssetType as Asset,
  TestIds,
  useNativeAd,
} from 'react-native-google-mobile-ads';
import { typography as t } from '../theme';
import { useColors } from '../theme/Appearance';

export const gather = () =>
  resolveConsent(
    () => AdsConsent.gatherConsent(),
    () => AdsConsent.getConsentInfo(),
  );
export const inspect = () => mobileAds().openAdInspector();
export const privacy = () => AdsConsent.showPrivacyOptionsForm();
export const initialize = () => mobileAds().initialize();
const requestOptions = {
  requestNonPersonalizedAdsOnly: true,
  startVideoMuted: true,
};

export function NativePlacement({
  unit,
  diagnostic,
}: {
  unit?: string;
  diagnostic?: boolean;
}) {
  const [sample, setSample] = useState(false);
  return (
    <AdContent
      key={String(sample)}
      unit={sample ? undefined : unit}
      sample={sample}
      changeUnit={diagnostic ? () => setSample(!sample) : undefined}
    />
  );
}

function AdContent({
  unit,
  sample,
  changeUnit,
}: {
  unit?: string;
  sample: boolean;
  changeUnit?: () => void;
}) {
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 370;
  const {
    nativeAd: ad,
    status,
    error,
    retry,
  } = useNativeAd({
    adUnitId: unit ?? TestIds.NATIVE,
    requestOptions,
  });
  if (!ad) {
    if (!changeUnit) return null;
    return (
      <View
        style={{
          padding: 14,
          gap: 6,
          backgroundColor: c.card,
          borderRadius: 16,
        }}
      >
        <Text style={[t.small, { color: c.link }]}>
          {sample ? 'Mẫu Google' : 'Thử nghiệm AdMob'}
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={[t.detail, { color: c.ink }]}
        >
          {error
            ? adIssue(status === 'no-fill' ? 'no-fill' : error.reason)
            : 'Đang tải quảng cáo…'}
        </Text>
        {error && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 18,
              flexWrap: 'wrap',
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={retry}
              style={{ paddingVertical: 12 }}
            >
              <Text style={[t.small, { color: c.link }]}>Thử lại</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={changeUnit}
              style={{ paddingVertical: 12 }}
            >
              <Text style={[t.small, { color: c.link }]}>
                {sample ? 'Dùng mã Nhịp Ví' : 'Thử mẫu Google'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  }
  return (
    <NativeAdView nativeAd={ad}>
      <View
        style={{
          padding: 12,
          gap: 10,
          backgroundColor: c.card,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: 16,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingRight: 32,
          }}
        >
          <Text
            style={[
              t.small,
              {
                backgroundColor: c.canvas,
                color: c.sub,
                borderRadius: 5,
                paddingVertical: 2,
                paddingHorizontal: 6,
              },
            ]}
          >
            {sample ? 'Quảng cáo mẫu Google' : 'Quảng cáo'}
          </Text>
          {ad.advertiser && (
            <NativeAsset assetType={Asset.ADVERTISER}>
              <Text style={[t.caption, { color: c.sub, flexShrink: 1 }]}>
                {ad.advertiser}
              </Text>
            </NativeAsset>
          )}
        </View>
        <View
          style={{
            flexDirection: 'row',
            gap: 10,
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          {ad.icon?.url && (
            <NativeAsset assetType={Asset.ICON}>
              <Image
                source={{ uri: ad.icon.url }}
                style={{ width: 52, height: 52, borderRadius: 12 }}
              />
            </NativeAsset>
          )}
          <View style={{ flex: 1, gap: 3 }}>
            <NativeAsset assetType={Asset.HEADLINE}>
              <Text style={[t.value, { color: c.ink }]}>{ad.headline}</Text>
            </NativeAsset>
            {!!ad.body && (
              <NativeAsset assetType={Asset.BODY}>
                <Text style={[t.detail, { color: c.sub }]}>{ad.body}</Text>
              </NativeAsset>
            )}
          </View>
          {!!ad.callToAction && (
            <NativeAsset assetType={Asset.CALL_TO_ACTION}>
              <Text
                style={[
                  t.small,
                  {
                    color: c.link,
                    backgroundColor: c.tint,
                    borderRadius: 11,
                    paddingHorizontal: 10,
                    paddingVertical: 14,
                    textAlign: 'center',
                    maxWidth: stacked ? '100%' : '32%',
                    width: stacked ? '100%' : undefined,
                  },
                ]}
              >
                {ad.callToAction}
              </Text>
            </NativeAsset>
          )}
        </View>
        {ad.mediaContent?.hasVideoContent && (
          <NativeMediaView
            resizeMode="contain"
            style={{ width: '100%', aspectRatio: 16 / 9, minHeight: 120 }}
          />
        )}
      </View>
    </NativeAdView>
  );
}
