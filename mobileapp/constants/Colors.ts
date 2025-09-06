/**
 * SwipeAlpha brand colors - TikTok for Crypto Trading
 * Using the green gradient theme from the brand guidelines
 */

const brandGreen = '#03b782';

// Derive dark colors from brandGreen for better alignment
// Using HSL values to create harmonious dark backgrounds
const brandGreenHSL = {
  h: 162, // Hue from brandGreen
  s: 95,  // Saturation from brandGreen
  l: 37   // Lightness from brandGreen
};

// Create dark backgrounds with same hue but very low lightness
const darkBackground = `hsl(${brandGreenHSL.h}, ${brandGreenHSL.s * 0.2}%, 6%)`; // Very dark with green tint
const darkSecondary = `hsl(${brandGreenHSL.h}, ${brandGreenHSL.s * 0.15}%, 4%)`; // Slightly lighter with green tint

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: brandGreen,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: brandGreen,
  },
  dark: {
    text: '#ECEDEE',
    background: darkBackground,
    tint: brandGreen,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: brandGreen,
  },
  brand: {
    primary: brandGreen,
    primaryLight: 'rgba(3, 183, 130, 0.15)',
    background: darkBackground,
    backgroundSecondary: darkSecondary,
    gradient: 'linear-gradient(135deg, #0a0613 0%, #150d27 100%)',
    gradientColors: [darkBackground, darkSecondary],
    radialGlow: 'rgba(3, 183, 130, 0.15)',
    radialGlowSecondary: 'rgba(3, 183, 130, 0.08)',
    white: '#FFFFFF',
    whiteOpacity60: 'rgba(255, 255, 255, 0.6)',
    whiteOpacity10: 'rgba(255, 255, 255, 0.1)',
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
  }
};
