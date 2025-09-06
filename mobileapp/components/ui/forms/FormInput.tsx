import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, TextInputProps, ViewStyle, TextStyle } from 'react-native';
import { TouchableOpacity } from 'react-native';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';

interface FormInputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: 'house.fill' | 'paperplane.fill' | 'chevron.left.forwardslash.chevron.right' | 'chevron.right' | 'envelope';
  rightIcon?: 'house.fill' | 'paperplane.fill' | 'chevron.left.forwardslash.chevron.right' | 'chevron.right';
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  variant?: 'default' | 'filled' | 'outline';
  size?: 'small' | 'medium' | 'large';
}

const FormInput: React.FC<FormInputProps> = ({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  inputStyle,
  variant = 'filled',
  size = 'medium',
  secureTextEntry,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isSecure, setIsSecure] = useState(secureTextEntry);

  const getInputContainerStyle = () => {
    const baseStyle = [styles.inputContainer, styles[`${variant}Container`], styles[`${size}Container`]];
    
    if (isFocused) {
      baseStyle.push(styles.focusedContainer);
    }
    
    if (error) {
      baseStyle.push(styles.errorContainer);
    }
    
    return baseStyle;
  };

  const handleRightIconPress = () => {
    if (secureTextEntry) {
      setIsSecure(!isSecure);
    } else if (onRightIconPress) {
      onRightIconPress();
    }
  };

  const getRightIcon = () => {
    if (secureTextEntry) {
      return isSecure ? 'chevron.left.forwardslash.chevron.right' : 'chevron.right';
    }
    return rightIcon;
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      
      <View style={getInputContainerStyle()}>
        {leftIcon && (
          <IconSymbol 
            name={leftIcon} 
            size={20} 
            color={isFocused ? Colors.brand.primary : Colors.brand.whiteOpacity60}
            style={styles.leftIcon}
          />
        )}
        
        <TextInput
          style={[styles.input, styles[`${size}Input`], inputStyle]}
          placeholderTextColor={Colors.brand.whiteOpacity60}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          secureTextEntry={isSecure}
          {...props}
        />
        
        {getRightIcon() && (
          <TouchableOpacity onPress={handleRightIconPress} style={styles.rightIcon}>
            <IconSymbol 
              name={getRightIcon()!} 
              size={20} 
              color={isFocused ? Colors.brand.primary : Colors.brand.whiteOpacity60}
            />
          </TouchableOpacity>
        )}
      </View>
      
      {error && <Text style={styles.errorText}>{error}</Text>}
      {helperText && !error && <Text style={styles.helperText}>{helperText}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
  },
  input: {
    flex: 1,
    color: Colors.brand.white,
    fontSize: 16,
  },
  leftIcon: {
    marginRight: 12,
  } as any,
  rightIcon: {
    padding: 4,
    marginLeft: 8,
  },
  errorText: {
    color: Colors.brand.error,
    fontSize: 12,
    marginTop: 4,
  },
  helperText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    marginTop: 4,
  },
  
  defaultContainer: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 0,
    paddingVertical: 12,
  },
  filledContainer: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  outlineContainer: {
    borderWidth: 2,
    borderColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  
  focusedContainer: {
    borderColor: Colors.brand.primary,
    borderWidth: 2,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  
  errorContainer: {
    borderColor: Colors.brand.error,
    borderWidth: 2,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  
  smallContainer: {
    minHeight: 40,
  },
  mediumContainer: {
    minHeight: 48,
  },
  largeContainer: {
    minHeight: 56,
  },
  
  smallInput: {
    fontSize: 14,
  },
  mediumInput: {
    fontSize: 16,
  },
  largeInput: {
    fontSize: 18,
  },
});

export default FormInput;
