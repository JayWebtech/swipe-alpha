import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: 'house.fill' | 'paperplane.fill' | 'chevron.left.forwardslash.chevron.right' | 'chevron.right' | 'envelope' | 'arrow.right' | 'arrow.left' | 'person' | 'checkmark.circle';
  iconSize?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
  variant?: 'gradient' | 'solid';
  size?: 'small' | 'medium' | 'large';
}

const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  title,
  onPress,
  disabled = false,
  loading = false,
  icon,
  iconSize = 20,
  style,
  textStyle,
  variant = 'gradient',
  size = 'medium',
}) => {
  const getButtonStyle = () => {
    const baseStyle: any[] = [styles.button, styles[`${size}Button`]];
    if (disabled || loading) {
      baseStyle.push(styles.disabledButton);
    }
    if (style) {
      baseStyle.push(style);
    }
    return baseStyle;
  };

  const getTextStyle = () => {
    const baseStyle: any[] = [styles.text, styles[`${size}Text`]];
    if (textStyle) {
      baseStyle.push(textStyle);
    }
    return baseStyle;
  };

  const buttonContent = (
    <>
      {icon && (
        <IconSymbol 
          name={icon} 
          size={iconSize} 
          color={Colors.brand.white} 
          style={styles.icon}
        />
      )}
      <Text style={getTextStyle()}>{loading ? 'Loading...' : title}</Text>
    </>
  );

  if (variant === 'gradient') {
    return (
      <TouchableOpacity
        style={getButtonStyle()}
        onPress={onPress}
        disabled={disabled || loading}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={disabled || loading ? 
            [Colors.brand.whiteOpacity10, Colors.brand.whiteOpacity10] : 
            [Colors.brand.primary, '#02a06b']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          {buttonContent}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[
        getButtonStyle(),
        { backgroundColor: disabled || loading ? Colors.brand.whiteOpacity10 : Colors.brand.primary }
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {buttonContent}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  gradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  text: {
    color: Colors.brand.white,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  icon: {
    marginRight: 8,
  },
  // Size variants
  smallButton: {
    minHeight: 40,
  },
  mediumButton: {
    minHeight: 48,
  },
  largeButton: {
    minHeight: 56,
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

export default PrimaryButton;
