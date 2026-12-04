import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { ResultsView } from '@/components/ResultsView';
import { Button, Screen, styles as ui } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function Results() {
  const { latest, scans } = useStore();

  if (!latest) {
    return (
      <Screen style={s.empty}>
        <Text style={ui.h1}>Henüz tarama yok</Text>
        <Text style={[ui.body, { textAlign: 'center' }]}>İlk taramanı yap, puanların burada görünsün.</Text>
        <Button label="Taramaya başla" onPress={() => router.push('/scan')} style={{ alignSelf: 'stretch' }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ResultsView scan={latest} previous={scans[1]} />
    </Screen>
  );
}

const s = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28 },
});
