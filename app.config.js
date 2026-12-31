// Keep the emulator sandbox separate from the Play Store package.
module.exports = ({ config }) => {
  if (
    process.env.EAS_BUILD_PROFILE === 'production' &&
    (process.env.NHIP_VI_EMULATOR === '1' ||
      process.env.EXPO_PUBLIC_DEMO !== '0')
  ) {
    throw Error('Production requires the personal ledger and the Play package');
  }
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (iosClientId) {
    if (!/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(iosClientId))
      throw Error('Invalid iOS Google client ID');
    config = {
      ...config,
      plugins: [
        ...config.plugins,
        [
          '@react-native-google-signin/google-signin',
          { iosUrlScheme: iosClientId.split('.').reverse().join('.') },
        ],
      ],
    };
  }
  if (process.env.NHIP_VI_EMULATOR !== '1') return config;
  return {
    ...config,
    android: { ...config.android, package: 'com.oceanfinance.smoketest' },
  };
};
