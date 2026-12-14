import { useWindowDimensions } from "react-native";

// One place that decides phone vs desktop layout.
export function useBreakpoint() {
  const { width } = useWindowDimensions();
  return {
    width,
    isDesktop: width >= 900, // laptop, desktop, iPad landscape → sidebar
    isMobile: width < 900, // phones, small windows → bottom tabs
  };
}
