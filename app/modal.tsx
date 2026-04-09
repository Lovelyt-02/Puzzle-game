import { View, Text, TouchableOpacity, Switch } from 'react-native';
import { resetGame } from '../utils/storage';
import { router } from 'expo-router';
import { useSettings } from '@/context/SettingsContext';

export default function Modal() {
  const { soundEnabled, setSoundEnabled, hapticsEnabled, setHapticsEnabled } = useSettings();

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 20 }}>Settings</Text>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <Text style={{ fontSize: 18 }}>Sound Effects & Music</Text>
        <Switch value={soundEnabled} onValueChange={setSoundEnabled} />
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <Text style={{ fontSize: 18 }}>Haptic Feedback</Text>
        <Switch value={hapticsEnabled} onValueChange={setHapticsEnabled} />
      </View>

      <View style={{ height: 1, backgroundColor: '#eee', marginVertical: 10 }} />

      <TouchableOpacity
        onPress={async () => {
          await resetGame();
          router.replace('/');
        }}
        style={{ marginTop: 20 }}
      >
        <Text>🔄 Reset Game</Text>
      </TouchableOpacity>

      <TouchableOpacity style={{ marginTop: 20 }}>
        <Text>❓ Help</Text>
      </TouchableOpacity>

    </View>
  );
}