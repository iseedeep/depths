import { Platform } from 'react-native';

export const colors = {
  background: '#FFFFFF',
  text: '#0A0A0B',
  muted: '#6F6F75',
  tertiary: '#A5A5AA',
  line: '#ECECEF',
  soft: '#F6F6F7',
  softStrong: '#EFEFF1',
  canvas: '#FAFAFB',
  inverse: '#FFFFFF',
  danger: '#B42318',
  overlay: 'rgba(10,10,11,0.28)',
};

export const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia',
});

export const sans = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'Arial',
});
