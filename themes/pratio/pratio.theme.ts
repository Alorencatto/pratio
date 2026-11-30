// The pratio theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in pratio.settings.json and the generated pratio.settings.ts;
// change them with `astryx experimental theme editor set pratio ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {pratioSettings} from './pratio.settings';

export const pratioTheme = defineTheme({
  extends: pratioSettings,
  name: 'pratio',
});
