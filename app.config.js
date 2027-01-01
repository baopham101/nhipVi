// Keep the emulator sandbox separate from the Play Store package.
module.exports = ({ config }) => {
  if (
    process.env.EAS_BUILD_PROFILE === 'production' &&
    (process.env.NHIP_VI_EMULATOR === '1' ||
      process.env.EXPO_PUBLIC_DEMO !== '0')
  ) {
    throw Error('Production requires the personal ledger and the Play package');
  }
  // AdMob Test apps is server-side and scoped to one explicitly registered version.
  const testVersion = process.env.NHIP_VI_ADMOB_TEST_VERSION;
  const testProfile = process.env.EAS_BUILD_PROFILE === 'admob-test';
  const live = process.env.NHIP_VI_LIVE_ADS === '1';
  if (
    process.env.EAS_BUILD_PROFILE === 'play-public' &&
    (!live || config.extra?.adMobTestVersion || config.version === '0.3.2')
  ) {
    throw Error(
      'Public builds must use live slots outside the AdMob test version',
    );
  }
  if (testProfile || testVersion) {
    if (
      !testProfile ||
      live ||
      !testVersion ||
      config.version !== testVersion ||
      config.android?.versionCode !== 17 ||
      process.env.EAS_BUILD_PLATFORM !== 'android'
    )
      throw Error('Verify the Android version registered in AdMob Test apps');
  }
  if (live || testProfile) {
    if (
      (!testProfile && process.env.EAS_BUILD_PROFILE !== 'play-public') ||
      process.env.NHIP_VI_EMULATOR !== '0' ||
      process.env.EXPO_PUBLIC_DEMO !== '0' ||
      config.android?.package !== 'com.nhipvi.app' ||
      process.env.EAS_BUILD_PLATFORM === 'ios'
    )
      throw Error('Live ads require the public Android profile');
    const publisher = 'ca-app-pub-6727108646518405';
    config = {
      ...config,
      plugins: config.plugins.map((entry) =>
        Array.isArray(entry) && entry[0] === 'react-native-google-mobile-ads'
          ? [entry[0], { ...entry[1], androidAppId: publisher + '~4184597366' }]
          : entry,
      ),
      extra: {
        ...config.extra,
        ...(testProfile ? { adMobTestVersion: testVersion } : {}),
        androidNativeAds: {
          dashboard: publisher + '/4230285668',
          reports: publisher + '/1220978944',
        },
      },
    };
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
