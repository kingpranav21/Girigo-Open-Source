import { Pressable, StyleSheet, View } from 'react-native';
import { Video, ResizeMode } from 'expo-av';

type Props = {
  uri: string;
  size: number;
  onPress?: () => void;
};

/**
 * Tiny silent looping selfie tile, like the row of clips on the Today screen.
 */
export function WishVideoThumb({ uri, size, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.wrap, { width: size, height: size }]}
    >
      <View style={[styles.inner, { width: size, height: size }]}>
        <Video
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode={ResizeMode.COVER}
          isMuted
          isLooping
          shouldPlay
          useNativeControls={false}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#eaeaea',
  },
  inner: {
    overflow: 'hidden',
    borderRadius: 6,
    backgroundColor: '#eaeaea',
  },
});
