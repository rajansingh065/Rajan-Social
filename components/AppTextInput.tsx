import React from 'react';
import { TextInput as NativeTextInput, type TextInputProps } from 'react-native';

export default function AppTextInput({ style, ...props }: TextInputProps) {
  return (
    <NativeTextInput
      {...props}
      style={[{ fontFamily: 'NotoSansDevanagari_400Regular' }, style]}
    />
  );
}
