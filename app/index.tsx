import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { getGameData } from '../utils/storage';

export default function Index() {
  useEffect(() => {
    const load = async () => {
      try {
        await getGameData();
        // Ensure splash screen is visible for at least 1.5s for branding
        await new Promise(resolve => setTimeout(resolve, 1500));
        router.replace('/(tabs)');
      } catch (error) {
        console.error("Failed to initialize game data:", error);
        // Navigate anyway to avoid a stuck splash screen
        router.replace('/(tabs)');
      }
    };

    load();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 28, fontWeight: 'bold' }}> Puzzle Infinity</Text>
      <Text style={{ marginTop: 10 }}>Endless Mind Challenge</Text>

      <ActivityIndicator style={{ marginTop: 20 }} />
    </View>
  );
}