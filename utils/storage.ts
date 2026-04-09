import AsyncStorage from '@react-native-async-storage/async-storage';

export const saveGameData = async (data: any) => {
  const existingData = await getGameData();
  const mergedData = { ...existingData, ...data };
  await AsyncStorage.setItem('gameData', JSON.stringify(mergedData));
};

export const getGameData = async () => {
  const data = await AsyncStorage.getItem('gameData');
  const defaultData = { level: 1, points: 0, soundEnabled: true, hapticsEnabled: true };
  
  return data ? { ...defaultData, ...JSON.parse(data) } : defaultData;
};

export const resetGame = async () => {
  await AsyncStorage.removeItem('gameData');
};