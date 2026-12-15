import { Montserrat_400Regular, Montserrat_500Medium, Montserrat_500Medium_Italic, useFonts } from '@expo-google-fonts/montserrat';
import { Tinos_400Regular } from '@expo-google-fonts/tinos';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SoundTestScreen } from './src/ui/SoundTestScreen';
import { color } from './src/ui/theme/tokens';

export default function App() {
  const [fontsLoaded] = useFonts({ Montserrat_400Regular, Montserrat_500Medium, Montserrat_500Medium_Italic, Tinos_400Regular });
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: color.surface.page }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SoundTestScreen />
    </SafeAreaProvider>
  );
}
