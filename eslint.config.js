const expo = require('eslint-config-expo/flat');
module.exports = [
  ...expo.map((config) =>
    config.files?.includes('**/*.ts')
      ? { ...config, files: [...config.files, '**/*.mts'] }
      : config,
  ),
  { ignores: ['dist/**', '.expo/**'] },
];
