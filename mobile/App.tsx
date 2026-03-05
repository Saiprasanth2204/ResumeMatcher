import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import AppFlowScreen from './src/screens/AppFlowScreen';
import ReportScreen from './src/screens/ReportScreen';

const Stack = createNativeStackNavigator();

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

export type RootStackParamList = {
  Login: undefined;
  AppFlow: undefined;
  Report: { reportId: number };
};

function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0d9488" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      initialRouteName={user ? 'AppFlow' : 'Login'}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#f8fafc' },
      }}
    >
      <Stack.Screen name="Login">
        {({ navigation }) => (
          <LoginScreen onSuccess={() => navigation.reset({ index: 0, routes: [{ name: 'AppFlow' }] })} />
        )}
      </Stack.Screen>
      <Stack.Screen name="AppFlow">
        {({ navigation }) => (
          <AppFlowScreen
            onReportGenerated={(reportId) => navigation.navigate('Report', { reportId })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Report">
        {({ navigation, route }) => (
          <ReportScreen
            reportId={route.params.reportId}
            onBack={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <AppNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
