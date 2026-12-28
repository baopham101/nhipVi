const { withFinalizedMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

// Android masks the central 72 of 108 dp. Keep the full-bleed NV artwork
// slightly wider than the mask to avoid white borders and clipped corners.
async function writeLauncherIcon(androidRoot) {
  const dir = path.join(androidRoot, 'app/src/main/res/mipmap-anydpi-v26');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    path.join(dir, 'ic_launcher.xml'),
    `<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/colorPrimary" />
  <foreground>
    <inset android:inset="13%" android:drawable="@mipmap/ic_launcher_foreground" />
  </foreground>
</adaptive-icon>
`,
  );
}

module.exports = (config) =>
  withFinalizedMod(config, [
    'android',
    async (project) => {
      await writeLauncherIcon(project.modRequest.platformProjectRoot);
      return project;
    },
  ]);

if (require.main === module) {
  writeLauncherIcon(path.resolve(__dirname, '../android'));
}
