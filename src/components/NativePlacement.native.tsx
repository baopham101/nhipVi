import { Image, Text, View, useWindowDimensions } from 'react-native';
import mobileAds, {
  AdsConsent,
  NativeAdView,
  NativeAsset,
  NativeAssetType as Asset,
  TestIds,
  useNativeAd,
} from 'react-native-google-mobile-ads';
import { typography as t } from '../theme';
import { useColors } from '../theme/Appearance';

export const gather = () => AdsConsent.gatherConsent();
export const privacy = () => AdsConsent.showPrivacyOptionsForm();
export const initialize = () => mobileAds().initialize();
const requestOptions = { requestNonPersonalizedAdsOnly: true };

export function NativePlacement({ unit }: { unit?: string }) {
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 370;
  const { nativeAd: ad } = useNativeAd({
    adUnitId: unit ?? TestIds.NATIVE,
    requestOptions,
  });
  if (!ad || ad.mediaContent?.hasVideoContent) return null;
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
            Quảng cáo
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
      </View>
    </NativeAdView>
  );
}
