import React from 'react';
import { Text as NativeText, type TextProps } from 'react-native';

export default function AppText({ style, ...props }: TextProps) {
  return (
    <NativeText
      {...props}
      style={[{ fontFamily: 'NotoSansDevanagari_400Regular' }, style]}
    />
  );
}
