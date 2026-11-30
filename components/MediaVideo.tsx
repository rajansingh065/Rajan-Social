import { useVideoPlayer, VideoView } from 'expo-video';
import type { StyleProp, ViewStyle } from 'react-native';

export default function MediaVideo({
  uri,
  style,
  loop = false,
  muted = true,
  autoPlay = false,
}: {
  uri: string;
  style: StyleProp<ViewStyle>;
  loop?: boolean;
  muted?: boolean;
  autoPlay?: boolean;
}) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = loop;
    instance.muted = muted;
    if (autoPlay) instance.play();
  });

  return <VideoView player={player} style={style} nativeControls contentFit="contain" />;
}
