import { View, Text, PanResponder, Animated, Easing, StyleSheet, TouchableOpacity } from 'react-native';
import { useEffect, useRef, useState, useMemo } from 'react';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { getGameData, saveGameData } from '../utils/storage';
import { generateLevel } from '../utils/levelGenerator';
import { useSettings } from '@/context/SettingsContext';
import React from 'react';
const GRID_SIZE = 8;

const CANDIES = ['🍎', '🍋', '🍇', '🍊', '🍒'];
const generateGrid = () => {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () =>
      CANDIES[Math.floor(Math.random() * CANDIES.length)]
    )
  );
};
export default function Game() {
  const { soundEnabled, hapticsEnabled } = useSettings();
  const [level, setLevel] = useState(1);
  const [points, setPoints] = useState(0);
  const [config, setConfig] = useState<any>(null);
  const [path, setPath] = useState<{ row: number; col: number }[]>([]);
  const [isError, setIsError] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
const [grid, setGrid] = useState(generateGrid());
const [selected, setSelected] = useState<{ row: number; col: number } | null>(null);
  // Animation value for success overlay
  const overlayAnim = useRef(new Animated.Value(0)).current;

  // Refs to avoid stale closures in PanResponder
  const pathRef = useRef<{ row: number; col: number }[]>([]);
  const configRef = useRef<any>(null);
  const levelRef = useRef(1);
  const pointsRef = useRef(0);
  const isDrawingRef = useRef(false);
  const bgmRef = useRef<Audio.Sound | null>(null);
  const bubbleSoundRef = useRef<Audio.Sound | null>(null);
  const errorSoundRef = useRef<Audio.Sound | null>(null);
  const successSoundRef = useRef<Audio.Sound | null>(null);
  const settingsRef = useRef({ soundEnabled, hapticsEnabled });

  useEffect(() => {
    configRef.current = config;
    levelRef.current = level;
    pointsRef.current = points;
    pathRef.current = path;
    settingsRef.current = { soundEnabled, hapticsEnabled };
  }, [config, level, points, path, soundEnabled, hapticsEnabled]);

  // Success Overlay Animation
  useEffect(() => {
    if (showSuccess) {
      Animated.timing(overlayAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1)),
      }).start();
    } else {
      overlayAnim.setValue(0);
    }
  }, [showSuccess]);

  // Reactive Sound Control: Plays/Pauses music when toggled in Settings
  useEffect(() => {
    if (bgmRef.current) {
      if (soundEnabled) {
        bgmRef.current.playAsync().catch(() => {});
      } else {
        bgmRef.current.pauseAsync().catch(() => {});
      }
    }
  }, [soundEnabled]);

  // Audio pre-loading
  useEffect(() => {
    const loadAudio = async () => {
      const { sound: bgm } = await Audio.Sound.createAsync(
        require('../assets/sounds/bg-sound.mp3'),
        { isLooping: true, shouldPlay: settingsRef.current.soundEnabled }
      );

      const { sound: bubble } = await Audio.Sound.createAsync(
        require('../assets/sounds/bubble.mp3')
      );

      const { sound: error } = await Audio.Sound.createAsync(
        require('../assets/sounds/error.mp3')
      );

      const { sound: success } = await Audio.Sound.createAsync(
        require('../assets/sounds/success.mp3')
      );

      bgmRef.current = bgm;
      bubbleSoundRef.current = bubble;
      errorSoundRef.current = error;
      successSoundRef.current = success;

      if (settingsRef.current.soundEnabled) {
        await bgm.playAsync();
      }
    };

    loadAudio();

    return () => {
      bgmRef.current?.unloadAsync();
      bubbleSoundRef.current?.unloadAsync();
      errorSoundRef.current?.unloadAsync();
      successSoundRef.current?.unloadAsync();
    };
  }, []);

  const playSound = async (type: 'bubble' | 'error' | 'success') => {
    if (!settingsRef.current.soundEnabled) return;
    try {
      if (type === 'bubble') {
        await bubbleSoundRef.current?.replayAsync();
      } else if (type === 'error') {
        await errorSoundRef.current?.replayAsync();
      } else if (type === 'success') {
        await successSoundRef.current?.replayAsync();
      }
    } catch (e) {
      console.log('Audio playback failed', e);
    }
  };

  const triggerError = () => {
    setIsError(true);
    isDrawingRef.current = false;
    playSound('error');
    if (settingsRef.current.hapticsEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
    setTimeout(() => {
      resetPath();
    }, 500);
  };

const isAdjacent = (r1: number, c1: number, r2: number, c2: number) => {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
};

const isInPath = (row: number, col: number) => {
  return path.some((p) => p.row === row && p.col === col);
};  

const cellSize = 40;
const spacing = 4;
const totalCellSize = cellSize + spacing;

  const handleLevelComplete = async () => {
    setShowSuccess(false);
    const nextLevel = levelRef.current + 1;
    const nextPoints = pointsRef.current + 10;
    
    await saveGameData({ level: nextLevel, points: nextPoints });
    
    setLevel(nextLevel);
    setPoints(nextPoints);
    setPath([]);
    setConfig(generateLevel(nextLevel));
  };

  // Confetti particles generated once
  const particles = useMemo(() => {
    return Array.from({ length: 30 }).map((_, i) => ({
      id: i,
      x: Math.random() * 300 - 150,
      y: Math.random() * 400 - 200,
      rot: Math.random() * 360,
      color: ['#FFD700', '#FF4500', '#00BFFF', '#32CD32', '#FF69B4'][i % 5],
      size: Math.random() * 8 + 4,
    }));
  }, []);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (evt) => {
      const { locationX, locationY } = evt.nativeEvent;
      const col = Math.floor(locationX / totalCellSize);
      const row = Math.floor(locationY / totalCellSize);
      setIsError(false);

      if (showSuccess) return;

      // Must start at number "1"
      if (configRef.current?.grid[row]?.[col] === '1') {
        isDrawingRef.current = true;
        const startPath = [{ row, col }];
        pathRef.current = startPath;
        setPath(startPath);
      }
    },
    onPanResponderMove: (evt) => {
      if (!isDrawingRef.current || !configRef.current || pathRef.current.length === 0 || showSuccess) return;

      const { locationX, locationY } = evt.nativeEvent;
      const col = Math.floor(locationX / totalCellSize);
      const row = Math.floor(locationY / totalCellSize);

      const grid = configRef.current.grid;
      if (!grid[row] || grid[row][col] === undefined) return;
      if (grid[row][col] === 'obstacle') return;

      // Backtracking logic: If we move to the previous cell in the path, remove the current last cell
      const indexInPath = pathRef.current.findIndex(p => p.row === row && p.col === col);
      if (indexInPath !== -1) {
        if (indexInPath === pathRef.current.length - 2) {
          const newPath = pathRef.current.slice(0, -1);
          pathRef.current = newPath;
          setPath(newPath);
        }
        return;
      }

      const last = pathRef.current[pathRef.current.length - 1];
      if (isAdjacent(last.row, last.col, row, col)) {
        const newPath = [...pathRef.current, { row, col }];
        pathRef.current = newPath;
        setPath(newPath);
        playSound('bubble');

        const cellVal = grid[row][col];
        const isNumeric = !isNaN(parseInt(cellVal));

        // Sequence Validation: If we hit a number, it must be the correct next number
        if (isNumeric) {
          const num = parseInt(cellVal);
          const numbersFound = newPath.filter(p => !isNaN(parseInt(grid[p.row][p.col]))).length;
          
          if (num !== numbersFound) {
            triggerError();
            return;
          }
        }

        // Win Condition: Hit the last number AND filled all blocks
        if (cellVal === configRef.current.maxNumber.toString()) { 
          isDrawingRef.current = false;

          if (newPath.length === configRef.current.walkableCount) {
            setShowSuccess(true);
            playSound('success');
          } else {
            triggerError();
          }
        }
      }
    },
    onPanResponderRelease: () => {
      isDrawingRef.current = false;
      
      if (showSuccess) return;
      
      if (pathRef.current.length > 0) {
        const lastCell = pathRef.current[pathRef.current.length - 1];
        const grid = configRef.current.grid;
        const lastVal = grid[lastCell.row][lastCell.col];
        
        // If the user let go before hitting the final number
        if (lastVal !== configRef.current.maxNumber.toString()) {
          triggerError();
        }
      }
    },
    onPanResponderTerminate: () => {
      isDrawingRef.current = false;
      resetPath();
    },
  }), [handleLevelComplete, showSuccess]); // Added dependency to update closure

  const resetPath = () => {
    pathRef.current = [];
    setPath([]);
    setIsError(false);
  };

  useEffect(() => {
    const load = async () => {
      const data = await getGameData();
      if (!data) return;

      setLevel(data.level || 1);
      setPoints(data.points || 0);

      const levelData = generateLevel(data.level || 1);
      setConfig(levelData);
    };

    load();
  }, []);

  if (!config) return <Text>Loading...</Text>;
const swapCells = (r1: number, c1: number, r2: number, c2: number): string[][] => {
  const newGrid = grid.map(row => [...row]);
  const temp = newGrid[r1][c1];
  newGrid[r1][c1] = newGrid[r2][c2];
  newGrid[r2][c2] = temp;
  return newGrid;
};

const findMatches = (grid: string[][]): number[][] => {
  let matches = [];

  // Rows
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE - 2; c++) {
      const candy = grid[r][c];
      if (candy &&
          candy === grid[r][c + 1] &&
          candy === grid[r][c + 2]) {
        matches.push([r, c], [r, c + 1], [r, c + 2]);
      }
    }
  }

  // Columns
  for (let c = 0; c < GRID_SIZE; c++) {
    for (let r = 0; r < GRID_SIZE - 2; r++) {
      const candy = grid[r][c];
      if (candy &&
          candy === grid[r + 1][c] &&
          candy === grid[r + 2][c]) {
        matches.push([r, c], [r + 1, c], [r + 2, c]);
      }
    }
  }

  return matches;
};
const removeMatches = (grid: string[][], matches: [number, number][]): string[][] => {
  const newGrid = grid.map(row => [...row]);

  matches.forEach(([r, c]) => {
    newGrid[r][c] = null;
  });

  return newGrid;
};
const applyGravity = (grid: string[][]): string[][] => {
  const newGrid = grid.map(row => [...row]);

  for (let c = 0; c < GRID_SIZE; c++) {
    let empty = [];

    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (!newGrid[r][c]) empty.push(r);
      else if (empty.length > 0) {
        let emptyRow = empty.shift();
        newGrid[emptyRow][c] = newGrid[r][c];
        newGrid[r][c] = null;
        empty.push(r);
      }
    }
  }

  return newGrid;
};
const refillGrid = (grid: string[][]): string[][] => {
  return grid.map(row =>
    row.map(cell =>
      cell || CANDIES[Math.floor(Math.random() * CANDIES.length)]
    )
  );
};
const processMatches = (grid: string[][]): string[][] => {
  let newGrid = grid;
  let totalMatches = 0;

  while (true) {
    const matches = findMatches(newGrid);
    if (matches.length === 0) break;

    totalMatches += matches.length;

    newGrid = removeMatches(newGrid, matches);
    newGrid = applyGravity(newGrid);
    newGrid = refillGrid(newGrid);
  }

  setPoints(p => p + totalMatches * 5);
  return newGrid;
};
const handlePress = (row: number, col: number) => {
  if (!selected) {
    setSelected({ row, col });
    return;
  }

  const { row: r, col: c } = selected;

  const isAdjacent =
    Math.abs(r - row) + Math.abs(c - col) === 1;

  if (!isAdjacent) {
    setSelected({ row, col });
    return;
  }

  let newGrid = swapCells(r, c, row, col);

  const matches = findMatches(newGrid);

  if (matches.length === 0) {
    setSelected(null);
    return; // invalid move
  }

  newGrid = processMatches(newGrid);

  setGrid(newGrid);
  setSelected(null);
};
  return (
    <View style={{ flex: 1, padding: 20 }}>

      {/* Top */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text>Level {level}</Text>
        <Text>⭐ {points}</Text>
      </View>

      {/* Game Area */}
    <View style={{ alignItems: 'center' }}>
  {grid.map((row, r) => (
    <View key={r} style={{ flexDirection: 'row' }}>
      {row.map((cell, c) => (
        <TouchableOpacity
          key={c}
          onPress={() => handlePress(r, c)}
          style={{
            width: 40,
            height: 40,
            margin: 2,
            backgroundColor:
              selected?.row === r && selected?.col === c
                ? '#FFD700'
                : '#eee',
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: 6,
          }}
        >
          <Text style={{ fontSize: 20 }}>{cell}</Text>
        </TouchableOpacity>
      ))}
    </View>
  ))}
</View>

      {/* Success Overlay */}
      {showSuccess && (
        <Animated.View style={[styles.overlay, { opacity: overlayAnim }]}>
          <View style={styles.confettiContainer}>
            {particles.map((p) => {
              const translateX = overlayAnim.interpolate({ inputRange: [0, 1], outputRange: [0, p.x] });
              const translateY = overlayAnim.interpolate({ inputRange: [0, 1], outputRange: [0, p.y] });
              const rotate = overlayAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.rot}deg`] });
              const scale = overlayAnim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 1.2, 1] });
              
              return (
                <Animated.View
                  key={p.id}
                  style={{
                    position: 'absolute',
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color,
                    borderRadius: 2,
                    transform: [{ translateX }, { translateY }, { rotate }, { scale }],
                  }}
                />
              );
            })}
          </View>

          <Animated.View style={[styles.card, { transform: [{ scale: overlayAnim }] }]}>
            <Text style={styles.cardTitle}>Level Complete 🎉</Text>
            <Text style={styles.cardPoints}>+10 Points Earned</Text>
            <TouchableOpacity 
              style={styles.nextButton}
              onPress={handleLevelComplete}
            >
              <Text style={styles.nextButtonText}>Next Level</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      )}

      {/* Rules Footer */}
      <View style={{ backgroundColor: '#f9f9f9', padding: 15, borderRadius: 10, borderLeftWidth: 4, borderLeftColor: 'blue' }}>
        <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>Rules:</Text>
        <Text style={{ fontSize: 12, color: '#555' }}>1. Start at number 1.</Text>
        <Text style={{ fontSize: 12, color: '#555' }}>2. Pass through numbers in order (1 → 2 → 3...).</Text>
        <Text style={{ fontSize: 12, color: '#555' }}>3. Every single block must be filled to win.</Text>
        <Text style={{ fontSize: 12, color: '#555' }}>4. Don't release your finger until the end!</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  confettiContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    width: '80%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  cardPoints: {
    fontSize: 18,
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 20,
  },
  nextButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 25,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});