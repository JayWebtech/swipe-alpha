import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface GradientBackgroundProps {
  children: React.ReactNode;
  style?: any;
}

const GradientBackground: React.FC<GradientBackgroundProps> = ({
  children,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.topGlow}>
        <LinearGradient
          colors={[
            'rgba(3, 183, 130, 0.12)',
            'rgba(3, 183, 130, 0.06)',
            'rgba(3, 183, 130, 0.03)',
            'rgba(3, 183, 130, 0.01)',
            'transparent',
          ]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          locations={[0, 0.2, 0.4, 0.6, 1]}
          style={styles.glowGradient}
        />
      </View>

      {/* Top-right corner accent */}
      <View style={styles.topRightAccent}>
        <LinearGradient
          colors={[
            'rgba(3, 183, 130, 0.08)',
            'rgba(3, 183, 130, 0.04)',
            'rgba(3, 183, 130, 0.02)',
            'transparent',
          ]}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
          locations={[0, 0.3, 0.6, 1]}
          style={styles.glowGradient}
        />
      </View>

      {/* Top-left corner accent */}
      <View style={styles.topLeftAccent}>
        <LinearGradient
          colors={[
            'rgba(3, 183, 130, 0.06)',
            'rgba(3, 183, 130, 0.03)',
            'rgba(3, 183, 130, 0.01)',
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          locations={[0, 0.4, 0.7, 1]}
          style={styles.glowGradient}
        />
      </View>

      <View style={styles.bottomGlow}>
        <LinearGradient
          colors={[
            'rgba(3, 183, 130, 0.07)',
            'rgba(3, 183, 130, 0.03)',
            'transparent',
          ]}
          start={{ x: 0.5, y: 1 }}
          end={{ x: 0.5, y: 0 }}
          locations={[0, 0.6, 1]}
          style={styles.glowGradient}
        />
      </View>

      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: "relative",
  },
  mainGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topGlow: {
    position: "absolute",
    top: -SCREEN_HEIGHT * 0.1,
    left: -SCREEN_WIDTH * 0.2,
    right: -SCREEN_WIDTH * 0.2,
    height: SCREEN_HEIGHT * 0.6,
    overflow: "hidden",
  },
  topRightAccent: {
    position: "absolute",
    top: -SCREEN_HEIGHT * 0.05,
    right: -SCREEN_WIDTH * 0.1,
    width: SCREEN_WIDTH * 0.6,
    height: SCREEN_HEIGHT * 0.5,
    overflow: "hidden",
  },
  topLeftAccent: {
    position: "absolute",
    top: -SCREEN_HEIGHT * 0.05,
    left: -SCREEN_WIDTH * 0.1,
    width: SCREEN_WIDTH * 0.6,
    height: SCREEN_HEIGHT * 0.5,
    overflow: "hidden",
  },
  centerOrb: {
    position: "absolute",
    top: SCREEN_HEIGHT * 0.25,
    left: SCREEN_WIDTH * 0.3,
    width: SCREEN_WIDTH * 0.4,
    height: SCREEN_WIDTH * 0.4,
    borderRadius: SCREEN_WIDTH * 0.2,
    overflow: "hidden",
  },
  bottomRightOrb: {
    position: "absolute",
    bottom: SCREEN_HEIGHT * 0.15,
    right: SCREEN_WIDTH * 0.1,
    width: SCREEN_WIDTH * 0.3,
    height: SCREEN_WIDTH * 0.3,
    borderRadius: SCREEN_WIDTH * 0.15,
    overflow: "hidden",
  },
  bottomLeftOrb: {
    position: "absolute",
    bottom: SCREEN_HEIGHT * 0.2,
    left: SCREEN_WIDTH * 0.05,
    width: SCREEN_WIDTH * 0.25,
    height: SCREEN_WIDTH * 0.25,
    borderRadius: SCREEN_WIDTH * 0.125,
    overflow: "hidden",
  },
  bottomGlow: {
    position: "absolute",
    bottom: -SCREEN_HEIGHT * 0.05,
    left: -SCREEN_WIDTH * 0.1,
    right: -SCREEN_WIDTH * 0.1,
    height: SCREEN_HEIGHT * 0.3,
    overflow: "hidden",
  },
  glowGradient: {
    flex: 1,
  },
  orbGradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    zIndex: 10,
  },
});

export default GradientBackground;
