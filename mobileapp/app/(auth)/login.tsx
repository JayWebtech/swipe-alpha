import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import GradientBackground from '@/components/ui/GradientBackground';
import { PrimaryButton, SecondaryButton } from '@/components/ui/buttons';
import { FormInput } from '@/components/ui/forms';
import { Colors } from '@/constants/Colors';

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleLogin = async () => {
    setError('');
    
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }
    
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      // Navigate to OTP screen
      router.push({
        pathname: '/(auth)/otp',
        params: { email: email }
      });
    }, 1500);
  };

  const handleGuestLogin = () => {
    // Navigate directly to main app
    router.replace('/(tabs)');
  };

  return (
    <GradientBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <Text style={styles.title}>Welcome to</Text>
              <Text style={styles.brandName}>Sign in to continue</Text>
            </View>

            {/* Login Form */}
            <View style={styles.form}>
              <FormInput
                label="Email Address"
                placeholder="Enter your email"
                value={email}
                onChangeText={setEmail}
                leftIcon="envelope"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={error}
                containerStyle={styles.inputContainer}
              />

              <PrimaryButton
                title="Continue with Email"
                onPress={handleLogin}
                loading={loading}
                icon="arrow.right"
                style={styles.loginButton}
              />

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <SecondaryButton
                title="Continue as Guest"
                onPress={handleGuestLogin}
                variant="outline"
                icon="person"
                style={styles.guestButton}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 40,
  },
  title: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 18,
    fontWeight: '400',
    marginBottom: 8,
  },
  brandName: {
    color: Colors.brand.primary,
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 16,
    letterSpacing: -1,
  },
  subtitle: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    flex: 1,
    marginBottom: 40,
  },
  formTitle: {
    color: Colors.brand.white,
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 32,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 24,
  },
  loginButton: {
    marginBottom: 24,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.brand.whiteOpacity10,
  },
  dividerText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    marginHorizontal: 16,
  },
  guestButton: {
    marginBottom: 32,
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 32,
  },
  linkText: {
    color: Colors.brand.primary,
    fontWeight: '600',
  },
  features: {
    width: '100%',
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  featureText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default LoginScreen;
