import { View, Text, TouchableOpacity } from 'react-native';
import { useEffect, useState } from 'react';
import { getGameData } from '../../utils/storage';
import { router } from 'expo-router';

export default function Home() {
  const [level, setLevel] = useState(1);
  const [points, setPoints] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getGameData();
        if (data) {
          setLevel(data.level || 1);
          setPoints(data.points || 0);
        }
      } catch (error) {
        console.error("Error loading storage in Home:", error);
      }
    };
    load();
  }, []);

  return (
    <View style={{ flex: 1, padding: 20 }}>

      {/* Top Bar */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text>⭐ {points}</Text>
        <Text onPress={() => router.push('/modal')}>⚙️</Text>
      </View>

      {/* Center Banner */}
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 30, fontWeight: 'bold' }}>
          Puzzle Infinity
        </Text>
        <Text style={{ marginTop: 10 }}>
          Connect. Solve. Repeat.
        </Text>
      </View>

      {/* Start Button */}
      <TouchableOpacity
        onPress={() => router.push('/game')}
        style={{
          backgroundColor: 'blue',
          padding: 15,
          borderRadius: 10,
          alignItems: 'center',
        }}
      >
        <Text style={{ color: '#fff', fontSize: 16 }}>
          {level === 1 ? 'Start Game' : `Continue Level ${level}`}
        </Text>
      </TouchableOpacity>
            {/* <TouchableOpacity
        onPress={() => router.push('/gameCandy')}
        style={{
          backgroundColor: 'blue',
          padding: 15,
          borderRadius: 10,
          alignItems: 'center',
        }}
      >
        <Text style={{ color: '#fff', fontSize: 16 }}>
          {level === 1 ? 'Start Candy Game' : `Continue Level ${level}`}
        </Text>
      </TouchableOpacity> */}

    </View>
  );
}