import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';

type AnimKind = 'spark' | 'spin' | 'sweep' | 'bounce' | 'radar' | 'pulse';

function getOperationMeta(stageName: string): {
  emoji: string;
  bg: string;
  kind: AnimKind;
} {
  const s = stageName.toUpperCase();
  if (s.includes('SOLDA')) {
    return { emoji: '⚡', bg: 'bg-amber-100', kind: 'spark' };
  }
  if (
    s.includes('CORTE') ||
    s.includes('DOBRA') ||
    s.includes('FURA') ||
    s.includes('USIN') ||
    s.includes('CALANDRA')
  ) {
    return { emoji: '⚙️', bg: 'bg-slate-200', kind: 'spin' };
  }
  if (s.includes('ACABAMENTO') || s.includes('DECAP') || s.includes('PREPAR')) {
    return { emoji: '✨', bg: 'bg-sky-100', kind: 'sweep' };
  }
  if (s.includes('MONTAGEM')) {
    return { emoji: '🔧', bg: 'bg-indigo-100', kind: 'bounce' };
  }
  if (s.includes('DIMENS') || s.includes('TESTE')) {
    return { emoji: '📡', bg: 'bg-teal-100', kind: 'radar' };
  }
  return { emoji: '📋', bg: 'bg-slate-100', kind: 'pulse' };
}

export function OperationPulseBadge({
  stageName,
  paused,
}: {
  stageName: string;
  paused: boolean;
}) {
  const meta = getOperationMeta(stageName);
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (paused) {
      anim.stopAnimation();
      anim.setValue(0);
      return;
    }

    let loop: Animated.CompositeAnimation;
    if (meta.kind === 'spin') {
      loop = Animated.loop(
        Animated.timing(anim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
    } else if (meta.kind === 'spark') {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration: 220, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.2, duration: 180, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 1, duration: 140, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.3, duration: 700, useNativeDriver: true }),
        ]),
      );
    } else {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
    }

    loop.start();
    return () => loop.stop();
  }, [anim, meta.kind, paused]);

  const transformStyle =
    meta.kind === 'spin'
      ? {
          transform: [
            {
              rotate: anim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', '360deg'],
              }),
            },
          ],
        }
      : meta.kind === 'sweep'
        ? {
            transform: [
              {
                translateX: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-4, 4],
                }),
              },
            ],
          }
        : meta.kind === 'bounce'
          ? {
              transform: [
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [2, -3],
                  }),
                },
              ],
            }
          : meta.kind === 'radar'
            ? {
                transform: [
                  {
                    scale: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.92, 1.12],
                    }),
                  },
                ],
              }
            : meta.kind === 'spark'
              ? {
                  opacity: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.45, 1],
                  }),
                  transform: [
                    {
                      scale: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.92, 1.1],
                      }),
                    },
                  ],
                }
              : {
                  opacity: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.6, 1],
                  }),
                };

  return (
    <View className={`h-11 w-11 items-center justify-center rounded-xl ${meta.bg}`}>
      <Animated.View style={transformStyle}>
        <Text className="text-xl">{meta.emoji}</Text>
      </Animated.View>
    </View>
  );
}
