import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  GoogleSignin,
  isSuccessResponse,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { supabase } from '../lib/supabase';

const WEB_CLIENT_ID =
  '920550658522-bqrtju7s8pobuc5jmq7hagcrpamml1p5.apps.googleusercontent.com';

export default function GoogleSignInScreen() {
  const router = useRouter();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
  }, []);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setError(null);
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();
      if (isSuccessResponse(response)) {
        const idToken = response.data.idToken;
        if (!idToken) {
          setError('Could not retrieve Google ID token. Please try again.');
          return;
        }
        const { error: supabaseError } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: idToken,
        });
        if (supabaseError) {
          setError(`Auth failed: [${supabaseError.code ?? supabaseError.status}] ${supabaseError.message}`);
          return;
        }
        router.replace('/(tabs)');
      }
    } catch (err) {
      if (isErrorWithCode(err)) {
        console.error('Google sign-in error:', { code: err.code, message: err.message, error: err });
        if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          setError(`[${err.code}] Google Play Services are not available on this device.`);
        } else if (err.code !== statusCodes.IN_PROGRESS) {
          setError(`[${err.code}] ${err.message}`);
        }
      } else {
        console.error('Google sign-in unexpected error:', err);
        const message = err instanceof Error ? err.message : String(err);
        setError(`Unexpected error: ${message}`);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>

        <Image
          source={require('../assets/icon.png')}
          style={styles.logo}
        />

        <Text style={styles.heading}>Save Your Plan</Text>

        <Text style={styles.subtext}>
          Sign in to save your results and unlock premium features
        </Text>

        <View style={styles.card}>
          <LinearGradient
            colors={['transparent', 'rgba(200,121,65,0.6)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.divider}
          />

          {isSigningIn ? (
            <ActivityIndicator color="#c87941" size="large" />
          ) : (
            <TouchableOpacity
              style={styles.googleButton}
              onPress={handleSignIn}
              activeOpacity={0.85}
            >
              <View style={styles.googleIconBadge}>
                <Text style={styles.googleLetter}>G</Text>
              </View>
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </TouchableOpacity>
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <TouchableOpacity onPress={handleSkip} style={styles.skipButton} activeOpacity={0.6}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 20,
    marginBottom: 32,
  },
  heading: {
    fontFamily: 'PlayfairDisplay_900Black',
    fontSize: 34,
    color: '#c87941',
    textAlign: 'center',
    marginBottom: 14,
  },
  subtext: {
    fontFamily: 'Raleway_300Light',
    fontSize: 15,
    color: '#8a8578',
    textAlign: 'center',
    lineHeight: 23,
    marginBottom: 36,
    maxWidth: 270,
  },
  card: {
    width: '100%',
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  divider: {
    height: 1,
    width: '70%',
    marginBottom: 20,
    shadowColor: '#c87941',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#c87941',
    borderRadius: 8,
    paddingVertical: 13,
    paddingHorizontal: 24,
    width: '100%',
    gap: 12,
    shadowColor: '#c87941',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  googleIconBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleLetter: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 13,
    color: '#4285F4',
  },
  googleButtonText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 15,
    color: '#f2ede4',
    letterSpacing: 0.3,
  },
  errorText: {
    fontFamily: 'Raleway_300Light',
    fontSize: 13,
    color: '#e05252',
    marginTop: 14,
    textAlign: 'center',
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  skipText: {
    fontFamily: 'Raleway_300Light',
    fontSize: 12,
    color: '#5a5a5a',
    textDecorationLine: 'underline',
  },
});
