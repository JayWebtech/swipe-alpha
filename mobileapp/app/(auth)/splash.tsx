import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { router } from 'expo-router';
import { GradientBackground, Logo } from '@/components/ui';
import { Colors } from '@/constants/Colors';

const SplashScreen = () => {
  const fadeAnim = new Animated.Value(0);
  const scaleAnim = new Animated.Value(0.8);
  const slideAnim = new Animated.Value(50);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      router.push('/(auth)/login');
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <GradientBackground style={styles.container}>
      <View style={styles.content}>
        <Animated.View 
          style={[
            styles.logoContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            }
          ]}
        >
          <Logo size={120} style={styles.logoCircle} />
          
          <Animated.View
            style={[
              styles.brandContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              }
            ]}
          >
            <Text style={styles.brandName}>SwipeAlpha</Text>
            <Text style={styles.tagline}>Swipe Right for Alpha</Text>
          </Animated.View>
        </Animated.View>

        {/* Bottom Section */}
        <Animated.View 
          style={[
            styles.bottomSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }
          ]}
        >
          <View style={styles.badge}>
            <Text style={styles.badgeText}>NEXT GENERATION OF CRYPTO TRADING</Text>
          </View>
          
          <Text style={styles.subtitle}>
            Trade Smarter with{' '}
            <Text style={styles.highlightText}> {'\n'}Crypto Insights</Text>
          </Text>
          
          <Text style={styles.description}>
            Discover profitable trades through short videos,{'\n'}
            copy them with a swipe.
          </Text>
        </Animated.View>
      </View>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 24,
    elevation: 10,
    shadowColor: Colors.brand.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },

  brandContainer: {
    alignItems: 'center',
  },
  brandName: {
    color: Colors.brand.white,
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 8,
    letterSpacing: -1,
  },
  tagline: {
    color: Colors.brand.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  bottomSection: {
    alignItems: 'center',
  },
  badge: {
    backgroundColor: Colors.brand.primary + '20',
    borderColor: Colors.brand.primary + '40',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 24,
  },
  badgeText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  subtitle: {
    color: Colors.brand.white,
    fontSize: 28,
    fontWeight: '300',
    textAlign: 'center',
    lineHeight: 36,
    marginBottom: 16,
  },
  highlightText: {
    color: Colors.brand.primary,
    fontWeight: 'bold',
  },
  description: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.brand.primary,
    marginHorizontal: 4,
  },
  loadingText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default SplashScreen;
