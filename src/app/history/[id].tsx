import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { ResultsView } from '@/components/ResultsView';
import { Screen, TopBar, styles as ui } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function HistoryScan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { scans } = useStore();
  const i = scans.findIndex((x) => x.id === id);

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar fallback="/progress" />
      {i < 0 ? (
        <Text style={[ui.body, { padding: 20 }]}>Bu tarama bulunamadı.</Text>
      ) : (
        <ResultsView scan={scans[i]} previous={scans[i + 1]} title="Geçmiş tarama" isLatest={i === 0} />
      )}
    </Screen>
  );
}
