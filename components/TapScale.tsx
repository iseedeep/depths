import React, { PropsWithChildren, useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TapScale({ children, style, ...props }: PropsWithChildren<PressableProps & { style?: StyleProp<ViewStyle> }>) {
  const scale = useRef(new Animated.Value(1)).current;

  function to(value: number) {
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  }

  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => { to(0.975); props.onPressIn?.(event); }}
      onPressOut={(event) => { to(1); props.onPressOut?.(event); }}
      style={[style, { transform: [{ scale }] }] as StyleProp<ViewStyle>}
    >
      {children}
    </AnimatedPressable>
  );
}
