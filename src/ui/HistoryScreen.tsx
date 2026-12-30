/**
 * Score History (Figma Page 4, screen 3): profile, today & streak, the latest challenge,
 * today's best/worst notes, a 14-day chart, and Save / Share of a score card image.
 */
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library/legacy';
import * as Sharing from 'expo-sharing';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import type { Instrument } from '../core';
import { ChallengeRecord, PracticeLog, practiceDate } from '../data/log';
import { initials, Profile } from '../data/profile';
import { averageDeviation, lastDays, minutesOn, noteDeviations, previousAverageDeviation, streakDays } from '../data/stats';
import { Card } from './components/Card';
import { HistoryChart } from './components/HistoryChart';
import { ResultCard } from './components/ResultCard';
import { color, radius, type } from './theme/tokens';

const ROLE: Record<Instrument, string> = { Cello: 'Cellist', Violin: 'Violinist', Viola: 'Violist', 'Double Bass': 'Bassist' };
const acc = (n: string) => n[0] + n.slice(1).replace('##', '𝄪').replace('bb', '𝄫').replace('#', '♯').replace('b', '♭');

interface HistoryScreenProps {
  log: PracticeLog | null;
  latest: ChallengeRecord | null;
  instrument: Instrument;
  profile: Profile;
  onProfileChange: (p: Profile) => void;
}

function Tile({ label, value, unit, testID }: { label: string; value: string; unit: string; testID: string }) {
  return (
    <View style={styles.tile} testID={testID}>
      <Text style={[type.micro, styles.white]}>{label}</Text>
      <Text style={[type.numberMD, styles.white]}>{value}</Text>
      <Text style={[type.micro, styles.white, { fontSize: 7 }]}>{unit}</Text>
    </View>
  );
}

function Stat({ label, value, note, small, testID }: { label: string; value: string; note?: string; small?: boolean; testID: string }) {
  return (
    <View style={styles.stat} testID={testID}>
      <Text style={[type.micro, styles.white]}>{label}</Text>
      <Text style={[small ? type.numberMD : type.numberLG, styles.white, { alignSelf: 'flex-end', fontSize: small ? 30 : 50, lineHeight: small ? 34 : 52 }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={[type.micro, styles.white, { fontSize: 7, textAlign: 'right', minHeight: 9 }]}>{note ?? ' '}</Text>
    </View>
  );
}

export function HistoryScreen({ log, latest, instrument, profile, onProfileChange }: HistoryScreenProps) {
  const shot = useRef<ComponentRef<typeof View>>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [name, setName] = useState(profile.name);
  useEffect(() => setName(profile.name), [profile.name]);
  const commitName = () => {
    const next = name.trim() || 'Your name';
    if (next !== profile.name) onProfileChange({ ...profile, name: next });
  };
  const today = practiceDate();
  const data = log ?? { version: 1 as const, days: {} };
  const worst = noteDeviations(data, today);
  const avg = averageDeviation(data, today);
  const prev = previousAverageDeviation(data, today);
  const delta =
    avg == null || prev == null ? undefined : avg < prev - 0.05 ? `${(prev - avg).toFixed(1)}¢ better than last time` : avg > prev + 0.05 ? `${(avg - prev).toFixed(1)}¢ more than last time` : 'same as last time';

  const handlePhotoPress = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (picked.canceled || !picked.assets[0]) return;
    let uri = picked.assets[0].uri;
    if (Platform.OS !== 'web') {
      // The picker's file lives in a cache the system may clear: keep our own copy.
      try {
        const dest = new File(Paths.document, `avatar-${Date.now()}.jpg`);
        new File(uri).copy(dest);
        uri = dest.uri;
      } catch {
        // keep the original uri if copying fails
      }
    }
    onProfileChange({ ...profile, photoUri: uri });
  };

  // view-shot's types predate React Native's new element type; the ref is a host view.
  const capture = async () => captureRef(shot as unknown as Parameters<typeof captureRef>[0], { format: 'png', quality: 1, result: 'tmpfile' });

  const handleSavePress = async () => {
    setMessage(null);
    if (Platform.OS === 'web') return setMessage('Save works in the phone app.');
    try {
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) return setMessage('Allow Photos access to save your score card.');
      await MediaLibrary.saveToLibraryAsync(await capture());
      setMessage('Score card saved to Photos.');
    } catch (e) {
      setMessage(`Could not save: ${String(e)}`);
    }
  };

  const handleSharePress = async () => {
    setMessage(null);
    if (Platform.OS === 'web') return setMessage('Share works in the phone app.');
    try {
      if (!(await Sharing.isAvailableAsync())) return setMessage('Sharing is not available on this device.');
      await Sharing.shareAsync(await capture(), { mimeType: 'image/png', dialogTitle: 'My MLUE score' });
    } catch (e) {
      setMessage(`Could not share: ${String(e)}`);
    }
  };

  return (
    <View>
      <View ref={shot} collapsable={false} style={{ backgroundColor: color.surface.page }}>
        <Card testID="history-profile-card">
          <View style={styles.profile}>
            <Pressable onPress={handlePhotoPress} style={styles.avatar} testID="history-avatar" accessibilityRole="button" accessibilityLabel="Change profile photo">
              {profile.photoUri ? <Image source={{ uri: profile.photoUri }} style={StyleSheet.absoluteFill} /> : <Text style={[type.numberMD, styles.white]}>{initials(profile.name)}</Text>}
            </Pressable>
            <View style={{ flex: 1 }}>
              <TextInput
                value={name}
                onChangeText={setName}
                onEndEditing={commitName}
                onBlur={commitName}
                style={[type.name, { color: color.text.ink, padding: 0 }]}
                testID="history-name-input"
                accessibilityLabel="Your name"
              />
              <Text style={[type.headline, { color: color.text.ink, fontSize: 20, lineHeight: 26 }]} testID="history-role">{ROLE[instrument]}</Text>
              <View style={styles.tiles}>
                <Tile label="Today" value={String(minutesOn(data, today))} unit="Mins" testID="history-today-tile" />
                <Tile label="Streak" value={String(streakDays(data, today))} unit="Days" testID="history-streak-tile" />
              </View>
            </View>
          </View>
        </Card>

        {latest ? (
          <ResultCard record={latest} />
        ) : (
          <Card testID="history-empty">
            <Text style={[type.body, { color: color.text.muted }]}>No challenge yet — switch to Challenge Mode and press play.</Text>
          </Card>
        )}

        <View style={styles.stats}>
          <Stat label={'Most out-of-tune\nnote today'} value={worst[0] ? acc(worst[0].noteName) : '–'} testID="history-worst-note" />
          <Stat label={'Most in-tune\nnote today'} value={worst.length ? acc(worst[worst.length - 1].noteName) : '–'} testID="history-best-note" />
          <Stat label={'Average deviation\ntoday'} value={avg == null ? '–' : `${avg.toFixed(1)}¢`} note={delta} small testID="history-average" />
        </View>

        <Card title="Practice History" testID="history-chart-card">
          <View style={{ marginTop: 8 }}>
            <HistoryChart days={lastDays(data, today)} testID="history-chart" />
          </View>
        </Card>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={handleSavePress} style={styles.action} testID="history-save-button" accessibilityRole="button">
          <Text style={[type.body, styles.white]}>⤓  Save</Text>
        </Pressable>
        <Pressable onPress={handleSharePress} style={styles.action} testID="history-share-button" accessibilityRole="button">
          <Text style={[type.body, styles.white]}>⇪  Share</Text>
        </Pressable>
      </View>
      {message && <Text style={[type.label, { color: color.text.muted, textAlign: 'center', marginTop: 8 }]} testID="history-message">{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  white: { color: color.text.onBrand },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: color.brand[500], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  tiles: { flexDirection: 'row', gap: 6, marginTop: 8 },
  tile: { minWidth: 56, backgroundColor: color.brand[500], borderRadius: radius.sm, alignItems: 'center', paddingHorizontal: 6, paddingTop: 3, paddingBottom: 2 },
  stats: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  stat: { flex: 1, minHeight: 96, backgroundColor: color.brand[500], borderRadius: radius.sm, padding: 8, justifyContent: 'space-between' },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 10 },
  action: { minWidth: 120, minHeight: 44, borderRadius: radius.md, backgroundColor: color.brand[500], alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
});
