// Keep the emulator sandbox separate from the Play Store package.
module.exports = ({ config }) => {
  if (
    process.env.EAS_BUILD_PROFILE === 'production' &&
    (process.env.NHIP_VI_EMULATOR === '1' ||
      process.env.EXPO_PUBLIC_DEMO !== '0')
  ) {
    throw Error('Production requires the personal ledger and the Play package');
  }
  if (process.env.NHIP_VI_EMULATOR !== '1') return config;
  return {
    ...config,
    android: { ...config.android, package: 'com.oceanfinance.smoketest' },
  };
};
