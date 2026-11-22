import { Ionicons } from '@expo/vector-icons';
import * as Device from 'expo-device';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase, supabaseAnonKey, supabaseUrl } from '../../lib/supabase';

const ANON_KEY = supabaseAnonKey;
const STORAGE_BASE = `${supabaseUrl}/storage/v1/object/progress-photos`;

interface ProgressPhoto {
  id: string;
  photo_url: string;   // signed URL for display
  file_path: string;   // raw storage path stored in DB
  note: string | null;
  taken_at: string;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProgressPhotosSection() {
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [pendingUri, setPendingUri] = useState<string | null>(null);
  const [replacingPhoto, setReplacingPhoto] = useState<ProgressPhoto | null>(null);
  const [deviceId, setDeviceId] = useState('');

  const fetchPhotos = useCallback(async (dId: string) => {
    const { data } = await supabase
      .from('progress_photos')
      .select('id, photo_url, note, taken_at')
      .eq('device_id', dId)
      .order('taken_at', { ascending: true });
    if (data) {
      const withSignedUrls = await Promise.all(
        data.map(async (photo) => {
          const { data: signed } = await supabase.storage
            .from('progress-photos')
            .createSignedUrl(photo.photo_url, 3600);
          return {
            ...photo,
            file_path: photo.photo_url,
            photo_url: signed?.signedUrl ?? photo.photo_url,
          };
        })
      );
      setPhotos(withSignedUrls);
    }
  }, []);

  useEffect(() => {
    const dId = Device.osBuildId ?? 'unknown-device';
    setDeviceId(dId);
    fetchPhotos(dId).finally(() => setLoading(false));
  }, [fetchPhotos]);

  const latestPhoto = photos.length > 0 ? photos[photos.length - 1] : null;
  const daysSinceLast = latestPhoto
    ? Math.floor((Date.now() - new Date(latestPhoto.taken_at).getTime()) / (1000 * 60 * 60 * 24))
    : Infinity;
  const canAddPhoto = daysSinceLast >= 30;
  const daysUntilNext = canAddPhoto ? 0 : 30 - daysSinceLast;

  async function handlePickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library to continue.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'] as any,
      quality: 1,
      allowsEditing: true,
      aspect: [3, 4],
    });
    if (!result.canceled && result.assets[0]) {
      setPendingUri(result.assets[0].uri);
    }
  }

  function handlePickReplace(photo: ProgressPhoto) {
    Alert.alert(
      'Replace this photo?',
      'The current photo will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Replace',
          style: 'destructive',
          onPress: async () => {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission needed', 'Please allow access to your photo library to continue.');
              return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'] as any,
              quality: 1,
              allowsEditing: true,
              aspect: [3, 4],
            });
            if (!result.canceled && result.assets[0]) {
              setReplacingPhoto(photo);
              setPendingUri(result.assets[0].uri);
            }
          },
        },
      ]
    );
  }

  async function handleConfirmUpload() {
    if (!pendingUri || !deviceId) return;
    setUploading(true);
    setPendingUri(null);

    if (replacingPhoto) {
      const photo = replacingPhoto;
      setReplacingPhoto(null);
      try {
        const imgResponse = await fetch(pendingUri);
        const blob = await imgResponse.blob();

        // Delete old file
        const deleteResponse = await fetch(`${STORAGE_BASE}/${photo.file_path}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${ANON_KEY}` },
        });
        if (!deleteResponse.ok) {
          const errText = await deleteResponse.text();
          console.log('[ProgressPhotos] Delete error:', deleteResponse.status, errText);
        }

        // Upload new file at same path
        console.log('[ProgressPhotos] Replacing at:', `${STORAGE_BASE}/${photo.file_path}`);
        const uploadResponse = await fetch(`${STORAGE_BASE}/${photo.file_path}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${ANON_KEY}`,
            'Content-Type': 'image/jpeg',
          },
          body: blob,
        });
        if (!uploadResponse.ok) {
          const errText = await uploadResponse.text();
          console.log('[ProgressPhotos] Replace upload error:', uploadResponse.status, errText);
          throw new Error('Upload failed');
        }

        await fetchPhotos(deviceId);
        setUploadSuccess(true);
        setTimeout(() => setUploadSuccess(false), 3000);
      } catch (e) {
        console.error('[ProgressPhotos] Replace failed', e);
        Alert.alert('Replace failed', 'Something went wrong. Please try again.');
      } finally {
        setUploading(false);
      }
      return;
    }

    // New photo upload
    try {
      const response = await fetch(pendingUri);
      const blob = await response.blob();
      const filePath = `${deviceId}/${Date.now()}.jpg`;
      console.log('[ProgressPhotos] Uploading to:', `${supabaseUrl}/storage/v1/object/progress-photos/${filePath}`);
      const uploadResponse = await fetch(`${STORAGE_BASE}/${filePath}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ANON_KEY}`,
          'Content-Type': 'image/jpeg',
        },
        body: blob,
      });
      if (!uploadResponse.ok) {
        const errText = await uploadResponse.text();
        console.log('[ProgressPhotos] HTTP upload error:', uploadResponse.status, errText);
        throw new Error('Upload failed');
      }
      const { error: dbError } = await supabase.from('progress_photos').insert({
        device_id: deviceId,
        photo_url: filePath,
        note: null,
        taken_at: new Date().toISOString(),
      });
      if (dbError) {
        console.log('[ProgressPhotos] DB insert error:', dbError);
        throw dbError;
      }
      await fetchPhotos(deviceId);
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (e) {
      console.error('[ProgressPhotos] Upload failed', e);
      Alert.alert('Upload failed', 'Something went wrong. Please try again.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>📸 Hair Progress</Text>

      {/* ── Initial load ─────────────────────────────────── */}
      {loading && (
        <View style={[styles.card, styles.centered]}>
          <ActivityIndicator color="#c87941" />
        </View>
      )}

      {/* ── Uploading ────────────────────────────────────── */}
      {!loading && uploading && (
        <View style={[styles.card, styles.centered]}>
          <ActivityIndicator color="#c87941" size="large" />
          <Text style={styles.mutedText}>Uploading your progress...</Text>
        </View>
      )}

      {/* ── Success banner ───────────────────────────────── */}
      {!loading && !uploading && uploadSuccess && (
        <View style={[styles.card, styles.successBanner]}>
          <Text style={styles.successText}>Progress saved! 🌿</Text>
        </View>
      )}

      {/* ── Pending image confirmation ───────────────────── */}
      {!loading && !uploading && pendingUri && (
        <View style={styles.card}>
          <Image source={{ uri: pendingUri }} style={styles.pendingImage} resizeMode="cover" />
          <Text style={[styles.mutedText, { textAlign: 'center' }]}>
            {replacingPhoto
              ? 'Replace your existing photo with this one?'
              : 'Upload this photo to track your hair progress?'}
          </Text>
          <View style={styles.confirmRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              activeOpacity={0.7}
              onPress={() => { setPendingUri(null); setReplacingPhoto(null); }}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.8}
              onPress={handleConfirmUpload}
            >
              <Text style={styles.primaryBtnText}>
                {replacingPhoto ? 'Replace Photo' : 'Upload Photo'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Empty state (0 photos) ───────────────────────── */}
      {!loading && !uploading && !pendingUri && photos.length === 0 && (
        <View style={[styles.card, styles.centered]}>
          <Ionicons name="camera-outline" size={40} color="#5a5549" />
          <Text style={styles.emptyTitle}>Start your hair journey</Text>
          <Text style={styles.mutedText}>
            Take your first photo to start tracking your hair journey
          </Text>
          <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={handlePickImage}>
            <Text style={styles.primaryBtnText}>Add First Photo</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Single photo (1 photo) ───────────────────────── */}
      {!loading && !uploading && !pendingUri && photos.length === 1 && (
        <>
          <View style={styles.card}>
            <Image source={{ uri: photos[0].photo_url }} style={styles.singlePhoto} resizeMode="cover" />
            <View style={styles.photoFooter}>
              <Text style={styles.photoDate}>{formatDate(photos[0].taken_at)}</Text>
              <TouchableOpacity
                style={styles.replaceBtn}
                activeOpacity={0.7}
                onPress={() => handlePickReplace(photos[0])}
              >
                <Text style={styles.replaceBtnText}>Replace</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={[styles.card, styles.centered, styles.lockedCard]}>
            {canAddPhoto ? (
              <>
                <Text style={styles.lockedTitle}>You can add your next photo now!</Text>
                <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={handlePickImage}>
                  <Text style={styles.primaryBtnText}>Add Photo</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Ionicons name="lock-closed-outline" size={20} color="#5a5549" />
                <Text style={styles.lockedTitle}>
                  Add your next photo in {daysUntilNext} day{daysUntilNext !== 1 ? 's' : ''}
                </Text>
                <Text style={styles.mutedText}>
                  Monthly check-ins show the most accurate progress
                </Text>
              </>
            )}
          </View>
        </>
      )}

      {/* ── Comparison view (2+ photos) ──────────────────── */}
      {!loading && !uploading && !pendingUri && photos.length >= 2 && (
        <>
          <View style={styles.comparisonRow}>
            {[
              { photo: photos[0], label: 'Day 1' },
              { photo: photos[photos.length - 1], label: 'Today' },
            ].map(({ photo, label }) => (
              <View key={photo.id} style={styles.comparisonItem}>
                <Image
                  source={{ uri: photo.photo_url }}
                  style={styles.comparisonPhoto}
                  resizeMode="cover"
                />
                <Text style={styles.comparisonLabel}>{label}</Text>
                <Text style={styles.photoDateSmall}>{formatDate(photo.taken_at)}</Text>
              </View>
            ))}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stripContainer}
          >
            {photos.map((photo) => (
              <View key={photo.id} style={styles.stripItem}>
                <Image source={{ uri: photo.photo_url }} style={styles.stripThumb} resizeMode="cover" />
                <Text style={styles.stripDate}>{formatDate(photo.taken_at)}</Text>
                <TouchableOpacity
                  style={styles.replaceBtn}
                  activeOpacity={0.7}
                  onPress={() => handlePickReplace(photo)}
                >
                  <Text style={styles.replaceBtnText}>Replace</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>

          {canAddPhoto ? (
            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={handlePickImage}>
              <Text style={styles.primaryBtnText}>Add Photo</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.nextCheckIn}>
              <Text style={styles.mutedText}>
                Your next photo check-in is in {daysUntilNext} day{daysUntilNext !== 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#e8e4de',
  },
  card: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    gap: 12,
  },
  centered: {
    alignItems: 'center',
    paddingVertical: 32,
  },

  // Success
  successBanner: {
    backgroundColor: 'rgba(200, 121, 65, 0.1)',
    borderColor: '#c87941',
    alignItems: 'center',
    paddingVertical: 16,
  },
  successText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#c87941',
  },

  // Empty state
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8e4de',
    textAlign: 'center',
  },
  mutedText: {
    fontSize: 13,
    color: '#8a8578',
    lineHeight: 19,
    textAlign: 'center',
  },

  // Pending confirmation
  pendingImage: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 8,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8a8578',
  },

  // Primary button (orange)
  primaryBtn: {
    backgroundColor: '#c87941',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0a0a0a',
  },

  // Replace button (ghost red)
  replaceBtn: {
    borderWidth: 1,
    borderColor: '#c45c4a',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignSelf: 'center',
  },
  replaceBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#c45c4a',
  },

  // Single photo
  singlePhoto: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 8,
  },
  photoFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  photoDate: {
    fontSize: 13,
    color: '#8a8578',
  },

  // Locked card
  lockedCard: {
    paddingVertical: 24,
  },
  lockedTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e8e4de',
    textAlign: 'center',
  },

  // Comparison
  comparisonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  comparisonItem: {
    flex: 1,
    gap: 6,
    alignItems: 'center',
  },
  comparisonPhoto: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 10,
    backgroundColor: '#1e1e1e',
  },
  comparisonLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#c87941',
    letterSpacing: 0.5,
  },
  photoDateSmall: {
    fontSize: 11,
    color: '#8a8578',
  },

  // Photo strip
  stripContainer: {
    gap: 10,
    paddingVertical: 4,
  },
  stripItem: {
    alignItems: 'center',
    gap: 4,
  },
  stripThumb: {
    width: 68,
    height: 90,
    borderRadius: 8,
    backgroundColor: '#1e1e1e',
  },
  stripDate: {
    fontSize: 9,
    color: '#5a5549',
    textAlign: 'center',
    width: 68,
  },

  // Next check-in row
  nextCheckIn: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
});
