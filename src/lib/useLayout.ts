import { useWindowDimensions } from 'react-native';

/** Screen width, capped so the layout still looks like a phone on web/tablets. */
export function useAppWidth(): number {
  const { width } = useWindowDimensions();
  return Math.min(width, 480);
}
