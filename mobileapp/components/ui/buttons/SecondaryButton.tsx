import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';

interface SecondaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  iconSize?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
  variant?: 'outline' | 'ghost' | 'filled';
  size?: 'small' | 'medium' | 'large';
}

const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  title,
  onPress,
  disabled = false,
  loading = false,
  icon,
  iconSize = 20,
  style,
  textStyle,
  variant = 'outline',
  size = 'medium',
}) => {
  const getButtonStyle = () => {
    const baseStyle = [styles.button, styles[`${size}Button`], styles[`${variant}Button`]];
    if (disabled || loading) {
      baseStyle.push(styles.disabledButton);
    }
    if (style) {
      baseStyle.push(style);
    }
    return baseStyle;
  };

  const getTextStyle = () => {
    const baseStyle = [styles.text, styles[`${size}Text`], styles[`${variant}Text`]];
    if (textStyle) {
      baseStyle.push(textStyle);
    }
    return baseStyle;
  };

  return (
    <TouchableOpacity
      style={getButtonStyle()}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {icon && (
        <IconSymbol 
          name={icon} 
          size={iconSize} 
          color={variant === 'filled' ? Colors.brand.white : Colors.brand.primary}
          style={styles.icon}
        />
      )}
      <Text style={getTextStyle()}>{loading ? 'Loading...' : title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 24,
  },
  disabledButton: {
    opacity: 0.6,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  icon: {
    marginRight: 8,
  },
  // Variant styles
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.brand.primary,
  },
  ghostButton: {
    backgroundColor: 'transparent',
  },
  filledButton: {
    backgroundColor: Colors.brand.whiteOpacity10,
  },
  outlineText: {
    color: Colors.brand.primary,
  },
  ghostText: {
    color: Colors.brand.white,
  },
  filledText: {
    color: Colors.brand.white,
  },
  // Size variants
  smallButton: {
    minHeight: 40,
    paddingVertical: 8,
  },
  mediumButton: {
    minHeight: 48,
    paddingVertical: 12,
  },
  largeButton: {
    minHeight: 56,
    paddingVertical: 16,
  },
  smallText: {
    fontSize: 14,
  },
  mediumText: {
    fontSize: 16,
  },
  largeText: {
    fontSize: 18,
  },
});

export default SecondaryButton;
